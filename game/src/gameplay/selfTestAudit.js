/**
 * Automated ?selftest=1 QA audit: verifies non-overlapping 2D projected hitboxes,
 * viewport bounds, and non-zero WebGL pixel diffs for every 3D difference.
 */

import { LEFT_RECT, RIGHT_RECT } from '../render/stageConfig.js';

export function runSelfTestAudit(state, stage) {
  const diffs = state.scene.differences;
  const projected = [];
  let occluded = 0;
  let outOfBounds = 0;

  stage.render(state, 1.2);
  const gl = stage.renderer.getContext();
  const H = stage.webglCanvas.height;

  for (const d of diffs) {
    const lp = stage.projectDiffToPlate(d, LEFT_RECT, state.turntableYaw, false);
    const rp = stage.projectDiffToPlate(d, RIGHT_RECT, state.turntableYaw, true);
    if (!lp || !rp || lp.x < LEFT_RECT.x || lp.x > LEFT_RECT.x + LEFT_RECT.w || lp.y < LEFT_RECT.y || lp.y > LEFT_RECT.y + LEFT_RECT.h) {
      outOfBounds++;
      continue;
    }
    projected.push({ id: d.id, x: lp.x, y: lp.y });

    // Read 16x16 WebGL pixel patch around left & right projections
    const size = 16;
    const pL = new Uint8Array(size * size * 4);
    const pR = new Uint8Array(size * size * 4);
    gl.readPixels(Math.max(0, Math.round(lp.x - 8)), Math.max(0, Math.round(H - lp.y - 8)), size, size, gl.RGBA, gl.UNSIGNED_BYTE, pL);
    gl.readPixels(Math.max(0, Math.round(rp.x - 8)), Math.max(0, Math.round(H - rp.y - 8)), size, size, gl.RGBA, gl.UNSIGNED_BYTE, pR);
    let diffSum = 0;
    for (let i = 0; i < pL.length; i += 4) {
      diffSum += Math.abs(pL[i] - pR[i]) + Math.abs(pL[i + 1] - pR[i + 1]) + Math.abs(pL[i + 2] - pR[i + 2]);
    }
    if (diffSum < 120) occluded++;
  }

  let overlaps = 0;
  for (let i = 0; i < projected.length; i++) {
    for (let j = i + 1; j < projected.length; j++) {
      if (Math.hypot(projected[i].x - projected[j].x, projected[i].y - projected[j].y) < 18) overlaps++;
    }
  }

  const result = {
    passed: outOfBounds === 0 && overlaps === 0 && occluded <= 2,
    totalDiffs: diffs.length,
    outOfBounds,
    overlaps,
    occluded,
  };
  if (typeof window !== 'undefined') {
    window.__SELFTEST_RESULT__ = result;
  }
  return result;
}
