(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LucaNavigationController = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
  function init(documentRef, windowRef) {
    if (!documentRef || !windowRef) return null;
    const button = documentRef.querySelector('[data-nav-ham]');
    const menu = documentRef.querySelector('.nav-menu-w');
    if (!button || !menu) return null;

    if (!menu.id) menu.id = 'luca-navigation';
    button.setAttribute('aria-controls', menu.id);
    if (!button.hasAttribute('aria-expanded')) button.setAttribute('aria-expanded', 'false');

    const isOpen = () => button.getAttribute('aria-expanded') === 'true';
    const closeMenu = () => {
      if (isOpen()) button.click();
      button.focus?.({ preventScroll: true });
    };

    function onKeyDown(event) {
      if (event.key !== 'Escape' || !isOpen()) return;
      event.preventDefault();
      closeMenu();
    }

    function onClick(event) {
      const origin = event.target?.nodeType === 1 ? event.target : event.target?.parentElement;
      if (origin?.closest?.('[data-nav-ham]') === button) {
        const wasOpen = isOpen();
        button.setAttribute('aria-expanded', String(!wasOpen));
        button.setAttribute('aria-label', wasOpen ? 'Open menu' : 'Close menu');
        return;
      }
      const link = origin?.closest?.('a[href^="#"]');
      if (!link || !menu.contains(link) || !isOpen()) return;

      const href = link.getAttribute('href');
      if (!href || href.length < 2) return;
      let id;
      try {
        id = decodeURIComponent(href.slice(1).split(/[?#]/, 1)[0]);
      } catch {
        return;
      }
      const target = documentRef.getElementById(id);
      if (!target) return;

      event.preventDefault();
      event.stopPropagation();
      closeMenu();
      const reducedMotion = windowRef.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      windowRef.setTimeout(() => {
        windowRef.history?.pushState?.(null, '', href);
        const navRect = documentRef.querySelector('.nav')?.getBoundingClientRect?.();
        if (target.style && navRect) target.style.scrollMarginTop = `${Math.ceil(Math.max(0, navRect.bottom) + 12)}px`;
        windowRef.lenisStart?.();
        target.scrollIntoView?.({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
        if (!target.hasAttribute?.('tabindex')) target.setAttribute?.('tabindex', '-1');
        target.focus?.({ preventScroll: true });
      }, reducedMotion ? 0 : 250);
    }

    documentRef.addEventListener('keydown', onKeyDown, true);
    documentRef.addEventListener('click', onClick, true);
    return {
      destroy() {
        documentRef.removeEventListener('keydown', onKeyDown, true);
        documentRef.removeEventListener('click', onClick, true);
      },
    };
  }

  return { init };
});
