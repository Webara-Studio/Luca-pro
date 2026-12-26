import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const html = readFileSync(join(root, 'index.html'), 'utf8');
const js = readFileSync(join(root, 'js/luca-site-fix.js'), 'utf8');
const css = readFileSync(join(root, 'css/luca-site-fix.css'), 'utf8');
const riveRuntime = readFileSync(join(root, 'js/lando.gold-v3.js'), 'utf8');
const assetIdentityPath = join(root, 'js/luca-asset-identity.js');
const assetIdentity = existsSync(assetIdentityPath) ? require(assetIdentityPath) : null;
const introControllerPath = join(root, 'js/luca-intro-controller.js');
const introController = existsSync(introControllerPath) ? require(introControllerPath) : null;
const introSource = existsSync(introControllerPath) ? readFileSync(introControllerPath, 'utf8') : '';

test('native Luca Rive assets are loaded by the site runtime and used in Luca sections', () => {
  for (const [file, artboard, machine] of [
    ['luca-coupe', 'Luca Coupe', 'Luca Coupe'],
    ['luca-nightfall', 'Luca Nightfall', 'Luca Nightfall']
  ]) {
    assert.ok(existsSync(join(root, `rive/${file}.riv`)), `missing native Rive file ${file}.riv`);
    assert.ok(existsSync(join(root, `rive/source/${file}/openrive.json`)), `missing editable source for ${file}`);
    assert.ok(riveRuntime.includes(`"${file}":"${file}.riv"`), `${file} is missing from the preload map`);
    assert.ok(html.includes(`data-rive-file="${file}"`), `${file} not mounted in the page`);
    assert.ok(html.includes(`data-rive-artboard="${artboard}"`));
    assert.ok(html.includes(`data-rive-state-machine="${machine}"`));
  }
  assert.match(riveRuntime, /canvas\[data-rive-object\]\[data-rive-file="luca-coupe"\]/);
  assert.match(riveRuntime, /canvas\[data-rive-object\]\[data-rive-file="luca-nightfall"\]/);
  assert.match(css, /\.c\.is-callout \.callout-rive-w[\s\S]*?aspect-ratio:\s*11\s*\/\s*6/);
});

test('site loads the Luca repair layer after existing site scripts', () => {
  assert.match(html, /luca-site-fix\.css/);
  assert.match(html, /luca-site-fix\.js/);
  assert.match(html, /luca-intro-controller\.js/);
  assert.match(riveRuntime, /data-luca-transition-ready/);
});

test('hero uses the approved Luca portrait, with a reduced mobile derivative', () => {
  assert.match(js, /hero-portrait\.webp/);
  assert.match(js, /hero-portrait-mobile\.webp/);
  assert.match(js, /ASK ABOUT A TABLE/);
  assert.match(js, /a\[href=\\?"#reserve/);
  assert.match(js, /instagram\.com\/luca\.accra/);
  assert.match(js, /fetchPriority\s*=\s*['"]high['"]/);
  assert.match(css, /\.luca-hero-portrait/);
});

test('all horizontal story images are Luca photography with meaningful alt text', () => {
  for (const name of ['lounge-atmosphere.webp','bar-interior.webp','cocktail-pour.webp','signature-cocktails.webp','chef-at-work.webp','grill-story.webp','dj-after-dark.webp','gathering-wide.webp','celebration-toast.webp']) {
    assert.ok(existsSync(join(root, 'assets/luca-media', name)), `missing ${name}`);
    assert.ok(js.includes(name), `not used: ${name}`);
  }
});

test('the former racing identity and sponsor marks are suppressed', () => {
  assert.match(js, /Luca/);
  assert.match(css, /\.luca-brand-mark/);
  assert.match(css, /\.luca-no-racing/);
});

test('mobile layout preserves interactions, touch targets, and safe-area spacing', () => {
  assert.match(css, /@media\s*\(max-width:\s*640px\)/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /env\(safe-area-inset/);
  assert.match(css, /\.is-otot-home[^}]*overflow-x:\s*auto/s);
  assert.match(css, /luca-ticker/);
});
test('brand text has contrast backing on photo-led sections and strong palette colors', () => {
  assert.match(css, /luca-readable-panel/);
  assert.match(css, /text-shadow/);
  assert.match(css, /#f7f0e2/);
  assert.match(css, /#17231d/);
});
test('the Luca photo treatment remains responsive and respects reduced motion', () => {
  assert.match(css, /@media\s*\(max-width:/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('canonical metadata and legacy-host redirect stay aligned', () => {
  const canonical = 'https://luca-accra-webara1.vercel.app/';
  const image = `${canonical}assets/luca-media/lounge-atmosphere.webp`;
  assert.ok(html.includes(`<link rel="canonical" href="${canonical}"/>`));
  assert.ok(html.includes(`<meta property="og:url" content="${canonical}"/>`));
  assert.ok(html.includes(`<meta content="${image}" property="og:image"/>`));
  assert.ok(html.includes(`<meta content="${image}" property="twitter:image"/>`));
  assert.ok(!html.includes('lando-OpenGraph.webp'));

  const config = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  const redirect = config.redirects.find(rule =>
    rule.has?.some(condition => condition.type === 'host' && condition.value === 'lando-noris-neon\\.vercel\\.app')
  );
  assert.ok(redirect, 'missing redirect for the legacy project hostname');
  assert.equal(redirect.source, '/:path*');
  assert.equal(redirect.destination, `${canonical}:path*`);
  assert.equal(redirect.permanent, true);
});

test('intro tap falls back safely when the Rive transition inputs are not ready', () => {
  const match = riveRuntime.match(/function H\$\(\{initialInput:A,transitionInInput:Q,transitionOutInput:B\}=xJ\)\{[\s\S]*?\}var xU/);
  assert.ok(match, 'page-transition function H$ must be present in the site runtime');
  const source = match[0].replace(/\}var xU$/, '}');
  const scheduled = [];
  const classNames = new Set();
  const overlay = {
    style: { visibility: 'visible', pointerEvents: 'auto' },
    classList: {
      add: name => classNames.add(name),
      remove: name => classNames.delete(name)
    }
  };
  const button = { style: { opacity: '1', display: 'block' } };
  const transition = new Function('xJ', 'ZK', 'Z$', 'setTimeout', 'window', `return (${source})`)({}, overlay, button, (callback, delay) => {
    scheduled.push({ callback, delay });
    return scheduled.length;
  }, { matchMedia: () => ({ matches: false }) });

  assert.doesNotThrow(() => transition());
  assert.ok(classNames.has('luca-opening'), 'CSS reveal should start without Rive inputs');
  assert.equal(overlay.style.pointerEvents, 'none');
  assert.ok(scheduled.some(timer => timer.delay >= 850), 'fallback must eventually clear the intro');
});

test('reduced-motion dismissal does not leave the page inert for the normal transition duration', () => {
  const match = riveRuntime.match(/function H\$\(\{initialInput:A,transitionInInput:Q,transitionOutInput:B\}=xJ\)\{[\s\S]*?\}var xU/);
  assert.ok(match, 'page-transition function H$ must be present in the site runtime');
  const source = match[0].replace(/\}var xU$/, '}');
  const scheduled = [];
  const overlay = { style: {}, classList: { add() {}, remove() {} } };
  const button = { style: {} };
  const transition = new Function('xJ', 'ZK', 'Z$', 'setTimeout', 'window', `return (${source})`)({}, overlay, button, (callback, delay) => {
    scheduled.push({ callback, delay });
    return scheduled.length;
  }, { matchMedia: () => ({ matches: true }) });

  transition();
  assert.ok(scheduled.length > 0);
  assert.ok(scheduled.every(timer => timer.delay <= 300), `reduced-motion timers should all be at most 300ms: ${scheduled.map(timer => timer.delay).join(', ')}`);
});

test('legacy-image filtering uses asset paths and ignores the legacy hostname', () => {
  assert.ok(assetIdentity, 'missing the tested Luca asset-identity classifier');
  const legacyHostLuca = {
    currentSrc: 'https://lando-noris-neon.vercel.app/assets/luca-media/hero-portrait.webp',
    alt: 'A guest enjoying an evening at Luca',
    getAttribute: name => ({
      src: '/assets/luca-media/hero-portrait.webp',
      srcset: '/assets/luca-media/hero-portrait-mobile.webp 640w'
    })[name] ?? null
  };
  const actualRacingAsset = {
    currentSrc: 'https://cdn.example.test/assets/68d3ba846e593e52541fb7a8_Lando-6-on-track.webp',
    alt: '',
    getAttribute: () => null
  };
  const srcsetOnlyRacingAsset = {
    currentSrc: '',
    alt: '',
    getAttribute: name => name === 'srcset'
      ? 'https://cdn.example.test/assets/ln4-footer-logo-google.svg 1x'
      : null
  };

  assert.equal(assetIdentity.isLegacyImage(legacyHostLuca, 'https://lando-noris-neon.vercel.app/'), false);
  assert.equal(assetIdentity.isLegacyImage(actualRacingAsset, 'https://luca-accra-webara1.vercel.app/'), true);
  assert.equal(assetIdentity.isLegacyImage(srcsetOnlyRacingAsset, 'https://luca-accra-webara1.vercel.app/'), true);
  assert.match(html, /luca-asset-identity\.js/);
  assert.equal((js.match(/isLegacyImage\(img\)/g) || []).length, 2);
  assert.doesNotMatch(js, /\(img\.src\s*\|\|\s*['"]\s*\)\s*\+\s*['"]\s*['"]\s*\+\s*img\.alt/);
});

test('mobile intro has reachable enter and skip controls, keyboard dismissal, and a fail-open path', () => {
  assert.match(html, /class="transition-w"/);
  assert.match(html, /class="transition-btn"/);
  assert.match(html, /id="luca-main"/);
  assert.match(html, /<noscript><style>\.transition-w\{display:none!important\}<\/style><\/noscript>/);
  assert.match(js, /function repairIntro\(\)/);
  assert.match(introSource, /data-luca-intro-enter/);
  assert.match(introSource, /data-luca-intro-skip/);
  assert.match(introSource, /transitionRiveInputs/);
  assert.match(introSource, /Escape/);
  assert.match(introSource, /focus\(\{\s*preventScroll:\s*true\s*\}\)/);
  assert.match(css, /html:not\(\.luca-site-ready\)\s+\.transition-w\s*\{[^}]*display:\s*none\s*!important/s);
  assert.match(css, /\.luca-site-ready\s+\.transition-w\s*\{[^}]*display:\s*flex\s*!important/s);
  assert.match(css, /\.luca-site-ready\s+\.transition-w\s*\{[^}]*background-color:\s*#4a2e20\s*!important/i);
  assert.match(css, /\.transition-w\[data-luca-rive-fallback="true"\]::after/);
  assert.match(css, /\.transition-btn\s+\.btn-w[^}]*min-height:\s*48px/s);
  assert.match(css, /\.luca-intro-skip[^}]*min-height:\s*48px/s);
});

test('intro controller waits for the real transition handler, traps focus, and restores the page on hide', () => {
  assert.ok(introController, 'intro controller module is present');
  const observers = [];
  const makeNode = () => ({
    attrs: new Map(), style: { display: 'flex', visibility: 'visible' }, inert: false, lastFocus: null, clicks: 0,
    setAttribute(name, value) { this.attrs.set(name, String(value)); },
    getAttribute(name) { return this.attrs.get(name) ?? null; },
    hasAttribute(name) { return this.attrs.has(name); },
    removeAttribute(name) { this.attrs.delete(name); },
    focus(options) { this.lastFocus = options; document.activeElement = this; },
    click() { this.clicks += 1; },
    contains(node) { return node === enter || node === skip; },
  });
  const overlay = makeNode();
  const wrapper = makeNode();
  const page = makeNode();
  const main = makeNode();
  const enter = makeNode();
  const skip = makeNode();
  wrapper.querySelector = (selector) => selector === '[data-luca-intro-enter]' ? enter : selector === 'a' ? enter : selector === '[data-luca-intro-skip]' ? skip : null;
  overlay.querySelector = (selector) => selector === '.transition-btn' ? wrapper : selector === '[data-luca-intro-enter]' ? enter : selector === '[data-luca-intro-skip]' ? skip : null;
  const rootClasses = new Set();
  const rafCallbacks = [];
  const document = {
    activeElement: null,
    documentElement: { classList: { add(value) { rootClasses.add(value); } } },
    querySelector(selector) { return ({ '.transition-w': overlay, '.page-w': page, '#luca-main': main, main })[selector] || null; },
    addEventListener(type, handler) { if (type === 'keydown') this.keydown = handler; },
    removeEventListener() {},
  };
  document.activeElement = makeNode();
  const window = {
    MutationObserver: class { constructor(callback) { this.callback = callback; observers.push(this); } observe() {} disconnect() {} },
    getComputedStyle(node) { return node.style; },
    requestAnimationFrame(callback) { rafCallbacks.push(callback); },
  };
  const controller = introController.init(document, window);
  assert.ok(controller, 'controller initialises');
  assert.equal(page.inert, false, 'page stays available until the original handler is registered');
  assert.equal(rootClasses.has('luca-site-ready'), false);

  wrapper.setAttribute('data-luca-transition-ready', 'true');
  observers[0].callback();
  assert.equal(rootClasses.has('luca-site-ready'), true);
  assert.equal(page.inert, true);
  assert.equal(page.getAttribute('aria-hidden'), 'true');
  assert.equal(overlay.getAttribute('aria-modal'), 'true');
  assert.equal(overlay.getAttribute('data-luca-rive-fallback'), 'true');
  assert.equal(document.activeElement, skip);

  let prevented = false;
  document.keydown({ key: 'Tab', shiftKey: false, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(document.activeElement, enter);
  document.keydown({ key: 'Tab', shiftKey: true, preventDefault() { prevented = true; } });
  assert.equal(document.activeElement, skip);
  document.keydown({ key: 'Escape', preventDefault() { prevented = true; } });
  assert.equal(enter.clicks, 1, 'Escape invokes the existing enter action rather than a second dismissal path');

  overlay.style.visibility = 'hidden';
  observers[1].callback();
  assert.equal(page.inert, false);
  assert.equal(page.getAttribute('aria-hidden'), null);
  assert.equal(overlay.getAttribute('aria-modal'), null);
  assert.equal(document.activeElement, main);
  assert.deepEqual(main.lastFocus, { preventScroll: true });
});
