import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const controllerPath = join(root, 'js/luca-hero-video-controller.js');
const controller = existsSync(controllerPath) ? require(controllerPath) : null;

function createHarness({ reducedMotion = false, saveData = false, mobile = false, rejectFirst = false } = {}) {
  const listeners = new Map();
  const documentListeners = new Map();
  const attributes = new Map();
  const introEntry = { contains: target => target?.insideIntro === true };
  const documentRef = {
    querySelector(selector) {
      return selector === '[data-luca-intro-enter]' || selector === '.transition-w .transition-btn a' ? introEntry : null;
    },
    addEventListener(type, callback, capture) { documentListeners.set(type, { callback, capture }); },
    removeEventListener(type) { documentListeners.delete(type); }
  };
  const video = {
    paused: true,
    muted: false,
    loop: false,
    playsInline: false,
    preload: 'auto',
    readyState: 0,
    playCalls: 0,
    pauseCalls: 0,
    addEventListener(type, callback) {
      const entries = listeners.get(type) ?? [];
      entries.push(callback);
      listeners.set(type, entries);
    },
    removeEventListener(type, callback) {
      listeners.set(type, (listeners.get(type) ?? []).filter(entry => entry !== callback));
    },
    setAttribute(name, value) { attributes.set(name, value); },
    load() { this.loadCalls = (this.loadCalls ?? 0) + 1; },
    async play() {
      this.playCalls += 1;
      if (rejectFirst && this.playCalls === 1) throw new Error('autoplay blocked');
      this.paused = false;
      for (const callback of listeners.get('play') ?? []) callback();
    },
    pause() {
      this.pauseCalls += 1;
      this.paused = true;
      for (const callback of listeners.get('pause') ?? []) callback();
    }
  };
  const button = {
    dataset: {},
    hidden: false,
    addEventListener(type, callback) { listeners.set(`button:${type}`, [callback]); },
    removeEventListener(type) { listeners.delete(`button:${type}`); },
    setAttribute(name, value) { attributes.set(name, value); },
    getAttribute(name) { return attributes.get(name) ?? null; },
    click() { return listeners.get('button:click')?.[0]?.({ preventDefault() {} }); }
  };
  const wrapper = {
    dataset: {},
    querySelector(selector) {
      if (selector === '[data-luca-hero-video]') return video;
      if (selector === '[data-luca-hero-video-toggle]') return button;
      return null;
    }
  };
  const browser = {
    document: documentRef,
    navigator: { connection: { saveData } },
    matchMedia(query) {
      return { matches: query.includes('prefers-reduced-motion') ? reducedMotion : query.includes('max-width') ? mobile : false };
    }
  };
  return { wrapper, video, button, browser, attributes, documentListeners, introEntry };
}

test('hero video starts muted, inline and looping, with a persistent accessible pause/resume toggle', async () => {
  assert.ok(controller, 'the Luca hero-video controller must exist');
  const { wrapper, video, button, browser, attributes } = createHarness();
  controller.init(wrapper, browser);
  await Promise.resolve();

  assert.equal(video.muted, true);
  assert.equal(video.loop, true);
  assert.equal(video.playsInline, true);
  assert.equal(video.preload, 'auto');
  assert.equal(video.playCalls, 1);
  assert.equal(button.hidden, false);
  assert.equal(attributes.get('aria-label'), 'Pause Luca hero video');
  assert.equal(attributes.get('aria-pressed'), 'true');

  await button.click();
  assert.equal(video.pauseCalls, 1);
  assert.equal(attributes.get('aria-label'), 'Play Luca hero video');
  assert.equal(attributes.get('aria-pressed'), 'false');

  await button.click();
  assert.equal(video.playCalls, 2);
  assert.equal(attributes.get('aria-label'), 'Pause Luca hero video');
});

test('reduced-motion visitors see the poster until they explicitly start the video', async () => {
  assert.ok(controller, 'the Luca hero-video controller must exist');
  const { wrapper, video, button, browser, attributes } = createHarness({ reducedMotion: true });
  controller.init(wrapper, browser);

  assert.equal(video.playCalls, 0);
  assert.equal(video.preload, 'none');
  assert.equal(button.hidden, false);
  assert.equal(attributes.get('aria-label'), 'Play Luca hero video');

  await button.click();
  assert.equal(video.playCalls, 1);
  assert.equal(video.preload, 'auto');
  assert.equal(attributes.get('aria-label'), 'Pause Luca hero video');
});

test('data-saver visitors are not forced to fetch the hero video', async () => {
  assert.ok(controller, 'the Luca hero-video controller must exist');
  const { wrapper, video, button, browser } = createHarness({ saveData: true });
  controller.init(wrapper, browser);
  assert.equal(video.playCalls, 0);
  assert.equal(video.preload, 'none');
  await button.click();
  assert.equal(video.playCalls, 1);
});

test('a rejected autoplay attempt retries from the trusted intro-entry click', async () => {
  assert.ok(controller, 'the Luca hero-video controller must exist');
  const { wrapper, video, button, browser, attributes, documentListeners, introEntry } = createHarness({ rejectFirst: true });
  controller.init(wrapper, browser);
  await Promise.resolve();
  assert.equal(video.playCalls, 1);
  assert.equal(attributes.get('aria-label'), 'Play Luca hero video');

  const introClick = documentListeners.get('click');
  assert.equal(introClick.capture, true);
  introClick.callback({ target: { insideIntro: false } });
  assert.equal(video.playCalls, 1, 'a click outside the intro must not restart media');
  introClick.callback({ target: introEntry });
  assert.equal(video.loadCalls, 1);
  assert.equal(video.playCalls, 2);
  await Promise.resolve();
  assert.equal(attributes.get('aria-label'), 'Pause Luca hero video');
  assert.equal(button.hidden, false);
});

test('hero video initialisation is idempotent', () => {
  assert.ok(controller, 'the Luca hero-video controller must exist');
  const { wrapper, video, browser } = createHarness();
  controller.init(wrapper, browser);
  controller.init(wrapper, browser);
  assert.equal(video.playCalls, 1);
});
