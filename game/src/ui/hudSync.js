/**
 * Top HUD bar synchronization (wing, diorama index, pip track, remaining count, score, streak).
 */

import { DIORAMAS_PER_WORLD } from '../core/differences.js';

export function syncHud(state, ui) {
  const act = state.scene.act;
  const total = state.scene.differences.length;
  const found = state.scene.differences.filter((d) => d.found).length;
  const remaining = state.scene.differences.filter((d) => !d.found && !d.cleaned).length;

  ui.act.textContent = `Wing ${act.roman} · ${act.title}`;
  ui.caseTitle.textContent = `#${state.actIndex * DIORAMAS_PER_WORLD + state.caseIndex + 1}/180 · ${state.scene.title.split(' ').slice(0, 3).join(' ')}`;
  ui.found.textContent = String(found);
  ui.total.textContent = String(total);
  ui.remaining.textContent = String(remaining);
  ui.score.textContent = state.score.toLocaleString();
  ui.streak.textContent = `×${state.streak}`;
  if (ui.btnXray) ui.btnXray.classList.toggle('active', state.xrayActive);
  if (ui.btnLoupe) ui.btnLoupe.classList.toggle('active', state.loupeActive);
  if (ui.btnUv) ui.btnUv.classList.toggle('active', Boolean(state.uvTarget));

  ui.pips.innerHTML = '';
  state.scene.differences.forEach((d) => {
    const pip = document.createElement('span');
    pip.className = `pip${d.found ? ' found' : d.cleaned ? ' lost' : ''}`;
    ui.pips.appendChild(pip);
  });
}
