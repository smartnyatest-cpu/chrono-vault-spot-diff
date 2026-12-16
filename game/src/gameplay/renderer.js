/**
 * Dual-plate Canvas 2D renderer: numbered wax-ring markers, UV Spectrum Lamp,
 * 2.4x Magnifier Loupe, Burning Center Candle, Restorer Swab, Forger's Log & Slip Cards.
 */

import { FORGERS, tallyForgerEvidence } from '../core/differences.js';
import { drawPlateScene, PLATE_H, PLATE_W } from '../world/worlds.js';
import { renderCodexCanvas, renderGalleryCanvas } from './codex.js';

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

    if (state.viewMode === 'gallery') {
      renderGalleryCanvas(ctx, W, H);
      return;
    }
    if (state.viewMode === 'codex') {
      renderCodexCanvas(ctx, W, H);
      return;
    }

    const bg = ctx.createRadialGradient(W / 2, H * 0.4, 80, W / 2, H * 0.5, W * 0.75);
    bg.addColorStop(0, '#221c14');
    bg.addColorStop(1, '#100d09');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (!state.scene) return;

    drawPlateScene(this.leftBuf.getContext('2d'), state.scene, false, nowSec);
    drawPlateScene(this.rightBuf.getContext('2d'), state.scene, true, nowSec);

    this.drawFramedPlate(ctx, LEFT_RECT, this.leftBuf, 'THE ORIGINAL · ARCHIVE', state.scene.act.trim);
    this.drawFramedPlate(ctx, RIGHT_RECT, this.rightBuf, 'THE FORGERY · INSPECT', state.scene.act.trim);

    this.drawCenterCandle(ctx, W / 2, LEFT_RECT.y, state, nowSec);

    if (state.swabY > 0 && state.phase === 'play') {
      this.drawRestorerSwab(ctx, RIGHT_RECT, state.swabY);
    }

    // UV Spectrum Lamp reveal circle across both plates
    if (state.uvTarget && !state.uvTarget.found) {
      this.drawUvReveal(ctx, LEFT_RECT.x + state.uvTarget.x, LEFT_RECT.y + state.uvTarget.y, nowSec);
      this.drawUvReveal(ctx, RIGHT_RECT.x + state.uvTarget.x, RIGHT_RECT.y + state.uvTarget.y, nowSec);
    }

    // Numbered markers on BOTH plates
    for (const diff of state.scene.differences) {
      if (diff.found) {
        this.drawFoundMarker(ctx, LEFT_RECT.x + diff.x, LEFT_RECT.y + diff.y, diff.num, nowSec - diff.foundAt);
        this.drawFoundMarker(ctx, RIGHT_RECT.x + diff.x, RIGHT_RECT.y + diff.y, diff.num, nowSec - diff.foundAt);
      } else if (diff.cleaned) {
        this.drawCleanedMarker(ctx, RIGHT_RECT.x + diff.x, RIGHT_RECT.y + diff.y);
      }
    }

    if (state.hintTarget && !state.hintTarget.found) {
      const pulse = 0.5 + 0.5 * Math.sin(nowSec * 5.5);
      this.drawHintReticle(ctx, LEFT_RECT.x + state.hintTarget.x, LEFT_RECT.y + state.hintTarget.y, pulse, nowSec);
      this.drawHintReticle(ctx, RIGHT_RECT.x + state.hintTarget.x, RIGHT_RECT.y + state.hintTarget.y, pulse, nowSec);
    }

    for (const m of state.misses) this.drawMissRipple(ctx, m.x, m.y, m.age);
    for (const p of state.particles || []) {
      const a = 1 - p.age / p.life;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.8 * a + 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const c of state.callouts) this.drawCallout(ctx, c);

    if ((state.loupeActive || state.xrayActive) && state.pointer.insidePlate) {
      this.drawLoupe(ctx, state);
    }

    this.drawDossierStrip(ctx, state);

    if (state.phase === 'solved' || state.phase === 'timeout') {
      this.drawEndOverlay(ctx, state);
    }
  }

  drawFramedPlate(ctx, rect, buf, label, trimColor) {
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#0e0b08';
    ctx.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
    ctx.restore();

    ctx.drawImage(buf, rect.x, rect.y);

    ctx.strokeStyle = 'rgba(212, 168, 83, 0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);

    const cs = 14;
    ctx.strokeStyle = trimColor;
    ctx.lineWidth = 2.5;
    for (const [cx, cy, sx, sy] of [
      [rect.x, rect.y, 1, 1],
      [rect.x + rect.w, rect.y, -1, 1],
      [rect.x, rect.y + rect.h, 1, -1],
      [rect.x + rect.w, rect.y + rect.h, -1, -1],
    ]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * cs);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * cs, cy);
      ctx.stroke();
    }

    ctx.font = '600 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(244, 234, 210, 0.78)';
    ctx.textAlign = 'left';
    ctx.fillText(label, rect.x + 2, rect.y - 11);
  }

  drawCenterCandle(ctx, cx, topY, state, nowSec) {
    ctx.save();
    const ratio = Math.max(0.08, Math.min(1, state.timeLeft / state.scene.timeLimit));
    const candleH = 380 * ratio;
    const baseY = topY + PLATE_H - 22;
    const flameY = baseY - candleH;

    ctx.fillStyle = '#b6893a';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 4, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - 10, baseY - 4, 20, 8);

    const wGrad = ctx.createLinearGradient(cx - 7, 0, cx + 7, 0);
    wGrad.addColorStop(0, '#c9b796');
    wGrad.addColorStop(0.5, '#f6ebd4');
    wGrad.addColorStop(1, '#9e8c6c');
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.roundRect(cx - 7, flameY, 14, candleH, 3);
    ctx.fill();

    ctx.strokeStyle = '#1f160c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, flameY);
    ctx.lineTo(cx, flameY - 7);
    ctx.stroke();

    const flicker = Math.sin(nowSec * 14) * 1.4;
    const glow = ctx.createRadialGradient(cx, flameY - 12, 2, cx, flameY - 12, 28);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, flameY - 12, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.ellipse(cx + flicker * 0.4, flameY - 13, 5, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.ellipse(cx + flicker * 0.3, flameY - 11, 2.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b1610';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, topY + 24, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f4ead2';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.scene.act.roman, cx, topY + 25);
    ctx.restore();
  }

  drawRestorerSwab(ctx, rect, swabY) {
    ctx.save();
    const y = rect.y + Math.min(rect.h, swabY);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
    ctx.fillRect(rect.x, rect.y, rect.w, y - rect.y);

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(rect.x, y - 1.5, rect.w, 3);

    ctx.fillStyle = 'rgba(24, 19, 12, 0.94)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(rect.x + rect.w - 208, y - 12, 198, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RESTORER SWAB · SLIPS WIPED', rect.x + rect.w - 109, y - 1);
    ctx.restore();
  }

  drawUvReveal(ctx, x, y, nowSec) {
    ctx.save();
    const r = 68 + Math.sin(nowSec * 3) * 3;
    ctx.fillStyle = 'rgba(168, 85, 247, 0.14)';
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawFoundMarker(ctx, x, y, num, age) {
    ctx.save();
    const pop = Math.min(1, age * 5);
    const r = 27 * (0.86 + 0.14 * pop);

    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    const bx = x + 19;
    const by = y - 19;
    ctx.fillStyle = '#fbbf24';
    ctx.strokeStyle = '#1f160c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#18120a';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), bx, by + 0.5);
    ctx.restore();
  }

  drawCleanedMarker(ctx, x, y) {
    ctx.save();
    ctx.strokeStyle = 'rgba(225, 29, 72, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(x + 17, y - 17, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('✕', x + 17, y - 16.5);
    ctx.restore();
  }

  drawHintReticle(ctx, x, y, pulse, nowSec) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(nowSec * 1.1);
    const r = 34 + pulse * 5;
    ctx.strokeStyle = '#34d399';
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
    const tw = ctx.measureText(c.text).width + 18;
    const bx = Math.max(20, Math.min(1260 - tw, c.x - tw / 2));
    const by = c.y - 36 - t * 18;
    ctx.fillStyle = 'rgba(20, 16, 10, 0.94)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(bx, by, tw, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.text, bx + tw / 2, by + 12.5);
    ctx.restore();
  }

  drawLoupe(ctx, state) {
    const { x, y, plate, localX, localY } = state.pointer;
    const buf = plate === 'left' ? this.leftBuf : this.rightBuf;
    const radius = 64;
    const zoom = 2.4;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#0d0a07';
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    const srcSize = (radius * 2) / zoom;
    ctx.drawImage(buf, localX - srcSize / 2, localY - srcSize / 2, srcSize, srcSize, x - radius, y - radius, radius * 2, radius * 2);
    if (state.xrayActive) {
      ctx.fillStyle = 'rgba(6, 182, 212, 0.18)';
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.lineWidth = 1;
      for (let gx = x - radius; gx <= x + radius; gx += 16) {
        ctx.beginPath();
        ctx.moveTo(gx, y - radius);
        ctx.lineTo(gx, y + radius);
        ctx.stroke();
      }
      for (let gy = y - radius; gy <= y + radius; gy += 16) {
        ctx.beginPath();
        ctx.moveTo(x - radius, gy);
        ctx.lineTo(x + radius, gy);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 10, y);
    ctx.lineTo(x + 10, y);
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x, y + 10);
    ctx.stroke();
    ctx.restore();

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

  drawDossierStrip(ctx, state) {
    const y = 550;
    const h = 114;
    ctx.save();
    ctx.fillStyle = 'rgba(20, 17, 12, 0.94)';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(46, y, 1188, h, 10);
    ctx.fill();
    ctx.stroke();

    // Top row inside strip: Forger's Log
    const foundLogs = state.scene.differences
      .filter((d) => d.found)
      .slice(-3)
      .map((d) => `(${d.num}) ${d.logText}`)
      .join('   ·   ');
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = '#d4a853';
    ctx.textAlign = 'left';
    ctx.fillText("FORGER'S LOG", 66, y + 22);
    ctx.font = 'italic 12px Georgia, serif';
    ctx.fillStyle = foundLogs ? '#f4ead2' : '#a69982';
    ctx.fillText(foundLogs || 'Inspect both paintings · UV Lamp (U) reveals hidden varnish slips', 168, y + 22);

    // Bottom left: Numbered Slip Cards
    const diffs = state.scene.differences;
    const cardW = 54;
    const gap = 8;
    diffs.forEach((d, idx) => {
      const cx = 66 + idx * (cardW + gap);
      const cy = y + 36;
      ctx.fillStyle = d.found ? 'rgba(251, 191, 36, 0.16)' : d.cleaned ? 'rgba(225, 29, 72, 0.14)' : 'rgba(255, 255, 255, 0.03)';
      ctx.strokeStyle = d.found ? '#fbbf24' : d.cleaned ? '#e11d48' : 'rgba(212, 168, 83, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cardW, 64, 7);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillStyle = d.found ? '#fde68a' : d.cleaned ? '#fda4af' : '#7a6030';
      ctx.fillText(d.cleaned ? '✕' : d.found ? String(d.num) : '?', cx + cardW / 2, cy + 28);

      ctx.font = '700 9px system-ui, sans-serif';
      ctx.fillStyle = d.found ? '#fbbf24' : d.cleaned ? '#fb7185' : '#857761';
      ctx.fillText(d.cleaned ? 'WIPED' : d.found ? d.category.toUpperCase() : 'SLIP', cx + cardW / 2, cy + 50);
    });

    // Bottom right: Saboteur Deduction Summary
    const { counts, suspect } = tallyForgerEvidence(diffs);
    const sus = suspect ? FORGERS[suspect] : null;
    const dx = 820;
    ctx.textAlign = 'left';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.fillStyle = '#d4a853';
    ctx.fillText('SABOTEUR DEDUCTION', dx, y + 48);
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillStyle = sus ? sus.accent : '#f4ead2';
    ctx.fillText(sus ? `${sus.name} (${counts[suspect]} slips)` : 'Gather slips to unmask forger', dx, y + 68);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = '#a69982';
    ctx.fillText(sus ? sus.specialty : '120 paintings · 16 forgery kinds · 4 Master Forgers', dx, y + 88);
    ctx.restore();
  }

  drawEndOverlay(ctx, state) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 6, 0.78)';
    ctx.fillRect(0, 0, 1280, 680);
    const cw = 520;
    const ch = 280;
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
    ctx.fillText(won ? 'PAINTING VERIFIED · FORGER UNMASKED' : 'CANDLE BURNED OUT · CASE SEALED', 640, cy + 42);

    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillStyle = '#f4ead2';
    ctx.fillText(state.scene.title, 640, cy + 78);

    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = forger.accent;
    ctx.fillText(`Master Forger: ${forger.name}`, 640, cy + 114);

    ctx.fillStyle = '#d6cbb5';
    ctx.font = '14px system-ui, sans-serif';
    const foundCount = state.scene.differences.filter((d) => d.found).length;
    ctx.fillText(`Slips Found: ${foundCount}/${state.scene.differences.length}  ·  Score: ${state.score.toLocaleString()}`, 640, cy + 148);

    ctx.fillStyle = '#d4a853';
    ctx.beginPath();
    ctx.roundRect(640 - 115, cy + 190, 230, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#18120a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(won ? 'Next Painting (Space)' : 'Retry Painting (Space)', 640, cy + 217);
    ctx.restore();
  }
}
