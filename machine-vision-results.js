(() => {
  const iframe = document.querySelector('#testing-results .vc-video iframe');
  if (!iframe || !('IntersectionObserver' in window)) return;

  const source = new URL(iframe.src);
  if (location.origin !== 'null') {
    source.searchParams.set('origin', location.origin);
    iframe.src = source;
  }

  let player;
  let apiRequested = false;
  let visible = false;
  let readyToStart = false;
  let started = false;
  let resumeOnReturn = false;

  function syncPlayback() {
    if (!player) return;
    const {PLAYING, BUFFERING} = YT.PlayerState;
    const active = [PLAYING, BUFFERING].includes(player.getPlayerState());

    if (document.hidden || (!visible && document.fullscreenElement !== iframe)) {
      if (active) {
        resumeOnReturn = true;
        player.pauseVideo();
      }
      return;
    }

    if (!readyToStart && document.fullscreenElement !== iframe) return;
    if (active) {
      started = true;
      resumeOnReturn = false;
    } else if (!started || resumeOnReturn) {
      if (!started) player.mute();
      started = true;
      resumeOnReturn = false;
      player.playVideo();
    }
  }

  function connectPlayer() {
    new YT.Player(iframe, {
      events: {
        onReady({target}) {
          player = target;
          syncPlayback();
        },
        onStateChange({data}) {
          if (data === YT.PlayerState.PLAYING || data === YT.PlayerState.BUFFERING) {
            syncPlayback();
          }
        }
      }
    });
  }

  function loadPlayer() {
    if (apiRequested) return;
    apiRequested = true;
    if (window.YT?.Player) {
      connectPlayer();
      return;
    }

    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      connectPlayer();
    };
    const api = document.createElement('script');
    api.src = 'https://www.youtube.com/iframe_api';
    document.head.append(api);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio > 0;
    readyToStart = entry.intersectionRatio >= .25;
    if (readyToStart) loadPlayer();
    syncPlayback();
  }, {threshold: [0, .25]}).observe(iframe);

  document.addEventListener('visibilitychange', syncPlayback);
  document.addEventListener('fullscreenchange', syncPlayback);
})();

(() => {
  const workflow = document.querySelector('[data-results-workflow]');
  if (!workflow) return;
  const steps = [...workflow.querySelectorAll('li button')];
  const summary = workflow.querySelector('[data-workflow-summary]');
  const toggle = workflow.querySelector('[data-workflow-play]');
  const replay = workflow.querySelector('[data-workflow-replay]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stepDuration = 2000;
  const duration = stepDuration * steps.length;
  let elapsed = 0;
  let selected = -1;
  let frame = 0;
  let previousTime = null;
  let visible = false;
  let paused = reduced.matches;

  function render() {
    const index = Math.floor(elapsed / stepDuration);
    if (index !== selected) {
      steps[selected]?.removeAttribute('aria-current');
      steps[index].setAttribute('aria-current', 'step');
      summary.textContent = steps[index].dataset.summary;
      selected = index;
    }
    workflow.style.setProperty('--workflow-progress', (100 * elapsed / duration) + '%');
    workflow.style.setProperty('--step-progress', (elapsed % stepDuration) / stepDuration);
  }

  function tick(now) {
    if (previousTime !== null) elapsed = (elapsed + now - previousTime) % duration;
    previousTime = now;
    render();
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    previousTime = null;
    toggle.textContent = paused ? 'Play' : 'Pause';
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }

  toggle.onclick = () => {
    paused = !paused;
    sync();
  };
  replay.onclick = () => {
    elapsed = 0;
    paused = reduced.matches;
    render();
    sync();
  };
  steps.forEach((button, index) => {
    button.onclick = () => {
      elapsed = index * stepDuration;
      render();
      sync();
    };
  });
  reduced.addEventListener('change', () => {
    if (reduced.matches) paused = true;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  render();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, {threshold: .2}).observe(workflow);
  } else {
    visible = true;
    sync();
  }
})();
