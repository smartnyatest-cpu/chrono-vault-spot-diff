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

    // Prioritize visible front-facing differences for clean cover composition
    const ordered = shot === 'play'
      ? [...diffs.filter((d) => d.zone !== 'back'), ...diffs.filter((d) => d.zone === 'back')]
      : [...diffs.filter((d) => d.zone === 'back'), ...diffs.filter((d) => d.zone !== 'back')];

    for (let i = 0; i < count; i++) {
      ordered[i].found = true;
      ordered[i].foundAt = 0;
      state.score += 250 * (i + 1);
    }

    state.streak = Math.min(5, count);
    state.astrolabeCharge = 3;
    state.timeLeft = 78; // Clean 1:18 LEFT display
    state.swabZ = -4.0;
    state.hideRiftBar = true; // Keep screenshots crisp without cyan glitch bar

    if (shot === 'play') {
      // 1-cover.jpg locked 100% clean: NO Loupe, NO UV lens, NO cyan sweep bar
      state.loupeActive = false;
      state.loupeRel = null;
      state.uvTarget = null;
      state.skyPreset = 'daylight';
    } else {
      // 2-backside.jpg showcases 180-deg 3D turntable rotation + 2.5x Loupe + UV Lens
      state.turntableYaw = state.targetYaw = 3.15;
      state.skyPreset = 'sunset';

      stage.camera.position.set(0, Math.sin(state.cameraPitch) * state.cameraZoom, Math.cos(state.cameraPitch) * state.cameraZoom);
      stage.camera.lookAt(0, 0.2, 0);
      stage.camera.updateMatrixWorld(true);

      const unfound = diffs.filter((d) => !d.found && !d.cleaned);
      const loupeDiff = unfound.find((d) => d.zone === 'back') || unfound[0];
      const uvDiff = unfound.find((d) => d !== loupeDiff) || unfound[0];

      state.loupeActive = Boolean(loupeDiff);
      state.uvTarget = uvDiff || null;
      if (loupeDiff) {
        const rpFocus = stage.projectDiffToPlate(loupeDiff, RIGHT_RECT, state.turntableYaw, true);
        if (rpFocus) {
          state.loupeRel = {
            u: Math.max(0.16, Math.min(0.84, (rpFocus.x - RIGHT_RECT.x) / RIGHT_RECT.w)),
            v: Math.max(0.18, Math.min(0.82, (rpFocus.y - RIGHT_RECT.y) / RIGHT_RECT.h)),
          };
        }
      }
    }
  }
  onSyncHud();
}
