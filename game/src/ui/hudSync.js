/**
 * Top HUD bar synchronization (world, diorama index, giant LEFT counter, timer, pips, score, streak).
 */

import { DIORAMAS_PER_WORLD } from '../core/differences.js';

export function syncHud(state, ui) {
  const act = state.scene.act;
  const total = state.scene.differences.length;
  const found = state.scene.differences.filter((d) => d.found).length;
  const remaining = state.scene.differences.filter((d) => !d.found && !d.cleaned).length;

  ui.act.textContent = `CHRONO VAULT · ${act.title.toUpperCase()}`;
  ui.caseTitle.textContent = `Diorama #${state.actIndex * DIORAMAS_PER_WORLD + state.caseIndex + 1} of 180 · 12 Worlds`;
  ui.found.textContent = String(found);
  ui.total.textContent = String(total);
  ui.remaining.textContent = String(remaining);
  ui.score.textContent = state.score.toLocaleString();
  ui.streak.textContent = `×${state.streak}`;

  const timerEl = document.getElementById('hud-timer');
  if (timerEl) {
    const secs = Math.max(0, Math.ceil(state.timeLeft));
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    timerEl.textContent = `${mm}:${ss}`;
  }

  if (ui.btnXray) ui.btnXray.classList.toggle('active', state.xrayActive);
  if (ui.btnLoupe) ui.btnLoupe.classList.toggle('active', state.loupeActive);
  if (ui.btnUv) ui.btnUv.classList.toggle('active', Boolean(state.uvTarget));

  ui.pips.innerHTML = '';
  state.scene.differences.forEach((d) => {
    const pip = document.createElement('span');
    pip.className = `pip${d.found ? ' found' : ''}`;
    ui.pips.appendChild(pip);
  });
}
