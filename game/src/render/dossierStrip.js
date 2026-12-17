/**
 * Bottom dossier strip (compact Evidence Log, Rift cards, illustrated Chrono-Agent Accusation)
 * and diorama completion/timeout overlay.
 */

import { FORGERS, tallyForgerEvidence } from '../core/differences.js';
import { ACCUSE_BTNS } from './stageConfig.js';

const AGENT_TRAITS = {
  phantom: 'removes roofs',
  tinker: 'rotates props',
  mimic: 'alters hues',
  eclipse: 'shifts scale',
};

function compactLogText(d) {
  const lbl = d.label || '';
  if (lbl.startsWith('Clocktower')) return d.category === 'extra' ? 'clock spire shifted' : 'clocktower altered';
  if (lbl.startsWith('Townhouse')) {
    return d.category === 'missing' ? 'chalet roof gone' : d.category === 'doubled' ? 'gable doubled' : 'facade altered';
  }
  if (lbl.startsWith('Market Stall')) return d.category === 'lifted' ? 'pier awning lifted' : 'stall altered';
  if (lbl.startsWith('Windmill')) return d.category === 'rotated' ? 'mill sails turned' : 'windmill altered';
  if (lbl.startsWith('Pine Tree')) return d.category === 'tilted' ? 'pine tilted' : 'pine altered';
  return d.logText.replace(' (round the back)', '').replace(/\bthe /g, '');
}

function drawAgentPortrait(ctx, id, cx, cy, r, ruledOut) {
  const accent = FORGERS[id]?.accent || '#fbbf24';
  ctx.save();
  if (ruledOut) ctx.globalAlpha = 0.48;

  // Background portrait medallion
  ctx.fillStyle = '#18130d';
  ctx.strokeStyle = ruledOut ? '#64748b' : accent;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Miniature stylized bust & signature accessory
  ctx.fillStyle = '#f3dfc1';
  ctx.beginPath();
  ctx.arc(cx, cy + 1, r * 0.46, 0, Math.PI * 2);
  ctx.fill();

  if (id === 'phantom') {
    // Sky-blue cowl + domino eye mask
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(cx, cy - 0.5, r * 0.72, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - 4, cy - 0.5, 8, 2.5);
  } else if (id === 'tinker') {
    // Amber cap + brass twin goggles
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(cx - 5, cy - 6, 10, 4);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx - 2.2, cy + 0.2, 2.1, 0, Math.PI * 2);
    ctx.arc(cx + 2.2, cy + 0.2, 2.1, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === 'mimic') {
    // Violet tilted beret + palette glint
    ctx.fillStyle = '#c084fc';
    ctx.beginPath();
    ctx.ellipse(cx + 1, cy - 4.2, r * 0.65, 3, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(cx - 2.5, cy + 3.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Emerald watchman hat + gold monocle
    ctx.fillStyle = '#10b981';
    ctx.fillRect(cx - 6, cy - 3.5, 12, 1.8);
    ctx.fillRect(cx - 4, cy - 7, 8, 3.5);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 0.5, 2.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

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
  const unfoundList = state.scene.differences.filter((d) => !d.found && !d.cleaned);
  const backUnfound = unfoundList.filter((d) => d.zone === 'back').length;
  const frontUnfound = unfoundList.length - backUnfound;

  // High-contrast Q/E rotation & ROUND THE BACK compass pill on top-right of strip
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(808, y + 7, 404, 22, 6);
  ctx.fill();
  ctx.stroke();
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const backLabel = backUnfound > 0
    ? `Q / E ROTATE 360°  ·  ${backUnfound} ROUND THE BACK  ·  ${frontUnfound} IN FRONT`
    : `Q / E ROTATE 360°  ·  ALL BACK SLIPS FOUND  ·  ${frontUnfound} IN FRONT`;
  ctx.fillText(backLabel, 820, y + 18.5);

  const shortLogs = foundList.slice(-3).map((d) => `(${d.num}) ${compactLogText(d)}`);
  let foundLogs = shortLogs.join('  ·  ');
  ctx.font = '600 13.5px system-ui, -apple-system, sans-serif';
  while (foundLogs.length > 10 && ctx.measureText(foundLogs).width > 626) {
    foundLogs = foundLogs.slice(0, -4) + '…';
  }
  ctx.font = '800 11.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#93c5fd';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('EVIDENCE LOG', 66, y + 23);
  ctx.font = '600 13.5px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = foundLogs ? '#fef3c7' : '#d6cbb4';
  const hidingCue = backUnfound > 0 ? `still hiding — ${backUnfound} round the back` : 'drag or press Q/E to rotate 360°';
  ctx.fillText(foundLogs || hidingCue, 168, y + 23);

  const diffs = state.scene.differences;
  const gap = 7;
  const cardW = Math.min(66, Math.floor((726 - (diffs.length - 1) * gap) / Math.max(1, diffs.length)));
  diffs.forEach((d, idx) => {
    const cx = 66 + idx * (cardW + gap);
    const cy = y + 36;
    ctx.fillStyle = d.found ? 'rgba(37, 99, 235, 0.28)' : 'rgba(255, 255, 255, 0.04)';
    ctx.strokeStyle = d.found ? '#60a5fa' : 'rgba(212, 168, 83, 0.35)';
    ctx.lineWidth = d.found ? 1.8 : 1.2;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cardW, 64, 7);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = 'bold 16px Georgia, serif';
    ctx.fillStyle = d.found ? '#ffffff' : '#a69060';
    ctx.fillText(d.found ? String(d.num) : '?', cx + cardW / 2, cy + 28);

    ctx.font = '700 9.5px system-ui, sans-serif';
    ctx.fillStyle = d.found ? '#93c5fd' : '#a69982';
    const subTag = d.found ? d.category.toUpperCase() : d.zone === 'back' ? 'BACK' : 'HIDDEN';
    ctx.fillText(subTag, cx + cardW / 2, cy + 50);
  });

  const { counts } = tallyForgerEvidence(diffs);
  const canAccuse = foundList.length >= 3 && !state.accusedForger;

  // Rule out at most 2 lowest-clue non-culprit agents so 2 active suspects stay in play
  const ruledOutSet = new Set();
  if (foundList.length >= 3 && !state.accusedForger) {
    const candidates = ['phantom', 'tinker', 'mimic', 'eclipse']
      .filter((id) => id !== state.scene.primaryForger)
      .sort((a, b) => (counts[a] || 0) - (counts[b] || 0));
    if (candidates[0]) ruledOutSet.add(candidates[0]);
    if (candidates[1]) ruledOutSet.add(candidates[1]);
  }

  ctx.textAlign = 'left';
  ctx.font = '700 10px system-ui, sans-serif';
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
    const ruledOut = ruledOutSet.has(btn.id);

    ctx.fillStyle = isPicked
      ? (state.accusedCorrect ? 'rgba(16, 185, 129, 0.25)' : 'rgba(225, 29, 72, 0.25)')
      : isTrue
        ? 'rgba(16, 185, 129, 0.16)'
        : ruledOut
          ? 'rgba(255, 255, 255, 0.02)'
          : canAccuse
            ? 'rgba(212, 168, 83, 0.13)'
            : 'rgba(255, 255, 255, 0.03)';
    ctx.strokeStyle = isPicked
      ? (state.accusedCorrect ? '#34d399' : '#fb7185')
      : isTrue
        ? '#34d399'
        : ruledOut
          ? 'rgba(148, 163, 184, 0.25)'
          : canAccuse
            ? f.accent
            : 'rgba(212, 168, 83, 0.22)';
    ctx.lineWidth = isPicked || (canAccuse && !ruledOut) ? 1.5 : 1;
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 5);
    ctx.fill();
    ctx.stroke();

    drawAgentPortrait(ctx, btn.id, btn.x + 14, btn.y + btn.h / 2, 9, ruledOut);

    ctx.font = '700 10.5px system-ui, sans-serif';
    ctx.fillStyle = ruledOut ? '#7c7262' : canAccuse || isPicked || isTrue ? f.accent : '#968872';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.short, btn.x + 28, btn.y + 8.5);

    ctx.font = '500 8.8px system-ui, sans-serif';
    ctx.fillStyle = ruledOut ? '#665d4f' : '#c8bba4';
    ctx.fillText(AGENT_TRAITS[btn.id], btn.x + 28, btn.y + 19.5);

    if (ruledOut) {
      // Thin diagonal elimination stroke + crisp OUT stamp pill
      ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(btn.x + 4, btn.y + btn.h - 4);
      ctx.lineTo(btn.x + btn.w - 4, btn.y + 4);
      ctx.stroke();

      ctx.fillStyle = 'rgba(159, 18, 57, 0.42)';
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(btn.x + btn.w - 36, btn.y + 5.5, 30, 15, 3);
      ctx.fill();
      ctx.stroke();
      ctx.font = '800 8.5px system-ui, sans-serif';
      ctx.fillStyle = '#fda4af';
      ctx.textAlign = 'center';
      ctx.fillText('OUT', btn.x + btn.w - 21, btn.y + 13.5);
    } else {
      ctx.font = '700 9.5px system-ui, sans-serif';
      ctx.fillStyle = canAccuse || isPicked || isTrue ? '#fef3c7' : '#857761';
      ctx.textAlign = 'right';
      const nClues = counts[btn.id];
      ctx.fillText(`${nClues} ${nClues === 1 ? 'clue' : 'clues'}`, btn.x + btn.w - 7, btn.y + 13);
    }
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
  ctx.strokeStyle = state.phase === 'solved' ? '#d4a853' : '#e11d48';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, 14);
  ctx.fill();
  ctx.stroke();

  const found = state.scene.differences.filter((d) => d.found).length;
  const total = state.scene.differences.length;
  const secsLeft = Math.max(0, Math.round(state.timeLeft));

  ctx.textAlign = 'center';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillStyle = state.phase === 'solved' ? '#fbbf24' : '#fda4af';
  ctx.fillText(state.phase === 'solved' ? 'TIMELINE RESTORED' : 'CHRONO-RIFT COLLAPSED', cx + cw / 2, cy + 56);

  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#f4ead2';
  ctx.fillText(`${state.scene.act.title} · ${state.scene.title}`, cx + cw / 2, cy + 92);

  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#a69982';
  ctx.fillText(`Found ${found} of ${total} 3D anomalies · ${secsLeft}s remaining · Score ${state.score.toLocaleString()}`, cx + cw / 2, cy + 128);

  const f = FORGERS[state.scene.primaryForger];
  ctx.fillStyle = f.accent;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`Lead Agent: ${f.name} (${f.specialty})`, cx + cw / 2, cy + 160);

  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(cx + cw / 2 - 120, cy + 196, 240, 44, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(state.phase === 'solved' ? 'NEXT 3D DIORAMA  →' : 'RETRY 3D DIORAMA  ↻', cx + cw / 2, cy + 223);
  ctx.restore();
}
