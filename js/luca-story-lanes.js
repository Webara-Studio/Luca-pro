(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LucaStoryLanes = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function getLaneDirection(index) {
    return Number(index) % 2 === 0 ? -1 : 1;
  }

  function calculateLaneOffset(itemTop, itemHeight, viewportHeight, direction) {
    const viewportCentre = Number(viewportHeight) / 2;
    const itemCentre = Number(itemTop) + Number(itemHeight) / 2;
    const verticalDisplacement = viewportCentre - itemCentre;
    if (verticalDisplacement === 0) return 0;
    return (Number(direction) < 0 ? -1 : 1) * verticalDisplacement;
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

  function createController(section, win) {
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
    let lanes = [];
    let atmosphereObserver = null;

    function clearAtmosphereReveal() {
      if (atmosphereObserver) {
        try { atmosphereObserver.disconnect(); } catch (_) { /* Keep the background visible if observation fails. */ }
      }
      atmosphereObserver = null;
      section.classList.remove('luca-story-atmosphere-ready', 'luca-story-atmosphere-visible');
    }

    function syncAtmosphere() {
      if (!mobileQuery.matches) {
        clearAtmosphereReveal();
        section.classList.remove('luca-story-atmosphere');
        return;
      }

      section.classList.add('luca-story-atmosphere');
      if (reducedMotionQuery.matches || typeof win.IntersectionObserver !== 'function') {
        clearAtmosphereReveal();
        return;
      }
      if (atmosphereObserver || section.classList.contains('luca-story-atmosphere-visible')) return;

      section.classList.add('luca-story-atmosphere-ready');
      try {
        const observer = new win.IntersectionObserver(entries => {
          if (!entries.some(entry => entry.isIntersecting)) return;
          section.classList.add('luca-story-atmosphere-visible');
          try { observer.disconnect(); } catch (_) { /* The visible state is already safe. */ }
          if (atmosphereObserver === observer) atmosphereObserver = null;
        }, { threshold: 0.06 });
        atmosphereObserver = observer;
        observer.observe(section);
      } catch (_) {
        clearAtmosphereReveal();
      }
    }

    function collectLanes() {
      lanes = [...section.querySelectorAll('.horizontal-item-img-w, .horizontal-rive-placeholder')]
        .filter(frame => frame.querySelector('img'))
        .map((element, index) => {
          const direction = getLaneDirection(index);
          element.dataset.lucaLaneDirection = direction < 0 ? 'left' : 'right';
          return { element, direction };
        });
    }

    function render() {
      if (!active) return;
      const viewportHeight = win.innerHeight || win.document.documentElement.clientHeight || 0;
      for (const { element, direction } of lanes) {
        const rect = element.getBoundingClientRect();
        const offset = calculateLaneOffset(rect.top, rect.height, viewportHeight, direction);
        element.style.setProperty('--luca-lane-x', `${offset}px`);
      }
    }

    function flushFrame() {
      frameId = 0;
      render();
    }

    function schedule() {
      if (!active || frameId) return;
      frameId = requestFrame(flushFrame);
    }

    function activate() {
      if (active) return;
      active = true;
      section.classList.add('luca-scroll-lanes');
      collectLanes();
      win.addEventListener('scroll', schedule, { passive: true });
      win.addEventListener('resize', schedule, { passive: true });
      win.addEventListener('orientationchange', schedule, { passive: true });
      win.visualViewport?.addEventListener('resize', schedule, { passive: true });
      render();
    }

    function deactivate() {
      if (!active) return;
      active = false;
      win.removeEventListener('scroll', schedule);
      win.removeEventListener('resize', schedule);
      win.removeEventListener('orientationchange', schedule);
      win.visualViewport?.removeEventListener('resize', schedule);
      if (frameId) cancelFrame(frameId);
      frameId = 0;
      for (const { element } of lanes) {
        element.style.removeProperty('--luca-lane-x');
        delete element.dataset.lucaLaneDirection;
      }
      lanes = [];
      section.classList.remove('luca-scroll-lanes');
    }

    function updateMode() {
      syncAtmosphere();
      if (mobileQuery.matches && !reducedMotionQuery.matches) activate();
      else deactivate();
    }

    const unsubscribeMobile = subscribeToMediaQuery(mobileQuery, updateMode);
    const unsubscribeReducedMotion = subscribeToMediaQuery(reducedMotionQuery, updateMode);
    updateMode();

    return function cleanup() {
      deactivate();
      clearAtmosphereReveal();
      section.classList.remove('luca-story-atmosphere');
      unsubscribeMobile();
      unsubscribeReducedMotion();
    };
  }

  function init(documentObject, windowObject) {
    const doc = documentObject || (typeof document !== 'undefined' ? document : null);
    const win = windowObject || (typeof window !== 'undefined' ? window : null);
    if (!doc || !win || typeof win.matchMedia !== 'function') return () => {};

    const section = doc.querySelector('#luca-nights[data-horizontal-section]');
    if (!section) return () => {};
    if (typeof section.__lucaStoryLanesCleanup === 'function') return section.__lucaStoryLanesCleanup;

    const cleanup = createController(section, win);
    section.__lucaStoryLanesCleanup = cleanup;
    return () => {
      cleanup();
      delete section.__lucaStoryLanesCleanup;
    };
  }

  return { calculateLaneOffset, getLaneDirection, init };
});
