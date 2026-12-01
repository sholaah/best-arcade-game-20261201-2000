// Staged screenshot states (?shot=start|play|rush|end&seed=N).
// One clear job: put the game into a fixed, deterministic state and render one
// frame, so the screenshots are real renders of the game's own code.
// Each mode re-seeds the RNG and steps the simulation a fixed number of frames
// with a simple autopilot (steer to the clearest lane) — no wall-clock
// dependence, byte-identical every run.

import { reseed, rand } from './random.js';
import { LANE_COUNT, laneCenter } from './config.js';

function stepGame(game, frames, script) {
  const dt = 1 / 60;
  for (let i = 0; i < frames; i++) {
    script(game, i, dt);
    game.update(dt);
    game.input.endFrame();
    if (game.state === 'gameover') break;
  }
}

// Autopilot: steer toward the lane with the most room ahead of the player.
function autoSteer(game) {
  const p = game.player;
  const w = game.world;
  let bestLane = 2;
  let bestClear = -1;
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    const x = laneCenter(lane);
    let clear = 600;
    for (const t of w.traffic) {
      if (Math.abs(t.x - x) < (t.w + p.w) / 2 + 12 && t.y < p.y && t.y > p.y - 420) {
        clear = Math.min(clear, p.y - t.y);
      }
    }
    if (clear > bestClear) { bestClear = clear; bestLane = lane; }
  }
  const target = laneCenter(bestLane);
  game.input.left = p.x > target + 8;
  game.input.right = p.x < target - 8;
  game.input.up = bestClear > 220;
  game.input.down = false;
}

// After staging, make sure the shot shows a healthy, visible bike.
function tidyPlayer(game) {
  game.player.lives = 3;
  game.player.invuln = 0;
  game.player.x = laneCenter(2);
  game.player.boostLeft = 0;
  game.state = 'playing';
}

export function stageShot(game, mode, seed = 7) {
  reseed(seed);
  const input = game.input;
  input.mouseActive = false;

  if (mode === 'start') {
    // Title screen over a scrolling road.
    game.state = 'title';
    game.time = 3.2;
    game.world.scroll = 24;
    game.best = 4830;
    return;
  }

  if (mode === 'play') {
    // Mid-game, Shift 1: passenger aboard, traffic around, coins, combo running.
    game.start();
    game.state = 'playing';
    stepGame(game, 60 * 14, (g) => autoSteer(g));
    if (game.state === 'gameover') {
      game.start();
      stepGame(game, 60 * 8, (g) => autoSteer(g));
    }
    tidyPlayer(game);
    // Force a passenger aboard for the shot if none picked up yet.
    if (!game.world.carrying) {
      const char = game.world.halte?.char || { id: 'sinta', name: 'Sinta', job: 'Mahasiswi UI', story: 'Dosen killer masuk jam 8. Gas, Bang!', dest: 'Kampus UI Depok', fare: 140, color: '#9c27b0' };
      game.world.carrying = char;
      game.world.halte = null;
      game.world.spawnDest(char);
      game.world.dest.y = 240;
    }
    game.combo = 5;
    game.multiplier = 1.5;
    game.comboTimer = 3;
    game.score = 1240;
    return;
  }

  if (mode === 'rush') {
    // Shift 3, rain, dense traffic, boosting through a gap.
    game.start();
    game.state = 'playing';
    game.world.shiftIndex = 2;
    game.world.shiftTime = 12;
    stepGame(game, 60 * 20, (g) => {
      autoSteer(g);
      g.input.boostHeld = g.time % 4 < 1.2;
    });
    if (game.state === 'gameover') {
      game.start();
      game.world.shiftIndex = 2;
      game.world.shiftTime = 12;
      stepGame(game, 60 * 10, (g) => autoSteer(g));
    }
    tidyPlayer(game);
    game.player.boostLeft = 0.9;
    game.player.fuel = 62;
    game.score = 3180;
    game.combo = 8;
    game.multiplier = 1.8;
    game.comboTimer = 3;
    return;
  }

  if (mode === 'end') {
    // Game over screen with a real run's stats and feats.
    game.start();
    game.state = 'playing';
    stepGame(game, 60 * 9, (g) => autoSteer(g));
    game.score = 4830;
    game.stats = { deliveries: 4, nearMiss: 11, coins: 37, boosts: 9, fuels: 2, tips: 212 };
    game.unlockedFeats = ['first-fare', 'close-call', 'coin-king', 'five-star'];
    game.deliveredIds = new Set(['ratna', 'sinta', 'dedi', 'ayu']);
    game.crashReason = 'Bus TransJakarta menutup jalur!';
    game.newBest = true;
    game.best = 4830;
    game.state = 'gameover';
    game.time = 2;
    return;
  }

  // Unknown mode: fall back to the title screen.
  game.state = 'title';
}
