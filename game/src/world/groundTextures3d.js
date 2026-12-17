/**
 * Procedural 512x512 miniature village ground canvas renderer:
 * stippled meadow/sand/snow + mortar-outlined individual cobblestone plazas & footpaths.
 */

export function drawVillageGround(ctx, baseHex) {
  const cx = 256;
  const cy = 256;

  // Base meadow/sand/snow tone
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic lawn tonal patches + dense stipple grass tufts (zero smooth plastic look)
  for (let i = 0; i < 64; i++) {
    const px = ((i * 137 + 29) % 480) + 16;
    const py = ((i * 89 + 41) % 480) + 16;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 230, 0.08)' : 'rgba(18, 36, 14, 0.10)';
    ctx.beginPath();
    ctx.ellipse(px, py, 18 + (i % 14), 11 + (i % 9), (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 950; i++) {
    const gx = (i * 197 + 31) % 512;
    const gy = (i * 113 + 17) % 512;
    ctx.fillStyle = i % 3 === 0
      ? 'rgba(255, 252, 220, 0.16)'
      : i % 3 === 1
        ? 'rgba(20, 40, 14, 0.16)'
        : 'rgba(120, 140, 60, 0.12)';
    ctx.fillRect(gx, gy, (i % 2) + 2, (i % 3) + 2);
  }

  // Mortar backing for radiating stone paths & outer ring walkway
  const stoneTones = ['#d8cbb4', '#cabaa0', '#dfd4c0', '#bcae94'];
  const drawRoadStones = (x0, y0, x1, y1, width, step) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    ctx.strokeStyle = '#6f614d';
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    const cols = width > 28 ? 3 : 2;
    let idx = 0;
    for (let d = 12; d < len - 6; d += step) {
      for (let c = 0; c < cols; c++) {
        const lat = (c - (cols - 1) / 2) * (width / (cols + 0.3)) + ((idx % 2) - 0.5) * 2;
        const sx = x0 + ux * d + nx * lat;
        const sy = y0 + uy * d + ny * lat;
        ctx.fillStyle = stoneTones[(idx + c) % stoneTones.length];
        ctx.strokeStyle = '#5c4e3c';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(sx, sy, (width / cols) * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      idx++;
    }
  };

  // Outer cobblestone walkway ring
  ctx.strokeStyle = '#6f614d';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(cx, cy, 185, 0, Math.PI * 2);
  ctx.stroke();
  const ringCount = 68;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2;
    for (const ro of [-5.5, 5.5]) {
      const rx = cx + Math.cos(a) * (185 + ro);
      const ry = cy + Math.sin(a) * (185 + ro);
      ctx.fillStyle = stoneTones[(i + (ro > 0 ? 1 : 0)) % stoneTones.length];
      ctx.strokeStyle = '#5c4e3c';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(rx, ry, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Radiating cobblestone avenues
  for (const ang of [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI, Math.PI * 1.25, Math.PI * 1.5]) {
    const wide = Math.abs(Math.sin(ang * 2)) < 0.1;
    drawRoadStones(
      cx + Math.cos(ang) * 90,
      cy + Math.sin(ang) * 90,
      cx + Math.cos(ang) * 234,
      cy + Math.sin(ang) * 234,
      wide ? 34 : 24,
      12,
    );
  }

  // Central cobblestone plaza base mortar & dressed curb stones
  ctx.fillStyle = '#736450';
  ctx.beginPath();
  ctx.arc(cx, cy, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#564938';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Concentric mosaic cobble paving blocks in center plaza
  for (let r = 16; r <= 92; r += 13) {
    const n = Math.max(8, Math.floor((r * Math.PI * 2) / 13));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (r % 26 === 0 ? 0.14 : 0);
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a);
      ctx.fillStyle = stoneTones[(i + Math.floor(r / 13)) % stoneTones.length];
      ctx.strokeStyle = '#564938';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-5, -5.5, 10, 11, 2.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }
}
