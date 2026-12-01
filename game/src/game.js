// Game state machine, scoring, feats and collisions. One clear job: the rules.
// States: title → playing ⇄ paused → gameover. Every death has a clear reason,
// every point has a clear cause, restarts are instant.

import { CANVAS_W, CANVAS_H, SCORE, SHIFTS, SHIFT_SECONDS, PASSENGERS, FEATS, CRASH_REASONS, FUEL } from './config.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Render } from './render.js';
import { Sound } from './audio.js';
import { rng, rand, pick, clamp } from './random.js';

export class Game {
  constructor(ctx, input) {
    this.ctx = ctx;
    this.input = input;
    this.render = new Render(ctx);
    this.sound = new Sound();
    this.world = new World();
    this.player = new Player();
    this.state = 'title';
    this.time = 0;
    this.score = 0;
    this.best = 0;
    try { this.best = Number(window.localStorage.getItem('ojek-rush-best') || 0) || 0; } catch { this.best = 0; }
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.stats = { deliveries: 0, nearMiss: 0, coins: 0, boosts: 0, fuels: 0, tips: 0 };
    this.unlockedFeats = [];
    this.toasts = [];
    this.banner = null;
    this.bannerSub = null;
    this.bannerLife = 0;
    this.crashReason = '';
    this.newBest = false;
    this.shake = 0;
    this.deliveredIds = new Set();
    this.shiftStartTime = 0;
    this.fuelUsedThisShift = false;
    this.crashThisShift = false;
    this.timeInShift2Plus = 0;
  }

  get multiplierValue() { return this.multiplier; }

  start() {
    this.world.reset();
    this.player.reset();
    this.state = 'playing';
    this.time = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.stats = { deliveries: 0, nearMiss: 0, coins: 0, boosts: 0, fuels: 0, tips: 0 };
    this.unlockedFeats = [];
    this.toasts = [];
    this.crashReason = '';
    this.newBest = false;
    this.deliveredIds = new Set();
    this.shiftStartTime = 0;
    this.fuelUsedThisShift = false;
    this.crashThisShift = false;
    this.timeInShift2Plus = 0;
    this.showBanner(this.world.shift.name, this.world.shift.sub);
    this.sound.resume();
  }

  showBanner(text, sub) {
    this.banner = text;
    this.bannerSub = sub;
    this.bannerLife = 2.2;
  }

  toast(text, color = '#facc15') {
    this.toasts.push({ text, color, life: 2.4 });
    if (this.toasts.length > 4) this.toasts.shift();
  }

  addScore(base, cause) {
    const gained = Math.round(base * this.multiplier * (this.player.boosting ? SCORE.boostMult : 1));
    this.score += gained;
    return gained;
  }

  bumpCombo() {
    this.combo++;
    this.comboTimer = 4;
    this.multiplier = Math.min(3, 1 + this.combo * 0.1);
    this.checkFeat('combo-10', this.combo >= 10);
  }

  checkFeat(id, condition) {
    if (!condition || this.unlockedFeats.includes(id)) return;
    this.unlockedFeats.push(id);
    const feat = FEATS.find((f) => f.id === id);
    if (feat) {
      this.toast(`★ ${feat.name} — ${feat.desc}`, '#22c55e');
      this.sound.feat();
    }
  }

  checkScoreFeats() {
    this.checkFeat('ojek-sejati', this.score >= 5000);
    this.checkFeat('sudirman-legend', this.score >= 10000);
  }

  // ---- per-frame update ----
  update(dt) {
    this.time += dt;
    this.bannerLife = Math.max(0, this.bannerLife - dt);
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    this.shake = Math.max(0, this.shake - dt * 3);

    if (this.state === 'title') {
      // Idle attract mode: the road scrolls behind the title.
      this.world.scroll = (this.world.scroll + 120 * dt) % 48;
      if (this.input.wasPressed(' ') || this.input.wasPressed('enter') || this.input.wasPressed('click')) this.start();
      return;
    }
    if (this.state === 'gameover') {
      if (this.input.wasPressed('r') || this.input.wasPressed(' ') || this.input.wasPressed('enter') || this.input.wasPressed('click')) this.start();
      return;
    }
    if (this.state === 'paused') {
      if (this.input.wasPressed('p') || this.input.wasPressed('escape')) { this.state = 'playing'; this.sound.resume(); }
      if (this.input.wasPressed('r')) this.start();
      return;
    }

    // --- playing ---
    if (this.input.wasPressed('p') || this.input.wasPressed('escape')) {
      this.state = 'paused';
      this.sound.engineOff();
      return;
    }
    if (this.input.wasPressed('m')) {
      const muted = this.sound.toggleMute();
      this.toast(muted ? 'Suara mati (M)' : 'Suara hidup (M)', '#9ca3af');
    }
    if (this.input.wasPressed('r')) { this.start(); return; }

    const wasBoosting = this.player.boosting;
    this.player.update(dt, this.input, this.world.raining);
    if (this.player.boosting && !wasBoosting) this.stats.boosts = this.player.boostsUsed;
    this.sound.engine(this.player.speedRatio * (this.player.boosting ? 1.4 : 1));

    // Distance trickle: moving fast pays, boosting pays double.
    // (Float accumulation — rounding per frame would lose it all.)
    this.score += SCORE.distancePerSecond * this.player.speedRatio * (this.player.boosting ? SCORE.boostMult : 1) * dt;

    // Combo decay.
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) { this.combo = 0; this.multiplier = 1; }

    const events = {};
    this.world.update(dt, this.player, events);

    if (events.shiftUp) {
      const prevShift = this.world.shiftIndex; // already incremented
      this.checkFeat('rain-rider', prevShift >= 2 && this.world.shiftIndex >= 3);
      this.checkFeat('night-market', this.world.shiftIndex >= 3);
      this.checkFeat('spotless', !this.crashThisShift);
      this.checkFeat('fuel-saver', !this.fuelUsedThisShift);
      this.showBanner(this.world.shift.name, this.world.shift.sub);
      this.sound.shiftUp();
      this.crashThisShift = false;
      this.fuelUsedThisShift = false;
    }
    if (this.world.shiftIndex >= 1) this.timeInShift2Plus += dt;
    this.checkFeat('traffic-king', this.timeInShift2Plus >= 90);

    if (events.nearMiss) {
      this.stats.nearMiss++;
      this.world.rideNearMiss++;
      this.bumpCombo();
      const gained = this.addScore(SCORE.nearMiss, 'near-miss');
      this.toast(`Nyaris! +${gained}`, '#fb923c');
      this.sound.nearMiss();
      this.checkFeat('close-call', this.stats.nearMiss >= 10);
    }

    // Collisions: traffic.
    if (this.player.invuln <= 0) {
      for (const t of this.world.traffic) {
        if (this.world.overlaps(this.player, t)) {
          this.onCrash(t);
          break;
        }
      }
    }
    if (this.state !== 'playing') return; // crash may have ended the run

    // Coins.
    for (const c of this.world.coins) {
      if (!c.taken && Math.abs(c.x - this.player.x) < 34 && Math.abs(c.y - this.player.y) < 48) {
        c.taken = true;
        this.stats.coins++;
        this.bumpCombo();
        const gained = this.addScore(SCORE.coin, 'coin');
        this.world.addParticles(c.x, c.y, '#facc15', 6, 120);
        this.sound.coin();
        this.checkFeat('coin-king', this.stats.coins >= 50);
      }
    }
    // Fuel canisters.
    for (const f of this.world.fuels) {
      if (!f.taken && Math.abs(f.x - this.player.x) < 36 && Math.abs(f.y - this.player.y) < 50) {
        f.taken = true;
        this.player.refuel(FUEL.canister);
        this.stats.fuels++;
        this.fuelUsedThisShift = true;
        this.toast(`Bensin +${FUEL.canister}`, '#22c55e');
        this.sound.fuel();
      }
    }
    // Pickup halte.
    const h = this.world.halte;
    if (h && Math.abs(h.y - this.player.y) < 60 && Math.abs(h.x - this.player.x) < 90) {
      this.world.carrying = h.char;
      this.world.usedPassengerIds.add(h.char.id);
      this.world.rideTime = 0;
      this.world.rideNearMiss = 0;
      this.world.halte = null;
      this.addScore(SCORE.pickup, 'pickup');
      this.bumpCombo();
      this.toast(`${h.char.name} naik! Antar ke ${h.char.dest}`, '#22c55e');
      this.sound.pickup();
      this.world.spawnDest(h.char);
    }
    // Destination.
    const d = this.world.dest;
    if (d && this.world.carrying && Math.abs(d.y - this.player.y) < 60 && Math.abs(d.x - this.player.x) < 90) {
      this.completeDelivery(d);
    }
    if (events.missedDest) {
      this.toast('Kelewatan! Tujuan muncul lagi — tip berkurang', '#f87171');
    }

    this.checkScoreFeats();
  }

  completeDelivery(dest) {
    const c = this.world.carrying;
    const par = 25; // seconds for a full tip
    const timeRatio = clamp(1 - this.world.rideTime / (par * 2), 0, 1);
    const smoothBonus = this.world.rideNearMiss > 0 ? 0.15 : 0;
    const tipPct = Math.min(SCORE.tipMaxPct, timeRatio * 0.8 + smoothBonus + 0.2);
    const fare = Math.round(c.fare * (1 + tipPct));
    const gained = this.addScore(fare, 'dropoff');
    this.stats.deliveries++;
    this.stats.tips += fare - c.fare;
    this.deliveredIds.add(c.id);
    this.toast(`${c.name} sampai! +Rp${fare} (tip ${Math.round(tipPct * 100)}%)`, '#22c55e');
    this.sound.dropoff();
    this.world.addParticles(this.player.x, this.player.y - 40, '#22c55e', 14, 200);
    this.world.carrying = null;
    this.world.dest = null;
    this.world.nextPassengerIn = rand(1.5, 3);
    this.checkFeat('first-fare', this.stats.deliveries >= 1);
    this.checkFeat('five-star', this.stats.deliveries >= 5);
    this.checkFeat('big-tipper', tipPct >= 1.0);
    this.checkFeat('regulars', this.deliveredIds.size >= PASSENGERS.length);
    this.checkFeat('rain-rescue', this.world.raining);
    this.checkFeat('speed-demon', this.player.boostsUsed >= 10);
  }

  onCrash(t) {
    this.crashThisShift = true;
    this.shake = 0.5;
    this.sound.crash();
    this.sound.engineOff();
    this.world.addParticles(this.player.x, this.player.y, '#f87171', 22, 260);
    this.world.addParticles(this.player.x, this.player.y, '#facc15', 12, 200);
    // Clear the wreckage around the bike so the player respawns into a gap
    // instead of chain-crashing on the same truck while invulnerable.
    this.world.traffic = this.world.traffic.filter(
      (v) => Math.abs(v.x - this.player.x) > 130 || Math.abs(v.y - this.player.y) > 170,
    );
    const survived = this.player.crash();
    if (this.world.carrying) {
      this.toast(`${this.world.carrying.name} turun marah-marah!`, '#f87171');
      this.world.carrying = null;
      this.world.dest = null;
      this.world.nextPassengerIn = rand(2, 4);
    }
    this.combo = 0;
    this.multiplier = 1;
    if (!survived) {
      this.crashReason = CRASH_REASONS[t.type] || 'Kecelakaan di jalan!';
      this.state = 'gameover';
      this.newBest = this.score > this.best;
      if (this.newBest) {
        this.best = Math.floor(this.score);
        try { window.localStorage.setItem('ojek-rush-best', String(this.best)); } catch { /* storage optional */ }
      }
    }
  }

  // ---- per-frame draw ----
  draw() {
    const { ctx } = this;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate(rand(-1, 1) * this.shake * 14, rand(-1, 1) * this.shake * 14);
    }
    this.render.drawBackground(this.world, this.time);
    if (this.world.halte) this.render.drawStop(this.world.halte, this.time, false);
    if (this.world.dest) this.render.drawStop(this.world.dest, this.time, true);
    for (const c of this.world.coins) this.render.drawCoin(c, this.time);
    for (const f of this.world.fuels) this.render.drawFuel(f, this.time);
    for (const t of this.world.traffic) this.render.drawVehicle(t);
    if (this.state !== 'title') this.render.drawPlayer(this.player, this.time);
    this.render.drawParticles(this.world.particles);
    if (this.world.raining) this.render.drawRain(this.world.rain);
    ctx.restore();

    if (this.state === 'playing' || this.state === 'paused') this.render.drawHUD(this);
    if (this.state === 'title') this.render.drawTitle(this);
    if (this.state === 'gameover') this.render.drawGameOver(this);
    if (this.state === 'paused') this.render.drawPaused(this);
  }
}
