(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.LucaAssetIdentity = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const racingIdentity = /lando|norris|ln4|ln-360-helm|monster|hilton|ralph|google|tumi|quadrant|android|ps4/i;

  function isLegacyImage(image, baseUrl) {
    if (!image) return false;

    const candidates = [image.currentSrc, image.getAttribute?.('src')];
    const srcset = image.getAttribute?.('srcset') || '';
    for (const candidate of srcset.split(',')) {
      const url = candidate.trim().split(/\s+/)[0];
      if (url) candidates.push(url);
    }

    const paths = candidates.filter(Boolean).map(candidate => {
      try {
        const url = new URL(candidate, baseUrl);
        return url.protocol === 'http:' || url.protocol === 'https:' ? url.pathname : '';
      } catch {
        return '';
      }
    });

    return racingIdentity.test(`${paths.join(' ')} ${image.alt || ''}`);
  }

  return { isLegacyImage };
});
