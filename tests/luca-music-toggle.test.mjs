import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const modulePath = join(root, 'js/luca-music-toggle.js');
const assetPath = join(root, 'assets/audio/luca-background-music.mp3');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const css = readFileSync(join(root, 'css/luca-site-fix.css'), 'utf8');
const musicToggle = existsSync(modulePath) ? require(modulePath) : null;

class FakeElement {
  constructor(tagName, rejectPlay = false) {
    this.tagName = tagName.toUpperCase();
    this.rejectPlay = rejectPlay;
    this.attributes = new Map();
    this.children = [];
    this.listeners = new Map();
    this.parentElement = null;
    this.paused = true;
    this.ended = false;
    this.playCalls = 0;
    this.pauseCalls = 0;
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
    if (name === 'src') this.src = String(value);
    if (name === 'class') this.className = String(value);
  }

  getAttribute(name) { return this.attributes.get(name) ?? null; }
  hasAttribute(name) { return this.attributes.has(name); }
  removeAttribute(name) { this.attributes.delete(name); }
  addEventListener(type, listener) { this.listeners.set(type, listener); }

  async dispatch(type) {
    const listener = this.listeners.get(type);
    if (listener) return listener({ type, target: this });
    return undefined;
  }

  appendChild(child) {
    if (child.parentElement) child.parentElement.removeChild(child);
    this.children.push(child);
    child.parentElement = this;
    return child;
  }

  insertBefore(child, reference) {
    if (child.parentElement) child.parentElement.removeChild(child);
    const index = this.children.indexOf(reference);
    this.children.splice(index < 0 ? this.children.length : index, 0, child);
    child.parentElement = this;
    return child;
  }

  removeChild(child) {
    const index = this.children.indexOf(child);
    if (index >= 0) this.children.splice(index, 1);
    child.parentElement = null;
    return child;
  }

  async play() {
    this.playCalls += 1;
    if (this.rejectPlay === true || (Number.isInteger(this.rejectPlay) && this.playCalls <= this.rejectPlay)) {
      return Promise.reject(new Error('play was rejected'));
    }
    this.paused = false;
    await this.dispatch('play');
    return undefined;
  }

  pause() {
    this.pauseCalls += 1;
    this.paused = true;
    this.dispatch('pause');
  }
}

function createHarness({ rejectPlay = false } = {}) {
  const parent = new FakeElement('div');
  const reserve = new FakeElement('a');
  const menuButton = new FakeElement('button');
  menuButton.setAttribute('data-nav-ham', '');
  const introEnter = new FakeElement('a');
  introEnter.setAttribute('data-luca-intro-enter', '');
  parent.appendChild(reserve);
  parent.appendChild(menuButton);
  const body = new FakeElement('body');
  const created = [];
  const documentListeners = new Map();
  const document = {
    body,
    addEventListener(type, listener) { documentListeners.set(type, listener); },
    removeEventListener(type) { documentListeners.delete(type); },
    async dispatch(type, event = {}) {
      const listener = documentListeners.get(type);
      if (listener) return listener({ type, target: event.target ?? null });
      return undefined;
    },
    createElement(tagName) {
      const element = new FakeElement(tagName, tagName === 'audio' && rejectPlay);
      created.push(element);
      return element;
    },
    querySelector(selector) {
      if (selector === '[data-nav-ham]') return menuButton;
      if (selector === '[data-luca-intro-enter]') return introEnter;
      if (selector === '[data-luca-music-toggle]') return created.find(element => element.hasAttribute('data-luca-music-toggle')) ?? null;
      return null;
    }
  };
  return { document, parent, reserve, menuButton, introEnter, body, created };
}

test('the uploaded Luca music asset and cache-versioned control are present', () => {
  assert.ok(existsSync(assetPath), 'the supplied music must be included in the site assets');
  assert.ok(statSync(assetPath).size > 0, 'the music asset must not be empty');
  assert.ok(html.includes('luca-music-toggle.js?v=20270101-luca-music-v2'), 'the cache-versioned toggle script must be loaded');
  assert.ok(html.includes('luca-site-fix.css?v=20270101-luca-intro-first-paint-v2'), 'the new navigation-control styles must be loaded');
  assert.match(css, /\.luca-nav-controls\s*\{/);
  assert.match(css, /\.luca-audio-toggle\s*\{/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)[\s\S]*?\.luca-audio-toggle\s*\{[^}]*width:\s*clamp\(\s*44px\s*,\s*13\.05vw\s*,\s*52px\s*\)/, 'the audio and menu targets should stay visually aligned on phones');
});

test('initialisation starts music automatically and keeps an accessible toggle beside the menu', () => {
  assert.ok(musicToggle, 'the music toggle module must be available');
  const harness = createHarness();
  const instance = musicToggle.init(harness.document, {});
  assert.ok(instance);

  const { parent, reserve, menuButton, body } = harness;
  const group = parent.children[1];
  const button = instance.button;
  const audio = instance.audio;
  assert.equal(parent.children[0], reserve);
  assert.equal(group.className, 'luca-nav-controls');
  assert.deepEqual(group.children, [button, menuButton]);
  assert.equal(button.getAttribute('aria-label'), 'Pause Luca music');
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(button.type, 'button');
  assert.equal(audio.preload, 'auto');
  assert.equal(audio.loop, true);
  assert.equal(audio.hasAttribute('autoplay'), false);
  assert.equal(audio.getAttribute('src'), '/assets/audio/luca-background-music.mp3');
  assert.equal(audio.paused, false, 'playback should be attempted as the intro starts');
  assert.equal(audio.playCalls, 1);
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(body.children[0], audio);
  assert.equal(musicToggle.init(harness.document, {}), null, 'initialisation should not add duplicate toggles');
});

test('the intro entry gesture retries playback when autoplay is blocked', async () => {
  assert.ok(musicToggle, 'the music toggle module must be available');
  const harness = createHarness({ rejectPlay: 1 });
  const { button, audio } = musicToggle.init(harness.document, {});

  assert.equal(audio.paused, true, 'the simulated browser blocks the initial autoplay attempt');
  assert.equal(button.getAttribute('data-luca-music-error'), null, 'expected autoplay policy rejection should not be shown as an audio error');
  await harness.document.dispatch('click', { target: harness.introEnter });

  assert.equal(audio.paused, false, 'the visitor gesture should start playback while entering from the intro');
  assert.equal(audio.playCalls, 2);
  assert.equal(button.getAttribute('aria-pressed'), 'true');
});

test('the toggle starts playback on request and pauses it on the next press', async () => {
  assert.ok(musicToggle, 'the music toggle module must be available');
  const harness = createHarness({ rejectPlay: 1 });
  const { button, audio } = musicToggle.init(harness.document, {});

  await button.dispatch('click');
  assert.equal(audio.getAttribute('src'), '/assets/audio/luca-background-music.mp3');
  assert.equal(audio.paused, false);
  assert.equal(audio.playCalls, 2);
  assert.equal(button.getAttribute('aria-pressed'), 'true');
  assert.equal(button.getAttribute('aria-label'), 'Pause Luca music');

  await button.dispatch('click');
  assert.equal(audio.paused, true);
  assert.equal(audio.pauseCalls, 1);
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.equal(button.getAttribute('aria-label'), 'Play Luca music');
});

test('playback rejection leaves the toggle available and accessible', async () => {
  assert.ok(musicToggle, 'the music toggle module must be available');
  const harness = createHarness({ rejectPlay: true });
  const { button, audio } = musicToggle.init(harness.document, {});

  await button.dispatch('click');
  assert.equal(audio.paused, true);
  assert.equal(button.getAttribute('aria-pressed'), 'false');
  assert.equal(button.getAttribute('aria-label'), 'Play Luca music');
  assert.equal(button.getAttribute('data-luca-music-error'), 'true');
});
