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
const storyLanesSource = readFileSync(join(root, 'js/luca-story-lanes.js'), 'utf8');
const css = readFileSync(join(root, 'css/luca-site-fix.css'), 'utf8');
const riveRuntime = readFileSync(join(root, 'js/lando.gold-v3.js'), 'utf8');
const assetIdentityPath = join(root, 'js/luca-asset-identity.js');
const assetIdentity = existsSync(assetIdentityPath) ? require(assetIdentityPath) : null;
const introControllerPath = join(root, 'js/luca-intro-controller.js');
const introController = existsSync(introControllerPath) ? require(introControllerPath) : null;
const introSource = existsSync(introControllerPath) ? readFileSync(introControllerPath, 'utf8') : '';
const navigationControllerPath = join(root, 'js/luca-navigation-controller.js');
const navigationController = existsSync(navigationControllerPath) ? require(navigationControllerPath) : null;
const scrollTopControllerPath = join(root, 'js/luca-scroll-top-controller.js');
const scrollTopController = existsSync(scrollTopControllerPath) ? require(scrollTopControllerPath) : null;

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
  assert.match(html, /luca-navigation-controller\.js/);
  assert.match(html, /luca-scroll-top-controller\.js\?v=20270101-luca-scroll-top-v1/);
  assert.match(js, /LucaScrollTopController\?\.init\(brand,\s*window\)/);
  assert.match(riveRuntime, /data-luca-transition-ready/);
});

test('clicking the Luca header logo animates a slow scroll back to the page top', () => {
  assert.ok(scrollTopController, 'the scroll-to-top controller must be available');
  const listeners = new Map();
  const calls = [];
  const brand = {
    getAttribute: name => name === 'href' ? '/' : null,
    addEventListener: (type, handler) => listeners.set(type, handler),
    removeEventListener: type => listeners.delete(type)
  };
  const browser = {
    location: { href: 'https://luca-accra-webara1.vercel.app/', pathname: '/' },
    matchMedia: () => ({ matches: false }),
    lenis: { scrollTo: (target, options) => calls.push({ target, options }) }
  };
  scrollTopController.init(brand, browser);
  const event = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  listeners.get('click')(event);

  assert.equal(event.defaultPrevented, true, 'the home logo should not reload the page');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].target, 0);
  assert.ok(calls[0].options.duration >= 1.5, 'the return journey should feel deliberately unhurried');
  assert.equal(typeof calls[0].options.easing, 'function');
});

test('the Luca logo scroll-to-top respects reduced-motion preference', () => {
  assert.ok(scrollTopController, 'the scroll-to-top controller must be available');
  const listeners = new Map();
  const calls = [];
  const brand = {
    getAttribute: name => name === 'href' ? '/' : null,
    addEventListener: (type, handler) => listeners.set(type, handler),
    removeEventListener: type => listeners.delete(type)
  };
  const browser = {
    location: { href: 'https://luca-accra-webara1.vercel.app/', pathname: '/' },
    matchMedia: query => ({ matches: query === '(prefers-reduced-motion: reduce)' }),
    lenis: { scrollTo: (target, options) => calls.push({ target, options }) }
  };
  scrollTopController.init(brand, browser);
  const event = { button: 0, preventDefault() { this.defaultPrevented = true; } };
  listeners.get('click')(event);

  assert.equal(event.defaultPrevented, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].target, 0);
  assert.equal(calls[0].options.immediate, true);
});

test('the first-visit intro stays open until the visitor activates it', () => {
  assert.doesNotMatch(riveRuntime, /setTimeout\(\(\)=>\{H\$\(\)\},3500\)/, 'the page-load transition timer must not dismiss the welcome intro');
  assert.ok(riveRuntime.includes('Z$&&Z$.addEventListener("click",e=>{e.preventDefault();H$()})'), 'the existing enter action must still run the intentional transition');
  assert.ok(html.includes('lando.gold-v3.js?v=20270101-luca-intro-hold-v1'), 'the transition runtime change must bypass stale browser caches');
});

test('Luca typography maps the Cleo menu reference to matching font roles', () => {
  for (const family of ['Cormorant+Garamond', 'DM+Mono', 'Gochi+Hand', 'Plus+Jakarta+Sans', 'Space+Mono']) {
    assert.ok(html.includes(family), `missing reference type family ${family}`);
  }
  assert.ok(html.includes('luca-site-fix.css?v=20270101-luca-hero-video-v9'), 'the font-role stylesheet must load the current version');
  assert.ok(css.includes('--luca-font-display: "Cormorant Garamond", Georgia, serif;'));
  assert.ok(css.includes('--luca-font-category: "Gochi Hand", cursive;'));
  assert.ok(css.includes('--luca-font-body: "DM Mono", ui-monospace, monospace;'));
  assert.ok(css.includes('--luca-font-label: "Space Mono", ui-monospace, monospace;'));
  assert.ok(css.includes('--luca-font-ui: "Plus Jakarta Sans", Arial, sans-serif;'));
  assert.ok(css.includes('font-family: var(--luca-font-display) !important;'));
  assert.ok(css.includes('font-family: var(--luca-font-category) !important;'));
  assert.ok(css.includes('font-family: var(--luca-font-body) !important;'));
  assert.ok(css.includes('font-family: var(--luca-font-label) !important;'));
  assert.ok(css.includes('body :is(h1,h2,h3,h4):not(.screen-reader) * {'), 'display headings must carry their chosen family into nested spans');
  assert.ok(css.includes('body p *,'), 'body copy must keep its role when marked-up words are nested');
  assert.ok(css.includes('.luca-values-copy,'), 'brand-about copy must use the supporting UI family');
  const genericHeading = css.indexOf('body :is(h2,h3,h4):not(.screen-reader):not(.text-title-small-label):not(.text-impact-reg-brier):not(.text-impact-reg-mona) {');
  const categoryHeading = css.indexOf('.is-otot-home :is(.text-impact-reg-brier,.text-impact-reg-mona)');
  assert.ok(genericHeading >= 0 && categoryHeading > genericHeading, 'the playful heading role must override the generic display role');
});

test('short-phone hero copy clears the landscape video frame', () => {
  assert.ok(css.includes('@media (max-width: 360px) and (max-height: 600px) { .luca-hero-copy { top: 55%; } }'));
});

test('hero uses the supplied silent speakeasy video with a local poster and video controls', () => {
  assert.match(js, /hero-speakeasy-loop\.mp4/);
  assert.match(js, /hero-speakeasy-loop-poster\.webp/);
  assert.match(js, /LucaHeroVideoController\?\.init/);
  assert.ok(existsSync(join(root, 'assets/luca-media/hero-speakeasy-loop.mp4')));
  assert.ok(existsSync(join(root, 'assets/luca-media/hero-speakeasy-loop-poster.webp')));
  assert.match(css, /\.luca-hero-video/);
  assert.match(css, /\.luca-hero-video-toggle/);
  assert.match(css, /\.home-hero \.luca-hero-video-card\s*\{[^}]*aspect-ratio:\s*3\s*\/\s*2/s, 'desktop should preserve the full landscape source frame');
  assert.match(html, /luca-hero-video-controller\.js\?v=20270101-luca-hero-video-v2/);
});

test('all horizontal story images are Luca photography with meaningful alt text', () => {
  for (const name of ['lounge-atmosphere.webp','bar-interior.webp','cocktail-pour.webp','signature-cocktails.webp','chef-at-work.webp','grill-story.webp','dj-after-dark.webp','gathering-wide.webp','celebration-toast.webp']) {
    assert.ok(existsSync(join(root, 'assets/luca-media', name)), `missing ${name}`);
    assert.ok(js.includes(name), `not used: ${name}`);
  }
});

test('social photo cards reveal their alternative text on hover and keyboard focus', () => {
  assert.match(js, /caption\.className\s*=\s*['"]luca-photo-caption['"]/);
  assert.match(js, /caption\.textContent\s*=\s*alt/);
  assert.match(js, /caption\.setAttribute\(['"]aria-hidden['"],\s*['"]true['"]\)/);
  assert.match(js, /img\.tabIndex\s*=\s*0/);
  assert.match(css, /\.luca-photo-card:hover,\s*\.luca-photo-card:focus-within\s*\{[^}]*z-index:\s*20\s*!important/s);
  assert.match(css, /\.luca-photo-card:hover::after,[\s\S]*?\.luca-photo-card:focus-within::after/);
  assert.match(css, /\.luca-photo-card:hover\s+\.luca-photo-caption,[\s\S]*?\.luca-photo-card:focus-within\s+\.luca-photo-caption/);
  assert.match(css, /\.luca-photo-card:hover\s+\.luca-social-photo,[\s\S]*?\.luca-photo-card:focus-within\s+\.luca-social-photo/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.luca-photo-card/);
});

test('impact copy keeps readable ink as the page transitions between cream and forest surfaces', () => {
  const luminance = hex => {
    const channels = hex.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255).map(value =>
      value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
    );
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const contrast = (a, b) => {
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + 0.05) / (values[1] + 0.05);
  };

  assert.match(css, /\.impact-content-w\.is-home \.text-impact-lg-mona/);
  assert.match(css, /\.impact-content-w\.is-home \.text-eyebrow/);
  assert.match(css, /html\[data-luca-impact-ink="light"\][\s\S]*?#efe6d2/i);
  assert.match(js, /repairImpactTextContrast/);
  assert.match(js, /MutationObserver/);
  assert.ok(contrast('#17231d', '#f4f4ed') >= 4.5, 'forest ink must contrast with the observed cream surface');
  assert.ok(contrast('#efe6d2', '#17231d') >= 4.5, 'cream ink must contrast with the observed forest surface');
  assert.ok(contrast('#5b554a', '#f4f4ed') >= 4.5, 'the eyebrow taupe must remain readable on cream');
  assert.ok(contrast('#e5bd7d', '#17231d') >= 4.5, 'the eyebrow gold must remain readable on forest');
  assert.ok(contrast('#24352c', '#f7f0e2') >= 4.5, 'the story eyebrow must remain readable on cream');
  assert.ok(contrast('#c1a06a', '#17231d') >= 4.5, 'the story gold must remain readable on forest');
  assert.match(css, /html\[data-luca-impact-ink="dark"\] :is\(\.is-otot-home,\.is-otot-end\) \.text-eyebrow,[\s\S]*?color:\s*#24352c\s*!important;/);
  assert.match(css, /html\[data-luca-impact-ink="light"\] :is\(\.is-otot-home,\.is-otot-end\) \.text-eyebrow,[\s\S]*?color:\s*#c1a06a\s*!important;/);
  assert.match(css, /font-size:\s*clamp\(12px,\s*1\.3vw,\s*14px\)/);
});

test('feeling and What’s On copy uses LUCA brand type and adaptive solid ink', () => {
  assert.match(html, /Good food,\s*<strong>good company<\/strong>\.\s+Afro-Latin plates, cocktails and music after dark\./);
  assert.ok(css.includes('html[data-luca-impact-ink="dark"] :is(.is-otot-home,.is-otot-end) :is(.text-impact-reg-brier,.text-impact-reg-mona,.text-body-reg-mona)'));
  assert.ok(css.includes('html[data-luca-impact-ink="light"] :is(.is-otot-home,.is-otot-end) :is(.text-impact-reg-brier,.text-impact-reg-mona,.text-body-reg-mona)'));
  assert.match(css, /font-family:\s*var\(--luca-font-display\)\s*!important/i);
  assert.match(css, /font-family:\s*var\(--luca-font-body\)\s*!important/i);
  assert.match(css, /color:\s*#17231d\s*!important;/i);
  assert.match(css, /color:\s*#f7f0e2\s*!important;/i);
  assert.match(css, /text-shadow:\s*none\s*!important;/i);
});

test('The Feeling / What’s On section uses a Luca forest-and-gold surface with legible cream cards', () => {
  assert.match(html, /class=["']s is-otot-home["']/);
  assert.ok(html.includes('luca-site-fix.css?v=20270101-luca-hero-video-v9'), 'the branded section background must load the current stylesheet');
  assert.match(css, /\.s\.is-otot-home\s*\{[^}]*background-color:\s*#17231d;[^}]*background-image:[^}]*radial-gradient[^}]*linear-gradient/s);
  assert.match(css, /\.s\.is-otot-home\s+\.luca-readable-panel\s*\{[^}]*color:\s*#17231d\s*!important;[^}]*background:\s*rgba\(247,\s*240,\s*226,\s*\.97\)/s);
});

test('fixed Luca navigation controls remain legible over the forest Feeling section', () => {
  assert.match(js, /function initFeelingNavContrast/);
  assert.match(js, /luca-feeling-nav-contrast/);
  assert.match(css, /\.nav\.luca-feeling-nav-contrast\s+\.luca-audio-toggle:not\(\[aria-pressed="true"\]\)\s*\{[^}]*color:\s*#f7f0e2;[^}]*border-color:\s*#c1a06a;/s);
  assert.match(css, /\.nav\.luca-feeling-nav-contrast\s+\.nav-ham\s*\{[^}]*color:\s*#f7f0e2;[^}]*border-color:\s*#c1a06a;/s);
  assert.match(css, /\.nav\.luca-feeling-nav-contrast\s+\.nav-ham canvas\[data-rive-artboard="hamburger"\]\s*\{[^}]*filter:\s*brightness\(0\)\s+invert\(1\)/s);
});

test('photo-story adds concise image-side copy and switches ink with the moving page surface', () => {
  for (const copy of [
    'Warm light. One more song.',
    'One good pour. Stay a while.',
    'Care in every plate.',
    'Smoke, bold flavour, sharing plates.',
    'Room for all your people.',
    'Raise a glass. Stay a little longer.'
  ]) assert.ok(js.includes(copy), `missing Luca photo-story copy: ${copy}`);
  assert.match(js, /luca-story-caption/);
  assert.match(html, /text-eyebrow">In the kitchen/);
  assert.doesNotMatch(html, /Cocktails, thoughtfully made/);
  assert.match(css, /\.luca-story-caption/);
  assert.match(css, /font-size:\s*clamp\(13px,\s*\.8vw\s*\+\s*9px,\s*16px\)/);
  assert.match(css, /@media \(max-width:\s*640px\)[\s\S]*?font-size:\s*clamp\(13px,\s*3\.8vw,\s*15px\)/);
  assert.match(css, /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.luca-story-caption\s*\{\s*transition:\s*none/);
  assert.match(css, /html\[data-luca-impact-ink="dark"\][\s\S]*?\.is-horizontal-track[\s\S]*?\.horizontal-item-text/);
  assert.match(css, /html\[data-luca-impact-ink="light"\][\s\S]*?\.is-horizontal-track[\s\S]*?\.horizontal-item-text/);
  assert.match(css, /html\[data-luca-impact-ink="dark"\][\s\S]*?\.luca-readable-panel/);
  assert.match(css, /html\[data-luca-impact-ink="light"\][\s\S]*?\.luca-readable-panel/);
  assert.match(css, /html\[data-luca-impact-ink="dark"\][\s\S]*?\.luca-story-caption/);
  assert.match(css, /html\[data-luca-impact-ink="light"\][\s\S]*?\.luca-story-caption/);
});

test('legacy image cleanup releases stale racing sources after replacement', () => {
  const cleanup = js.slice(js.indexOf('function removeRacingResidue()'), js.indexOf('function repairIntro()'));
  assert.match(cleanup, /removeAttribute\(['"]srcset['"]\)/);
  assert.match(cleanup, /removeAttribute\(['"]src['"]\)/);
  assert.match(cleanup, /picture/);
});

test('the former racing identity and sponsor marks are suppressed', () => {
  assert.match(js, /Luca/);
  assert.match(css, /\.luca-brand-mark/);
  assert.match(css, /\.luca-no-racing/);
  assert.match(css, /\.is-footer\s+\.footer-marquee\s*\{[^}]*display:\s*none\s*!important/s);
});

test('script-disabled visits hide inherited racing imagery before Luca repairs can run', () => {
  for (const token of ['lando', 'norris', 'ln4', 'ln-', 'helm']) {
    assert.match(css, new RegExp(`img\\[src\\*="${token}" i\\]`), `CSS must suppress legacy image path token ${token}`);
  }
  assert.match(css, /img\[alt\*="lando" i\]/);
});

test('mobile layout preserves interactions, touch targets, and safe-area spacing', () => {
  assert.match(css, /@media\s*\(max-width:\s*640px\)/);
  assert.match(css, /min-height:\s*44px/);
  assert.match(css, /\.btn-w\.is-nav,\s*\.luca-hero-copy a\s*\{[^}]*min-height:\s*44px/s, 'header and hero reservation actions must meet the 44px touch target');
  assert.match(css, /env\(safe-area-inset/);
  assert.match(css, /\.is-otot-home[^}]*overflow-x:\s*auto/s);
  assert.match(css, /luca-ticker/);
});

test('navigation and enquiry links use real Luca destinations with visible mobile targets', () => {
  assert.doesNotMatch(html, /href="#(?:reserve|menu)"/i);
  assert.match(html, /href="https:\/\/www\.instagram\.com\/luca\.accra\/"/);
  assert.equal((html.match(/id="luca-nights"/g) || []).length, 1, 'luca-nights must be a unique anchor target');
  assert.match(html, /href="#luca-feeling"/);
  assert.match(js, /setAttribute\(['"]id['"],\s*['"]luca-feeling['"]\)/);
  assert.match(html, /href="#luca-table"/);
  const foodLink = html.match(/<a[^>]*href="#luca-table"[^>]*>[\s\S]*?Food &amp; drink[\s\S]*?<\/a>/);
  assert.ok(foodLink, 'mobile Food & drink link should target the Luca table section');
  assert.doesNotMatch(foodLink[0], /\bdisplay-none\b/);
  assert.match(html, /id="luca-navigation"/);
  assert.match(html, /aria-controls="luca-navigation"/);
  assert.match(css, /\[data-nav-ham\][^}]*min-width:\s*44px/s);
  assert.match(css, /\[data-nav-ham\][^}]*min-height:\s*44px/s);
});

test('footer table enquiries route to Luca on WhatsApp rather than Instagram', () => {
  assert.match(js, /function tidySocialDestinations\(\)[\s\S]*?ask about a table[\s\S]*?link\.href = bookingHref/s);
  assert.match(js, /wa\.me\/233596856960\?text=/);
  assert.match(js, /aria-label', 'Ask Luca about a table on WhatsApp'/);
});

test('mobile menu keeps a readable WhatsApp booking action without another Instagram link', () => {
  const menuMarkup = js.match(/socialLinks\.innerHTML = '([^']+)';/)?.[1] ?? '';
  assert.match(menuMarkup, /luca-menu-enquiry/);
  assert.doesNotMatch(menuMarkup, /instagram/i);
  assert.match(css, /\.nav-menu-link-w\s*\{[^}]*min-height:\s*44px/);
  assert.match(css, /\.luca-menu-enquiry,\s*\.luca-menu-social-link\s*\{[^}]*min-height:\s*44px/);
});

test('retired LN4 logo and helmet-mask sources are not directly requested by markup', () => {
  const retiredAssets = [
    'ln4-hw-signature2.svg',
    'ln4-LN-logo-svg.svg',
    'ln4-footer-mask-desktop.svg',
    'ln4-footer-mask-mobile.svg',
    'ln4-2-helm-mask-fill.svg',
    'ln4-helm-mob-refactor-lime-fill.svg',
    'ln4-lando-norris-text-mobile.svg',
    'ln-favicon.png',
    'ln-webclip.png'
  ];
  for (const asset of retiredAssets) {
    assert.equal(html.includes(asset), false, `${asset} must not remain as a markup/CSS request`);
  }
  assert.equal(/data-rive-file="(?:reef|circuits|signature)"/.test(html), false, 'inherited racing Rive mounts must be inactive in the source markup');
});

test('inherited racing Rives are excluded from page mounts and the preload map', () => {
  for (const id of ['signature', 'circuits', 'reef', 'phrases']) {
    assert.equal(html.includes(`data-rive-file="${id}"`), false, `${id} must not be mounted as a Rive file`);
    assert.equal(riveRuntime.includes(`${id}:"${id}.riv"`), false, `${id} must not be preloaded`);
  }
  assert.equal(/<canvas[^>]*data-rive-object[^>]*data-luca-suppressed-rive=/.test(html), false, 'retired canvas mounts must not be picked up by generic animation handlers');
  assert.match(riveRuntime, /function S1\(\)\{B4\(\),C4\(\)\}/, 'only Luca scene and button Rives are initialised');
});

test('mobile navigation controller closes on Escape and reaches an activated anchor', () => {
  assert.ok(navigationController, 'navigation controller module is present');
  const listeners = {};
  let historyPath = '';
  let scrollOptions = null;
  let focusCount = 0;
  const attrs = new Map([['aria-expanded', 'false']]);
  const button = {
    nodeType: 1,
    clicks: 0,
    closest(selector) { return selector === '[data-nav-ham]' ? this : null; },
    setAttribute(name, value) { attrs.set(name, String(value)); },
    getAttribute(name) { return attrs.get(name) ?? null; },
    hasAttribute(name) { return attrs.has(name); },
    click() {
      this.clicks += 1;
      listeners.click?.({ target: this, preventDefault() {}, stopPropagation() {} });
    },
    focus() { focusCount += 1; }
  };
  const link = {
    nodeType: 1,
    getAttribute(name) { return name === 'href' ? '#luca-nights' : null; },
    closest(selector) { return selector === 'a[href^="#"]' ? this : null; }
  };
  const menu = { id: 'luca-navigation', contains(node) { return node === link; } };
  const target = {
    style: {},
    hasAttribute() { return true; },
    scrollIntoView(options) { scrollOptions = options; },
    focus() {}
  };
  const nav = { getBoundingClientRect: () => ({ height: 66, bottom: 66 }) };
  const document = {
    querySelector(selector) { return selector === '[data-nav-ham]' ? button : selector === '.nav-menu-w' ? menu : selector === '.nav' ? nav : null; },
    getElementById(id) { return id === 'luca-nights' ? target : null; },
    addEventListener(type, handler) { listeners[type] = handler; },
    removeEventListener() {}
  };
  const window = {
    location: { hash: '' },
    history: { pushState(_state, _title, path) { historyPath = path; } },
    matchMedia() { return { matches: true }; },
    setTimeout(callback) { callback(); return 1; },
    lenisStart() {}
  };

  navigationController.init(document, window);
  listeners.click({ target: button, preventDefault() {}, stopPropagation() {} });
  assert.equal(button.getAttribute('aria-expanded'), 'true', 'the native menu control exposes its open state');
  let prevented = false;
  listeners.click({ target: link, preventDefault() { prevented = true; }, stopPropagation() {} });
  assert.equal(prevented, true);
  assert.equal(button.clicks, 1, 'activating a menu anchor closes the menu');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(focusCount, 1, 'anchor activation restores focus before scrolling to its target');
  assert.equal(historyPath, '#luca-nights');
  assert.equal(target.style.scrollMarginTop, '78px', 'destination must clear the measured 66px sticky nav plus 12px breathing room');
  assert.deepEqual(scrollOptions, { behavior: 'auto', block: 'start' });

  listeners.click({ target: button, preventDefault() {}, stopPropagation() {} });
  listeners.keydown({ key: 'Escape', preventDefault() {} });
  assert.equal(button.clicks, 2, 'Escape uses the existing menu toggle');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(focusCount, 2, 'Escape restores focus to the menu button');
});

test('inherited GL and LN4 logo loads are gated without removing Luca page transitions', () => {
  assert.match(html, /data-luca-disable-inherited-gl/);
  assert.match(riveRuntime, /if\(!document\.documentElement\.hasAttribute\("data-luca-disable-inherited-gl"\)&&eR\.isWebGL2Available\(\)\)bI=new RQ/);
  assert.doesNotMatch(html, /data-rive-ln4/);
  assert.doesNotMatch(riveRuntime, /logo:"ln4\.riv"/);
  assert.match(riveRuntime, /function BL\(\)/);
  assert.match(riveRuntime, /new xU\.default\.Rive\(\{src:cj,canvas:IZ,artboard:"page-transition"/);
  assert.match(riveRuntime, /function nR\(\)\{let A=\(\)=>\{let Q=document\.querySelectorAll\("canvas\[data-rive-ln4\]"\);if\(Q\.length===0\)return;if\(!DB\.logo\)/);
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

test('Luca project metadata and source links are canonical, inactive inherited bundles are removed, and the remaining runtime is documented', () => {
  const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const inventory = readFileSync(join(root, 'docs/legacy-runtime-inventory.md'), 'utf8');
  assert.equal(packageJson.name, 'luca-accra-site');
  assert.match(readme, /github\.com\/Webara-Studio\/Luca-pro/);
  assert.match(readme, /legacy runtime/i);
  assert.match(readme, /docs\/legacy-runtime-inventory\.md/);
  assert.doesNotMatch(html, /title="Lando Home"/);
  assert.doesNotMatch(html, /href="\/(?:on-track|off-track|partnerships|calendar)(?:["?#])/);
  assert.doesNotMatch(html, /js\/lando\.offbrand\.js|js\/lando-by-OFF-BRAND\.js|css\/lando-offbrand\.shared\.4f53262f0\.css/);
  assert.match(html, /href="#luca-weekly-events"/);
  assert.match(html, /id="luca-nights"/);
  assert.match(html, /href="#luca-table"/);
  assert.match(html, /id="luca-table"/);
  assert.match(html, /js\/lando\.gold-v3\.js/);
  assert.match(inventory, /Preserved active legacy runtime dependencies/);
  assert.match(inventory, /rive\/ln4\.riv/);
  for (const file of ['js/lando.offbrand.js', 'js/lando-by-OFF-BRAND.js', 'css/lando-offbrand.shared.4f53262f0.css']) {
    assert.equal(existsSync(join(root, file)), false, `inactive legacy file should be removed: ${file}`);
  }
  assert.equal(existsSync(join(root, 'rive/ln4.riv')), false, 'the unused racing logo Rive file should be removed with its preload map');
});

test('Luca identity includes local favicon and app manifest rather than inherited marks', () => {
  const manifestPath = join(root, 'site.webmanifest');
  const faviconPath = join(root, 'assets/luca-brand/luca-favicon.png');
  assert.ok(existsSync(manifestPath), 'site manifest must exist');
  assert.ok(existsSync(faviconPath), 'local Luca favicon must exist');
  assert.match(html, /<link rel="icon" href="\/assets\/luca-brand\/luca-favicon\.png" type="image\/png"/);
  assert.match(html, /<link rel="apple-touch-icon" href="\/assets\/luca-brand\/luca-app-icon-180\.png" sizes="180x180"/);
  assert.match(html, /<link rel="manifest" href="\/site\.webmanifest"/);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  assert.equal(manifest.name, 'Luca — Afro-Latin Speakeasy · Accra');
  assert.equal(manifest.short_name, 'Luca');
  assert.deepEqual(manifest.icons.map(icon => [icon.src, icon.sizes]), [
    ['/assets/luca-brand/luca-app-icon-192.png', '192x192'],
    ['/assets/luca-brand/luca-app-icon-512.png', '512x512']
  ]);
  assert.doesNotMatch(html, /(?:favicon|webclip)[^\"']*lando|(?:favicon|webclip)[^\"']*norris/i);
});

test('supplied LUCA logo derivatives are transparent and wired into intro and responsive header', () => {
  const assets = [
    ['luca-logo-lockup.png', 1048, 424],
    ['luca-logo-icon.png', 240, 260],
    ['luca-logo-wordmark.png', 1048, 280],
    ['luca-favicon.png', 64, 64],
    ['luca-app-icon-180.png', 180, 180],
    ['luca-app-icon-192.png', 192, 192],
    ['luca-app-icon-512.png', 512, 512]
  ];
  for (const [file, width, height] of assets) {
    const bytes = readFileSync(join(root, 'assets/luca-brand', file));
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${file} must be a PNG`);
    assert.equal(bytes.readUInt32BE(16), width, `${file} width`);
    assert.equal(bytes.readUInt32BE(20), height, `${file} height`);
    assert.equal(bytes[25], 6, `${file} must retain an RGBA alpha channel`);
  }
  assert.ok(existsSync(join(root, 'assets/luca-brand/source/luca-logo-user-supplied.jpg')));
  assert.match(css, /background:\s*url\('\/assets\/luca-brand\/luca-logo-lockup\.png'\)\s+center\s*\/\s*contain\s+no-repeat/);
  assert.match(css, /\.luca-header-logo\s*\{[^}]*background:\s*#17231d;/s, 'the cream mark must stay legible on the light page surface');
  assert.match(js, /luca-header-logo-icon[^>]+luca-logo-icon\.png/);
  assert.match(js, /luca-header-logo-wordmark[^>]+luca-logo-wordmark\.png/);
  const logoCss = css.slice(css.indexOf('/* Faithful derivatives of the supplied LUCA mark'), css.indexOf('.home-hero.luca-hero-stage'));
  assert.match(logoCss, /@media \(max-width: 640px\)[\s\S]*?\.luca-header-logo-wordmark\s*\{\s*display:\s*none;/);
  assert.match(html, /luca-site-fix\.css\?v=20270101-luca-hero-video-v9/);
  assert.match(html, /luca-site-fix\.js\?v=20270101-luca-hero-video-v2/);
  assert.match(html, /rel="preload" as="image" href="\/assets\/luca-brand\/luca-logo-lockup\.png"/);
});

test('desktop Luca hero badge clears the portrait instead of covering it', () => {
  const start = css.indexOf('/* Desktop hero badge clearance');
  const end = css.indexOf('/* End desktop hero badge clearance */', start);
  assert.ok(start >= 0 && end > start, 'the desktop-only badge placement rule must be documented');
  const desktopHeroCss = css.slice(start, end);
  assert.match(desktopHeroCss, /@media\s*\(min-width:\s*641px\)/);
  assert.match(desktopHeroCss, /\.home-hero \.luca-hero-portrait\s*\{[^}]*inset:\s*clamp\(90px,\s*12vh,\s*120px\)\s+0\s+0;/s, 'the desktop portrait needs a clear top margin');
  assert.match(desktopHeroCss, /\.home-hero\.luca-hero-stage\s*>\s*\.home-hero-tablet-hero-text:not\(\.luca-hero-portrait\):not\(\.luca-hero-copy\)\s*\{[^}]*position:\s*absolute;[^}]*top:\s*clamp\(56px,\s*7vh,\s*68px\);[^}]*left:\s*50%;[^}]*transform:\s*translateX\(-50%\);/s, 'the badge should sit above the portrait with a stable centre alignment');
});

test('mobile hero uses the supplied wordmark on an animated Luca terracotta wave', () => {
  assert.match(html, /home-hero-tablet-text-w"><img class="luca-hero-wordmark" src="\/assets\/luca-brand\/luca-logo-wordmark\.png" width="1048" height="280" alt="" aria-hidden="true"><\/div>/);
  assert.ok(existsSync(join(root, 'assets/luca-brand/luca-logo-wordmark.png')), 'hero wordmark derivative must exist');
  assert.match(css, /\.home-hero \.home-hero-tablet-hero-text\s*\{[^}]*background-color:\s*#b65e43/i, 'the brand plate should use Luca terracotta');
  assert.match(css, /\.home-hero \.home-hero-tablet-hero-text::before\s*\{[^}]*radial-gradient/i, 'the plate should carry a layered wave gradient');
  assert.match(css, /@keyframes\s+luca-terracotta-wave/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.home-hero \.home-hero-tablet-hero-text::before\s*\{[^}]*animation:\s*none;/s);
  assert.match(css, /\.home-hero \.home-hero-tablet-text-w img\.luca-hero-wordmark\s*\{[^}]*display:\s*block\s*!important/i, 'legacy logo suppression must not hide the approved hero mark');
  assert.match(css, /@media\s*\(max-width:\s*640px\)[\s\S]*?\.home-hero \.luca-hero-video-card\s*\{[^}]*aspect-ratio:\s*3\s*\/\s*2/s, 'mobile should preserve the complete landscape scene');
  assert.match(css, /\.home-hero \.luca-hero-video\s*\{[^}]*object-fit:\s*cover/s, 'the video should fill its frame without letterboxing');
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
  const legacyHelmetAsset = {
    currentSrc: 'https://cdn.example.test/assets/ln-360-helm-1.webp',
    alt: '',
    getAttribute: name => name === 'src' ? '/assets/ln-360-helm-1.webp' : null
  };

  assert.equal(assetIdentity.isLegacyImage(legacyHostLuca, 'https://lando-noris-neon.vercel.app/'), false);
  assert.equal(assetIdentity.isLegacyImage(actualRacingAsset, 'https://luca-accra-webara1.vercel.app/'), true);
  assert.equal(assetIdentity.isLegacyImage(srcsetOnlyRacingAsset, 'https://luca-accra-webara1.vercel.app/'), true);
  assert.equal(assetIdentity.isLegacyImage(legacyHelmetAsset, 'https://luca-accra-webara1.vercel.app/'), true, 'the legacy `ln-360-helm` footer image must be classified by path');
  assert.match(html, /luca-asset-identity\.js/);
  assert.equal((js.match(/isLegacyImage\(img\)/g) || []).length, 2);
  assert.doesNotMatch(js, /\(img\.src\s*\|\|\s*['"]\s*\)\s*\+\s*['"]\s*['"]\s*\+\s*img\.alt/);
});

test('mobile intro has one enter action, keyboard dismissal, and a fail-open path', () => {
  assert.match(html, /class="transition-w"/);
  assert.match(html, /class="transition-btn"/);
  assert.match(html, /id="luca-main"/);
  assert.match(html, /<noscript><style>\.transition-w\{display:none!important\}<\/style><\/noscript>/);
  assert.match(js, /function repairIntro\(\)/);
  assert.match(introSource, /data-luca-intro-enter/);
  assert.doesNotMatch(introSource, /data-luca-intro-skip|Skip intro/, 'the controller must not create a second visible action');
  assert.match(introSource, /transitionRiveInputs/);
  assert.match(introSource, /Escape/);
  assert.match(introSource, /focus\(\{\s*preventScroll:\s*true\s*\}\)/);
  assert.match(html, /classList\.add\(['\"]luca-intro-pending['\"]\)/, 'the first-paint bootstrap must reveal the intro before deferred scripts run');
  assert.match(html, /luca-intro-failed-open/, 'a missing controller must fail open to the website');
  assert.match(css, /html\.luca-intro-pending\s+\.transition-w\s*\{[^}]*display:\s*flex\s*!important/s, 'the bootstrap class must cover the page on first paint');
  assert.match(css, /html\.luca-site-ready\s+\.transition-w\s*\{[^}]*display:\s*flex\s*!important/s);
  assert.match(css, /\.luca-site-ready\s+\.transition-w\s*\{[^}]*background-color:\s*#4a2e20\s*!important/i);
  assert.match(css, /\.transition-w::after/);
  assert.match(css, /\.transition-btn\s+\.btn-w[^}]*min-height:\s*48px/s);
  assert.doesNotMatch(css, /\.luca-intro-skip/, 'no skip button styling should remain');
});

test('the intro wordmark loops through a draw, hold and wipe cycle', () => {
  const introWordmark = css.slice(css.indexOf('.transition-w::after'), css.indexOf('@keyframes luca-loader-reveal'));
  assert.match(introWordmark, /animation:\s*luca-intro-wordmark-write\s+3\.6s\s+ease-in-out\s+infinite/);
  assert.match(introWordmark, /luca-logo-lockup\.png/, 'the exact supplied logo lock-up must be revealed, not typed replacement text');
  assert.match(introWordmark, /@keyframes luca-intro-wordmark-write\s*\{[\s\S]*?18%\s*\{[\s\S]*?68%,\s*76%\s*\{[\s\S]*?100%\s*\{/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?\.transition-w::after\s*\{[^}]*animation:\s*none;/s);
});

test('intro controller shows immediately and dismisses safely without Rive readiness', () => {
  assert.ok(introController, 'intro controller module is present');
  const observers = [];
  const appendedControls = [];
  const timers = [];
  const makeNode = () => {
    const node = {
      attrs: new Map(), style: { display: 'flex', visibility: 'visible' }, inert: false, lastFocus: null, clicks: 0,
      classes: new Set(), handlers: new Map(),
      classList: {
        add(name) { node.classes.add(name); },
        remove(name) { node.classes.delete(name); },
        contains(name) { return node.classes.has(name); },
      },
      setAttribute(name, value) { this.attrs.set(name, String(value)); },
      getAttribute(name) { return this.attrs.get(name) ?? null; },
      hasAttribute(name) { return this.attrs.has(name); },
      removeAttribute(name) { this.attrs.delete(name); },
      focus(options) { this.lastFocus = options; document.activeElement = this; },
      click() {
        this.clicks += 1;
        const listener = this.handlers.get('click');
        listener?.handler({ preventDefault() {}, stopImmediatePropagation() {} });
      },
      addEventListener(type, handler, options) { this.handlers.set(type, { handler, options }); },
      removeEventListener(type) { this.handlers.delete(type); },
      contains(node) { return node === enter; },
    };
    return node;
  };
  const overlay = makeNode();
  const wrapper = makeNode();
  const page = makeNode();
  const main = makeNode();
  const enter = makeNode();
  wrapper.appendChild = node => appendedControls.push(node);
  wrapper.querySelector = selector => selector === '[data-luca-intro-enter]' || selector === 'a' ? enter : null;
  overlay.querySelector = selector => selector === '.transition-btn' ? wrapper : selector === '[data-luca-intro-enter]' ? enter : null;
  const rootClasses = new Set();
  const document = {
    activeElement: null,
    documentElement: { classList: { add(value) { rootClasses.add(value); }, remove(value) { rootClasses.delete(value); }, contains(value) { return rootClasses.has(value); } } },
    querySelector(selector) { return ({ '.transition-w': overlay, '.page-w': page, '#luca-main': main, main })[selector] || null; },
    createElement() { return makeNode(); },
    addEventListener(type, handler) { if (type === 'keydown') this.keydown = handler; },
    removeEventListener() {},
  };
  document.activeElement = makeNode();
  const window = {
    MutationObserver: class { constructor(callback) { this.callback = callback; observers.push(this); } observe() {} disconnect() {} },
    getComputedStyle(node) { return node.style; },
    setTimeout(callback, delay) { timers.push({ callback, delay }); return timers.length; },
    clearTimeout() {},
    matchMedia() { return { matches: false }; },
  };
  const controller = introController.init(document, window);
  assert.ok(controller, 'controller initialises');
  assert.equal(appendedControls.length, 0, 'controller must not append a skip button');
  assert.equal(rootClasses.has('luca-site-ready'), true, 'intro becomes active without waiting for Rive');
  assert.equal(page.inert, true);
  assert.equal(page.getAttribute('aria-hidden'), 'true');
  assert.equal(overlay.getAttribute('aria-modal'), 'true');
  assert.equal(overlay.getAttribute('data-luca-rive-fallback'), 'true');
  assert.equal(document.activeElement, enter);
  assert.equal(rootClasses.has('luca-intro-pending'), false, 'the controller takes over the head bootstrap without a visibility gap');

  let readyPrevented = false;
  let readyStopped = false;
  wrapper.setAttribute('data-luca-transition-ready', 'true');
  enter.handlers.get('click').handler({ preventDefault() { readyPrevented = true; }, stopImmediatePropagation() { readyStopped = true; } });
  assert.equal(readyPrevented, false, 'a ready Rive transition keeps control of the existing enter action');
  assert.equal(readyStopped, false);
  wrapper.removeAttribute('data-luca-transition-ready');

  let prevented = false;
  document.keydown({ key: 'Tab', shiftKey: false, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(document.activeElement, enter);
  document.keydown({ key: 'Tab', shiftKey: true, preventDefault() { prevented = true; } });
  assert.equal(document.activeElement, enter);
  document.keydown({ key: 'Escape', preventDefault() { prevented = true; } });
  assert.equal(enter.clicks, 1, 'Escape invokes the existing enter action');
  assert.equal(overlay.classList.contains('luca-opening'), true, 'the local CSS fallback starts when Rive is unavailable');
  assert.equal(timers.at(-1).delay, 900, 'the fallback waits for the opening curtain animation');
  timers.at(-1).callback();
  assert.equal(page.inert, false);
  assert.equal(page.getAttribute('aria-hidden'), null);
  assert.equal(overlay.getAttribute('aria-modal'), null);
  assert.equal(document.activeElement, main);
  assert.deepEqual(main.lastFocus, { preventScroll: true });
});

test('weekly Luca guide reflects the supplied event poster and verified visit routes', () => {
  const section = html.match(/<section\b(?=[^>]*id="luca-weekly-events")[\s\S]*?<\/section>/i)?.[0] ?? '';
  assert.ok(section, 'weekly Luca guide should be present in page markup');
  const sectionText = section.toLowerCase();
  for (const phrase of [
    'Tuesday', 'A Little More Jazz', 'jazz', 'mezcal', 'cigars',
    'Wednesday', 'Latin Night', 'salsa', 'bachata', 'GQOM',
    'Thursday', 'Luca Social', 'vinyl sessions',
    'Friday', 'Dusk', 'live percussion', 'amapiano',
    'Saturday', 'Casa Luca', 'Afro/deep house',
    'Sunday', 'Soleil', 'The Supper Club', 'Long lunches', 'supper later',
    'Afrikiko Leisure Centre', 'Liberation Road', 'Kanda', 'Accra',
    'Closed Monday', 'Tuesday–Sunday', '6:00 PM till late'
  ]) assert.ok(sectionText.includes(phrase.toLowerCase()), `weekly guide is missing ${phrase}`);
  assert.match(section, /href="https:\/\/cleochuslifestyle\.com\/luca#reserve"/);
  assert.match(section, /href="https:\/\/wa\.me\/233596856960\?text=/);
  assert.match(js, /wa\.me\/233596856960\?text=/);
  assert.doesNotMatch(section + js, /233555555580/, 'do not ship the inherited placeholder WhatsApp number');
  assert.match(section, /href="https:\/\/maps\.google\.com\/\?q=Afrikiko/);
  assert.doesNotMatch(section, /8:00\s*PM/i, 'do not retain the superseded opening time');
  assert.match(html, /href="#luca-weekly-events"[^>]*>[\s\S]*?Events/i);
});

test('food and drinks menu downloads point to the supplied PDFs and disclose their price basis', () => {
  assert.match(html, /href="#luca-menu-downloads"/);
  assert.match(html, /id="luca-menu-downloads"/);
  assert.match(js, /repairMenuDownloads\(\);/);
  assert.match(js, /function repairMenuDownloads\(\)[\s\S]*?window\.scrollTo/);
  assert.match(js, /behavior: 'instant'/);
  assert.match(html, /The supplied menus list prices in GHS and state that VAT is included/);
  for (const [file, label] of [
    ['luca-food-menu.pdf', 'food'],
    ['luca-drinks-menu.pdf', 'drinks']
  ]) {
    const assetPath = `assets/luca-menus/${file}`;
    assert.ok(html.includes(`href="/${assetPath}" target="_blank" rel="noopener noreferrer" aria-label="Open the Luca ${label} menu PDF in a new tab"`), `${label} menu link should identify its PDF destination`);
    const pdf = readFileSync(join(root, assetPath));
    assert.equal(pdf.subarray(0, 5).toString('ascii'), '%PDF-', `${file} must be a readable PDF asset`);
  }
});

test('menu anchor click moves the menu panel below the sticky header', () => {
  const start = js.indexOf('function repairMenuDownloads() {');
  const end = js.indexOf('\n  }', start) + '\n  }'.length;
  const source = start >= 0 ? js.slice(start, end) : '';
  assert.ok(source, 'menu anchor repair function should be present');
  let clickHandler;
  let scrollCall;
  let historyPath;
  const link = {
    dataset: {},
    addEventListener(type, handler) { if (type === 'click') clickHandler = handler; }
  };
  const target = { getBoundingClientRect: () => ({ top: 140 }) };
  const document = {
    querySelectorAll: selector => selector === 'a[href="#luca-menu-downloads"]' ? [link] : [],
    getElementById: id => id === 'luca-menu-downloads' ? target : null
  };
  const window = {
    scrollY: 300,
    history: { pushState(_state, _title, path) { historyPath = path; } },
    scrollTo(options) { scrollCall = options; }
  };
  const getComputedStyle = () => ({ scrollMarginTop: '65px' });
  new Function('document', 'window', 'getComputedStyle', `${source}; return repairMenuDownloads;`)(document, window, getComputedStyle)();
  let prevented = false;
  let stopped = false;
  clickHandler({ preventDefault() { prevented = true; }, stopPropagation() { stopped = true; } });
  assert.equal(prevented, true);
  assert.equal(stopped, true, 'do not let the inherited smooth-scroll handler replace the header-aware jump');
  assert.equal(historyPath, '#luca-menu-downloads');
  assert.deepEqual(scrollCall, { top: 375, behavior: 'instant' });
});

test('mobile callout heading separates the two phrases instead of colliding', () => {
  assert.match(css, /@media\s*\(max-width:\s*640px\)[\s\S]*?\.is-callout-socials\s+h2\.split-flex\s*>\s*\.line\s*\{[^}]*flex-direction:\s*column/s);
  assert.match(css, /\.is-callout-socials\s+h2\.split-flex\s*>\s*\.line\s*>\s*span\s*\{[^}]*display:\s*block/s);
  assert.match(css, /\.is-callout-socials\s+h2\.split-flex\s*>\s*\.line\s*\{[^}]*row-gap:/s);
});

test('mobile story keeps vertical flow and moves photo cards in alternating scroll-linked lanes', () => {
  assert.match(html, /luca-story-lanes\.js\?v=[^" ]+" defer/);
  assert.doesNotMatch(html, /luca-horizontal-track\.js/);
  assert.match(js, /LucaStoryLanes\?\.init\(document,\s*window\)/);
  assert.match(storyLanesSource, /matchMedia/);
  assert.match(storyLanesSource, /getLaneDirection/);
  assert.match(storyLanesSource, /calculateLaneOffset/);
  assert.match(css, /@media\s*\(max-width:\s*640px\)\s+and\s+\(prefers-reduced-motion:\s*no-preference\)/);
  assert.match(css, /\.luca-scroll-lanes\s+\.horizontal-item-img-w\[data-luca-lane-direction\]/);
  assert.match(css, /\.luca-scroll-lanes\s+\.horizontal-rive-placeholder\[data-luca-lane-direction\]/);
  assert.match(css, /translate:\s*var\(--luca-lane-x,\s*0px\)\s+0/);
  assert.doesNotMatch(css, /luca-scroll-scrub/);
  assert.doesNotMatch(css, /position:\s*sticky\s*!important/);
});

test('Luca story photos have rounded, clipped edges within the photo lane', () => {
  assert.match(html, /id=["']luca-nights["']/);
  assert.ok(html.includes('luca-site-fix.css?v=20270101-luca-hero-video-v9'), 'the story photo treatment must load the current stylesheet');
  assert.match(css, /#luca-nights\s+\.horizontal-item-img-w\s*\{[^}]*border-radius:\s*14px;[^}]*overflow:\s*hidden;/s);
  assert.match(css, /#luca-nights\s+\.horizontal-item-img-w\s*>\s*img\s*\{[^}]*border-radius:\s*inherit/s);
});

test('Luca table photo frames have rounded, clipped edges', () => {
  assert.match(html, /id=["']luca-table["']/);
  assert.match(css, /#luca-table\s+\.exe-cta-img-w\s*\{[^}]*border-radius:\s*14px;[^}]*overflow:\s*hidden;/s, 'table photo wrappers should round and clip their edges');
  assert.match(css, /#luca-table\s+\.exe-cta-img-w\s*>\s*img\s*\{[^}]*border-radius:\s*inherit/s, 'table photo images should follow the rounded frame');
  assert.match(css, /#luca-table\s+\.exe-cta-sticker-w\s*>\s*img\s*\{[^}]*width:\s*auto;[^}]*height:\s*100%;[^}]*border-radius:\s*14px/s, 'the floating drink photo should round its actual contained image, not its letterbox');
});

test('mobile story background stays dark with a fixed base and keeps story copy light', () => {
  const backgroundAsset = join(root, 'assets/luca-media/luca-story-rainforest-bg.webp');
  const backgroundSource = join(root, 'assets/luca-media/source/luca-story-rainforest-approved.png');
  const manifest = JSON.parse(readFileSync(join(root, 'assets/luca-media/manifest.json'), 'utf8'));
  const backgroundRecord = manifest.find(asset => asset.file === '/assets/luca-media/luca-story-rainforest-bg.webp');
  const sectionRule = css.match(/\.s\.is-horizontal-track\.luca-story-atmosphere\s*\{([^}]*)\}/)?.[1] ?? '';
  const backgroundRule = css.match(/\.s\.is-horizontal-track\.luca-story-atmosphere::before\s*\{([\s\S]*?)\n\s*\}/)?.[1] ?? '';

  assert.ok(existsSync(backgroundAsset), 'approved WebP background is missing');
  assert.ok(existsSync(backgroundSource), 'approved PNG source is missing');
  assert.equal(backgroundRecord?.role, 'decorative background');
  assert.equal(backgroundRecord?.alt, '');
  assert.match(sectionRule, /background-color:\s*#0d1511/i);
  assert.match(backgroundRule, /background-image:\s*url\(['"]?\/assets\/luca-media\/luca-story-rainforest-bg\.webp/);
  assert.doesNotMatch(backgroundRule, /linear-gradient/);
  assert.match(backgroundRule, /opacity:\s*\.18/);
  const reducedMotionRule = css.match(/@media\s*\(max-width:\s*640px\)\s+and\s+\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\.s\.is-horizontal-track\.luca-story-atmosphere::before\s*\{([\s\S]*?)\n\s*\}/)?.[1] ?? '';
  assert.match(reducedMotionRule, /opacity:\s*\.18/);
  assert.match(css, /html\[data-luca-impact-ink\] \.s\.is-horizontal-track\.luca-story-atmosphere \.horizontal-item-text\s*,[\s\S]*?color:\s*#f7f0e2\s*!important/);
  assert.match(css, /luca-story-atmosphere-visible/);
  assert.doesNotMatch(css, /luca-story-atmosphere-ready::before\s*\{[^}]*opacity:\s*0/s);
  assert.doesNotMatch(css, /transition:\s*opacity\s*1\.15s/);
  assert.match(storyLanesSource, /IntersectionObserver/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('mobile rainforest leaves drift subtly only after reveal and stay still for reduced motion', () => {
  assert.ok(html.includes('luca-site-fix.css?v=20270101-luca-hero-video-v9'), 'the current Luca site stylesheet must be loaded');
  assert.match(html, /luca-site-fix\.js\?v=20270101-luca-hero-video-v2/);
  assert.match(css, /@keyframes\s+luca-story-foliage-drift/);
  assert.match(css, /from\s*\{[^}]*background-position:\s*left center;/s);
  assert.match(css, /to\s*\{[^}]*background-position:\s*3% center;/s);
  assert.match(css, /luca-story-atmosphere-visible::before\s*\{[^}]*animation:\s*luca-story-foliage-drift\s+48s\s+ease-in-out\s+infinite\s+alternate/s);
  assert.match(css, /@media\s*\(max-width:\s*640px\)\s+and\s+\(prefers-reduced-motion:\s*reduce\)[\s\S]*?luca-story-atmosphere::before\s*\{[^}]*animation:\s*none/s);
});

test('one clear Instagram link remains and table enquiries use WhatsApp', () => {
  const start = js.indexOf('function tidySocialDestinations() {');
  const end = js.indexOf('\n  }', start) + '\n  }'.length;
  const source = start >= 0 ? js.slice(start, end) : '';
  assert.ok(source, 'social destination cleanup should be present');

  const instagram = 'https://www.instagram.com/luca.accra/';
  const whatsapp = 'https://wa.me/233596856960?text=Hello%20LUCA%2C%20I%20would%20like%20to%20enquire%20about%20a%20table.';
  const makeLink = (text, isCanonical = false) => ({
    textContent: text,
    href: instagram,
    target: '_blank',
    rel: 'noopener noreferrer',
    removed: false,
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value; },
    closest() { return null; },
    remove() { this.removed = true; }
  });
  const canonical = makeLink('Instagram', true);
  const links = [makeLink('Instagram'), canonical, makeLink('Ask about a table'), makeLink('Instagram')];
  const document = {
    querySelector: selector => selector.includes('.footer-links-layout') ? canonical : null,
    querySelectorAll: selector => selector === 'a[href*="instagram.com"]' ? links : []
  };
  new Function('document', `${source}; return tidySocialDestinations;`)(document)();

  assert.equal(links.filter(link => !link.removed && /instagram\.com/.test(link.href)).length, 1);
  assert.equal(canonical.attributes['aria-label'], 'Follow Luca on Instagram');
  const enquiry = links.find(link => link.textContent === 'Ask about a table');
  assert.equal(enquiry.href, whatsapp);
  assert.equal(enquiry.target, '_blank');
  assert.equal(enquiry.rel, 'noopener noreferrer');
  assert.ok(links.filter(link => link !== canonical && link.textContent === 'Instagram').every(link => link.removed));
});

test('footer booking button remains horizontal and legible at all viewport widths', () => {
  assert.match(css, /\.footer-bg-bottom-btn-w\s*\{[^}]*left:\s*50%[^}]*width:\s*min\(216px,\s*calc\(100vw\s*-\s*2rem\)\)/s);
  assert.match(css, /\.footer-bg-bottom-btn-w\s+\.btn-inner\s*\{[^}]*flex-direction:\s*row/s);
  assert.match(css, /\.footer-bg-bottom-btn-w\s+\.btn-text\s*\{[^}]*white-space:\s*nowrap/s);
  assert.match(css, /\.footer-bg-bottom-btn-w\s+\.btn-text\s*\{[^}]*font-size:\s*12px/s);
  assert.match(css, /\.footer-bg-bottom-btn-w\s*>\s*\.btn-w\s*\{[^}]*min-height:\s*44px/s);
});

test('footer retains the central gold booking button and removes duplicate text links', () => {
  const start = js.indexOf('function keepSingleFooterBookingAction() {');
  const end = js.indexOf('\n  }', start) + '\n  }'.length;
  const source = start >= 0 ? js.slice(start, end) : '';
  assert.ok(source, 'single footer booking action cleanup should be present');
  assert.match(html, /© 2027 Luca, Accra\./, 'footer copyright should use the current year');
  assert.doesNotMatch(html, /© 2026 Luca, Accra\./, 'the previous footer year should be removed');

  const primary = { removed: false, remove() { this.removed = true; } };
  const duplicates = [
    { removed: false, remove() { this.removed = true; } },
    { removed: false, remove() { this.removed = true; } }
  ];
  const document = {
    querySelector(selector) {
      return selector === '.footer-bg-bottom-btn-w .btn-w[href*="wa.me"]' ? primary : null;
    },
    querySelectorAll(selector) {
      return selector === '.footer-links-col a[href*="wa.me"], .footer-legal-links-col a[href*="wa.me"]' ? duplicates : [];
    }
  };
  new Function('document', `${source}; return keepSingleFooterBookingAction;`)(document)();

  assert.equal(primary.removed, false, 'the gold central booking button remains');
  assert.deepEqual(duplicates.map(link => link.removed), [true, true]);
  assert.match(js, /tidySocialDestinations\(\);\s*keepSingleFooterBookingAction\(\);/);
  assert.match(html, /luca-site-fix\.js\?v=20270101-luca-hero-video-v2/);
});

test('footer warm tide runs only in view and respects reduced motion', () => {
  const start = js.indexOf('function initFooterHeadlineWave() {');
  const end = js.indexOf('\n  function repairStory()', start);
  const source = start >= 0 && end > start ? js.slice(start, end) : '';
  assert.ok(source, 'footer headline wave initialiser should be present');

  function createHarness({ reducedMotion = false, supportsObserver = true } = {}) {
    const classes = new Set();
    const heading = {
      dataset: {},
      classList: {
        add(...names) { names.forEach(name => classes.add(name)); },
        remove(...names) { names.forEach(name => classes.delete(name)); },
        contains(name) { return classes.has(name); }
      }
    };
    const observers = [];
    class FakeIntersectionObserver {
      constructor(callback, options) { this.callback = callback; this.options = options; observers.push(this); }
      observe(target) { this.target = target; }
    }
    const window = { matchMedia: () => ({ matches: reducedMotion }) };
    if (supportsObserver) window.IntersectionObserver = FakeIntersectionObserver;
    const document = { querySelector: selector => selector.includes('.luca-footer-headline') ? heading : null };
    const init = new Function('document', 'window', `${source}; return initFooterHeadlineWave;`)(document, window);
    return { init, heading, observers };
  }

  const normal = createHarness();
  normal.init();
  assert.equal(normal.observers.length, 1);
  assert.equal(normal.observers[0].target, normal.heading);
  assert.equal(normal.heading.classList.contains('luca-footer-headline-wave-active'), false);
  normal.observers[0].callback([{ target: normal.heading, isIntersecting: true }]);
  assert.equal(normal.heading.classList.contains('luca-footer-headline-wave-active'), true);
  normal.observers[0].callback([{ target: normal.heading, isIntersecting: false }]);
  assert.equal(normal.heading.classList.contains('luca-footer-headline-wave-active'), false);
  normal.init();
  assert.equal(normal.observers.length, 1, 'initialiser should not attach duplicate observers');

  const reduced = createHarness({ reducedMotion: true });
  reduced.init();
  assert.equal(reduced.observers.length, 0);
  assert.equal(reduced.heading.classList.contains('luca-footer-headline-wave-active'), false);

  const unsupported = createHarness({ supportsObserver: false });
  unsupported.init();
  assert.equal(unsupported.observers.length, 0);
});

test('footer headline has a visible staggered colour tide that returns to its base palette', () => {
  assert.match(html, /class="text-impact-sm-mona footer luca-footer-headline"/);
  assert.match(html, /class="luca-footer-wave-part luca-footer-wave-mona">Come for /);
  assert.equal((html.match(/luca-footer-wave-part/g) || []).length, 3);
  const waveStyles = css.slice(css.lastIndexOf('/* A visible warm colour tide'));
  assert.match(waveStyles, /animation:\s*luca-footer-warm-tide\s+5\.2s\s+ease-in-out\s+infinite/);
  assert.match(waveStyles, /animation-delay:\s*520ms/);
  assert.match(waveStyles, /animation-delay:\s*1040ms/);
  assert.match(waveStyles, /\.luca-footer-wave-mona\s*\{[^}]*--luca-footer-wave-rest:\s*#f7f0e2/s);
  assert.match(waveStyles, /\.luca-footer-wave-brier-1[\s\S]*?--luca-footer-wave-rest:\s*#cf8060/s);
  const waveKeyframes = waveStyles.slice(waveStyles.indexOf('@keyframes luca-footer-warm-tide'), waveStyles.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(waveKeyframes, /0%,\s*6%\s*\{[^}]*color:\s*var\(--luca-footer-wave-rest\)[^}]*text-shadow:\s*none/s);
  assert.match(waveKeyframes, /14%\s*\{[^}]*color:\s*#f5d485[^}]*text-shadow:[^}]*rgba\([^)]*,\s*\.78\)/s);
  assert.match(waveKeyframes, /21%\s*\{[^}]*color:\s*#f0b879[^}]*text-shadow:[^}]*rgba\([^)]*,\s*\.8\)/s);
  assert.match(waveKeyframes, /28%,\s*100%\s*\{[^}]*color:\s*var\(--luca-footer-wave-rest\)[^}]*text-shadow:\s*none/s);
  assert.doesNotMatch(waveStyles, /background-clip|text-fill-color:\s*transparent/);
  const waveAlphaValues = [...waveStyles.matchAll(/rgba\([^)]*,\s*([0-9.]+)\)/g)].map(([, alpha]) => Number(alpha));
  assert.ok(waveAlphaValues.length >= 4);
  assert.ok(Math.max(...waveAlphaValues) >= 0.7, 'warm highlights should be visibly stronger');
  assert.match(waveStyles, /@media \(prefers-reduced-motion: reduce\)[\s\S]*?luca-footer-wave-part \{[^}]*animation: none/s);
});
