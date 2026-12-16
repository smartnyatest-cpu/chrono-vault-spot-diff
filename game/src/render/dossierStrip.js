/**
 * Bottom dossier strip (Temporal Log, Rift cards, interactive Chrono-Agent Accusation)
 * and diorama completion/timeout overlay.
 */

import { FORGERS, tallyForgerEvidence } from '../core/differences.js';
import { ACCUSE_BTNS } from './stageConfig.js';

export function drawDossierStrip(ctx, state) {
  const y = 550;
  const h = 114;
  ctx.save();
  ctx.fillStyle = 'rgba(20, 17, 12, 0.94)';
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.55)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(46, y, 1188, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(212, 168, 83, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(50, y + 4, 1180, h - 8, 7);
  ctx.stroke();
  ctx.fillStyle = '#d4a853';
  for (const [rx, ry] of [[56, y + 10], [1224, y + 10], [56, y + h - 10], [1224, y + h - 10]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const foundList = state.scene.differences.filter((d) => d.found);
  const foundLogs = foundList.slice(-3).map((d) => `(${d.num}) ${d.logText}`).join('   ·   ');
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = '#2dd4bf';
  ctx.textAlign = 'left';
  ctx.fillText('TEMPORAL LOG', 66, y + 22);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillStyle = foundLogs ? '#f4ead2' : '#a69982';
  ctx.fillText(foundLogs || 'Drag or press Q/E to rotate 360° · Scroll/pinch to zoom · Find 3+ rifts to accuse agent', 168, y + 22);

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
    ctx.fillText(d.cleaned ? 'LOST' : d.found ? d.category.toUpperCase() : 'RIFT', cx + cardW / 2, cy + 50);
  });

  const { counts } = tallyForgerEvidence(diffs);
  const canAccuse = foundList.length >= 3 && !state.accusedForger;
  ctx.textAlign = 'left';
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillStyle = '#2dd4bf';
  const hdr = state.accusedForger
    ? (state.accusedCorrect ? 'DEDUCTION VERIFIED (+500 BONUS)' : `WRONG AGENT · TRUE: ${FORGERS[state.scene.primaryForger].short.toUpperCase()}`)
    : canAccuse
      ? 'ACCUSE CHRONO-AGENT (+500 BONUS)'
      : `CHRONO-AGENT DEDUCTION (${foundList.length}/3 CLUES)`;
  ctx.fillText(hdr, 808, y + 40);

  for (const btn of ACCUSE_BTNS) {
    const f = FORGERS[btn.id];
    const isPicked = state.accusedForger === btn.id;
    const isTrue = state.accusedForger && state.scene.primaryForger === btn.id;
    ctx.fillStyle = isPicked
      ? (state.accusedCorrect ? 'rgba(16, 185, 129, 0.25)' : 'rgba(225, 29, 72, 0.25)')
      : isTrue
        ? 'rgba(16, 185, 129, 0.16)'
        : canAccuse
          ? 'rgba(212, 168, 83, 0.12)'
          : 'rgba(255, 255, 255, 0.03)';
    ctx.strokeStyle = isPicked
      ? (state.accusedCorrect ? '#34d399' : '#fb7185')
      : isTrue
        ? '#34d399'
        : canAccuse
          ? f.accent
          : 'rgba(212, 168, 83, 0.2)';
    ctx.lineWidth = isPicked || canAccuse ? 1.5 : 1;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = canAccuse || isPicked || isTrue ? f.accent : '#857761';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${f.short} (${counts[btn.id]} clues)`, btn.x + 8, btn.y + btn.h / 2 + 0.5);
  }
  ctx.restore();
}

export function drawEndOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 8, 6, 0.78)';
  ctx.fillRect(0, 0, 1280, 680);
  const cw = 520;
  const ch = 290;
  const cx = (1280 - cw) / 2;
  const cy = (680 - ch) / 2 - 16;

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
  ctx.fillText(won ? '3D DIORAMA VERIFIED · FORGER UNMASKED' : 'CANDLE BURNED OUT · CASE SEALED', 640, cy + 40);

  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText(state.scene.title, 640, cy + 76);

  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = forger.accent;
  ctx.fillText(`Master Forger: ${forger.name}`, 640, cy + 110);

  ctx.fillStyle = '#d6cbb5';
  ctx.font = '14px system-ui, sans-serif';
  const foundCount = state.scene.differences.filter((d) => d.found).length;
  const stars = won ? (foundCount === state.scene.differences.length ? '★★★' : foundCount >= state.scene.differences.length - 1 ? '★★☆' : '★☆☆') : '☆☆☆';
  ctx.fillText(`Slips Found: ${foundCount}/${state.scene.differences.length}  ·  Score: ${state.score.toLocaleString()}  ·  ${stars}`, 640, cy + 144);

  if (state.accusedForger) {
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = state.accusedCorrect ? '#34d399' : '#fda4af';
    ctx.fillText(
      state.accusedCorrect ? 'Chrono-Agent Deduction: Correct (+500 Bonus)' : `Deduction Missed (You accused ${FORGERS[state.accusedForger].short})`,
      640,
      cy + 172,
    );
  }

  ctx.fillStyle = '#d4a853';
  ctx.beginPath();
  ctx.roundRect(640 - 120, cy + 204, 240, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#18120a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(won ? 'Next Diorama (Space)' : 'Retry Diorama (Space)', 640, cy + 231);
  ctx.restore();
}
