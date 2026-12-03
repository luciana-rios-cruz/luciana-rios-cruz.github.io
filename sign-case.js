(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function playback(group, pause, advance, label = '') {
    let visible = false, paused = false, timer;
    function sync() {
      clearTimeout(timer);
      if (!pause) return;
      pause.hidden = reduced.matches;
      if (!visible || paused || reduced.matches || document.hidden || document.querySelector('dialog[open]')) return;
      timer = setTimeout(() => { advance(); sync(); }, 4200);
    }
    function setPaused(value) {
      paused = value;
      pause.textContent = (paused ? 'Play' : 'Pause') + label;
      sync();
    }
    pause?.addEventListener('click', () => setPaused(!paused));
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(group);
    new MutationObserver(records => {
      if (records.some(record => record.target instanceof HTMLDialogElement)) sync();
    }).observe(document.body, {subtree:true,attributes:true,attributeFilter:['open']});
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('pagehide', () => clearTimeout(timer));
    window.addEventListener('pageshow', event => { if (event.persisted) sync(); });
    sync();
    return {sync, play: () => setPaused(false), pause: () => setPaused(true)};
  }

  for (const group of document.querySelectorAll('[data-sign-switch]')) {
    const own = selector => [...group.querySelectorAll(selector)].filter(element => element.closest('[data-sign-switch]') === group);
    const buttons = own('[data-sign-select]');
    const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
    const pause = own('[data-sign-pause]')[0];
    const crossfade = group.hasAttribute('data-sign-crossfade');
    let index = 0;

    function select(next) {
      index = (next + buttons.length) % buttons.length;
      buttons.forEach((button, i) => {
        const active = i === index;
        button.setAttribute('aria-pressed', String(active));
        if (crossfade) {
          panels[i].toggleAttribute('data-sign-current', active);
          panels[i].inert = !active;
          panels[i].setAttribute('aria-hidden', String(!active));
        } else {
          panels[i].hidden = !active;
        }
      });
    }

    const player = pause ? playback(group, pause, () => select(index + 1)) : null;
    function move(next) {
      select(next);
      if (crossfade) player?.pause();
      else player?.sync();
    }
    buttons.forEach((button, i) => button.addEventListener('click', () => move(i)));
    own('[data-sign-prev]')[0]?.addEventListener('click', () => move(index - 1));
    own('[data-sign-next]')[0]?.addEventListener('click', () => move(index + 1));
    own('[data-sign-replay]')[0]?.addEventListener('click', () => {
      select(0);
      player?.play();
    });
  }

  const tools = document.querySelector('[data-sign-tools]');
  if (tools) {
    const cards = [...tools.children];
    let highlighted = 0;
    cards[highlighted].classList.add('is-highlighted');
    playback(tools, document.querySelector('[data-sign-tools-pause]'), () => {
      cards[highlighted].classList.remove('is-highlighted');
      highlighted = (highlighted + 1) % cards.length;
      cards[highlighted].classList.add('is-highlighted');
    }, ' highlights');
  }

  const links = [...document.querySelectorAll('.sign-contents a')];
  const sections = links.map(link => document.getElementById(link.hash.slice(1)));
  function markSection() {
    const current = sections.findLastIndex(section => section.getBoundingClientRect().top <= 130);
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', markSection, {passive:true});
  window.addEventListener('resize', markSection);
  markSection();
})();
