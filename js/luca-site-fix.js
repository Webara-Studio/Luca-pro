(() => {
  'use strict';

  const media = '/assets/luca-media/';
  const isLegacyImage = img => window.LucaAssetIdentity?.isLegacyImage(img, location.href) || false;
  const storyPhotos = [
    ['lounge-atmosphere.webp', 'Luca’s warmly lit lounge at night'],
    ['bar-interior.webp', 'The bar glowing under Luca’s red evening lights'],
    ['cocktail-pour.webp', 'A Luca bartender pouring a cocktail'],
    ['signature-cocktails.webp', 'Two colourful cocktails at Luca'],
    ['chef-at-work.webp', 'Luca’s chef working in the kitchen'],
    ['grill-story.webp', 'Food cooking over the grill at Luca'],
    ['dj-after-dark.webp', 'The DJ bringing the room to life at Luca'],
    ['gathering-wide.webp', 'Friends gathered around a table at Luca'],
    ['celebration-toast.webp', 'Guests raising a toast at Luca']
  ];

  const setImage = (img, file, alt, priority = false) => {
    if (!img) return;
    img.src = media + file;
    img.removeAttribute('srcset');
    img.alt = alt;
    img.loading = priority ? 'eager' : 'lazy';
    img.decoding = 'async';
    if (priority) img.fetchPriority = 'high';
  };

  const makeHeroVideo = () => {
    const frame = document.createElement('div');
    frame.className = 'luca-hero-portrait';

    const card = document.createElement('div');
    card.className = 'luca-hero-video-card';

    const video = document.createElement('video');
    video.className = 'luca-hero-video';
    video.id = 'luca-hero-video';
    video.dataset.lucaHeroVideo = '';
    video.src = media + 'hero-speakeasy-loop.mp4';
    video.poster = media + 'hero-speakeasy-loop-poster.webp';
    video.preload = 'none';
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('loop', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-hidden', 'true');
    video.tabIndex = -1;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'luca-hero-video-toggle';
    toggle.dataset.lucaHeroVideoToggle = '';
    toggle.setAttribute('aria-controls', video.id);
    toggle.setAttribute('aria-label', 'Play Luca hero video');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.hidden = true;

    card.append(video, toggle);
    frame.append(card);
    return frame;
  };

  function repairHero() {
    const hero = document.querySelector('.home-hero .c.home-hero');
    if (!hero || hero.querySelector('.luca-hero-portrait')) return;
    hero.classList.add('luca-hero-stage');
    const heroVideo = makeHeroVideo();
    hero.prepend(heroVideo);
    window.LucaHeroVideoController?.init(heroVideo, window);
    const copy = document.createElement('div');
    copy.className = 'luca-hero-copy';
    copy.innerHTML = '<p class="luca-hero-kicker">AFRO-LATIN · ACCRA</p><h1>A night made to unfold slowly.</h1><p>Good food, thoughtful drinks and music after dark.</p><a href="https://cleochuslifestyle.com/luca#reserve" target="_blank" rel="noopener noreferrer">Reserve a table <span aria-hidden="true">↗</span></a>';
    hero.append(copy);
    hero.querySelectorAll('.gl-canvas, [data-gl="head"], [data-rive-file="reef"], .home-hero-next-race-w, .home-hero-touch-controls-w').forEach(el => el.classList.add('luca-no-racing'));
    hero.querySelectorAll('img').forEach(img => {
      if (isLegacyImage(img)) img.classList.add('luca-no-racing');
    });
  }

  function repairImpactTextContrast() {
    const normalise = value => {
      const channels = value.match(/rgba?\(([^)]+)\)/i)?.[1]?.split(/[\s,/]+/).filter(Boolean).slice(0, 3).map(Number);
      if (!channels || channels.length !== 3 || channels.some(channel => !Number.isFinite(channel))) return null;
      return channels.map(channel => channel / 255 <= 0.04045
        ? channel / 255 / 12.92
        : ((channel / 255 + 0.055) / 1.055) ** 2.4);
    };
    const luminance = channels => .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
    const inkLuminance = hex => luminance(hex.match(/../g).map(channel => parseInt(channel, 16)).map(channel => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    }));
    const darkInk = inkLuminance('17231d');
    const lightInk = inkLuminance('efe6d2');
    const contrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const update = () => {
      const background = normalise(getComputedStyle(document.body).backgroundColor);
      if (!background) return;
      const surface = luminance(background);
      const ink = contrast(darkInk, surface) >= contrast(lightInk, surface) ? 'dark' : 'light';
      if (document.documentElement.dataset.lucaImpactInk !== ink) {
        document.documentElement.dataset.lucaImpactInk = ink;
      }
    };
    update();
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['style'] });
  }

  function repairBrand() {
    const brandTitle = 'Luca — Afro-Latin Speakeasy · Accra';
    document.title = brandTitle;
    const enforceTitle = () => { if (document.title !== brandTitle) document.title = brandTitle; };
    enforceTitle();
    setTimeout(enforceTitle, 250);
    setTimeout(enforceTitle, 1200);
    const titleNode = document.querySelector('title');
    if (titleNode) titleNode.textContent = brandTitle;
    new MutationObserver(enforceTitle).observe(document.head, { childList: true, subtree: true, characterData: true });
    document.querySelectorAll('meta[property="og:image"], meta[property="twitter:image"]').forEach(meta => meta.content = new URL(media + 'lounge-atmosphere.webp', location.href).href);
    const brand = document.querySelector('[data-nav-group="brand"]');
    if (brand) {
      brand.title = 'Luca home';
      brand.setAttribute('aria-label', 'Luca home');
      brand.innerHTML = '<span class="luca-header-logo" aria-hidden="true"><img class="luca-header-logo-icon" src="/assets/luca-brand/luca-logo-icon.png" alt="" width="240" height="260"><img class="luca-header-logo-wordmark" src="/assets/luca-brand/luca-logo-wordmark.png" alt="" width="1048" height="280"></span>';
      window.LucaScrollTopController?.init(brand, window);
    }
    document.querySelectorAll('[data-rive-ln4], .page-ln4-svg').forEach(el => {
      el.classList.add('luca-no-racing');
      const mark = document.createElement('span');
      mark.className = 'luca-brand-mark luca-brand-mark-small';
      mark.textContent = 'LUCA';
      el.replaceWith(mark);
    });
    document.querySelectorAll('.home-marquee').forEach(section => {
      section.classList.add('luca-values-marquee');
      section.innerHTML = '<div class="luca-values-track" aria-label="Afro-Latin flavour · Accra after dark · Good food · Thoughtful drinks · Music after dark"><span>AFRO-LATIN FLAVOUR <i>✳</i> ACCRA AFTER DARK <i>✳</i> GOOD FOOD, NO HURRY <i>✳</i> THOUGHTFUL DRINKS <i>✳</i> MUSIC AFTER DARK <i>✳</i></span><span aria-hidden="true">AFRO-LATIN FLAVOUR <i>✳</i> ACCRA AFTER DARK <i>✳</i> GOOD FOOD, NO HURRY <i>✳</i> THOUGHTFUL DRINKS <i>✳</i> MUSIC AFTER DARK <i>✳</i></span></div>';
    });
    document.querySelectorAll('.nav-menu-img-w img').forEach((img, i) => {
      const picks = [
        ['lounge-atmosphere.webp', 'Luca lounge at night'],
        ['bar-interior.webp', 'Luca’s warmly lit bar'],
        ['signature-cocktails.webp', 'Cocktails at Luca'],
        ['chef-at-work.webp', 'Luca kitchen'],
        ['dj-after-dark.webp', 'Music after dark at Luca']
      ];
      setImage(img, ...picks[i % picks.length]);
    });
    const socialLinks = document.querySelector('.nav-menu-social-w');
    if (socialLinks) {
      socialLinks.innerHTML = '<a class="luca-menu-enquiry" href="https://wa.me/233596856960?text=Hello%20LUCA%2C%20I%20would%20like%20to%20enquire%20about%20a%20table." target="_blank" rel="noopener noreferrer">WhatsApp to reserve a table</a>';
    }
  }

  function tidySocialDestinations() {
    const instagramHref = 'https://www.instagram.com/luca.accra/';
    const bookingHref = 'https://wa.me/233596856960?text=Hello%20LUCA%2C%20I%20would%20like%20to%20enquire%20about%20a%20table.';
    const keep = document.querySelector('.is-footer .footer-links-layout a[href*="instagram.com"]');
    if (!keep) return;

    keep.href = instagramHref;
    keep.target = '_blank';
    keep.rel = 'noopener noreferrer';
    keep.setAttribute('aria-label', 'Follow Luca on Instagram');

    document.querySelectorAll('a[href*="instagram.com"]').forEach(link => {
      if (link === keep) return;
      const label = (link.textContent || '').replace(/\s+/g, ' ').trim();
      if (/ask about a table|reserve a table/i.test(label)) {
        link.href = bookingHref;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', 'Ask Luca about a table on WhatsApp');
        return;
      }
      const socialRow = link.closest('.callout-socials-links-layout');
      link.remove();
      if (socialRow && !socialRow.querySelector('a[href*="instagram.com"]')) socialRow.remove();
    });
  }

  function keepSingleFooterBookingAction() {
    const primary = document.querySelector('.footer-bg-bottom-btn-w .btn-w[href*="wa.me"]');
    if (!primary) return;
    document.querySelectorAll('.footer-links-col a[href*="wa.me"], .footer-legal-links-col a[href*="wa.me"]').forEach(link => link.remove());
  }

  function initFooterHeadlineWave() {
    const heading = document.querySelector('.is-footer .luca-footer-headline');
    if (!heading || heading.dataset.lucaFooterWaveReady === 'true') return;

    const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (motionPreference?.matches || typeof window.IntersectionObserver !== 'function') return;

    heading.dataset.lucaFooterWaveReady = 'true';
    const observer = new window.IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.target !== heading) return;
        if (entry.isIntersecting) heading.classList.add('luca-footer-headline-wave-active');
        else heading.classList.remove('luca-footer-headline-wave-active');
      });
    }, { threshold: 0.35 });
    observer.observe(heading);
  }

  function repairStory() {
    const imgs = [...document.querySelectorAll('.is-horizontal-track .horizontal-item-img-w img, .is-horizontal-track img')];
    imgs.forEach((img, i) => {
      const [file, alt] = storyPhotos[i % storyPhotos.length];
      setImage(img, file, alt);
    });
    const storyNotes = [
      ['.horizontal-item-w.is-home-1', 'Warm light. One more song.'],
      ['.horizontal-item-w.is-home-2', 'One good pour. Stay a while.'],
      ['.horizontal-item-w.is-home-4', 'Care in every plate.'],
      ['.horizontal-item-w.is-5', 'Smoke, bold flavour, sharing plates.'],
      ['.horizontal-item-w.is-home-6', 'Room for all your people.'],
      ['.horizontal-item-w.is-home-7', 'Raise a glass. Stay a little longer.']
    ];
    const story = document.querySelector('#luca-nights');
    storyNotes.forEach(([selector, text]) => {
      const layout = story?.querySelector(selector)?.querySelector('.horizontal-item-layout');
      if (!layout || layout.querySelector('.luca-story-caption')) return;
      const caption = document.createElement('p');
      caption.className = 'luca-story-caption';
      caption.textContent = text;
      layout.append(caption);
    });
    document.querySelectorAll('.is-otot-home img, .is-otot-end img').forEach((img, i) => {
      const images = [
        ['guest-portrait-alt.webp', 'A guest smiling in Luca’s warm evening light'],
        ['chef-at-work.webp', 'Luca’s chef at work'],
        ['celebration-toast.webp', 'Friends sharing a toast at Luca']
      ];
      const [file, alt] = images[i % images.length];
      setImage(img, file, alt);
    });
  }

  function repairExperienceSections() {
    const menu = document.querySelector('.is-lando-exe');
    if (menu) {
      menu.classList.add('luca-table-feature');
      const menuImages = [...menu.querySelectorAll('img')];
      const picks = [
        ['chef-at-work.webp', 'Luca’s chef preparing the evening’s food'],
        ['signature-cocktails.webp', 'Signature cocktails at Luca'],
        ['gathering-wide.webp', 'A table full of good company at Luca']
      ];
      menuImages.forEach((img, i) => setImage(img, ...picks[i % picks.length]));
      menu.querySelectorAll('a').forEach(a => {
        if (/lando|shop|store|merch/i.test((a.href || '') + ' ' + a.innerText)) {
          a.href = 'https://www.instagram.com/luca.accra/';
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          a.setAttribute('aria-label', 'Ask Luca about food and drinks on Instagram');
        }
      });
    }

    const collabs = document.querySelector('.is-home-collabs');
    if (collabs) {
      collabs.classList.add('luca-no-racing');
      const heading = collabs.querySelector('h1,h2,h3');
      if (heading) heading.textContent = 'AFRO-LATIN FLAVOUR · ACCRA AFTER DARK';
      collabs.querySelectorAll('img,canvas').forEach(el => el.classList.add('luca-no-racing'));
      const ticker = document.createElement('p');
      ticker.className = 'luca-values-copy';
      ticker.textContent = 'Good food, thoughtful drinks, music-led evenings and a little Luca mischief.';
      collabs.querySelector('.title-layout')?.append(ticker);
    }

    const social = document.querySelector('.is-callout-socials [data-social-callout="wrap"]');
    if (social) {
      const cards = [...social.children].filter(el => el.matches('.callout-socials-card-w'));
      const pics = [
        ['lounge-atmosphere.webp', 'The Luca lounge after dark'],
        ['cocktail-pour.webp', 'A cocktail being poured at Luca'],
        ['celebration-toast.webp', 'Guests celebrating together at Luca'],
        ['dj-after-dark.webp', 'Music after dark at Luca'],
        ['bar-interior-detail.webp', 'Inside Luca’s bar'],
        ['gathering-wide.webp', 'Friends gathered at Luca']
      ];
      cards.forEach((card, i) => {
        card.removeAttribute('data-video-stream');
        card.removeAttribute('data-stream-url');
        card.removeAttribute('data-stream-autoplay');
        card.querySelectorAll('video').forEach(video => { video.pause?.(); video.remove(); });
        const [file, alt] = pics[i % pics.length];
        const img = document.createElement('img');
        img.className = 'luca-social-photo';
        img.tabIndex = 0;
        setImage(img, file, alt);
        const caption = document.createElement('span');
        caption.className = 'luca-photo-caption';
        caption.textContent = alt;
        caption.setAttribute('aria-hidden', 'true');
        card.replaceChildren(img, caption);
        card.classList.add('luca-photo-card');
      });
    }
  }

  function initFeelingNavContrast() {
    const section = document.querySelector('.is-otot-home');
    const nav = document.querySelector('.nav');
    if (!section || !nav || nav.dataset.lucaFeelingContrastReady === 'true') return;

    nav.dataset.lucaFeelingContrastReady = 'true';
    const update = () => {
      const rect = section.getBoundingClientRect();
      const visible = rect.bottom > 0 && rect.top < (window.innerHeight || document.documentElement.clientHeight);
      nav.classList.toggle('luca-feeling-nav-contrast', visible);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  function repairMenuDownloads() {
    document.querySelectorAll('a[href="#luca-menu-downloads"]').forEach(link => {
      if (link.dataset.lucaMenuScrollReady) return;
      link.dataset.lucaMenuScrollReady = 'true';
      link.addEventListener('click', event => {
        const target = document.getElementById('luca-menu-downloads');
        if (!target) return;
        event.preventDefault();
        event.stopPropagation();
        window.history.pushState({}, '', '#luca-menu-downloads');
        const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 96;
        const top = target.getBoundingClientRect().top + window.scrollY - margin;
        window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
      });
    });
  }

  function removeRacingResidue() {
    document.querySelectorAll('img').forEach(img => {
      const signatureOrSponsor = isLegacyImage(img);
      if (!signatureOrSponsor) return;
      const wrapper = img.closest('.footer-marquee-logo-w, .marquee-signature-w, .nav-menu-img-w, .horizontal-item-img-w');
      if (wrapper && !wrapper.closest('.is-horizontal-track')) wrapper.classList.add('luca-no-racing');
      else if (!wrapper) img.classList.add('luca-no-racing');
      img.closest('picture')?.querySelectorAll('source').forEach(source => {
        source.removeAttribute('srcset');
        source.removeAttribute('src');
      });
      img.removeAttribute('srcset');
      img.removeAttribute('sizes');
      img.removeAttribute('src');
      img.alt = '';
    });
    document.querySelectorAll('[title*="Lando" i]').forEach(el => el.removeAttribute('title'));
    document.querySelectorAll('a[href="/calendar"],a[href="/on-track"],a[href="/off-track"],a[href="/partnerships"]').forEach(a => {
      const text = (a.innerText || '').toLowerCase();
      if (text.includes('event') || text.includes('what') || text.includes('tonight')) a.href = '#luca-weekly-events';
      else if (text.includes('food')) a.href = '#luca-table';
      else if (text.includes('feeling') || text.includes('luca')) a.href = '#luca-feeling';
      else a.href = '#luca-weekly-events';
    });
    document.querySelector('.is-otot-home')?.setAttribute('id', 'luca-feeling');
    document.querySelector('.is-lando-exe')?.setAttribute('id', 'luca-table');
  }

  function repairIntro() {
    const controller = window.LucaIntroController;
    if (!controller || typeof controller.init !== 'function') return null;
    return controller.init(document, window);
  }

  function repairNavigation() {
    const controller = window.LucaNavigationController;
    if (!controller || typeof controller.init !== 'function') return null;
    return controller.init(document, window);
  }

  function init() {
    repairHero();
    repairImpactTextContrast();
    repairBrand();
    repairStory();
    window.LucaStoryLanes?.init(document, window);
    repairExperienceSections();
    removeRacingResidue();
    initFeelingNavContrast();
    repairMenuDownloads();
    repairNavigation();
    tidySocialDestinations();
    keepSingleFooterBookingAction();
    initFooterHeadlineWave();
    document.querySelectorAll('.otot-home-text-w, .otot-home-p-w, .horizontal-item-text-w, .horizontal-item-content-w').forEach(el => el.classList.add('luca-readable-panel'));
    repairIntro();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
