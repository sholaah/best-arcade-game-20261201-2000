// The player's ojek bike. One clear job: steering, speed, boost, fuel, lives
// and the crash/invulnerability state. It knows nothing about traffic or scoring.

import { CANVAS_W, PLAYER_Y, PLAYER_W, PLAYER_H, SPEED, FUEL, LIVES_START, INVULN_SECONDS, ROAD_LEFT, ROAD_RIGHT } from './config.js';
import { clamp } from './random.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = (ROAD_LEFT + ROAD_RIGHT) / 2;
    this.y = PLAYER_Y;
    this.w = PLAYER_W;
    this.h = PLAYER_H;
    this.speed = SPEED.cruise;
    this.fuel = FUEL.max;
    this.lives = LIVES_START;
    this.boostLeft = 0; // seconds of boost remaining
    this.boostCooldown = 0;
    this.boostsUsed = 0;
    this.invuln = 0;
    this.tilt = 0; // lean into steering, for the sprite
    this.dead = false;
  }

  get boosting() { return this.boostLeft > 0; }
  get speedRatio() { return (this.speed - SPEED.min) / (SPEED.max - SPEED.min); }

  update(dt, input, raining) {
    if (this.dead) return;
    const steer = raining ? SPEED.steer * SPEED.rainSteerMult : SPEED.steer;

    // Keyboard steering.
    let vx = 0;
    if (input.left) vx -= steer;
    if (input.right) vx += steer;
    // Mouse steering: ease toward the pointer when the mouse was used recently.
    if (input.mouseActive && input.mouseX !== null && !input.left && !input.right) {
      const dx = input.mouseX - this.x;
      if (Math.abs(dx) > 6) vx = clamp(dx * 6, -steer, steer);
    }
    this.x = clamp(this.x + vx * dt, ROAD_LEFT + this.w / 2 + 4, ROAD_RIGHT - this.w / 2 - 4);
    this.tilt = clamp(vx / steer, -1, 1) * 0.22;

    // Speed: up = faster (more points, more risk), down = brake.
    let target = SPEED.cruise;
    if (input.up) target = SPEED.max;
    if (input.down) target = SPEED.min;
    if (this.fuel <= 0) target = Math.min(target, SPEED.cruise * FUEL.emptySpeedMult);
    const rate = SPEED.accel * dt;
    this.speed += clamp(target - this.speed, -rate, rate);

    // Boost: Space or click. Costs fuel, doubles the score rate while active.
    this.boostCooldown = Math.max(0, this.boostCooldown - dt);
    if ((input.boostHeld || input.wasPressed('click')) && this.boostLeft <= 0 && this.boostCooldown <= 0 && this.fuel > 5) {
      this.boostLeft = SPEED.boostSeconds;
      this.boostCooldown = SPEED.boostSeconds + SPEED.boostCooldown;
      this.boostsUsed++;
    }
    if (this.boostLeft > 0) {
      this.boostLeft -= dt;
      this.speed = Math.min(this.speed * 1.0 + SPEED.cruise * (SPEED.boostMult - 1) * dt * 4, SPEED.max * SPEED.boostMult);
    }

    // Fuel drains with speed; boosting drains much faster.
    const drain = this.boosting ? FUEL.drainBoost : FUEL.drainCruise * (0.6 + this.speedRatio);
    this.fuel = Math.max(0, this.fuel - drain * dt);

    this.invuln = Math.max(0, this.invuln - dt);
  }

  // Returns false when this crash ends the run.
  crash() {
    if (this.invuln > 0 || this.dead) return true;
    this.lives--;
    this.invuln = INVULN_SECONDS;
    this.boostLeft = 0;
    this.speed = SPEED.cruise;
    if (this.lives <= 0) {
      this.dead = true;
      return false;
    }
    return true;
  }

  refuel(amount) {
    this.fuel = Math.min(FUEL.max, this.fuel + amount);
  }
}
