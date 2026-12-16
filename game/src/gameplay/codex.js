/**
 * Live-rendered Gallery (120 painting thumbnails) and Forger's Codex (before/after crops).
 */

import { WORLDS } from '../core/differences.js';
import { drawPlateScene, generateCase, PLATE_H, PLATE_W } from '../world/worlds.js';

export function renderGalleryCanvas(ctx, W, H) {
  ctx.fillStyle = '#120f0b';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText('THE ARCHIVE GALLERY', 36, 40);

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText('120 PAINTINGS · 10 WORLDS · 1,104 DIFFERENCES · 16 FORGERY KINDS', 330, 38);

  const off = document.createElement('canvas');
  off.width = PLATE_W;
  off.height = PLATE_H;
  const octx = off.getContext('2d');

  const cols = 10;
  const rows = 6;
  const startX = 36;
  const startY = 64;
  const cellW = 116;
  const cellH = 96;

  for (let w = 0; w < cols; w++) {
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = WORLDS[w].trim;
    ctx.textAlign = 'center';
    ctx.fillText(WORLDS[w].title.split(' ')[0], startX + w * cellW + 52, startY - 6);

    for (let c = 0; c < rows; c++) {
      const scene = generateCase(w, c);
      drawPlateScene(octx, scene, false, 1.2);
      const tx = startX + w * cellW;
      const ty = startY + c * cellH;
      ctx.drawImage(off, tx, ty, 104, 82);
      ctx.strokeStyle = 'rgba(212, 168, 83, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tx, ty, 104, 82);
    }
  }
}

export function renderCodexCanvas(ctx, W, H) {
  ctx.fillStyle = '#120f0b';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'left';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#fbbf24';
  ctx.fillText("THE FORGER'S CODEX", 36, 40);

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = '#a69982';
  ctx.fillText('Live before/after crops cut from real paintings across 16 forgery kinds', 320, 38);

  const leftOff = document.createElement('canvas');
  leftOff.width = PLATE_W;
  leftOff.height = PLATE_H;
  const rightOff = document.createElement('canvas');
  rightOff.width = PLATE_W;
  rightOff.height = PLATE_H;

  const sceneA = generateCase(0, 0);
  const sceneB = generateCase(1, 2);
  drawPlateScene(leftOff.getContext('2d'), sceneA, false, 1.2);
  drawPlateScene(rightOff.getContext('2d'), sceneA, true, 1.2);

  const lB = document.createElement('canvas');
  lB.width = PLATE_W;
  lB.height = PLATE_H;
  const rB = document.createElement('canvas');
  rB.width = PLATE_W;
  rB.height = PLATE_H;
  drawPlateScene(lB.getContext('2d'), sceneB, false, 1.2);
  drawPlateScene(rB.getContext('2d'), sceneB, true, 1.2);

  const items = [
    ...sceneA.differences.map((d) => ({ d, l: leftOff, r: rightOff })),
    ...sceneB.differences.map((d) => ({ d, l: lB, r: rB })),
  ].slice(0, 12);

  const cols = 4;
  const cardW = 290;
  const cardH = 186;

  items.forEach(({ d, l, r }, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = 36 + col * (cardW + 16);
    const y = 64 + row * (cardH + 14);

    ctx.fillStyle = 'rgba(28, 23, 17, 0.95)';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(x, y, cardW, cardH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#fbbf24';
    ctx.textAlign = 'left';
    ctx.fillText(`${idx + 1} · ${d.category.toUpperCase()}`, x + 12, y + 20);

    const crop = 96;
    const sx = Math.max(0, Math.min(PLATE_W - crop, d.x - crop / 2));
    const sy = Math.max(0, Math.min(PLATE_H - crop, d.y - crop / 2));
    ctx.drawImage(l, sx, sy, crop, crop, x + 12, y + 30, 126, 118);
    ctx.drawImage(r, sx, sy, crop, crop, x + 152, y + 30, 126, 118);
    ctx.strokeStyle = '#d4a853';
    ctx.strokeRect(x + 12, y + 30, 126, 118);
    ctx.strokeRect(x + 152, y + 30, 126, 118);

    ctx.font = 'italic 11px Georgia, serif';
    ctx.fillStyle = '#f4ead2';
    ctx.fillText(d.logText, x + 12, y + 170);
  });
}
