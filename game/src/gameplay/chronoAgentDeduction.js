/**
 * Interactive Chrono-Agent accusation handler for the +500 deduction meta-game.
 */

import { FORGERS } from '../core/differences.js';
import { ACCUSE_BTNS } from '../render/stageConfig.js';

export function tryAccuseAgent(x, y, state, sound, showToast, onSyncHud) {
  const foundCount = state.scene.differences.filter((d) => d.found).length;
  if (foundCount < 3 || state.accusedForger) return false;

  for (const btn of ACCUSE_BTNS) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      state.accusedForger = btn.id;
      state.accusedCorrect = btn.id === state.scene.primaryForger;
      if (state.accusedCorrect) {
        state.score += 500;
        showToast(`Correct! ${FORGERS[btn.id].name} unmasked (+500)`);
      } else {
        showToast(`Not ${FORGERS[btn.id].short} — true agent is ${FORGERS[state.scene.primaryForger].name}!`);
      }
      sound.playAccuse(state.accusedCorrect);
      onSyncHud();
      return true;
    }
  }
  return false;
}
