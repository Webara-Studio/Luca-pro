(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LucaHorizontalTrack = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  function calculateTravel(trackWidth, viewportWidth) {
    return Math.max(0, Number(trackWidth) - Number(viewportWidth));
  }

  function calculateScrollState(scrollY, sectionTop, travel, viewportHeight) {
    const distance = Math.max(0, Number(travel) || 0);
    const progress = distance === 0
      ? 0
      : clamp((Number(scrollY) - Number(sectionTop)) / distance, 0, 1);
    return {
      progress,
      x: progress === 0 ? 0 : -distance * progress,
      sectionHeight: Math.max(0, Number(viewportHeight) || 0) + distance
    };
  }

  function subscribeToMediaQuery(query, handler) {
    if (!query) return () => {};
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', handler);
      return () => query.removeEventListener('change', handler);
    }
    if (typeof query.addListener === 'function') {
      query.addListener(handler);
      return () => query.removeListener(handler);
    }
    return () => {};
  }

  function createController(section, pin, track, win) {
    const mobileQuery = win.matchMedia('(max-width: 640px)');
    const reducedMotionQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
    const requestFrame = win.requestAnimationFrame
      ? win.requestAnimationFrame.bind(win)
      : callback => win.setTimeout(callback, 16);
    const cancelFrame = win.cancelAnimationFrame
      ? win.cancelAnimationFrame.bind(win)
      : win.clearTimeout.bind(win);
    let active = false;
    let frameId = 0;
    let needsMeasure = false;
    let geometry = { sectionTop: 0, travel: 0, viewportHeight: 0 };

    function render() {
      if (!active) return;
      const state = calculateScrollState(win.scrollY || 0, geometry.sectionTop, geometry.travel, geometry.viewportHeight);
      track.style.setProperty('--luca-story-x', `${state.x}px`);
    }

    function measure() {
      if (!active) return;
      const viewportWidth = pin.clientWidth || section.clientWidth || win.document.documentElement.clientWidth || win.innerWidth;
      const viewportHeight = Math.round(win.innerHeight || win.document.documentElement.clientHeight || 0);
      geometry = {
        sectionTop: section.getBoundingClientRect().top + (win.scrollY || 0),
        travel: calculateTravel(track.scrollWidth, viewportWidth),
        viewportHeight
      };
      const state = calculateScrollState(win.scrollY || 0, geometry.sectionTop, geometry.travel, viewportHeight);
      section.style.setProperty('--luca-story-height', `${state.sectionHeight}px`);
      section.style.setProperty('--luca-story-viewport', `${viewportHeight}px`);
      render();
    }

    function flushFrame() {
      frameId = 0;
      if (!active) return;
      if (needsMeasure) {
        needsMeasure = false;
        measure();
      } else {
        render();
      }
    }

    function schedule(measureFirst = false) {
      needsMeasure = needsMeasure || measureFirst;
      if (frameId) return;
      frameId = requestFrame(flushFrame);
    }

    function onScroll() { schedule(false); }
    function onResize() { schedule(true); }

    function activate() {
      if (active) return;
      active = true;
      section.classList.add('luca-scroll-scrub');
      win.addEventListener('scroll', onScroll, { passive: true });
      win.addEventListener('resize', onResize, { passive: true });
      win.addEventListener('orientationchange', onResize, { passive: true });
      win.visualViewport?.addEventListener('resize', onResize, { passive: true });
      measure();
    }

    function deactivate() {
      if (!active) return;
      active = false;
      win.removeEventListener('scroll', onScroll);
      win.removeEventListener('resize', onResize);
      win.removeEventListener('orientationchange', onResize);
      win.visualViewport?.removeEventListener('resize', onResize);
      if (frameId) cancelFrame(frameId);
      frameId = 0;
      needsMeasure = false;
      section.classList.remove('luca-scroll-scrub');
      section.style.removeProperty('--luca-story-height');
      section.style.removeProperty('--luca-story-viewport');
      track.style.removeProperty('--luca-story-x');
    }

    function updateMode() {
      if (mobileQuery.matches && !reducedMotionQuery.matches) activate();
      else deactivate();
    }

    const unsubscribeMobile = subscribeToMediaQuery(mobileQuery, updateMode);
    const unsubscribeReducedMotion = subscribeToMediaQuery(reducedMotionQuery, updateMode);
    updateMode();

    return function cleanup() {
      deactivate();
      unsubscribeMobile();
      unsubscribeReducedMotion();
    };
  }

  function init(documentObject, windowObject) {
    const doc = documentObject || (typeof document !== 'undefined' ? document : null);
    const win = windowObject || (typeof window !== 'undefined' ? window : null);
    if (!doc || !win || typeof win.matchMedia !== 'function') return () => {};

    const section = doc.querySelector('#luca-nights[data-horizontal-section]');
    const pin = section?.querySelector('.c.is-horiz-scroll');
    const track = section?.querySelector('.horizontal-track');
    if (!section || !pin || !track) return () => {};
    if (typeof section.__lucaHorizontalTrackCleanup === 'function') return section.__lucaHorizontalTrackCleanup;

    const cleanup = createController(section, pin, track, win);
    section.__lucaHorizontalTrackCleanup = cleanup;
    return () => {
      cleanup();
      delete section.__lucaHorizontalTrackCleanup;
    };
  }

  return { calculateTravel, calculateScrollState, init };
});
