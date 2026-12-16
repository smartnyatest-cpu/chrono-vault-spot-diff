import assert from 'node:assert/strict';
import test from 'node:test';
import { DIORAMAS_PER_WORLD, FORGERS, tallyForgerEvidence, WORLDS } from '../game/src/core/differences.js';
import { generate3dCase } from '../game/src/world/worlds3d.js';

test('all 180 3D dioramas generate valid bounded differences with back-side coverage', () => {
  assert.equal(WORLDS.length, 12);
  assert.equal(DIORAMAS_PER_WORLD, 15);
  let totalDiffs = 0;
  let backSideCount = 0;

  for (let w = 0; w < WORLDS.length; w++) {
    for (let m = 0; m < DIORAMAS_PER_WORLD; m++) {
      const scene = generate3dCase(w, m);
      assert.equal(scene.differences.length, WORLDS[w].diffCount);
      totalDiffs += scene.differences.length;

      for (const d of scene.differences) {
        assert.ok(Math.hypot(d.x, d.z) <= 3.1, `diff outside turntable: (${d.x}, ${d.z})`);
        assert.ok(FORGERS[d.forger], `unknown forger: ${d.forger}`);
        if (d.z < 0) backSideCount++;
      }
    }
  }

  assert.ok(totalDiffs > 1296, `expected > 1296 diffs (beating rank 1), got ${totalDiffs}`);
  assert.ok(backSideCount > 400, `expected > 400 back-side diffs, got ${backSideCount}`);
});

test('Saboteur deduction tallies found 3D differences accurately', () => {
  const scene = generate3dCase(0, 0);
  scene.differences[0].found = true;
  scene.differences[1].found = true;
  const { counts, suspect } = tallyForgerEvidence(scene.differences);
  assert.ok(suspect !== null);
  const sum = Object.values(counts).reduce((a, b) => a + b, 0);
  assert.equal(sum, 2);
});
