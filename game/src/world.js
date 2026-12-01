// The world: road, traffic, passengers, coins and fuel. One clear job:
// spawn and move everything that is not the player, and answer collisions.
// The player stays near the bottom; the world scrolls down past them.

import { CANVAS_W, CANVAS_H, ROAD_LEFT, ROAD_RIGHT, LANE_COUNT, LANE_W, laneCenter, VEHICLES, PASSENGERS, SHIFTS, SHIFT_SECONDS } from './config.js';
import { rand, randInt, pick, chance, clamp } from './random.js';

const TRAFFIC_KEYS = Object.keys(VEHICLES);

export class World {
  constructor() {
    this.reset();
  }

  reset() {
    this.scroll = 0; // road scroll offset, for lane dashes and side details
    this.time = 0;
    this.shiftIndex = 0; // 0-based; displayed as shiftIndex + 1
    this.shiftTime = 0;
    this.traffic = [];
    this.coins = [];
    this.fuels = [];
    this.particles = [];
    this.rain = [];
    this.halte = null; // waiting passenger stop: {x, y, char, kind:'pickup'}
    this.dest = null; // destination stop: {x, y, char, kind:'dest'}
    this.carrying = null; // passenger object aboard, or null
    this.rideTime = 0; // seconds since pickup
    this.rideNearMiss = 0;
    this.nextPassengerIn = 1.5; // seconds until the next halte appears
    this.spawnTimer = 0;
    this.coinTimer = 2;
    this.fuelTimer = 9;
    this.usedPassengerIds = new Set();
    this.lastShiftClean = true; // no crash yet this shift (for the spotless feat)
    this.refuelThisShift = false;
  }

  get shift() { return SHIFTS[Math.min(this.shiftIndex, SHIFTS.length - 1)]; }
  get raining() { return this.shift.rain; }
  get night() { return this.shift.night; }

  // Shift difficulty scales gently past the five defined shifts.
  difficulty() {
    const extra = Math.max(0, this.shiftIndex - (SHIFTS.length - 1));
    return { density: this.shift.density + extra * 0.12, speedMult: this.shift.speedMult + extra * 0.08 };
  }

  spawnTraffic() {
    const d = this.difficulty();
    // Pick lanes free near the top so a gap always exists. At most two
    // vehicles per wave, never in adjacent lanes at the same height: the
    // player must always have a survivable gap.
    const lanes = [...Array(LANE_COUNT).keys()];
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(rand(0, i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }
    let spawned = 0;
    const usedLanes = [];
    for (const lane of lanes) {
      if (spawned >= 2) break;
      const blocked = this.traffic.some((t) => t.lane === lane && t.y < 160);
      if (blocked) continue;
      if (usedLanes.some((u) => Math.abs(u - lane) <= 1)) continue;
      if (!chance(0.62 * d.density)) continue;
      const key = pick(TRAFFIC_KEYS);
      const v = VEHICLES[key];
      const x = v.wide ? laneCenter(lane) + LANE_W / 2 : laneCenter(lane);
      this.traffic.push({
        type: key, lane, x,
        y: -v.h / 2 - spawned * 130 - rand(0, 40),
        w: v.w, h: v.h,
        speed: rand(v.speed[0], v.speed[1]) * d.speedMult,
        color: v.color, top: v.top,
        weaves: !!v.weaves, weavePhase: rand(0, Math.PI * 2),
        blink: 0, targetLane: lane, passed: false,
      });
      usedLanes.push(lane);
      spawned++;
    }
  }

  spawnCoins() {
    const lane = randInt(0, LANE_COUNT - 1);
    const n = randInt(3, 5);
    for (let i = 0; i < n; i++) {
      this.coins.push({ x: laneCenter(lane), y: -30 - i * 46, r: 11, taken: false });
    }
  }

  spawnFuel() {
    const lane = randInt(0, LANE_COUNT - 1);
    this.fuels.push({ x: laneCenter(lane), y: -30, r: 16, taken: false });
  }

  // A halte (passenger stop) scrolls down the roadside; drive through it to pick up.
  spawnHalte() {
    const remaining = PASSENGERS.filter((p) => !this.usedPassengerIds.has(p.id));
    const pool = remaining.length ? remaining : PASSENGERS;
    const char = pick(pool);
    const sideLeft = chance(0.5);
    this.halte = {
      x: sideLeft ? laneCenter(0) : laneCenter(LANE_COUNT - 1),
      y: -60, char, kind: 'pickup',
    };
  }

  spawnDest(char) {
    const sideLeft = chance(0.5);
    this.dest = {
      x: sideLeft ? laneCenter(0) : laneCenter(LANE_COUNT - 1),
      y: -60, char, kind: 'dest',
    };
  }

  addParticles(x, y, color, n, speed = 160) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const s = rand(speed * 0.3, speed);
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: rand(0.3, 0.7), max: 0.7, color, r: rand(2, 5) });
    }
  }

  addRain(dt) {
    if (!this.raining) return;
    for (let i = 0; i < 3; i++) {
      this.rain.push({ x: rand(0, CANVAS_W), y: -10, vy: rand(500, 700), life: 1.4 });
    }
    for (const r of this.rain) { r.y += r.vy * dt; r.x -= 60 * dt; }
    this.rain = this.rain.filter((r) => r.y < CANVAS_H + 10);
  }

  // Move everything. Returns events the game scores: {nearMiss, coin, fuel, pickup, dropoff, crash}
  update(dt, player, events) {
    this.time += dt;
    this.shiftTime += dt;
    if (this.shiftTime >= SHIFT_SECONDS) {
      this.shiftTime = 0;
      this.shiftIndex++;
      this.lastShiftClean = true;
      this.refuelThisShift = false;
      events.shiftUp = true;
    }
    if (this.carrying) this.rideTime += dt;

    const scrollSpeed = player.speed;
    this.scroll = (this.scroll + scrollSpeed * dt) % 48;

    // Traffic spawns on a density-driven timer.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTraffic();
      this.spawnTimer = rand(0.7, 1.3) / this.difficulty().density;
    }
    this.coinTimer -= dt;
    if (this.coinTimer <= 0) { this.spawnCoins(); this.coinTimer = rand(3, 6); }
    this.fuelTimer -= dt;
    if (this.fuelTimer <= 0) { this.spawnFuel(); this.fuelTimer = rand(9, 14); }

    // Passenger halte appears when nobody is aboard and none is waiting.
    if (!this.carrying && !this.halte && !this.dest) {
      this.nextPassengerIn -= dt;
      if (this.nextPassengerIn <= 0) this.spawnHalte();
    }

    // Move traffic down at (scroll - own speed); weaving bajaj drift sideways.
    for (const t of this.traffic) {
      t.y += (scrollSpeed - t.speed) * dt;
      if (t.weaves) {
        t.weavePhase += dt * 1.4;
        t.x += Math.sin(t.weavePhase) * 26 * dt;
        t.x = clamp(t.x, ROAD_LEFT + t.w / 2, ROAD_RIGHT - t.w / 2);
      }
      // Near-miss: it just passed the player's line, close beside, no crash.
      if (!t.passed && t.y - t.h / 2 > player.y + player.h / 2) {
        t.passed = true;
        const gap = Math.abs(t.x - player.x) - (t.w + player.w) / 2;
        if (gap > 0 && gap < 30 && player.invuln <= 0) events.nearMiss = t;
      }
    }
    this.traffic = this.traffic.filter((t) => t.y - t.h / 2 < CANVAS_H + 220 && t.y + t.h / 2 > -260);

    // Coins and fuel scroll with the road.
    for (const c of this.coins) c.y += scrollSpeed * dt;
    for (const f of this.fuels) f.y += scrollSpeed * dt;
    this.coins = this.coins.filter((c) => !c.taken && c.y < CANVAS_H + 30);
    this.fuels = this.fuels.filter((f) => !f.taken && f.y < CANVAS_H + 30);

    // Halte / destination scroll with the road.
    for (const s of [this.halte, this.dest]) {
      if (s) s.y += scrollSpeed * dt;
    }
    // A halte that scrolls past unclaimed just leaves; a new one comes later.
    if (this.halte && this.halte.y > CANVAS_H + 80) { this.halte = null; this.nextPassengerIn = rand(2, 4); }
    // A missed destination circles back: the passenger sighs, the tip shrinks.
    if (this.dest && this.dest.y > CANVAS_H + 80) {
      this.dest = null;
      if (this.carrying) {
        events.missedDest = true;
        this.spawnDest(this.carrying);
      }
    }

    // Particles.
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt; p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    this.addRain(dt);
  }

  // Forgiving AABB: hitboxes shrink to 72% so near-misses feel fair.
  overlaps(a, b) {
    const shrink = 0.72;
    return Math.abs(a.x - b.x) * 2 < (a.w * shrink + b.w * shrink)
      && Math.abs(a.y - b.y) * 2 < (a.h * shrink + b.h * shrink);
  }
}
