(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LucaMusicToggle = api;

  if (root.document) {
    const boot = () => api.init(root.document, root);
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const MUSIC_SOURCE = '/assets/audio/luca-background-music.mp3';
  const AUDIO_ID = 'luca-background-audio';

  function init(documentRef, windowRef) {
    if (!documentRef || typeof documentRef.querySelector !== 'function') return null;
    const menuButton = documentRef.querySelector('[data-nav-ham]');
    const parent = menuButton?.parentElement;
    const audioHost = documentRef.body || documentRef.documentElement;
    if (!menuButton || !parent || !audioHost || typeof documentRef.createElement !== 'function') return null;
    if (documentRef.querySelector('[data-luca-music-toggle]')) return null;

    const group = documentRef.createElement('div');
    group.className = 'luca-nav-controls';
    group.setAttribute('data-luca-nav-controls', '');

    const button = documentRef.createElement('button');
    button.type = 'button';
    button.className = 'luca-audio-toggle';
    button.setAttribute('data-luca-music-toggle', '');
    button.setAttribute('aria-label', 'Play Luca music');
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-controls', AUDIO_ID);
    button.title = 'Play Luca music';
    button.innerHTML = '<svg class="luca-audio-icon luca-audio-icon-play" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7z"></path></svg><svg class="luca-audio-icon luca-audio-icon-pause" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 5h4v14H7zM13 5h4v14h-4z"></path></svg>';

    const audio = documentRef.createElement('audio');
    audio.id = AUDIO_ID;
    audio.preload = 'auto';
    audio.loop = true;
    audio.volume = 0.55;
    audio.hidden = true;
    audio.setAttribute('id', AUDIO_ID);
    audio.setAttribute('preload', 'auto');
    audio.setAttribute('loop', '');
    audio.setAttribute('aria-hidden', 'true');
    audio.setAttribute('data-luca-background-audio', '');

    const setPlaying = playing => {
      button.setAttribute('aria-pressed', String(playing));
      button.setAttribute('aria-label', playing ? 'Pause Luca music' : 'Play Luca music');
      button.title = playing ? 'Pause Luca music' : 'Play Luca music';
      if (playing) button.removeAttribute('data-luca-music-error');
    };

    const setPlaybackError = () => {
      setPlaying(false);
      button.setAttribute('data-luca-music-error', 'true');
      button.title = 'Music could not be played. Try again.';
    };

    const startPlayback = async ({ showError = false, force = false } = {}) => {
      if (!force && !audio.paused && !audio.ended) return true;

      button.removeAttribute('data-luca-music-error');
      button.title = 'Play Luca music';
      if (!audio.hasAttribute('src')) audio.setAttribute('src', MUSIC_SOURCE);
      try {
        await audio.play();
        return true;
      } catch {
        if (showError) setPlaybackError();
        return false;
      }
    };

    const togglePlayback = async () => {
      if (!audio.paused && !audio.ended) {
        audio.pause();
        return;
      }
      await startPlayback({ showError: true });
    };

    const introEntry = documentRef.querySelector('[data-luca-intro-enter]')
      || documentRef.querySelector('.transition-w .transition-btn a');
    const startFromIntro = event => {
      const target = event.target;
      if (!introEntry || !(target === introEntry || introEntry.contains?.(target))) return;
      void startPlayback({ showError: true, force: true });
    };

    audio.addEventListener('play', () => setPlaying(true));
    audio.addEventListener('pause', () => setPlaying(false));
    audio.addEventListener('ended', () => setPlaying(false));
    audio.addEventListener('error', setPlaybackError);
    button.addEventListener('click', togglePlayback);

    parent.insertBefore(group, menuButton);
    group.appendChild(button);
    group.appendChild(menuButton);
    audioHost.appendChild(audio);
    const introGestureEvent = typeof windowRef?.PointerEvent === 'function' ? 'pointerdown' : 'touchstart';
    documentRef.addEventListener?.(introGestureEvent, startFromIntro, true);
    documentRef.addEventListener?.('click', startFromIntro, true);

    const pauseOnPageHide = () => audio.pause();
    windowRef?.addEventListener?.('pagehide', pauseOnPageHide, { once: true });

    void startPlayback();
    return { button, audio, group };
  }

  return { init, musicSource: MUSIC_SOURCE };
});
