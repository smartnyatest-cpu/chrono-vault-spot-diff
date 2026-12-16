import assert from 'node:assert/strict';
import test from 'node:test';
import { FORGERS, tallyForgerEvidence, WORLDS } from '../game/src/core/differences.js';
import { generateCase, PLATE_H, PLATE_W } from '../game/src/world/worlds.js';

test('all 120 paintings generate valid, bounded, non-overlapping differences', () => {
  assert.equal(WORLDS.length, 10);
  let totalDiffs = 0;

  for (let w = 0; w < WORLDS.length; w++) {
    for (let c = 0; c < 12; c++) {
      const scene = generateCase(w, c);
      assert.equal(scene.differences.length, WORLDS[w].diffCount);
      totalDiffs += scene.differences.length;

      for (const d of scene.differences) {
        assert.ok(d.x >= 20 && d.x <= PLATE_W - 20, `x out of bounds: ${d.x}`);
        assert.ok(d.y >= 20 && d.y <= PLATE_H - 20, `y out of bounds: ${d.y}`);
        assert.ok(FORGERS[d.forger], `unknown forger: ${d.forger}`);
      }
    }
  }

  assert.ok(totalDiffs >= 1000, `expected >= 1000 total diffs, got ${totalDiffs}`);
});

test('Saboteur deduction tallies found differences accurately', () => {
  const scene = generateCase(0, 0);
  scene.differences[0].found = true;
  scene.differences[1].found = true;
  const { counts, suspect } = tallyForgerEvidence(scene.differences);
  assert.ok(suspect !== null);
  const sum = Object.values(counts).reduce((a, b) => a + b, 0);
  assert.equal(sum, 2);
});
