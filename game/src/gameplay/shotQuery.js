/**
 * Deterministic ?shot= URL query hooks for automated showcase & verification screenshots.
 */

import { RIGHT_RECT } from '../render/stageConfig.js';
import { runSelfTestAudit } from './selfTestAudit.js';

export function applyShotQuery(state, stage, loadCase, setViewMode, onSyncHud) {
  const params = new URLSearchParams(window.location.search);
  if (params.get('selftest') === '1') {
    loadCase(0, 0);
    state.frozen = true;
    const res = runSelfTestAudit(state, stage);
    onSyncHud();
    if (res.passed) {
      state.callouts.push({ x: RIGHT_RECT.x + 140, y: RIGHT_RECT.y + 52, text: `SELFTEST PASS (${res.totalDiffs} diffs)`, age: 0.1 });
    }
    return;
  }

  const shot = params.get('shot');
  if (!shot) return;

  if (shot === 'gallery' || shot === 'codex') {
    state.frozen = true;
    setViewMode(shot);
    onSyncHud();
    return;
  }

  const act = Number(params.get('act') ?? 0);
  const cIdx = Number(params.get('case') ?? 0);
  const foundN = Number(params.get('found') ?? 3);
  loadCase(act, cIdx);
  state.frozen = true;

  if (shot === 'play' || shot === 'backside') {
    const diffs = state.scene.differences;
    const count = Math.min(foundN, diffs.length - 2);
    for (let i = 0; i < count; i++) {
      diffs[i].found = true;
      diffs[i].foundAt = 0;
      state.score += 200 * (i + 1);
    }
    if (diffs.length > 5) diffs[diffs.length - 1].cleaned = true;
    state.streak = Math.min(5, foundN + 1);
    state.astrolabeCharge = 3;
    state.timeLeft = Math.round(state.scene.timeLimit * 0.58);
    state.swabZ = -0.35;

    const focusDiff = diffs.find((d) => !d.found && !d.cleaned && d.zone !== 'back') || diffs[Math.min(count, diffs.length - 1)];
    if (shot === 'play') {
      state.loupeActive = true;
      state.uvTarget = null;
      stage.camera.position.set(0, Math.sin(state.cameraPitch) * state.cameraZoom, Math.cos(state.cameraPitch) * state.cameraZoom);
      stage.camera.lookAt(0, 0.35, 0);
      stage.camera.updateMatrixWorld(true);
      const rpFocus = stage.projectDiffToPlate(focusDiff, RIGHT_RECT, state.turntableYaw, true);
      if (rpFocus) {
        state.loupeRel = {
          u: Math.max(0.14, Math.min(0.86, (rpFocus.x - RIGHT_RECT.x) / RIGHT_RECT.w)),
          v: Math.max(0.18, Math.min(0.82, (rpFocus.y - RIGHT_RECT.y) / RIGHT_RECT.h)),
        };
      }
    } else {
      state.loupeActive = false;
      state.loupeRel = null;
      state.uvTarget = focusDiff;
      state.turntableYaw = state.targetYaw = 3.25;
      state.skyPreset = 'sunset';
    }

    if (count > 0) {
      stage.camera.position.set(0, Math.sin(state.cameraPitch) * state.cameraZoom, Math.cos(state.cameraPitch) * state.cameraZoom);
      stage.camera.lookAt(0, 0.35, 0);
      stage.camera.updateMatrixWorld(true);
      const rp = stage.projectDiffToPlate(diffs[0], RIGHT_RECT, state.turntableYaw, true);
      if (rp) {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          state.particles.push({ x: rp.x + Math.cos(a) * 20, y: rp.y + Math.sin(a) * 20, vx: 0, vy: 0, age: 0.15, life: 0.55 });
        }
      }
    }
  }
  onSyncHud();
}
