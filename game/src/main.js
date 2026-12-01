// Boot + frame loop. One clear job: wire the canvas, the input and the game
// together, and run the loop. In ?shot= mode it stages one deterministic frame
// and keeps rendering that same frame (no wall-clock dependence).

import { Game } from './game.js';
import { Input } from './input.js';
import { stageShot } from './shots.js';
import { CANVAS_W, CANVAS_H } from './config.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const input = new Input(canvas);
const game = new Game(ctx, input);
// Debug handle for automated play-testing (read-only from the console).
window.__ojekRush = game;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

if (shot) {
  // Screenshot mode: stage once, then render the frozen frame every tick.
  stageShot(game, shot, seed);
  game.draw();
  const loop = () => {
    game.draw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.draw();
    input.endFrame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
