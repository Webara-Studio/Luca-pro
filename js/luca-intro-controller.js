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

    let skip = actions.querySelector('[data-luca-intro-skip]');
    if (!skip) {
      skip = documentRef.createElement('button');
      skip.type = 'button';
      skip.className = 'luca-intro-skip';
      skip.textContent = 'Skip intro';
      actions.appendChild(skip);
    }
    skip.setAttribute('data-luca-intro-skip', '');
    if (!main.id) main.id = 'luca-main';
    if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');

    let active = false;
    let destroyed = false;
    let visibilityObserver = null;
    const Observer = windowRef.MutationObserver;
    if (!Observer) return null;

    function closeAfterTransition() {
      if (!active || destroyed) return;
      active = false;
      page.inert = false;
      page.removeAttribute('aria-hidden');
      overlay.setAttribute('aria-hidden', 'true');
      overlay.removeAttribute('aria-modal');
      visibilityObserver?.disconnect();
      main.focus({ preventScroll: true });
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
      documentRef.documentElement.classList.add('luca-site-ready');
      skip.focus({ preventScroll: true });
    }

    function focusables() {
      return [enter, skip].filter((element) => element && !element.disabled);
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
    const readyObserver = new Observer(() => {
      if (actions.hasAttribute('data-luca-transition-ready')) {
        readyObserver.disconnect();
        activate();
      }
    });
    if (actions.hasAttribute('data-luca-transition-ready')) activate();
    else readyObserver.observe(actions, { attributes: true, attributeFilter: ['data-luca-transition-ready'] });

    return {
      destroy() {
        destroyed = true;
        active = false;
        readyObserver.disconnect();
        visibilityObserver?.disconnect();
        documentRef.removeEventListener('keydown', onKeyDown, true);
      },
    };
  }

  return { init };
});
