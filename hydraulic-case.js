(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const refresh = [];

  document.querySelectorAll('[data-hc-player]').forEach(player => {
    const buttons = [...player.querySelectorAll('[data-hc-pick]')];
    const panels = [...player.querySelectorAll('[data-hc-detail]')];
    const pause = player.querySelector('[data-hc-pause]');
    const interval = Number(player.dataset.interval);
    let active = 0;
    let visible = false;
    let paused = false;
    let timer;
    let finishTransition;

    function select(index) {
      const next = (index + panels.length) % panels.length;
      if (next === active) return;
      finishTransition?.();
      const previous = panels[active];
      const current = panels[next];
      active = next;
      player.dataset.step = String(active);
      buttons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.hcPick) === active)));
      current.hidden = false;
      if (reduced.matches || !visible) {
        previous.hidden = true;
        return;
      }
      previous.inert = true;
      previous.classList.add('is-leaving');
      const exit = previous.animate([{opacity:1},{opacity:0}], {duration:270,easing:'ease-out'});
      const enter = current.animate([{opacity:.55},{opacity:1}], {duration:270,easing:'ease-out'});
      const finish = () => {
        previous.hidden = true;
        previous.inert = false;
        previous.classList.remove('is-leaving');
        exit.cancel();
        enter.cancel();
        finishTransition = undefined;
      };
      finishTransition = finish;
      exit.finished.then(() => {
        if (finishTransition === finish) finish();
      }).catch(() => {});
    }

    function sync() {
      clearTimeout(timer);
      if (!pause) return;
      pause.hidden = reduced.matches;
      const reading = player.querySelector('.hc-detail-deck :focus') !== null;
      const running = interval && visible && !paused && !reduced.matches && !reading && !document.hidden && !document.querySelector('dialog[open]');
      player.toggleAttribute('data-hc-running', Boolean(running));
      if (running) timer = setTimeout(() => { select(active + 1); sync(); }, interval);
    }

    function setPaused(value) {
      paused = value;
      if (pause) pause.textContent = paused ? 'Resume' : 'Pause';
      sync();
    }

    function choose(index) {
      select(index);
      setPaused(true);
    }

    buttons.forEach(button => button.addEventListener('click', () => choose(Number(button.dataset.hcPick))));
    pause?.addEventListener('click', () => setPaused(!paused));
    player.querySelector('[data-hc-next]')?.addEventListener('click', () => { select(active + 1); sync(); });
    player.querySelector('[data-hc-prev]')?.addEventListener('click', () => { select(active - 1); sync(); });
    player.querySelector('[data-hc-replay]')?.addEventListener('click', () => {
      select(0);
      setPaused(false);
    });
    player.addEventListener('focusin', sync);
    player.addEventListener('focusout', () => queueMicrotask(sync));
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, {threshold:.12}).observe(player);
    refresh.push(() => {
      if (reduced.matches) finishTransition?.();
      sync();
    });
    sync();
  });

  const syncPlayers = () => refresh.forEach(sync => sync());
  new MutationObserver(records => {
    if (records.some(record => record.target instanceof HTMLDialogElement)) syncPlayers();
  }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  reduced.addEventListener('change', syncPlayers);
  document.addEventListener('visibilitychange', syncPlayers);

  const reveal = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('hc-visible');
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.hc-chapter').forEach(section => reveal.observe(section));

  const localVideo = document.querySelector('[data-hc-local-video]');
  if (localVideo) {
    let visible = false;
    let attempted = false;
    function syncLocalVideo() {
      if (!visible || document.hidden) localVideo.pause();
      else if (!reduced.matches && !attempted) {
        attempted = true;
        localVideo.play().catch(() => {});
      }
    }
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncLocalVideo();
    }, {threshold:.55}).observe(localVideo);
    document.addEventListener('visibilitychange', syncLocalVideo);
    reduced.addEventListener('change', () => {
      if (reduced.matches) localVideo.pause();
      else syncLocalVideo();
    });
    window.addEventListener('pagehide', () => localVideo.pause());
  }

  const videoFrames = [...document.querySelectorAll('[data-hc-video]')];
  let videoApi;
  function loadVideoApi() {
    if (window.YT?.Player) return Promise.resolve();
    if (!videoApi) videoApi = new Promise((resolve, reject) => {
      window.onYouTubeIframeAPIReady = resolve;
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.addEventListener('error', reject, {once:true});
      document.head.append(script);
    });
    return videoApi;
  }

  videoFrames.forEach(frame => {
    let visible = false;
    let initialized = false;
    let player;
    let started = false;

    function syncVideo() {
      if (!player) return;
      if (!visible || document.hidden) player.pauseVideo();
      else if (!reduced.matches && !started) {
        started = true;
        player.mute();
        player.playVideo();
      }
    }

    async function initializeWhenVisible() {
      if (window.portfolioYouTube.allowed && visible && !initialized) {
        initialized = true;
        try {
          await loadVideoApi();
          new YT.Player(frame, {
            events:{
              onReady(event) {
                player = event.target;
                syncVideo();
              },
              onStateChange({data}) {
                if (data === YT.PlayerState.PLAYING) started = true;
              }
            }
          });
        } catch {
          // The embed's native controls remain available if the API fails.
        }
      } else {
        syncVideo();
      }
    }

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      initializeWhenVisible();
    }, {threshold:.55}).observe(frame);
    document.addEventListener('portfolio-youtube-allowed', initializeWhenVisible);
    document.addEventListener('visibilitychange', syncVideo);
    reduced.addEventListener('change', () => {
      if (reduced.matches) player?.pauseVideo();
      else syncVideo();
    });
    window.addEventListener('pagehide', () => player?.pauseVideo());
  });
})();
