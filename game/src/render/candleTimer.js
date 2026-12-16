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
  const ratio = Math.max(0.08, Math.min(1, state.timeLeft / state.scene.timeLimit));
  const candleH = 350 * ratio;
  const baseY = topY + 490 - 20;
  const flameY = baseY - candleH;
  // Ornate brass candleholder dish
  ctx.fillStyle = '#9a722c';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 5, 19, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d4a853';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Candle shaft + wax drip details
  ctx.fillStyle = '#f6ebd4';
  ctx.beginPath();
  ctx.roundRect(cx - 6, flameY, 12, candleH, 3);
  ctx.fill();
  ctx.fillStyle = '#e7d8b9';
  ctx.beginPath();
  ctx.roundRect(cx - 6, flameY + 4, 3.5, Math.min(26, candleH * 0.25), 2);
  ctx.roundRect(cx + 2.5, flameY + 2, 3.5, Math.min(18, candleH * 0.18), 2);
  ctx.fill();

  // Warm radial flame halo
  const flicker = Math.sin(nowSec * 14) * 1.4;
  const halo = ctx.createRadialGradient(cx, flameY - 10, 2, cx, flameY - 10, 28);
  halo.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
  halo.addColorStop(0.5, 'rgba(245, 158, 11, 0.18)');
  halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, flameY - 10, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.ellipse(cx + flicker * 0.4, flameY - 11, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef3c7';
  ctx.beginPath();
  ctx.ellipse(cx + flicker * 0.3, flameY - 9, 2.4, 5, 0, 0, Math.PI * 2);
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
