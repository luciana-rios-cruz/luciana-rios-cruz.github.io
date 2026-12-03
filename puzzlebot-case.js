(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('.pb-viewer');
  const viewerImage = viewer.querySelector('img');
  const viewerCaption = viewer.querySelector('figcaption');
  const viewerOriginal = viewer.querySelector('[data-pb-original]');
  const controllers = new Map();
  let opener;
  const videoPlayers = new Map();
  const readyPlayers = new Set();
  const hero = document.querySelector('.pb-hero-video iframe');
  let heroVisible = true, resumeHero = true;
  function syncHero() {
    if (!readyPlayers.has(hero)) return;
    const player = videoPlayers.get(hero);
    if (!heroVisible || document.hidden || viewer.open) {
      if ([YT.PlayerState.PLAYING, YT.PlayerState.BUFFERING].includes(player.getPlayerState())) {
        resumeHero = true;
        player.pauseVideo();
      }
    } else if (resumeHero) {
      resumeHero = false;
      player.playVideo();
    }
  }
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    syncHero();
  }).observe(hero);

  for (const group of document.querySelectorAll('[data-pb-series]')) {
    const slides = [...group.querySelectorAll('[data-pb-slide]')];
    const choices = [...group.querySelectorAll('[data-pb-choice]')];
    const pauses = [...group.querySelectorAll('[data-pb-pause]')];
    const replays = [...group.querySelectorAll('[data-pb-replay]')];
    const interval = Number(group.dataset.pbSeries);
    const videoSequence = group.dataset.pbSeries === 'video';
    const workflow = group.matches('.pb-cell,.pb-batch');
    let remaining = interval, deadline = 0;
    if (workflow) group.style.setProperty('--pb-duration', `${interval}ms`);
    let current = 0, timer, visible = false, paused = false, playing = false, requested;
    const activeFrame = () => slides[current].querySelector('iframe');
    const active = () => visible && !paused && !viewer.open && !document.hidden;
    function videoPlayback(force = false) {
      const frame = activeFrame();
      if (!readyPlayers.has(frame)) return;
      const player = videoPlayers.get(frame);
      const shouldPlay = active() && (!reduced.matches || force || playing);
      if (!force && requested === shouldPlay) return;
      requested = shouldPlay;
      if (shouldPlay) player.playVideo();
      else player.pauseVideo();
    }

    function schedule(delay = interval) {
      clearTimeout(timer);
      if (videoSequence) {
        videoPlayback();
        return;
      }
      const running = active() && !reduced.matches;
      if (workflow) {
        if (deadline) remaining = Math.max(0, deadline - performance.now());
        deadline = running ? performance.now() + remaining : 0;
        group.toggleAttribute('data-pb-hold', !running);
        delay = remaining;
      }
      if (running) timer = setTimeout(() => select((current + 1) % slides.length), delay);
    }

    function select(index, delay, force = false) {
      if (workflow) {
        remaining = interval;
        deadline = 0;
        if (index === current) {
          group.querySelector('svg').getAnimations({subtree:true}).forEach(animation => {
            animation.currentTime = 0;
          });
        }
      }
      const old = slides[current];
      if (index !== current) {
        if (videoSequence) {
          videoPlayers.get(activeFrame())?.pauseVideo();
          requested = undefined;
          playing = false;
        }
        old.getAnimations().forEach(animation => animation.cancel());
        old.hidden = true;
        current = index;
        group.dataset.pbState = String(index);
        const slide = slides[index];
        slide.hidden = false;
        if (!reduced.matches) {
          const parts = group.closest('#robot-selection,#grippers')
            ? [...slide.querySelectorAll('.pb-grid > .pb-evidence, .pb-copy h3, .pb-copy p, .pb-metrics, .pb-spec, .pb-copy .pb-evidence')]
            : [slide];
          parts.forEach((part, position) => {
            part.getAnimations().forEach(animation => animation.cancel());
            part.animate([{opacity:.06,transform:'translateY(12px)'},{opacity:1,transform:'none'}], {
              duration:520, delay:Math.min(position * 75, 240), easing:'cubic-bezier(.2,.7,.2,1)', fill:'backwards'
            });
          });
        }
        choices.forEach(button => button.setAttribute('aria-pressed', String(index === Number(button.dataset.pbChoice))));
      }
      if (videoSequence && force) {
        videoPlayers.get(activeFrame())?.seekTo(0, true);
        videoPlayback(true);
      } else schedule(delay);
    }

    function updateControls() {
      for (const pause of pauses) {
        pause.hidden = reduced.matches && !videoSequence;
        pause.textContent = paused ? 'Play' : 'Pause';
      }
      schedule();
    }

    choices.forEach(button => button.addEventListener('click', () => {
      if (videoSequence) paused = false;
      select(Number(button.dataset.pbChoice), interval + 2000, videoSequence);
      if (videoSequence) updateControls();
    }));
    for (const pause of pauses) pause.addEventListener('click', () => {
      paused = !paused;
      if (videoSequence && !paused) videoPlayback(true);
      updateControls();
    });
    for (const replay of replays) replay.addEventListener('click', () => {
      paused = false;
      select(0, interval, videoSequence);
      updateControls();
    });

    controllers.set(group, {
      schedule,
      updateControls,
      onVideoReady(frame) {
        if (frame === activeFrame()) videoPlayback();
      },
      onVideoState(frame, state) {
        if (frame !== activeFrame()) return;
        if (state === YT.PlayerState.PLAYING) {
          playing = true;
          if (!active()) videoPlayback();
        }
        if (state === YT.PlayerState.ENDED && active() && !reduced.matches) {
          playing = false;
          select((current + 1) % slides.length, interval, true);
        }
      },
      setVisible(value) {
        visible = value;
        schedule();
      }
    });
    updateControls();
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) controllers.get(entry.target).setVisible(entry.isIntersecting);
  }, {threshold:.18});
  for (const group of controllers.keys()) observer.observe(group);

  function reschedule() {
    syncHero();
    for (const controller of controllers.values()) controller.schedule();
  }

  document.addEventListener('visibilitychange', reschedule);
  const inspection = controllers.get(document.querySelector('[data-pb-series="video"]'));
  document.addEventListener('portfolio-youtube-allowed', () => {
    const api = document.createElement('script');
    api.src = 'https://www.youtube.com/iframe_api';
    window.onYouTubeIframeAPIReady = () => {
      for (const frame of document.querySelectorAll('.pb-video iframe')) {
        videoPlayers.set(frame, new YT.Player(frame, {
          events: {
            onReady(event) {
              readyPlayers.add(frame);
              event.target.mute();
              if (frame === hero) syncHero();
              else inspection.onVideoReady(frame);
            },
            onStateChange(event) {
              if (frame !== hero) inspection.onVideoState(frame, event.data);
            }
          }
        }));
      }
    };
    document.head.append(api);
  }, {once: true});

  reduced.addEventListener('change', () => {
    for (const controller of controllers.values()) controller.updateControls();
  });

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-pb-inspect]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    const caption = link.querySelector('img')?.alt || link.textContent.replace('↗','').trim();
    viewerImage.alt = caption;
    viewerImage.src = link.href;
    viewerCaption.textContent = caption;
    viewerOriginal.href = link.href;
    viewer.showModal();
    reschedule();
  });
  const fullscreenTarget = viewer.querySelector('figure');
  const fullscreen = viewer.querySelector('[data-pb-fullscreen]');
  const updateFullscreenLabel = () => {
    const expanded = document.fullscreenElement === fullscreenTarget || viewer.classList.contains('pb-expanded');
    fullscreen.textContent = expanded ? 'Exit fullscreen' : 'Enter fullscreen';
  };
  fullscreen.hidden = false;
  fullscreen.addEventListener('click', async () => {
    if (viewer.classList.contains('pb-expanded')) viewer.classList.remove('pb-expanded');
    else if (document.fullscreenElement === fullscreenTarget) await document.exitFullscreen();
    else {
      viewer.classList.add('pb-expanded');
      try {
        await fullscreenTarget.requestFullscreen();
        viewer.classList.remove('pb-expanded');
      } catch {
        // The full-viewport viewer remains available.
      }
    }
    updateFullscreenLabel();
  });
  document.addEventListener('fullscreenchange', updateFullscreenLabel);

  viewer.querySelector('[data-pb-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) {
      const box = viewer.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
    }
  });
  viewer.addEventListener('close', () => {
    if (document.fullscreenElement === fullscreenTarget) document.exitFullscreen().catch(() => {});
    viewer.classList.remove('pb-expanded');
    updateFullscreenLabel();
    opener?.focus({preventScroll:true});
    reschedule();
  });
})();
