/**
 * 180-Diorama Archive selector modal with world tabs and saved star ratings.
 */

import { DIORAMAS_PER_WORLD, dioramaTitle, WORLDS } from '../core/differences.js';
import { loadProgress } from '../storage/progressStore.js';

export function openCasesModal(state, ui, onSelectCase) {
  state.modalAct = state.actIndex;
  renderCasesModal(state, ui, onSelectCase);
  ui.casesModal.classList.remove('hidden');
}

export function renderCasesModal(state, ui, onSelectCase) {
  const prog = loadProgress();
  const solvedCount = Object.keys(prog.solved).length;
  if (ui.modalTitle) ui.modalTitle.textContent = `180 3D Dioramas · ${solvedCount}/180 Solved`;

  ui.actTabs.innerHTML = '';
  WORLDS.forEach((world, idx) => {
    const btn = document.createElement('button');
    btn.className = `brass-btn${idx === state.modalAct ? ' active' : ''}`;
    btn.textContent = `${world.roman}. ${world.title}`;
    btn.addEventListener('click', () => {
      state.modalAct = idx;
      renderCasesModal(state, ui, onSelectCase);
    });
    ui.actTabs.appendChild(btn);
  });

  const world = WORLDS[state.modalAct];
  ui.caseGrid.innerHTML = '';
  for (let idx = 0; idx < DIORAMAS_PER_WORLD; idx++) {
    const tile = document.createElement('button');
    const isCur = state.modalAct === state.actIndex && idx === state.caseIndex;
    const rec = prog.solved[`${state.modalAct}-${idx}`];
    const starsStr = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '';
    tile.className = `case-tile${isCur ? ' current' : ''}${rec ? ' solved' : ''}`;
    tile.innerHTML = `<div class="case-tile-head"><strong>#${state.modalAct * DIORAMAS_PER_WORLD + idx + 1}</strong><span class="case-stars">${starsStr}</span></div><span>${dioramaTitle(state.modalAct, idx)}</span><small>${world.diffCount} 3D rifts${rec ? ` · Best ${rec.bestScore.toLocaleString()}` : ''}</small>`;
    tile.addEventListener('click', () => {
      onSelectCase(state.modalAct, idx);
      ui.casesModal.classList.add('hidden');
    });
    ui.caseGrid.appendChild(tile);
  }
}
