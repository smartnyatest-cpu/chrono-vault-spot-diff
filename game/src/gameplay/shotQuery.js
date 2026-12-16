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

    // Sequential findings (1, 2, 3...) so HUD pips, numbered rings, and Evidence Log align
    for (let i = 0; i < count; i++) {
      diffs[i].found = true;
      diffs[i].foundAt = 0;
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
      // 2-backside.jpg showcases 180-deg 3D turntable rotation + non-overlapping 2.5x Loupe + UV Lens
      state.turntableYaw = state.targetYaw = 3.15;
      state.skyPreset = 'sunset';

      stage.camera.position.set(0, Math.sin(state.cameraPitch) * state.cameraZoom, Math.cos(state.cameraPitch) * state.cameraZoom);
      stage.camera.lookAt(0, 0.2, 0);
      stage.camera.updateMatrixWorld(true);

      const foundPts = diffs
        .slice(0, count)
        .map((d) => stage.projectDiffToPlate(d, RIGHT_RECT, state.turntableYaw, true))
        .filter(Boolean);

      const solidKinds = new Set(['toppled', 'pattern', 'count', 'shape', 'rotated', 'tilted']);
      const candidates = diffs
        .slice(count)
        .map((diff) => {
          const p = stage.projectDiffToPlate(diff, RIGHT_RECT, state.turntableYaw, true);
          if (!p) return null;
          const u = (p.x - RIGHT_RECT.x) / RIGHT_RECT.w;
          const v = (p.y - RIGHT_RECT.y) / RIGHT_RECT.h;
          const minDistToFound = foundPts.length > 0
            ? Math.min(...foundPts.map((fp) => Math.hypot(p.x - fp.x, p.y - fp.y)))
            : 999;
          const inSafeFrame = u >= 0.16 && u <= 0.84 && v >= 0.20 && v <= 0.82;
          return { diff, p, u, v, minDistToFound, inSafeFrame, isSolid: solidKinds.has(diff.category) };
        })
        .filter(Boolean);

      const safeCandidates = candidates.filter((c) => c.inSafeFrame);
      const pool = safeCandidates.length > 0 ? safeCandidates : candidates;
      pool.sort((a, b) => {
        const aClear = a.minDistToFound >= 115 ? 1 : 0;
        const bClear = b.minDistToFound >= 115 ? 1 : 0;
        if (aClear !== bClear) return bClear - aClear;
        if (a.isSolid !== b.isSolid) return (b.isSolid ? 1 : 0) - (a.isSolid ? 1 : 0);
        return b.minDistToFound - a.minDistToFound;
      });

      const loupeCand = pool[0] || null;
      state.loupeActive = Boolean(loupeCand);
      state.loupeRel = loupeCand ? { u: loupeCand.u, v: loupeCand.v } : null;

      const uvPool = candidates
        .filter((c) => {
          if (!loupeCand || c.diff === loupeCand.diff) return false;
          const distToLoupe = Math.hypot(c.p.x - loupeCand.p.x, c.p.y - loupeCand.p.y);
          return distToLoupe >= 110 && c.minDistToFound >= 95;
        })
        .sort((a, b) => b.minDistToFound - a.minDistToFound);
      state.uvTarget = uvPool[0] ? uvPool[0].diff : null;
    }
  }
  onSyncHud();
}
