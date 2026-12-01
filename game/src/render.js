// All canvas drawing. One clear job: turn game state into pixels.
// Bold flat colours, high contrast, the player and the nearest threat always
// the brightest things on screen. HUD lives on the canvas so every screenshot
// shows score, lives, shift and fuel at a glance.

import { CANVAS_W, CANVAS_H, ROAD_LEFT, ROAD_RIGHT, LANE_COUNT, LANE_W, laneCenter, PLAYER_Y, VEHICLES, PASSENGERS, FEATS } from './config.js';

const FONT = (px, weight = 800) => `${weight} ${px}px "Trebuchet MS", Verdana, sans-serif`;

export class Render {
  constructor(ctx) {
    this.ctx = ctx;
  }

  // ---- background: Jakarta streetscape beside the road ----
  drawBackground(world, t) {
    const { ctx } = this;
    const night = world.night;
    // Sky / ground.
    ctx.fillStyle = night ? '#0d1026' : '#7ec8e3';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    // Sidewalk blocks: buildings left and right, scrolling slowly.
    this.drawSide(0, ROAD_LEFT, world, t, night);
    this.drawSide(ROAD_RIGHT, CANVAS_W, world, t, night);
    // Road.
    ctx.fillStyle = night ? '#23232e' : '#3a3f4a';
    ctx.fillRect(ROAD_LEFT, 0, ROAD_RIGHT - ROAD_LEFT, CANVAS_H);
    ctx.fillStyle = night ? '#ffd166' : '#f5c542';
    ctx.fillRect(ROAD_LEFT - 6, 0, 6, CANVAS_H);
    ctx.fillRect(ROAD_RIGHT, 0, 6, CANVAS_H);
    // Lane dashes scroll with the world.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let lane = 1; lane < LANE_COUNT; lane++) {
      const x = ROAD_LEFT + LANE_W * lane;
      for (let y = -48 + world.scroll; y < CANVAS_H; y += 48) {
        ctx.fillRect(x - 3, y, 6, 26);
      }
    }
  }

  drawSide(x0, x1, world, t, night) {
    const { ctx } = this;
    const w = x1 - x0;
    ctx.fillStyle = night ? '#171a2e' : '#b8e0a0';
    ctx.fillRect(x0, 0, w, CANVAS_H);
    // Buildings: repeating blocks with windows, scrolling at half speed.
    const blockH = 130;
    const off = (world.scroll * 0.5) % blockH;
    for (let y = -blockH + off; y < CANVAS_H; y += blockH) {
      const bx = x0 + 14;
      const bw = w - 28;
      const hue = night ? '#232744' : ['#e07856', '#f2a541', '#5b8c5a', '#d95f73', '#4a7fa5'][(((Math.floor(y / blockH) + (night ? 3 : 0)) % 5) + 5) % 5];
      ctx.fillStyle = hue;
      ctx.fillRect(bx, y + 8, bw, blockH - 20);
      // Windows.
      ctx.fillStyle = night ? '#ffd166' : '#fff8d6';
      for (let wy = y + 20; wy < y + blockH - 26; wy += 24) {
        for (let wx = bx + 10; wx < bx + bw - 12; wx += 22) {
          if (((wx + wy) / 22) % 3 !== 0) ctx.fillRect(wx, wy, 12, 14);
        }
      }
    }
    // Street name plates on a dark pill, clear of the HUD bars.
    ctx.fillStyle = 'rgba(10,12,28,0.65)';
    ctx.font = FONT(13, 700);
    ctx.textAlign = 'center';
    const plate = (label, py) => {
      const wpx = ctx.measureText(label).width + 20;
      roundRect(ctx, (x0 + x1) / 2 - wpx / 2, py - 16, wpx, 24, 8);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, (x0 + x1) / 2, py + 1);
      ctx.fillStyle = 'rgba(10,12,28,0.65)';
    };
    plate('JL. SUDIRMAN', 116);
    plate('JAKARTA', CANVAS_H - 104);
  }

  // ---- entities ----
  drawVehicle(t) {
    const { ctx } = this;
    const v = VEHICLES[t.type];
    const x = t.x - t.w / 2;
    const y = t.y - t.h / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(x + 3, y + 5, t.w, t.h);
    ctx.fillStyle = t.color;
    roundRect(ctx, x, y, t.w, t.h, 10);
    ctx.fill();
    // Cabin / windshield.
    ctx.fillStyle = t.top;
    roundRect(ctx, x + 6, y + t.h * 0.18, t.w - 12, t.h * 0.3, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(x + 8, y + t.h * 0.2, t.w - 16, 8);
    // Headlights (they drive toward the player: lights at the bottom edge).
    ctx.fillStyle = '#fff6b0';
    ctx.fillRect(x + 6, y + t.h - 8, 10, 5);
    ctx.fillRect(x + t.w - 16, y + t.h - 8, 10, 5);
    // Bus gets a stripe and "TransJakarta" feel; bajaj gets its canopy.
    if (t.type === 'bus') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 4, y + t.h * 0.55, t.w - 8, 10);
      ctx.fillStyle = '#8e44ad';
      ctx.font = FONT(11, 800);
      ctx.textAlign = 'center';
      ctx.fillText('TRANSJAKARTA', t.x, y + t.h * 0.55 + 9);
    }
    if (t.type === 'bajaj') {
      ctx.fillStyle = '#2c3e50';
      roundRect(ctx, x + 4, y + 4, t.w - 8, 16, 6);
      ctx.fill();
    }
    if (t.type === 'angkot') {
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT(11, 800);
      ctx.textAlign = 'center';
      ctx.fillText('ANGKOT', t.x, y + t.h * 0.55 + 4);
    }
  }

  drawPlayer(p, t) {
    const { ctx } = this;
    if (p.invuln > 0 && Math.floor(t * 14) % 2 === 0) return; // blink while invulnerable
    const x = p.x;
    const y = p.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(p.tilt);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(-p.w / 2 + 3, -p.h / 2 + 6, p.w, p.h);
    // Bike body: bright ojek green with yellow jacket rider.
    ctx.fillStyle = '#16a34a';
    roundRect(ctx, -13, -p.h / 2, 26, p.h, 12);
    ctx.fill();
    ctx.fillStyle = '#facc15'; // rider jacket
    roundRect(ctx, -11, -p.h / 2 + 8, 22, 30, 8);
    ctx.fill();
    // Helmet.
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -p.h / 2 + 12, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.fillRect(-11, -p.h / 2 + 8, 22, 5); // visor
    // Wheels.
    ctx.fillStyle = '#111827';
    ctx.fillRect(-4, -p.h / 2 - 4, 8, 10);
    ctx.fillRect(-4, p.h / 2 - 4, 8, 10);
    // Headlight beam when boosting.
    if (p.boosting) {
      ctx.fillStyle = 'rgba(255,240,150,0.35)';
      ctx.beginPath();
      ctx.moveTo(-14, -p.h / 2);
      ctx.lineTo(14, -p.h / 2);
      ctx.lineTo(34, -p.h / 2 - 70);
      ctx.lineTo(-34, -p.h / 2 - 70);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Boost flames.
    if (p.boosting) {
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(p.x - 10, p.y + p.h / 2);
      ctx.lineTo(p.x, p.y + p.h / 2 + 22 + Math.sin(t * 40) * 6);
      ctx.lineTo(p.x + 10, p.y + p.h / 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawCoin(c, t) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(c.x, c.y + Math.sin(t * 5 + c.x) * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, 0, c.r - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#92400e';
    ctx.font = FONT(12, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Rp', 0, 1);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  }

  drawFuel(f, t) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.fillStyle = '#dc2626';
    roundRect(ctx, -14, -18, 28, 36, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(15, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('B', 0, 1);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  }

  drawStop(stop, t, isDest) {
    const { ctx } = this;
    const pulse = 0.6 + Math.sin(t * 6) * 0.4;
    ctx.save();
    // Glowing zone on the road's outer lane, with a dashed border.
    ctx.globalAlpha = 0.5 + pulse * 0.35;
    ctx.fillStyle = isDest ? '#22c55e' : '#facc15';
    roundRect(ctx, stop.x - 40, stop.y - 46, 80, 92, 10);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = isDest ? '#bbf7d0' : '#fef08a';
    ctx.lineWidth = 3;
    roundRect(ctx, stop.x - 40, stop.y - 46, 80, 92, 10);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = isDest ? '#15803d' : '#854d0e';
    ctx.font = FONT(12, 800);
    ctx.textAlign = 'center';
    ctx.fillText(isDest ? 'TUJUAN' : 'HALTE', stop.x, stop.y - 54);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(11, 700);
    ctx.fillText(stop.char.dest, stop.x, stop.y + 62);
    // Passenger waiting at the halte.
    if (!isDest) {
      ctx.fillStyle = stop.char.color;
      ctx.beginPath();
      ctx.arc(stop.x, stop.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = FONT(11, 800);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stop.char.name[0], stop.x, stop.y + 1);
      ctx.restore();
      ctx.textBaseline = 'alphabetic';
      return;
    }
    ctx.restore();
  }

  drawParticles(particles) {
    const { ctx } = this;
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
    }
    ctx.globalAlpha = 1;
  }

  drawRain(rain) {
    const { ctx } = this;
    ctx.strokeStyle = 'rgba(174,194,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const r of rain) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 6, r.y + 16);
    }
    ctx.stroke();
  }

  // ---- HUD: score top, lives corner, shift, fuel, passenger card ----
  drawHUD(game) {
    const { ctx } = this;
    const p = game.player;
    const w = game.world;
    // Top bar.
    ctx.fillStyle = 'rgba(10,12,28,0.72)';
    ctx.fillRect(0, 0, CANVAS_W, 64);
    // Shift, top-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(20, 800);
    ctx.fillText(w.shift.name, 16, 28);
    ctx.fillStyle = '#facc15';
    ctx.font = FONT(12, 700);
    ctx.fillText(w.shift.sub, 16, 48);
    // Score, top-center, huge.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(15, 700);
    ctx.fillText('SKOR', CANVAS_W / 2, 22);
    ctx.fillStyle = '#facc15';
    ctx.font = FONT(34, 800);
    ctx.fillText(String(Math.floor(game.score)), CANVAS_W / 2, 56);
    // Combo under the score.
    if (game.combo >= 2) {
      ctx.fillStyle = '#fb923c';
      ctx.font = FONT(15, 800);
      ctx.fillText(`KOMBO x${game.combo}  •  x${game.multiplier.toFixed(1)}`, CANVAS_W / 2, 82);
    }
    // Lives: helmets, top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(15, 700);
    ctx.fillText('HELM', CANVAS_W - 16, 22);
    for (let i = 0; i < 3; i++) {
      const cx = CANVAS_W - 28 - i * 34;
      const cy = 44;
      ctx.fillStyle = i < p.lives ? '#facc15' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < p.lives ? '#111827' : 'rgba(255,255,255,0.25)';
      ctx.fillRect(cx - 12, cy - 4, 24, 4);
    }
    // Fuel bar, bottom-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(10,12,28,0.72)';
    ctx.fillRect(14, CANVAS_H - 44, 220, 30);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(12, 700);
    ctx.fillText('BENSIN', 22, CANVAS_H - 24);
    const fuelW = 130 * (p.fuel / 100);
    ctx.fillStyle = p.fuel < 25 ? '#ef4444' : '#22c55e';
    ctx.fillRect(86, CANVAS_H - 34, fuelW, 12);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.strokeRect(86, CANVAS_H - 34, 130, 12);
    if (p.boosting) {
      ctx.fillStyle = '#fb923c';
      ctx.font = FONT(13, 800);
      ctx.fillText('BOOST!', 228, CANVAS_H - 22);
    }
    // Passenger card, bottom-right when carrying.
    if (w.carrying) {
      const c = w.carrying;
      ctx.fillStyle = 'rgba(10,12,28,0.78)';
      ctx.fillRect(CANVAS_W - 264, CANVAS_H - 96, 250, 82);
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(CANVAS_W - 240, CANVAS_H - 62, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = FONT(14, 800);
      ctx.textAlign = 'center';
      ctx.fillText(c.name[0], CANVAS_W - 240, CANVAS_H - 57);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT(14, 800);
      ctx.fillText(`${c.name} — ${c.job}`, CANVAS_W - 216, CANVAS_H - 74);
      ctx.fillStyle = '#facc15';
      ctx.font = FONT(13, 700);
      ctx.fillText(`→ ${c.dest}  •  Rp${c.fare}`, CANVAS_W - 216, CANVAS_H - 54);
    }
    // Toasts (feat unlocks, bonuses), below the combo line.
    let ty = 122;
    for (const toast of game.toasts) {
      ctx.globalAlpha = Math.min(1, toast.life);
      ctx.fillStyle = 'rgba(10,12,28,0.85)';
      const tw = ctx.measureText(toast.text).width + 28;
      ctx.fillRect((CANVAS_W - tw) / 2, ty, tw, 30);
      ctx.fillStyle = toast.color || '#facc15';
      ctx.font = FONT(14, 800);
      ctx.textAlign = 'center';
      ctx.fillText(toast.text, CANVAS_W / 2, ty + 20);
      ctx.globalAlpha = 1;
      ty += 36;
    }
    // Shift banner.
    if (game.banner) {
      ctx.globalAlpha = Math.min(1, game.bannerLife);
      ctx.fillStyle = 'rgba(10,12,28,0.8)';
      ctx.fillRect(0, CANVAS_H / 2 - 52, CANVAS_W, 104);
      ctx.fillStyle = '#facc15';
      ctx.font = FONT(40, 800);
      ctx.textAlign = 'center';
      ctx.fillText(game.banner, CANVAS_W / 2, CANVAS_H / 2 - 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = FONT(16, 700);
      ctx.fillText(game.bannerSub || '', CANVAS_W / 2, CANVAS_H / 2 + 26);
      ctx.globalAlpha = 1;
    }
  }

  // ---- screens ----
  drawTitle(game) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(8,10,24,0.62)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#facc15';
    ctx.font = FONT(64, 800);
    ctx.fillText('OJEK RUSH', CANVAS_W / 2, 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(22, 800);
    ctx.fillText('JAKARTA • 2026', CANVAS_W / 2, 228);
    ctx.fillStyle = '#fde68a';
    ctx.font = FONT(17, 700);
    ctx.fillText('Antar penumpang. Hindari macet. Kejar tip.', CANVAS_W / 2, 268);
    // How to play.
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(16, 700);
    ctx.fillText('← → / A D  setir      ↑ gas      ↓ rem      SPASI boost', CANVAS_W / 2, 330);
    ctx.fillText('Mouse: gerakkan untuk setir, klik untuk boost', CANVAS_W / 2, 356);
    ctx.fillText('Lewati halte kuning untuk jemput • hijau untuk antar sampai', CANVAS_W / 2, 382);
    ctx.fillText('Nyaris tabrakan = bonus • Boost = skor x2 • Bensin jangan habis', CANVAS_W / 2, 408);
    // Start prompt, blinking.
    if (Math.floor(game.time * 2) % 2 === 0) {
      ctx.fillStyle = '#22c55e';
      ctx.font = FONT(26, 800);
      ctx.fillText('TEKAN SPASI / KLIK UNTUK MULAI', CANVAS_W / 2, 480);
    }
    ctx.fillStyle = '#9ca3af';
    ctx.font = FONT(13, 700);
    ctx.fillText('P jeda • R ulang instan • M suara • 6 penumpang • 16 pencapaian', CANVAS_W / 2, 530);
    if (game.best > 0) {
      ctx.fillStyle = '#facc15';
      ctx.font = FONT(16, 800);
      ctx.fillText(`SKOR TERBAIK: ${game.best}`, CANVAS_W / 2, 566);
    }
  }

  drawGameOver(game) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(8,10,24,0.78)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ef4444';
    ctx.font = FONT(52, 800);
    ctx.fillText('GAME OVER', CANVAS_W / 2, 130);
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(17, 700);
    ctx.fillText(game.crashReason || 'Kecelakaan di jalan!', CANVAS_W / 2, 164);
    // Final score, huge.
    ctx.fillStyle = '#facc15';
    ctx.font = FONT(20, 800);
    ctx.fillText('SKOR AKHIR', CANVAS_W / 2, 216);
    ctx.font = FONT(64, 800);
    ctx.fillText(String(Math.floor(game.score)), CANVAS_W / 2, 284);
    // Stats row.
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(16, 700);
    ctx.fillText(
      `Penumpang diantar: ${game.stats.deliveries}   •   Near-miss: ${game.stats.nearMiss}   •   Koin: ${game.stats.coins}   •   Shift: ${game.world.shiftIndex + 1}`,
      CANVAS_W / 2, 326,
    );
    // Feats unlocked this run.
    ctx.fillStyle = '#22c55e';
    ctx.font = FONT(16, 800);
    ctx.fillText(`PENCAPAIAN: ${game.unlockedFeats.length}/16`, CANVAS_W / 2, 366);
    ctx.fillStyle = '#e5e7eb';
    ctx.font = FONT(14, 700);
    const names = game.unlockedFeats.map((id) => FEATS.find((f) => f.id === id)?.name || id);
    const shown = names.slice(0, 8);
    ctx.fillText(shown.join('  •  ') || 'Belum ada — coba lagi!', CANVAS_W / 2, 392);
    if (names.length > 8) ctx.fillText(`+ ${names.length - 8} lagi`, CANVAS_W / 2, 414);
    // New best?
    if (game.newBest) {
      ctx.fillStyle = '#facc15';
      ctx.font = FONT(20, 800);
      ctx.fillText('★ SKOR TERBAIK BARU! ★', CANVAS_W / 2, 452);
    }
    if (Math.floor(game.time * 2) % 2 === 0) {
      ctx.fillStyle = '#22c55e';
      ctx.font = FONT(24, 800);
      ctx.fillText('TEKAN R UNTUK MAIN LAGI', CANVAS_W / 2, 520);
    }
    ctx.fillStyle = '#9ca3af';
    ctx.font = FONT(13, 700);
    ctx.fillText('OJEK RUSH • Jakarta — dibuat untuk make.fun best-arcade-game', CANVAS_W / 2, 580);
  }

  drawPaused(game) {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(8,10,24,0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = FONT(44, 800);
    ctx.fillText('JEDA', CANVAS_W / 2, CANVAS_H / 2 - 10);
    ctx.font = FONT(16, 700);
    ctx.fillText('Tekan P untuk lanjut • R untuk ulang', CANVAS_W / 2, CANVAS_H / 2 + 26);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
