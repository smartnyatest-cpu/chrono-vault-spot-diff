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
  // Outer brass museum bevel
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.85)';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  // Inner hairline filigree bevel
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(rect.x + 5, rect.y + 5, rect.w - 10, rect.h - 10);

  // Ornate corner filigree brackets + brass rivets
  const cs = 16;
  ctx.strokeStyle = trim;
  ctx.lineWidth = 2.8;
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

    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.arc(cx + sx * 8, cy + sy * 8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Styled ribbon header pill
  ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
  const tw = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(24, 19, 12, 0.92)';
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(rect.x + 8, rect.y - 23, tw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f4ead2';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + 17, rect.y - 13.5);
  ctx.restore();
}

export function drawOpticalLoupe(ctx, webglCanvas, x, y, label = '2.0× LOUPE') {
  const r = 56;
  const zoom = 1.75;
  const scaleX = webglCanvas.width / ctx.canvas.width;
  const scaleY = webglCanvas.height / ctx.canvas.height;
  const sw = (r * 2 * scaleX) / zoom;
  const sh = (r * 2 * scaleY) / zoom;
  const sx = Math.max(0, Math.min(webglCanvas.width - sw, x * scaleX - sw / 2));
  const sy = Math.max(0, Math.min(webglCanvas.height - sh, y * scaleY - sh / 2));

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(webglCanvas, sx, sy, sw, sh, x - r, y - r, r * 2, r * 2);

  // Subtle glass reflection
  const glass = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 4, x, y, r);
  glass.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  glass.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
  ctx.fillStyle = glass;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();

  // Ornate brass loupe rim + crosshair + tag
  ctx.save();
  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - 10, y);
  ctx.lineTo(x + 10, y);
  ctx.moveTo(x, y - 10);
  ctx.lineTo(x, y + 10);
  ctx.stroke();

  ctx.fillStyle = 'rgba(20, 16, 10, 0.92)';
  ctx.strokeStyle = '#d4a853';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(x - 34, y - r - 18, 68, 15, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 8.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y - r - 10);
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
  const r = 25 * (0.86 + 0.14 * pop);

  // Crisp white outer halo for instant contrast on warm roofs & foliage
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  // Bold cobalt blue double ring
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, y, r - 4, 0, Math.PI * 2);
  ctx.stroke();

  // High-contrast cobalt numbered badge with white rim
  const bx = x + 18;
  const by = y - 18;
  ctx.fillStyle = '#1d4ed8';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(bx, by, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 11px system-ui, sans-serif';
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
  ctx.font = '800 14px system-ui, -apple-system, sans-serif';
  const tw = Math.ceil(ctx.measureText(c.text).width) + 24;
  const bh = 28;
  const inRight = c.x >= RIGHT_RECT.x;
  const minX = inRight ? RIGHT_RECT.x + 12 : LEFT_RECT.x + 12;
  const maxX = inRight ? RIGHT_RECT.x + RIGHT_RECT.w - 12 - tw : LEFT_RECT.x + LEFT_RECT.w - 12 - tw;
  const bx = Math.max(minX, Math.min(maxX, c.x - tw / 2));
  const rawY = c.y - 36 - t * 18;
  const by = Math.max(RIGHT_RECT.y + 16, Math.min(RIGHT_RECT.y + RIGHT_RECT.h - bh - 12, rawY));

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = 'rgba(20, 15, 9, 0.95)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw, bh, 8);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(c.text, bx + tw / 2, by + bh / 2 + 0.5);
  ctx.restore();
}
