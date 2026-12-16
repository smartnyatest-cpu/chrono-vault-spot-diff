/**
 * Active Chrono-Astrolabe Temporal Pulse ([Space]): freezes and rewinds the Chrono-Rift wave.
 */

import { RIGHT_RECT } from '../render/stageConfig.js';

export function triggerTemporalPulse(state, sound, showToast, onSyncHud) {
  if (state.phase !== 'play' || state.viewMode !== 'play' || state.astrolabeCharge < 3) return false;
  state.astrolabeCharge = 0;
  state.riftFreezeTimer = 8;
  state.swabZ = Math.max(-3.4, state.swabZ - 2.0);
  sound.playPulse();
  showToast('Temporal Pulse! Chrono-Rift frozen for 8s');
  state.callouts.push({
    x: RIGHT_RECT.x + RIGHT_RECT.w / 2,
    y: RIGHT_RECT.y + 92,
    text: 'TEMPORAL PULSE · RIFT FROZEN 8s',
    age: 0,
  });
  onSyncHud();
  return true;
}
