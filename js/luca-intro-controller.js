(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LucaIntroController = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function init(documentRef, windowRef) {
    const overlay = documentRef.querySelector('.transition-w');
    const page = documentRef.querySelector('.page-w');
    const main = documentRef.querySelector('#luca-main') || documentRef.querySelector('main');
    const actions = overlay?.querySelector('.transition-btn');
    if (!overlay || !page || !main || !actions) return null;

    const enter = actions.querySelector('[data-luca-intro-enter]') || actions.querySelector('a');
    if (!enter) return null;
    enter.setAttribute('data-luca-intro-enter', '');

    const rootElement = documentRef.documentElement;
    if (rootElement.classList.contains('luca-intro-failed-open')) return null;
    if (!main.id) main.id = 'luca-main';
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');

    const Observer = windowRef.MutationObserver;
    if (!Observer) return null;

    let active = false;
    let destroyed = false;
    let visibilityObserver = null;
    let fallbackTimer = null;

    function closeAfterTransition() {
      if (!active || destroyed) return;
      active = false;
      if (fallbackTimer !== null) {
        windowRef.clearTimeout?.(fallbackTimer);
        fallbackTimer = null;
      }
      page.inert = false;
      page.removeAttribute('aria-hidden');
      overlay.setAttribute('aria-hidden', 'true');
      overlay.removeAttribute('aria-modal');
      overlay.classList.remove('luca-opening');
      rootElement.classList.remove('luca-site-ready');
      rootElement.classList.remove('luca-intro-pending');
      visibilityObserver?.disconnect();
      main.focus({ preventScroll: true });
    }

    function dismissWithoutRive(event) {
      if (!active || destroyed || actions.hasAttribute('data-luca-transition-ready')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (overlay.classList.contains('luca-opening')) return;

      overlay.classList.add('luca-opening');
      const reducedMotion = windowRef.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      fallbackTimer = windowRef.setTimeout(() => {
        if (!active || destroyed) return;
        overlay.style.visibility = 'hidden';
        closeAfterTransition();
      }, reducedMotion ? 260 : 900);
    }

    function activate() {
      if (active || destroyed) return;
      active = true;
      page.inert = true;
      page.setAttribute('aria-hidden', 'true');
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-label', 'Welcome to Luca');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-hidden', 'false');
      if (windowRef.transitionRiveInputs) overlay.removeAttribute('data-luca-rive-fallback');
      else overlay.setAttribute('data-luca-rive-fallback', 'true');
      visibilityObserver = new Observer(() => {
        if (windowRef.getComputedStyle(overlay).visibility === 'hidden') closeAfterTransition();
      });
      visibilityObserver.observe(overlay, { attributes: true, attributeFilter: ['style'] });
      rootElement.classList.remove('luca-intro-pending');
      rootElement.classList.add('luca-site-ready');
      enter.focus({ preventScroll: true });
    }

    function focusables() {
      return [enter].filter((element) => element && !element.disabled);
    }

    function onKeyDown(event) {
      if (!active) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        enter.click();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = focusables();
      if (!controls.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && (documentRef.activeElement === first || !overlay.contains(documentRef.activeElement))) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && (documentRef.activeElement === last || !overlay.contains(documentRef.activeElement))) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    }

    documentRef.addEventListener('keydown', onKeyDown, true);
    enter.addEventListener('click', dismissWithoutRive, true);
    activate();

    return {
      destroy() {
        destroyed = true;
        active = false;
        if (fallbackTimer !== null) windowRef.clearTimeout?.(fallbackTimer);
        visibilityObserver?.disconnect();
        enter.removeEventListener('click', dismissWithoutRive, true);
        documentRef.removeEventListener('keydown', onKeyDown, true);
      },
    };
  }

  return { init };
});
