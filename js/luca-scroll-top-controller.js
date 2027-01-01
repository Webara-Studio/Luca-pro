(function (root, factory) {
  const controller = factory();
  if (typeof module === 'object' && module.exports) module.exports = controller;
  else root.LucaScrollTopController = controller;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const duration = 1.8;
  const easeOutCubic = progress => 1 - Math.pow(1 - progress, 3);
  const normalisePath = path => path.length > 1 ? path.replace(/\/+$/, '') : path;

  function init(brand, browser = window) {
    if (!brand || !browser?.location?.href) return () => {};

    const href = brand.getAttribute('href') || brand.href;
    if (!href) return () => {};

    let current;
    let destination;
    try {
      current = new URL(browser.location.href);
      destination = new URL(href, current);
    } catch {
      return () => {};
    }

    if (destination.origin !== current.origin || normalisePath(destination.pathname) !== normalisePath(current.pathname)) {
      return () => {};
    }

    const handleClick = event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || brand.target === '_blank') return;
      event.preventDefault();

      const reducedMotion = browser.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
      const lenis = browser.lenis;
      if (typeof lenis?.scrollTo === 'function') {
        if (reducedMotion) lenis.scrollTo(0, { immediate: true, force: true });
        else lenis.scrollTo(0, { duration, easing: easeOutCubic, force: true });
        return;
      }

      if (typeof browser.scrollTo !== 'function') return;
      if (reducedMotion || typeof browser.requestAnimationFrame !== 'function') {
        browser.scrollTo({ top: 0, behavior: 'instant' });
        return;
      }

      const start = Math.max(0, Number(browser.scrollY) || 0);
      if (start === 0) return;
      let startedAt;
      const step = timestamp => {
        if (startedAt === undefined) startedAt = timestamp;
        const progress = Math.min(1, (timestamp - startedAt) / (duration * 1000));
        browser.scrollTo({ top: start * (1 - easeOutCubic(progress)), behavior: 'instant' });
        if (progress < 1) browser.requestAnimationFrame(step);
      };
      browser.requestAnimationFrame(step);
    };

    brand.addEventListener('click', handleClick);
    return () => brand.removeEventListener('click', handleClick);
  }

  return { init };
});
