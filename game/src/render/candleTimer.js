/**
 * Diegetic time pressure & Astrolabe charge indicators:
 * center burning candle, countdown pill, rotation dial ring, and Chrono-Rift status badge.
 */

export function drawRotationDial(ctx, cx, cy, yaw, roman, charge = 0) {
  ctx.save();
  const deg = Math.round((((yaw * 180) / Math.PI) % 360 + 360) % 360);
  ctx.fillStyle = '#1b1610';
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const ratio = Math.min(1, Math.max(0, charge / 3));
  if (ratio > 0) {
    ctx.strokeStyle = ratio >= 1 ? '#2dd4bf' : '#d4a853';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, cy, 18.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
  }

  ctx.fillStyle = '#f4ead2';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${deg}°`, cx, cy + 0.5);
  ctx.font = '600 10px Georgia, serif';
  ctx.fillStyle = ratio >= 1 ? '#2dd4bf' : '#d4a853';
  ctx.fillText(roman, cx, cy + 28);
  ctx.restore();
}

export function drawCenterCandle(ctx, cx, topY, state, nowSec) {
  ctx.save();
  const ratio = Math.max(0, Math.min(1, state.timeLeft / state.scene.timeLimit));
  const visualRatio = Math.max(0.10, Math.min(1, 0.08 + ratio * 0.74));
  const candleH = 330 * visualRatio;
  const baseY = topY + 490 - 20;
  const flameY = baseY - candleH;
  // Ornate brass candleholder dish + melted warm wax pool
  ctx.fillStyle = '#9a722c';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 5, 20, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4a853';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#efe2c6';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 1, 13.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Candle shaft + sculpted wax drips cascading down
  ctx.fillStyle = '#f6ebd4';
  ctx.beginPath();
  ctx.roundRect(cx - 6.5, flameY, 13, candleH, 3);
  ctx.fill();
  ctx.fillStyle = '#e5d1aa';
  ctx.beginPath();
  ctx.roundRect(cx - 6.5, flameY + 3, 4.2, Math.min(44, candleH * 0.44), 2);
  ctx.roundRect(cx + 2.5, flameY + 2, 4.2, Math.min(34, candleH * 0.34), 2);
  ctx.roundRect(cx - 1.5, flameY + 5, 3.2, Math.min(24, candleH * 0.24), 1.5);
  ctx.fill();

  // Charred wick
  ctx.strokeStyle = '#29211a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, flameY);
  ctx.lineTo(cx, flameY - 4);
  ctx.stroke();

  // Warm glowing radial flame halo (stronger when low!)
  const flicker = Math.sin(nowSec * 14) * 1.4;
  const haloR = ratio < 0.38 ? 42 : 30;
  const halo = ctx.createRadialGradient(cx, flameY - 12, 2, cx, flameY - 12, haloR);
  halo.addColorStop(0, 'rgba(251, 191, 36, 0.68)');
  halo.addColorStop(0.45, 'rgba(245, 158, 11, 0.28)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, flameY - 12, haloR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(cx + flicker * 0.4, flameY - 12, 5.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(cx + flicker * 0.3, flameY - 10, 2.6, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const secs = Math.max(0, Math.ceil(state.timeLeft));
  const mm = Math.floor(secs / 60);
  const ss = String(secs % 60).padStart(2, '0');
  ctx.fillStyle = 'rgba(20, 16, 10, 0.92)';
  ctx.strokeStyle = secs <= 25 ? '#fb7185' : '#d4a853';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(cx - 22, baseY + 11, 44, 18, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = secs <= 25 ? '#fda4af' : '#fef3c7';
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${mm}:${ss}`, cx, baseY + 20.5);
  ctx.restore();
}

export function drawRiftBadge(ctx, rect, state) {
  if (state.phase !== 'play' || state.hideRiftBar) return;
  ctx.save();
  const frozen = (state.riftFreezeTimer || 0) > 0;
  const sweeping = state.swabZ > -3.35;
  const label = frozen
    ? `RIFT FROZEN · ${Math.ceil(state.riftFreezeTimer)}s`
    : sweeping
      ? 'CHRONO-RIFT · SWEEPING'
      : `RIFT WAVE IN ${Math.max(1, Math.ceil(state.swabTimer))}s`;
  ctx.fillStyle = 'rgba(15, 23, 28, 0.88)';
  ctx.strokeStyle = frozen ? '#38bdf8' : sweeping ? '#2dd4bf' : 'rgba(212, 168, 83, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(rect.x + rect.w - 178, rect.y + 10, 168, 22, 11);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = frozen ? '#bae6fd' : sweeping ? '#5eead4' : '#fde68a';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w - 94, rect.y + 21.5);
  ctx.restore();
}
