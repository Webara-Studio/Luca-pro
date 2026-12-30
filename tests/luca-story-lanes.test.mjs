import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculateLaneOffset, getLaneDirection, init } = require('../js/luca-story-lanes.js');

function createStoryHarness({ reducedMotion = false, supportsIntersectionObserver = true } = {}) {
  const classes = new Set();
  const classList = {
    add: (...names) => names.forEach(name => classes.add(name)),
    remove: (...names) => names.forEach(name => classes.delete(name)),
    contains: name => classes.has(name),
  };
  const frame = {
    dataset: {},
    style: { setProperty() {}, removeProperty() {} },
    querySelector: () => ({}),
    getBoundingClientRect: () => ({ top: 300, height: 200, width: 140 }),
  };
  const section = { classList, querySelectorAll: () => [frame] };
  const mobileQuery = { matches: true, addEventListener() {}, removeEventListener() {} };
  const reducedQuery = { matches: reducedMotion, addEventListener() {}, removeEventListener() {} };
  let observer;
  class FakeIntersectionObserver {
    constructor(callback, options) {
      observer = { callback, options, disconnected: false };
    }
    observe(target) { observer.target = target; }
    disconnect() { observer.disconnected = true; }
  }
  const win = {
    innerWidth: 390,
    innerHeight: 844,
    document: { documentElement: { clientHeight: 844 } },
    matchMedia: query => query.includes('max-width') ? mobileQuery : reducedQuery,
    addEventListener() {},
    removeEventListener() {},
    requestAnimationFrame: callback => { callback(); return 1; },
    cancelAnimationFrame() {},
    ...(supportsIntersectionObserver ? { IntersectionObserver: FakeIntersectionObserver } : {}),
  };
  const documentObject = { querySelector: () => section };
  return { section, frame, get observer() { return observer; }, start: () => init(documentObject, win) };
}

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

test('mobile story background starts foliage drift after the section enters view', () => {
  const harness = createStoryHarness();
  const cleanup = harness.start();

  assert.equal(harness.section.classList.contains('luca-story-atmosphere-ready'), true);
  assert.equal(harness.section.classList.contains('luca-story-atmosphere-visible'), false);
  harness.observer.callback([{ isIntersecting: true }]);
  assert.equal(harness.section.classList.contains('luca-story-atmosphere-visible'), true);
  cleanup();
});

test('reduced motion keeps story foliage still without arming intersection motion', () => {
  const harness = createStoryHarness({ reducedMotion: true });
  harness.start();

  assert.equal(harness.section.classList.contains('luca-story-atmosphere'), true);
  assert.equal(harness.section.classList.contains('luca-story-atmosphere-ready'), false);
  assert.equal(harness.section.classList.contains('luca-story-atmosphere-visible'), false);
  assert.equal(harness.section.classList.contains('luca-scroll-lanes'), false);
});

test('missing IntersectionObserver leaves the approved background visible statically', () => {
  const harness = createStoryHarness({ supportsIntersectionObserver: false });
  harness.start();

  assert.equal(harness.section.classList.contains('luca-story-atmosphere'), true);
  assert.equal(harness.section.classList.contains('luca-story-atmosphere-ready'), false);
  assert.equal(harness.section.classList.contains('luca-story-atmosphere-visible'), false);
});
