/**
 * Dual-plate Canvas 2D renderer: gilded frames, wax-ring markers,
 * 2.5x magnifier loupe, burning fuse timer, and Saboteur deduction strip.
 */

import { FORGERS, tallyForgerEvidence } from './differences.js';
import { drawPlateScene, PLATE_H, PLATE_W } from './scenes.js';

export const LEFT_RECT = { x: 46, y: 42, w: PLATE_W, h: PLATE_H };
export const RIGHT_RECT = { x: 674, y: 42, w: PLATE_W, h: PLATE_H };

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.leftBuf = document.createElement('canvas');
    this.leftBuf.width = PLATE_W;
    this.leftBuf.height = PLATE_H;
    this.rightBuf = document.createElement('canvas');
    this.rightBuf.width = PLATE_W;
    this.rightBuf.height = PLATE_H;
  }

  render(state, nowSec) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    ctx.clearRect(0, 0, W, H);

    // Subtle museum baize background
    const bg = ctx.createRadialGradient(W / 2, H * 0.4, 80, W / 2, H * 0.5, W * 0.75);
    bg.addColorStop(0, '#221c14');
    bg.addColorStop(1, '#100d09');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (!state.scene) return;

    // Render both plates to offscreen buffers (enables razor-sharp loupe magnification)
    const lctx = this.leftBuf.getContext('2d');
    const rctx = this.rightBuf.getContext('2d');
    drawPlateScene(lctx, state.scene, false, nowSec);
    drawPlateScene(rctx, state.scene, true, nowSec);

    this.drawFramedPlate(ctx, LEFT_RECT, this.leftBuf, 'ORIGINAL PLATE · ARCHIVE', state.scene.act.palette.trim);
    this.drawFramedPlate(ctx, RIGHT_RECT, this.rightBuf, 'SUSPECT PLATE · INSPECT', state.scene.act.palette.trim);

    // Center divider seal
    this.drawCenterSeal(ctx, W / 2, LEFT_RECT.y + PLATE_H / 2, state.scene);

    // Markers on BOTH plates
    for (const diff of state.scene.differences) {
      if (diff.found) {
        this.drawFoundMarker(ctx, LEFT_RECT.x + diff.x, LEFT_RECT.y + diff.y, nowSec - diff.foundAt);
        this.drawFoundMarker(ctx, RIGHT_RECT.x + diff.x, RIGHT_RECT.y + diff.y, nowSec - diff.foundAt);
      }
    }

    // Active Hint reticle
    if (state.hintTarget && !state.hintTarget.found) {
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 5.5);
      this.drawHintReticle(ctx, LEFT_RECT.x + state.hintTarget.x, LEFT_RECT.y + state.hintTarget.y, pulse, nowSec);
      this.drawHintReticle(ctx, RIGHT_RECT.x + state.hintTarget.x, RIGHT_RECT.y + state.hintTarget.y, pulse, nowSec);
    }

    // Miss ripples
    for (const m of state.misses) {
      this.drawMissRipple(ctx, m.x, m.y, m.age);
    }

    // Floating callouts
    for (const c of state.callouts) {
      this.drawCallout(ctx, c);
    }

    // 2.5x Magnifier Loupe
    if (state.loupeActive && state.pointer.insidePlate) {
      this.drawLoupe(ctx, state);
    }

    // Bottom Diegetic Dossier Strip (Burning Fuse + Saboteur Deduction)
    this.drawDossierStrip(ctx, state, nowSec);

    // Solved / Timeout overlay
    if (state.phase === 'solved' || state.phase === 'timeout') {
      this.drawEndOverlay(ctx, state);
    }
  }

  drawFramedPlate(ctx, rect, buf, label, trimColor) {
    ctx.save();
    // Outer drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#0e0b08';
    ctx.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
    ctx.restore();

    // Draw plate image
    ctx.drawImage(buf, rect.x, rect.y);

    // Gilded inner & outer border
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    ctx.strokeStyle = 'rgba(255, 240, 200, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10);

    // Brass corner brackets
    const cs = 14;
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2.5;
    const corners = [
      [rect.x, rect.y, 1, 1],
      [rect.x + rect.w, rect.y, -1, 1],
      [rect.x, rect.y + rect.h, 1, -1],
      [rect.x + rect.w, rect.y + rect.h, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * cs);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * cs, cy);
      ctx.stroke();
    }

    // Plate caption above frame
    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(244, 234, 210, 0.72)';
    ctx.textAlign = 'left';
    ctx.fillText(label, rect.x + 2, rect.y - 11);
  }

  drawCenterSeal(ctx, cx, cy, scene) {
    ctx.save();
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, LEFT_RECT.y + 18);
    ctx.lineTo(cx, LEFT_RECT.y + PLATE_H - 18);
    ctx.stroke();

    ctx.fillStyle = '#1b1610';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f4ead2';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.act.roman, cx, cy + 1);
    ctx.restore();
  }

  drawFoundMarker(ctx, x, y, age) {
    ctx.save();
    const pop = Math.min(1, age * 5);
    const r = 29 * (0.85 + 0.15 * pop);

    // Glow
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp ring
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Wax check badge at top-right of ring
    const bx = x + 21;
    const by = y - 21;
    ctx.fillStyle = '#10b981';
    ctx.strokeStyle = '#064e3b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#ecfdf5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 3.5, by);
    ctx.lineTo(bx - 1, by + 2.8);
    ctx.lineTo(bx + 4, by - 3);
    ctx.stroke();
    ctx.restore();
  }

  drawHintReticle(ctx, x, y, pulse, nowSec) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(nowSec * 1.1);
    const r = 34 + pulse * 5;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawMissRipple(ctx, x, y, age) {
    const t = age / 0.65;
    if (t >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 10 + t * 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#fda4af';
    ctx.textAlign = 'center';
    ctx.fillText('−3s', x, y - 14 - t * 14);
    ctx.restore();
  }

  drawCallout(ctx, c) {
    const t = c.age / 1.4;
    if (t >= 1) return;
    ctx.save();
    ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
    ctx.font = '700 12px system-ui, sans-serif';
    const text = c.text;
    const tw = ctx.measureText(text).width + 18;
    const bx = Math.max(20, Math.min(1260 - tw, c.x - tw / 2));
    const by = c.y - 36 - t * 18;

    ctx.fillStyle = 'rgba(16, 28, 22, 0.92)';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ecfdf5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + tw / 2, by + 12.5);
    ctx.restore();
  }

  drawLoupe(ctx, state) {
    const { x, y, plate, localX, localY } = state.pointer;
    const buf = plate === 'left' ? this.leftBuf : this.rightBuf;
    const radius = 64;
    const zoom = 2.35;

    ctx.save();
    // Clip circular lens
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#0d0a07';
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    const srcSize = (radius * 2) / zoom;
    ctx.drawImage(
      buf,
      localX - srcSize / 2,
      localY - srcSize / 2,
      srcSize,
      srcSize,
      x - radius,
      y - radius,
      radius * 2,
      radius * 2,
    );

    // Subtle glass glare & crosshair
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + 10, y);
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x, y + 10);
    ctx.stroke();
    ctx.restore();

    // Brass lens rim
    ctx.save();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1b1610';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 24, y + radius - 10, 48, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('2.4×', x, y + radius - 1);
    ctx.restore();
  }

  drawDossierStrip(ctx, state, nowSec) {
    const y = 550;
    const h = 114;
    ctx.save();

    // Strip card
    ctx.fillStyle = 'rgba(24, 20, 14, 0.92)';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(46, y, 1188, h, 10);
    ctx.fill();
    ctx.stroke();

    // Left: Burning Fuse Timer
    const fuseX = 70;
    const fuseY = y + 54;
    const fuseW = 360;
    const ratio = Math.max(0, Math.min(1, state.timeLeft / state.scene.timeLimit));
    const urgent = state.timeLeft <= 25;

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = urgent ? '#fda4af' : '#d4a853';
    ctx.textAlign = 'left';
    ctx.fillText('FUSE PRESSURE · TIME REMAINING', fuseX, y + 26);

    const mins = Math.floor(state.timeLeft / 60);
    const secs = Math.floor(state.timeLeft % 60);
    const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    ctx.font = 'bold 20px ui-monospace, monospace';
    ctx.fillStyle = urgent ? '#fb7185' : '#f4ead2';
    ctx.textAlign = 'right';
    ctx.fillText(timeStr, fuseX + fuseW, y + 28);

    // Fuse track
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.roundRect(fuseX, fuseY, fuseW, 12, 6);
    ctx.fill();

    const fGrad = ctx.createLinearGradient(fuseX, 0, fuseX + fuseW, 0);
    fGrad.addColorStop(0, urgent ? '#e11d48' : '#b45309');
    fGrad.addColorStop(1, urgent ? '#fb7185' : '#fbbf24');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.roundRect(fuseX, fuseY, Math.max(8, fuseW * ratio), 12, 6);
    ctx.fill();

    // Glowing ember tip
    const emberX = fuseX + fuseW * ratio;
    const emberR = 7 + Math.sin(nowSec * 12) * 1.8;
    ctx.fillStyle = urgent ? '#ffe4e6' : '#fef3c7';
    ctx.beginPath();
    ctx.arc(emberX, fuseY + 6, emberR * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = '#a69982';
    ctx.textAlign = 'left';
    ctx.fillText('Click differences on either plate · Wrong clicks cost 3s', fuseX, y + 92);

    // Right: Saboteur Deduction Meter
    const dedX = 468;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#d4a853';
    ctx.fillText('SABOTEUR SIGNATURE · DEDUCTION EVIDENCE', dedX, y + 26);

    const { counts, suspect } = tallyForgerEvidence(state.scene.differences);
    const totalFound = Math.max(1, state.scene.differences.filter((d) => d.found).length);
    const keys = ['phantom', 'tinker', 'mimic'];

    keys.forEach((key, idx) => {
      const f = FORGERS[key];
      const cx = dedX + idx * 252;
      const cy = y + 40;
      const cw = 238;
      const ch = 58;
      const isTop = suspect === key;

      ctx.fillStyle = isTop ? 'rgba(212, 168, 83, 0.14)' : 'rgba(255, 255, 255, 0.03)';
      ctx.strokeStyle = isTop ? f.accent : 'rgba(212, 168, 83, 0.22)';
      ctx.lineWidth = isTop ? 1.8 : 1;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 7);
      ctx.fill();
      ctx.stroke();

      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillStyle = '#f4ead2';
      ctx.textAlign = 'left';
      ctx.fillText(f.name, cx + 10, cy + 19);

      ctx.font = '11px system-ui, sans-serif';
      ctx.fillStyle = '#a69982';
      ctx.fillText(f.specialty, cx + 10, cy + 35);

      // Evidence bar
      const pct = counts[key] / totalFound;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(cx + 10, cy + 44, cw - 48, 6);
      ctx.fillStyle = f.accent;
      ctx.fillRect(cx + 10, cy + 44, (cw - 48) * pct, 6);

      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillStyle = f.accent;
      ctx.textAlign = 'right';
      ctx.fillText(`${counts[key]}`, cx + cw - 10, cy + 49);
    });

    ctx.restore();
  }

  drawEndOverlay(ctx, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 6, 0.76)';
    ctx.fillRect(0, 0, 1280, 680);

    const cw = 520;
    const ch = 290;
    const cx = (1280 - cw) / 2;
    const cy = (680 - ch) / 2 - 20;

    ctx.fillStyle = '#1c1711';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 14);
    ctx.fill();
    ctx.stroke();

    const won = state.phase === 'solved';
    const forger = FORGERS[state.scene.primaryForger];

    ctx.textAlign = 'center';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = won ? '#34d399' : '#fb7185';
    ctx.fillText(won ? 'CASE VERIFIED · SABOTEUR UNMASKED' : 'FUSE EXPIRED · PLATE SEALED', 640, cy + 42);

    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillStyle = '#f4ead2';
    ctx.fillText(state.scene.title, 640, cy + 78);

    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = forger.accent;
    ctx.fillText(`Primary Forger: ${forger.name}`, 640, cy + 114);

    ctx.fillStyle = '#d6cbb5';
    ctx.font = '14px system-ui, sans-serif';
    const foundCount = state.scene.differences.filter((d) => d.found).length;
    ctx.fillText(
      `Differences: ${foundCount}/${state.scene.differences.length}  ·  Score: ${state.score.toLocaleString()}`,
      640,
      cy + 150,
    );

    // Primary action button visual
    ctx.fillStyle = '#d4a853';
    ctx.beginPath();
    ctx.roundRect(640 - 115, cy + 198, 230, 44, 8);
    ctx.fill();

    ctx.fillStyle = '#18120a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(won ? 'Next Case (Space)' : 'Retry Case (Space)', 640, cy + 225);
    ctx.restore();
  }
}
