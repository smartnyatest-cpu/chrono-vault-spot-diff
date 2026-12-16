/**
 * Dense storybook vector primitives: overlapping townhouses, rooftop water tank,
 * observatory dome, astronomer with telescope, rooftop planter, pigeons, cat,
 * shooting comet, constellations, lighthouse, and rigged sailboats.
 */

export function drawSkyWithStarsAndComet(ctx, w, h, skyTop, skyMid, skyBot, stars, hasComet, hasConstellation) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.6, skyMid);
  sky.addColorStop(1, skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.fillStyle = 'rgba(255, 245, 220, 0.05)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.28, w * 0.7, 38, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#fef3c7';
  for (const s of stars) {
    ctx.globalAlpha = s.a;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (hasConstellation) {
    for (const pts of [
      [[235, 38], [254, 26], [274, 40], [258, 56], [235, 38]],
      [[380, 74], [398, 66], [416, 72], [434, 62]],
    ]) {
      ctx.save();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      for (const [px, py] of pts) {
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  if (hasComet) {
    ctx.save();
    const grad = ctx.createLinearGradient(296, 86, 376, 52);
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.94)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(296, 86);
    ctx.lineTo(376, 52);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(296, 86, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawMoon(ctx, x, y, fullPhase, bgColor) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 8, x, y, 36);
  glow.addColorStop(0, 'rgba(254, 243, 199, 0.35)');
  glow.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 36, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(x, y, 19, 0, Math.PI * 2);
  ctx.fill();
  if (!fullPhase) {
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(x + 8.5, y - 3.5, 16.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFluffyCloud(ctx, x, y, tint = 'rgba(248, 250, 252, 0.82)') {
  ctx.save();
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(x - 16, y + 4, 11, 0, Math.PI * 2);
  ctx.arc(x - 1, y - 3, 14, 0, Math.PI * 2);
  ctx.arc(x + 15, y + 3, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWaterTank(ctx, x, y, hoops) {
  ctx.save();
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.6;
  // Legs
  ctx.beginPath();
  ctx.moveTo(x - 12, y + 16);
  ctx.lineTo(x - 15, y + 28);
  ctx.moveTo(x + 12, y + 16);
  ctx.lineTo(x + 15, y + 28);
  ctx.stroke();
  // Barrel
  ctx.fillStyle = '#9a6b3b';
  ctx.fillRect(x - 15, y - 10, 30, 26);
  ctx.strokeRect(x - 15, y - 10, 30, 26);
  // Roof
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(x - 17, y - 10);
  ctx.lineTo(x, y - 22);
  ctx.lineTo(x + 17, y - 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Hoops (count: 2 vs 3)
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < hoops; i++) {
    const hy = y - 4 + i * 8;
    ctx.beginPath();
    ctx.moveTo(x - 15, hy);
    ctx.lineTo(x + 15, hy);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawObservatoryDome(ctx, x, y, dir = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.fillRect(-26, 0, 52, 24);
  ctx.strokeRect(-26, 0, 52, 24);
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(0, 0, 26, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Telescope barrel poking out
  ctx.fillStyle = '#92400e';
  ctx.save();
  ctx.translate(-8, -14);
  ctx.rotate(-0.55);
  ctx.fillRect(-16, -4, 30, 8);
  ctx.strokeRect(-16, -4, 30, 8);
  ctx.restore();
  ctx.restore();
}

export function drawDetailedTownhouse(ctx, opts) {
  const { x, y, w, h, wall, roof, litRows, chimneySmoke, awningColor, windowShape = 'rect', flowerBox = false } = opts;
  ctx.save();

  const cx = x + w - 20;
  ctx.fillStyle = '#6b3e26';
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 1.5;
  ctx.fillRect(cx, y - 38, 12, 26);
  ctx.strokeRect(cx, y - 38, 12, 26);
  ctx.fillRect(cx - 2, y - 41, 16, 4);
  if (chimneySmoke) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx + 6 + i * 6, y - 48 - i * 9, 4 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = wall;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 1;
  for (let ly = y + 9; ly < y + h; ly += 9) {
    ctx.beginPath();
    ctx.moveTo(x, ly);
    ctx.lineTo(x + w, ly);
    ctx.stroke();
  }
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 4, y + 2);
  ctx.lineTo(x + w / 2, y - 30);
  ctx.lineTo(x + w + 4, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  if (windowShape === 'round') ctx.arc(x + w / 2, y - 13, 6.5, 0, Math.PI * 2);
  else ctx.rect(x + w / 2 - 6, y - 19, 12, 12);
  ctx.fill();
  ctx.stroke();

  const cols = 3;
  const gap = (w - 16) / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + 10 + c * gap;
      const wy = y + 12 + r * 32;
      const isLit = r === 0 ? c < litRows : (c + r) % 2 === 0;
      ctx.fillStyle = roof;
      ctx.fillRect(wx - 2.5, wy, 2.5, 16);
      ctx.fillRect(wx + 12, wy, 2.5, 16);
      ctx.fillStyle = isLit ? '#fde68a' : '#1e293b';
      ctx.fillRect(wx, wy, 12, 16);
      ctx.strokeRect(wx, wy, 12, 16);
    }
  }

  if (awningColor) {
    ctx.fillStyle = awningColor;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + h - 20);
    ctx.lineTo(x + w - 6, y + h - 20);
    ctx.lineTo(x + w - 3, y + h - 10);
    ctx.lineTo(x + 3, y + h - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (flowerBox) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 10, y + h - 11, w - 20, 6);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(x + 16 + i * 14, y + h - 13, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawClockTower(ctx, x, y, handDir) {
  ctx.save();
  ctx.fillStyle = '#7c5338';
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.8;
  ctx.fillRect(x - 24, y, 48, 172);
  ctx.strokeRect(x - 24, y, 48, 172);

  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(x - 28, y);
  ctx.lineTo(x, y - 44);
  ctx.lineTo(x + 28, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(x, y + 34, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y + 34);
  ctx.lineTo(x + 10 * handDir, y + 27);
  ctx.moveTo(x, y + 34);
  ctx.lineTo(x, y + 21);
  ctx.stroke();
  ctx.restore();
}

export function drawLighthouse(ctx, x, baseY, stripeColor, beamOn = true) {
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - 15, baseY);
  ctx.lineTo(x - 9, baseY - 120);
  ctx.lineTo(x + 9, baseY - 120);
  ctx.lineTo(x + 15, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = stripeColor;
  ctx.fillRect(x - 11, baseY - 94, 22, 16);
  ctx.fillRect(x - 13, baseY - 52, 26, 16);

  ctx.fillStyle = beamOn ? '#fef08a' : '#475569';
  ctx.fillRect(x - 8, baseY - 136, 16, 15);
  ctx.strokeRect(x - 8, baseY - 136, 16, 15);
  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.moveTo(x - 10, baseY - 136);
  ctx.lineTo(x, baseY - 150);
  ctx.lineTo(x + 10, baseY - 136);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (beamOn) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x - 8, baseY - 128);
    ctx.lineTo(x - 126, baseY - 160);
    ctx.lineTo(x - 126, baseY - 96);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawRooftopCat(ctx, x, y, color = '#f97316') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 4);
  ctx.quadraticCurveTo(x + 16, y - 2, x + 13, y - 10);
  ctx.lineWidth = 2.8;
  ctx.strokeStyle = color;
  ctx.stroke();

  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#1e160e';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 6.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - 2.5, y - 3.5, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawSailboat(ctx, x, y, dir, sailColor, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-24, 4);
  ctx.lineTo(24, 4);
  ctx.lineTo(16, 14);
  ctx.lineTo(-16, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(20, 1);
  ctx.lineTo(0, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(-2, -22);
  ctx.lineTo(-16, 1);
  ctx.lineTo(-2, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
