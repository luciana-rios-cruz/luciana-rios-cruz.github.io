(() => {
  let allowed = false;
  const frames = [...document.querySelectorAll('iframe[data-youtube-src]')];

  function apply(next) {
    if (next === allowed) return;
    allowed = next;
    if (!allowed) {
      for (const resource of document.querySelectorAll('iframe[src*="youtube"], script[src*="youtube.com/iframe_api"]')) {
        resource.remove();
      }
      return;
    }

    for (const frame of frames) {
      const url = new URL(frame.dataset.youtubeSrc);
      if (frame.hasAttribute('data-hc-video')) url.searchParams.set('enablejsapi', '1');
      if (frame.matches('[data-hc-video], #testing-results .vc-video iframe') && location.origin !== 'null') {
        url.searchParams.set('origin', location.origin);
      }
      frame.src = url.href;
    }
    document.dispatchEvent(new Event('portfolio-youtube-allowed'));
  }

  function offer(button) {
    const label = button.textContent;
    button.textContent = 'Privacy preferences';
    button.addEventListener('click', event => {
      if (allowed) return;
      event.stopImmediatePropagation();
      document.dispatchEvent(new Event('portfolio-privacy-customize'));
    }, true);
    document.addEventListener('portfolio-youtube-allowed', () => {
      button.textContent = label;
    }, {once: true});
  }

  window.portfolioYouTube = {get allowed() { return allowed; }, apply, offer};

  for (const frame of [...frames, ...document.querySelectorAll('iframe[data-tr-player-src]')]) {
    const host = frame.parentElement;
    const overlay = document.createElement('div');
    const button = document.createElement('button');
    overlay.className = 'youtube-consent-control';
    button.type = 'button';
    button.setAttribute('aria-label', 'Privacy preferences for YouTube');
    overlay.append(button);
    host.classList.add('youtube-consent-host');
    host.append(overlay);
    offer(button);
    document.addEventListener('portfolio-youtube-allowed', () => {
      host.classList.remove('youtube-consent-host');
      overlay.remove();
    }, {once: true});
  }
})();
