/**
 * High-detail storybook vector primitives:
 * chimneys + smoke puffs, shuttered townhouses, flower boxes, comets,
 * constellations, lighthouses, rigged sailboats, rooftop cats, and streetlamps.
 */

export function drawSkyWithStarsAndComet(ctx, w, h, skyTop, skyMid, skyBot, stars, hasComet, hasConstellation) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(0.62, skyMid);
  sky.addColorStop(1, skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Milky way soft band
  ctx.save();
  ctx.fillStyle = 'rgba(255, 245, 220, 0.045)';
  ctx.beginPath();
  ctx.ellipse(w * 0.52, h * 0.28, w * 0.65, 36, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Twinkling stars
  ctx.fillStyle = '#fef3c7';
  for (const s of stars) {
    ctx.globalAlpha = s.a;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Constellation (dipper / diamond)
  if (hasConstellation) {
    const pts = [
      [285, 42], [306, 30], [328, 44], [312, 62], [285, 42],
    ];
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    for (const [px, py] of pts) {
      ctx.beginPath();
      ctx.arc(px, py, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Shooting comet
  if (hasComet) {
    ctx.save();
    const grad = ctx.createLinearGradient(355, 76, 442, 42);
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.92)');
    grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(355, 76);
    ctx.lineTo(442, 42);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(355, 76, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawMoon(ctx, x, y, fullPhase, bgColor) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 38);
  glow.addColorStop(0, 'rgba(254, 243, 199, 0.35)');
  glow.addColorStop(1, 'rgba(254, 243, 199, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(x, y, 20, 0, Math.PI * 2);
  ctx.fill();

  if (!fullPhase) {
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(x + 9, y - 4, 17.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(217, 179, 108, 0.35)';
    ctx.beginPath();
    ctx.arc(x - 6, y - 4, 4, 0, Math.PI * 2);
    ctx.arc(x + 6, y + 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawFluffyCloud(ctx, x, y, tint = 'rgba(248, 250, 252, 0.84)') {
  ctx.save();
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(x - 18, y + 4, 12, 0, Math.PI * 2);
  ctx.arc(x - 2, y - 4, 16, 0, Math.PI * 2);
  ctx.arc(x + 17, y + 3, 13, 0, Math.PI * 2);
  ctx.arc(x + 3, y + 7, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDetailedTownhouse(ctx, opts) {
  const { x, y, w, h, wall, roof, litRows, chimneySmoke, awningColor, windowShape = 'rect', flowerBox = false } = opts;
  ctx.save();

  // Chimney + rising smoke puffs
  const cx = x + w - 22;
  ctx.fillStyle = '#5c3a28';
  ctx.strokeStyle = '#1c150c';
  ctx.lineWidth = 1.6;
  ctx.fillRect(cx, y - 42, 13, 28);
  ctx.strokeRect(cx, y - 42, 13, 28);
  ctx.fillRect(cx - 2, y - 45, 17, 4);
  if (chimneySmoke) {
    ctx.fillStyle = 'rgba(226, 232, 240, 0.45)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx + 6 + i * 7, y - 53 - i * 10, 4.5 + i * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Main facade + clapboard texture
  ctx.fillStyle = wall;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 1;
  for (let ly = y + 10; ly < y + h; ly += 10) {
    ctx.beginPath();
    ctx.moveTo(x, ly);
    ctx.lineTo(x + w, ly);
    ctx.stroke();
  }
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(x, y, w, h);

  // Steep gable roof with trim
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 2);
  ctx.lineTo(x + w / 2, y - 34);
  ctx.lineTo(x + w + 6, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Attic dormer window
  ctx.fillStyle = '#fde68a';
  ctx.beginPath();
  if (windowShape === 'round') {
    ctx.arc(x + w / 2, y - 14, 7.5, 0, Math.PI * 2);
  } else {
    ctx.rect(x + w / 2 - 7, y - 21, 14, 14);
  }
  ctx.fill();
  ctx.stroke();

  // Story windows with shutters
  const cols = 3;
  const gap = (w - 20) / cols;
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + 12 + c * gap;
      const wy = y + 14 + r * 34;
      const isLit = r === 0 ? c < litRows : (c + r) % 2 === 0;
      // Shutters
      ctx.fillStyle = roof;
      ctx.fillRect(wx - 3, wy, 3, 18);
      ctx.fillRect(wx + 13, wy, 3, 18);
      // Glass
      ctx.fillStyle = isLit ? '#fde68a' : '#1e293b';
      ctx.fillRect(wx, wy, 13, 18);
      ctx.strokeRect(wx, wy, 13, 18);
      // Pane cross
      ctx.beginPath();
      ctx.moveTo(wx + 6.5, wy);
      ctx.lineTo(wx + 6.5, wy + 18);
      ctx.moveTo(wx, wy + 9);
      ctx.lineTo(wx + 13, wy + 9);
      ctx.stroke();
    }
  }

  // Optional awning or flower box
  if (awningColor) {
    ctx.fillStyle = awningColor;
    ctx.beginPath();
    ctx.moveTo(x + 8, y + h - 22);
    ctx.lineTo(x + w - 8, y + h - 22);
    ctx.lineTo(x + w - 4, y + h - 11);
    ctx.lineTo(x + 4, y + h - 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (flowerBox) {
    ctx.fillStyle = '#78350f';
    ctx.fillRect(x + 12, y + h - 12, w - 24, 7);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#fbbf24';
      ctx.beginPath();
      ctx.arc(x + 18 + i * 16, y + h - 14, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

export function drawClockTower(ctx, x, y, handDir, spireTilt = 0) {
  ctx.save();
  ctx.fillStyle = '#7c5338';
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 2;
  ctx.fillRect(x - 26, y, 52, 168);
  ctx.strokeRect(x - 26, y, 52, 168);

  // Stone quoins
  ctx.fillStyle = 'rgba(255, 240, 210, 0.12)';
  for (let sy = y + 8; sy < y + 160; sy += 18) {
    ctx.fillRect(x - 26, sy, 8, 9);
    ctx.fillRect(x + 18, sy + 6, 8, 9);
  }

  // Spire
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spireTilt);
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(0, -48);
  ctx.lineTo(30, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Clock dial
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.arc(x, y + 36, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, y + 36);
  ctx.lineTo(x + 10 * handDir, y + 29);
  ctx.moveTo(x, y + 36);
  ctx.lineTo(x, y + 23);
  ctx.stroke();
  ctx.restore();
}

export function drawLighthouse(ctx, x, baseY, stripeColor, beamOn = true) {
  ctx.save();
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 16, baseY);
  ctx.lineTo(x - 10, baseY - 122);
  ctx.lineTo(x + 10, baseY - 122);
  ctx.lineTo(x + 16, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = stripeColor;
  ctx.fillRect(x - 12, baseY - 96, 24, 18);
  ctx.fillRect(x - 14, baseY - 52, 28, 18);

  // Gallery & lantern room
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 13, baseY - 126, 26, 5);
  ctx.fillStyle = beamOn ? '#fef08a' : '#475569';
  ctx.fillRect(x - 9, baseY - 142, 18, 16);
  ctx.strokeRect(x - 9, baseY - 142, 18, 16);

  ctx.fillStyle = '#e11d48';
  ctx.beginPath();
  ctx.moveTo(x - 11, baseY - 142);
  ctx.lineTo(x, baseY - 156);
  ctx.lineTo(x + 11, baseY - 142);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (beamOn) {
    ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
    ctx.beginPath();
    ctx.moveTo(x - 9, baseY - 134);
    ctx.lineTo(x - 130, baseY - 168);
    ctx.lineTo(x - 130, baseY - 100);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawRooftopCat(ctx, x, y, color = '#f97316') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.4;
  // Tail
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 4);
  ctx.quadraticCurveTo(x + 17, y - 2, x + 14, y - 10);
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.stroke();
  // Body & head
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#1e160e';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 7, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x - 3, y - 4, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ears
  ctx.beginPath();
  ctx.moveTo(x - 7, y - 7);
  ctx.lineTo(x - 6, y - 13);
  ctx.lineTo(x - 3, y - 8);
  ctx.moveTo(x - 1, y - 8);
  ctx.lineTo(x + 1, y - 13);
  ctx.lineTo(x + 2, y - 7);
  ctx.fill();
  ctx.restore();
}

export function drawSailboat(ctx, x, y, dir, sailColor, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  // Hull
  ctx.fillStyle = '#78350f';
  ctx.strokeStyle = '#1e160e';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-26, 4);
  ctx.lineTo(26, 4);
  ctx.lineTo(17, 15);
  ctx.lineTo(-17, 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Main sail
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(0, -32);
  ctx.lineTo(22, 1);
  ctx.lineTo(0, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Jib sail
  ctx.fillStyle = sailColor;
  ctx.beginPath();
  ctx.moveTo(-2, -24);
  ctx.lineTo(-18, 1);
  ctx.lineTo(-2, 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
