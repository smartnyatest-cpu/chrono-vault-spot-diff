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
    } else {
      state.callouts.push({ x: RIGHT_RECT.x + 160, y: RIGHT_RECT.y + 52, text: `SELFTEST occ=${res.occluded} oob=${res.outOfBounds}`, age: 0.1 });
    }
    console.log('SELFTEST_RESULT', JSON.stringify(res));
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
    state.timeLeft = 38; // ~40% candle left (0:38 LEFT) for unmistakable time pressure
    state.swabZ = -4.0;
    state.hideRiftBar = true; // Keep screenshots crisp without cyan glitch bar

    if (shot === 'play') {
      // 1-cover.jpg locked 100% clean: NO Loupe, NO UV lens, NO cyan sweep bar,
      // plus satisfying floating score pop (+500 x3) right near finding #3
      state.loupeActive = false;
      state.loupeRel = null;
      state.uvTarget = null;
      state.skyPreset = 'daylight';

      if (count >= 3) {
        stage.camera.position.set(0, Math.sin(state.cameraPitch) * state.cameraZoom, Math.cos(state.cameraPitch) * state.cameraZoom);
        stage.camera.lookAt(0, 0.2, 0);
        stage.camera.updateMatrixWorld(true);
        const rp3 = stage.projectDiffToPlate(diffs[2], RIGHT_RECT, state.turntableYaw, true);
        if (rp3) {
          state.callouts.push({ x: rp3.x + 38, y: rp3.y - 24, text: '+500 ×3', age: 0.15 });
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            state.particles.push({ x: rp3.x + Math.cos(a) * 34, y: rp3.y + Math.sin(a) * 34, vx: 0, vy: 0, age: 0.15, life: 0.6 });
          }
        }
      }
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

      const heroKinds = new Set(['well', 'arch', 'windmill', 'house', 'chalet', 'tower', 'dome', 'boat']);
      const solidKinds = new Set(['pattern', 'color', 'rotated', 'count', 'shape', 'tilted']);
      const candidates = diffs
        .slice(count)
        .map((diff) => {
          const p = stage.projectDiffToPlate(diff, RIGHT_RECT, state.turntableYaw, true);
          if (!p) return null;
          const prop = state.scene.props.find((pr) => pr.diff === diff);
          const propKind = prop ? prop.kind : '';
          const u = (p.x - RIGHT_RECT.x) / RIGHT_RECT.w;
          const v = (p.y - RIGHT_RECT.y) / RIGHT_RECT.h;
          const minDistToFound = foundPts.length > 0
            ? Math.min(...foundPts.map((fp) => Math.hypot(p.x - fp.x, p.y - fp.y)))
            : 999;
          const inSafeFrame = u >= 0.14 && u <= 0.92 && v >= 0.20 && v <= 0.82;
          return {
            diff,
            p,
            u,
            v,
            minDistToFound,
            inSafeFrame,
            isHero: heroKinds.has(propKind),
            isSolid: solidKinds.has(diff.category),
          };
        })
        .filter(Boolean);

      const safeCandidates = candidates.filter((c) => c.inSafeFrame);
      const pool = safeCandidates.length > 0 ? safeCandidates : candidates;
      pool.sort((a, b) => {
        const aClear = a.minDistToFound >= 115 ? 1 : 0;
        const bClear = b.minDistToFound >= 115 ? 1 : 0;
        if (aClear !== bClear) return bClear - aClear;
        if (a.isHero !== b.isHero) return (b.isHero ? 1 : 0) - (a.isHero ? 1 : 0);
        if (a.isSolid !== b.isSolid) return (b.isSolid ? 1 : 0) - (a.isSolid ? 1 : 0);
        return b.minDistToFound - a.minDistToFound;
      });

      const loupeCand = pool[0] || null;
      state.loupeActive = Boolean(loupeCand);
      let loupeScreenPt = loupeCand ? loupeCand.p : null;
      if (loupeCand) {
        const focusSample = {
          ...loupeCand.diff,
          y: 0.48,
        };
        const fp = stage.projectDiffToPlate(focusSample, RIGHT_RECT, state.turntableYaw, true) || loupeCand.p;
        loupeScreenPt = fp;
        state.loupeRel = {
          u: Math.max(0.14, Math.min(0.87, (fp.x - RIGHT_RECT.x) / RIGHT_RECT.w)),
          v: Math.max(0.20, Math.min(0.80, (fp.y - RIGHT_RECT.y) / RIGHT_RECT.h)),
        };
      } else {
        state.loupeRel = null;
      }

      const uvPool = candidates
        .filter((c) => {
          if (!loupeCand || !loupeScreenPt || c.diff === loupeCand.diff) return false;
          const distToLoupe = Math.hypot(c.p.x - loupeScreenPt.x, c.p.y - loupeScreenPt.y);
          return distToLoupe >= 115 && c.minDistToFound >= 95;
        })
        .sort((a, b) => b.minDistToFound - a.minDistToFound);
      state.uvTarget = uvPool[0] ? uvPool[0].diff : null;
    }
  }
  onSyncHud();
}
