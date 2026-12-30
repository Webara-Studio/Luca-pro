import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculateLaneOffset, getLaneDirection } = require('../js/luca-story-lanes.js');

test('story lanes alternate between leftward and rightward traffic', () => {
  assert.deepEqual([0, 1, 2, 3].map(getLaneDirection), [-1, 1, -1, 1]);
});

test('a lane is centred when its image row crosses the viewport centre', () => {
  assert.equal(calculateLaneOffset(322, 200, 844, -1), 0);
  assert.equal(calculateLaneOffset(322, 200, 844, 1), 0);
});

test('each lane moves one horizontal pixel per vertical pixel in its assigned direction', () => {
  const leftBefore = calculateLaneOffset(322, 200, 844, -1);
  const leftAfter = calculateLaneOffset(222, 200, 844, -1);
  const rightBefore = calculateLaneOffset(322, 200, 844, 1);
  const rightAfter = calculateLaneOffset(222, 200, 844, 1);

  assert.equal(leftAfter - leftBefore, -100);
  assert.equal(rightAfter - rightBefore, 100);
});

test('off-screen lanes keep moving at the same rate rather than stopping at an edge', () => {
  const leftBefore = calculateLaneOffset(2_000, 200, 844, -1);
  const leftAfter = calculateLaneOffset(1_900, 200, 844, -1);
  const rightBefore = calculateLaneOffset(2_000, 200, 844, 1);
  const rightAfter = calculateLaneOffset(1_900, 200, 844, 1);

  assert.equal(leftAfter - leftBefore, -100);
  assert.equal(rightAfter - rightBefore, 100);
});
