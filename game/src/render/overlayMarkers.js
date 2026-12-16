/**
 * 2D canvas overlay markers: twin cursor, UV lens, numbered find rings, hint reticle, and callouts.
 */

import { LEFT_RECT, RIGHT_RECT } from './stageConfig.js';

export function drawTwinCursor(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 16, y);
  ctx.lineTo(x - 6, y);
  ctx.moveTo(x + 6, y);
  ctx.lineTo(x + 16, y);
  ctx.moveTo(x, y - 16);
  ctx.lineTo(x, y - 6);
  ctx.moveTo(x, y + 6);
  ctx.lineTo(x, y + 16);
  ctx.stroke();
  ctx.restore();
}

export function drawFrame(ctx, rect, label, trim) {
  ctx.save();
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.78)';
  ctx.lineWidth = 2;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  const cs = 14;
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.6;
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
  ctx.fillStyle = 'rgba(244, 234, 210, 0.85)';
  ctx.textAlign = 'left';
  ctx.fillText(label, rect.x + 2, rect.y - 11);
  ctx.restore();
}

export function drawUvReveal(ctx, x, y, nowSec) {
  ctx.save();
  const r = 48 + Math.sin(nowSec * 3) * 3;
  ctx.fillStyle = 'rgba(168, 85, 247, 0.16)';
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.92)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawFoundMarker(ctx, x, y, num, age) {
  ctx.save();
  const pop = Math.min(1, Math.max(0, age) * 5);
  const r = 24 * (0.86 + 0.14 * pop);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  const bx = x + 17;
  const by = y - 17;
  ctx.fillStyle = '#fbbf24';
  ctx.strokeStyle = '#1f160c';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#18120a';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(num), bx, by + 0.5);
  ctx.restore();
}

export function drawCleanedMarker(ctx, x, y) {
  ctx.save();
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.arc(x + 15, y - 15, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('✕', x + 15, y - 14.5);
  ctx.restore();
}

export function drawHintReticle(ctx, x, y, pulse, nowSec, stage = 3) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(nowSec * 1.1);
  const baseRadius = stage === 1 ? 68 : stage === 2 ? 46 : 28;
  ctx.strokeStyle = stage === 1 ? '#38bdf8' : stage === 2 ? '#fbbf24' : '#34d399';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.arc(0, 0, baseRadius + pulse * 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawMissRipple(ctx, x, y, age) {
  const t = age / 0.65;
  if (t >= 1) return;
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, 10 + t * 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#fda4af';
  ctx.textAlign = 'center';
  ctx.fillText('−3s', x, y - 14 - t * 14);
  ctx.restore();
}

export function drawCallout(ctx, c) {
  const t = c.age / 1.4;
  if (t >= 1) return;
  ctx.save();
  ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
  ctx.font = '700 12px system-ui, sans-serif';
  const tw = ctx.measureText(c.text).width + 18;
  const minX = c.x >= RIGHT_RECT.x ? RIGHT_RECT.x + 10 : 20;
  const maxX = c.x <= LEFT_RECT.x + LEFT_RECT.w ? LEFT_RECT.x + LEFT_RECT.w - 10 - tw : 1260 - tw;
  const bx = Math.max(minX, Math.min(maxX, c.x - tw / 2));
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
