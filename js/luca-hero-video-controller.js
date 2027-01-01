(function (root, factory) {
  const controller = factory();
  if (typeof module === 'object' && module.exports) module.exports = controller;
  else root.LucaHeroVideoController = controller;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  function init(wrapper, browser = window) {
    if (!wrapper?.dataset || wrapper.dataset.lucaHeroVideoController === 'ready') return () => {};

    const video = wrapper.querySelector?.('[data-luca-hero-video]');
    const toggle = wrapper.querySelector?.('[data-luca-hero-video-toggle]');
    if (!video || !toggle) return () => {};

    const reducedMotion = browser.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true;
    const saveData = browser.navigator?.connection?.saveData === true;
    const listeners = [];

    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'none';
    video.setAttribute?.('muted', '');
    video.setAttribute?.('loop', '');
    video.setAttribute?.('playsinline', '');

    const updateControl = () => {
      const playing = !video.paused;
      toggle.setAttribute?.('aria-label', playing ? 'Pause Luca hero video' : 'Play Luca hero video');
      toggle.setAttribute?.('aria-pressed', String(playing));
      toggle.dataset.lucaVideoPlaying = String(playing);
    };

    const listen = (target, type, callback) => {
      target.addEventListener?.(type, callback);
      listeners.push(() => target.removeEventListener?.(type, callback));
    };

    const startPlayback = async ({ force = false } = {}) => {
      if (!force && !video.paused) return;
      video.preload = 'auto';
      if (force && video.readyState === 0) video.load?.();
      try {
        await video.play();
      } catch {
        updateControl();
      }
    };

    const onToggle = () => {
      if (video.paused) return startPlayback({ force: true });
      video.pause();
      updateControl();
    };

    const documentRef = browser.document;
    const introEntry = documentRef?.querySelector?.('[data-luca-intro-enter]')
      || documentRef?.querySelector?.('.transition-w .transition-btn a');
    const startFromIntro = event => {
      const target = event?.target;
      if (!introEntry || !(target === introEntry || introEntry.contains?.(target))) return;
      void startPlayback({ force: true });
    };

    listen(video, 'play', updateControl);
    listen(video, 'pause', updateControl);
    listen(toggle, 'click', onToggle);
    if (documentRef?.addEventListener) {
      documentRef.addEventListener('click', startFromIntro, true);
      listeners.push(() => documentRef.removeEventListener?.('click', startFromIntro, true));
    }
    wrapper.dataset.lucaHeroVideoController = 'ready';
    toggle.hidden = false;
    updateControl();

    if (!reducedMotion && !saveData) void startPlayback();

    return () => {
      listeners.forEach(remove => remove());
      delete wrapper.dataset.lucaHeroVideoController;
    };
  }

  return { init };
});
