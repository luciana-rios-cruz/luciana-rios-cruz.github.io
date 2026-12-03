(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const players = [];

  document.querySelectorAll('[data-tr-hardware-group]').forEach(group => {
    const buttons = [...group.querySelectorAll('[data-tr-hardware]')];
    const details = [...group.querySelectorAll('[data-tr-hardware-detail]')];
    const pause = group.querySelector('[data-tr-hardware-pause]');
    const regions = [...group.querySelectorAll('.tr-marker-map,.tr-hardware-menu')];
    let index = 0;
    let visible = false;
    let paused = false;
    let timer;

    function select(next) {
      index = next;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(Number(item.dataset.trHardware) === index)));
      details.forEach((detail, i) => { detail.hidden = i !== index; });
    }

    function sync() {
      clearTimeout(timer);
      pause.hidden = reduced.matches;
      const interacting = regions.some(region => region.matches(':hover,:focus-within'));
      if (paused || interacting || !visible || document.hidden || reduced.matches || document.querySelector('dialog[open]')) return;
      timer = setTimeout(() => { select((index + 1) % details.length); sync(); }, 4200);
    }

    buttons.forEach(button => button.addEventListener('click', () => {
      select(Number(button.dataset.trHardware));
      sync();
    }));
    regions.forEach(region => {
      ['pointerenter', 'pointerleave', 'focusin', 'focusout'].forEach(event => {
        region.addEventListener(event, () => queueMicrotask(sync));
      });
    });
    pause.addEventListener('click', () => {
      paused = !paused;
      pause.textContent = paused ? 'Play' : 'Pause';
      sync();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(group);
    players.push(sync);
    sync();
  });

  document.querySelectorAll('[data-tr-player]').forEach(panel => {
    const steps = [...panel.querySelectorAll('[data-tr-step]')];
    const details = [...panel.querySelectorAll('[data-tr-detail]')];
    const pause = panel.querySelector('[data-tr-pause]');
    const sides = [...panel.querySelectorAll('[data-tr-side]')];
    const cursor = panel.querySelector('.tr-time-cursor');
    const routeLabel = panel.querySelector('[data-tr-route-label]');
    let index = 0;
    let side = 0;
    let visible = false;
    let paused = false;
    let timer;

    function select(next) {
      index = next;
      panel.dataset.stage = String(index);
      steps.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      details.forEach((detail, i) => { detail.hidden = i !== index; });
      sides.forEach((segment, i) => segment.toggleAttribute('data-active', i === side));
      if (routeLabel) {
        panel.dataset.side = String(side);
        routeLabel.textContent = 'Side ' + (side + 1) + ' of ' + sides.length;
      }
    }

    function advance() {
      const next = (index + 1) % steps.length;
      if (sides.length && next === 0) {
        side = (side + 1) % sides.length;
        select(side ? 1 : 0);
        return;
      }
      select(next);
    }

    function sync() {
      clearTimeout(timer);
      pause.hidden = reduced.matches;
      pause.textContent = paused ? 'Play' : 'Pause';
      const playing = !reduced.matches && !paused && visible && !document.hidden && !document.querySelector('dialog[open]');
      panel.toggleAttribute('data-tr-playing', playing);
      if (!playing) return;
      if (cursor) panel.setAttribute('data-tr-cursor-running', '');
      timer = setTimeout(() => { advance(); sync(); }, 4200);
    }

    steps.forEach((button, i) => button.addEventListener('click', () => {
      paused = true;
      panel.removeAttribute('data-tr-cursor-running');
      select(i);
      sync();
    }));
    panel.querySelector('[data-tr-next]').addEventListener('click', () => {
      paused = true;
      panel.removeAttribute('data-tr-cursor-running');
      advance();
      sync();
    });
    panel.querySelector('[data-tr-replay]').addEventListener('click', () => {
      paused = false;
      side = 0;
      select(0);
      sync();
      if (cursor) cursor.getAnimations().forEach(animation => { animation.currentTime = 0; });
    });
    pause.addEventListener('click', () => {
      paused = !paused;
      sync();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }, {threshold:.15}).observe(panel);
    players.push(sync);
    select(0);
    sync();
  });

  const gallery = document.querySelector('[data-tr-recordings]');
  if (gallery) {
    const choices = [...gallery.querySelectorAll('[data-tr-recording]')];
    const original = gallery.querySelector('[data-tr-original]');
    const frame = gallery.querySelector('iframe');
    const play = gallery.querySelector('[data-tr-video-play]');
    const sound = gallery.querySelector('[data-tr-video-sound]');
    const count = gallery.querySelector('[data-tr-video-count]');
    const status = gallery.querySelector('[data-tr-video-status]');
    let player;
    let active = 0;
    let ready = false;
    let loading = false;
    let muted = true;
    let wantsPlayback = false;
    let blocked = false;
    let autoplayTried = false;

    function select(index) {
      active = index;
      choices.forEach((choice, i) => choice.setAttribute('aria-pressed', String(i === index)));
      const label = choices[index].textContent.trim();
      original.href = 'https://www.youtube.com/watch?v=' + choices[index].dataset.trRecording;
      original.textContent = 'Watch ' + label + ' on YouTube ↗';
      frame.title = 'Original test recording — ' + label;
      count.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(choices.length).padStart(2, '0');
      count.setAttribute('aria-label', 'Recording ' + (index + 1) + ' of ' + choices.length);
    }

    function playRecording(index) {
      select(index);
      wantsPlayback = true;
      blocked = false;
      status.textContent = 'Loading recording…';
      play.textContent = 'Pause';
      player.loadVideoById(choices[index].dataset.trRecording);
    }

    function mount() {
      if (!window.portfolioYouTube.allowed || player || loading) return;
      loading = true;
      const src = new URL(frame.dataset.trPlayerSrc);
      src.searchParams.set('enablejsapi', '1');
      src.searchParams.set('origin', location.origin);
      frame.src = src;

      function createPlayer() {
        player = new YT.Player(frame, {
          events: {
            onReady() {
              ready = true;
              sound.disabled = false;
              player.mute();
              if (wantsPlayback) playRecording(active);
              else player.cueVideoById(choices[active].dataset.trRecording);
            },
            onStateChange({data}) {
              switch (data) {
                case YT.PlayerState.ENDED:
                  if (wantsPlayback) playRecording((active + 1) % choices.length);
                  break;
                case YT.PlayerState.PLAYING:
                  wantsPlayback = true;
                  blocked = false;
                  play.textContent = 'Pause';
                  status.textContent = '';
                  break;
                case YT.PlayerState.PAUSED:
                  wantsPlayback = false;
                  play.textContent = 'Play';
                  break;
              }
            },
            onAutoplayBlocked() {
              if (!muted && !blocked) {
                blocked = true;
                muted = true;
                player.mute();
                sound.textContent = 'Enable sound';
                player.playVideo();
                return;
              }
              wantsPlayback = false;
              play.textContent = 'Play';
              status.textContent = 'Select Play to start the recordings.';
            },
            onError({data}) {
              wantsPlayback = false;
              play.textContent = 'Play';
              status.textContent = 'This recording could not play here (YouTube error ' + data + '). Use the original link.';
            }
          }
        });
      }

      if (window.YT?.Player) {
        createPlayer();
      } else {
        window.onYouTubeIframeAPIReady = createPlayer;
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.addEventListener('error', () => {
          loading = false;
          wantsPlayback = false;
          play.textContent = 'Play';
          status.textContent = 'Playlist controls could not load. Use the controls inside the video or the original link.';
          script.remove();
        }, {once:true});
        document.head.append(script);
      }
    }

    choices.forEach((choice, i) => choice.addEventListener('click', () => {
      if (ready) playRecording(i);
      else {
        select(i);
        wantsPlayback = true;
        mount();
      }
    }));
    play.addEventListener('click', () => {
      if (!ready) {
        wantsPlayback = true;
        mount();
      } else if (wantsPlayback) {
        wantsPlayback = false;
        player.pauseVideo();
        play.textContent = 'Play';
        status.textContent = '';
      } else {
        wantsPlayback = true;
        player.playVideo();
      }
    });
    sound.addEventListener('click', () => {
      muted = !player.isMuted();
      if (muted) player.mute();
      else player.unMute();
      sound.textContent = muted ? 'Enable sound' : 'Mute sound';
    });
    let galleryVisible = false;
    function startVisibleGallery() {
      if (!galleryVisible || !window.portfolioYouTube.allowed) return;
      if (!autoplayTried && !reduced.matches) wantsPlayback = true;
      autoplayTried = true;
      mount();
      observeGallery.disconnect();
    }
    const observeGallery = new IntersectionObserver(([entry]) => {
      galleryVisible = entry.isIntersecting;
      startVisibleGallery();
    }, {threshold:.2});
    document.addEventListener('portfolio-youtube-allowed', startVisibleGallery);
    observeGallery.observe(gallery);
    window.addEventListener('pagehide', event => {
      if (event.persisted) {
        if (ready) player.pauseVideo();
      } else if (player) {
        player.destroy();
      }
    });
  }

  const syncPlayers = () => players.forEach(sync => sync());
  new MutationObserver(records => {
    if (records.some(record => record.target instanceof HTMLDialogElement)) syncPlayers();
  }).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
  reduced.addEventListener('change',syncPlayers);
  document.addEventListener('visibilitychange',syncPlayers);
  window.addEventListener('pageshow',syncPlayers);

  const reveal = new IntersectionObserver((entries, observer) => {
    entries.filter(entry => entry.isIntersecting).forEach(({target}) => {
      target.classList.add(target.matches('.tr-comparison') ? 'tr-result-visible' : 'tr-revealed');
      observer.unobserve(target);
    });
  });
  document.querySelectorAll('.tr-chapter,.tr-comparison').forEach(section => reveal.observe(section));
})();
