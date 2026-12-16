/**
 * Ground-sweeping Chrono-Rift wave adversary: advances across the rotated Era II turntable
 * and erases unfound differences unless repelled by streaks or frozen by Temporal Pulse.
 */

import { RIGHT_RECT } from '../render/stageConfig.js';

export function updateChronoRift(dt, state, stage, sound, onSyncHud) {
  if (state.riftFreezeTimer > 0) {
    state.riftFreezeTimer = Math.max(0, state.riftFreezeTimer - dt);
    return;
  }
  state.swabTimer -= dt;
  if (state.swabTimer > 0) return;

  state.swabZ += dt * 0.42;
  for (const d of state.scene.differences) {
    if (!d.found && !d.cleaned) {
      const rz = d.z * Math.cos(state.turntableYaw) - d.x * Math.sin(state.turntableYaw);
      if (rz <= state.swabZ - 0.15) {
        d.cleaned = true;
        sound.playWipe();
        const rp = stage.projectDiffToPlate(d, RIGHT_RECT, state.turntableYaw, true);
        if (rp) state.callouts.push({ x: rp.x, y: rp.y, text: `WIPED · ${d.label}`, age: 0 });
        onSyncHud();
      }
    }
  }
  if (state.swabZ >= 3.4) {
    state.swabZ = -3.4;
    state.swabTimer = 18;
  }
}
