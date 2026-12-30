import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculateTravel, calculateScrollState } = require('../js/luca-horizontal-track.js');

test('mobile photo rail travel never becomes negative', () => {
  assert.equal(calculateTravel(1_850, 390), 1_460);
  assert.equal(calculateTravel(390, 390), 0);
  assert.equal(calculateTravel(320, 390), 0);
});

test('vertical scroll scrubs the photo rail left and clamps at both ends', () => {
  assert.deepEqual(calculateScrollState(900, 1_000, 1_460, 844), {
    progress: 0,
    x: 0,
    sectionHeight: 2_304
  });
  assert.deepEqual(calculateScrollState(1_730, 1_000, 1_460, 844), {
    progress: 0.5,
    x: -730,
    sectionHeight: 2_304
  });
  assert.deepEqual(calculateScrollState(2_900, 1_000, 1_460, 844), {
    progress: 1,
    x: -1_460,
    sectionHeight: 2_304
  });
});

test('zero-travel tracks remain stationary and use one viewport of section height', () => {
  assert.deepEqual(calculateScrollState(1_250, 1_000, 0, 844), {
    progress: 0,
    x: 0,
    sectionHeight: 844
  });
});
