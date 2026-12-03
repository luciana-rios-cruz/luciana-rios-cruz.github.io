const carrierPlayback = (() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const updates = new Set();
  const refresh = () => updates.forEach(update => update());
  document.addEventListener('visibilitychange',refresh);
  preference.addEventListener('change',refresh);
  addEventListener('pagehide',() => updates.forEach(update => update(true)));
  addEventListener('pageshow',refresh);

  function button(label) {
    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = label;
    return control;
  }

  function rotate({root,controls,steps,interval,render,pause = button('Pause'),replay = button('Replay'),stopMotion}) {
    const progress = document.createElement('span');
    progress.className = 'story-progress';
    progress.setAttribute('aria-hidden','true');
    controls.after(progress);
    if (!pause.isConnected) controls.append(pause);
    if (!replay.isConnected) controls.append(replay);
    let active = 0;
    let timer;
    let ticking;
    let visible = false;
    let paused = false;
    let inspecting = false;

    function sync(forceStop = false) {
      clearTimeout(timer);
      ticking?.cancel();
      pause.hidden = preference.matches;
      if (forceStop || !visible || paused || inspecting || document.hidden || preference.matches) {
        if (forceStop || !visible || inspecting || document.hidden || preference.matches) stopMotion?.();
        return;
      }
      const delay = interval;
      ticking = progress.animate([{scale:'0 1'},{scale:'1 1'}],{duration:delay,easing:'linear'});
      timer = setTimeout(() => select(active + 1),delay);
    }
    function select(index) {
      active = (index + steps.length) % steps.length;
      steps.forEach((step,i) => step.setAttribute('aria-pressed',String(i === active)));
      render(active);
      sync();
    }
    function pausePlayback(value) {
      paused = value;
      pause.textContent = value ? 'Resume' : 'Pause';
      pause.setAttribute('aria-pressed',String(value));
    }
    steps.forEach((step,index) => step.addEventListener('click',() => select(index)));
    pause.onclick = () => { pausePlayback(!paused); if (paused) stopMotion?.(); else if (visible) render(active); sync(); };
    replay.onclick = () => { pausePlayback(false); select(0); };
    const viewer = document.querySelector('.lightbox');
    viewer.addEventListener('evidence-open',event => {
      if (!root.contains(event.detail)) return;
      inspecting = true;
      sync();
    });
    viewer.addEventListener('close',() => {
      if (!inspecting) return;
      inspecting = false;
      if (visible && !paused && stopMotion) render(active);
      sync();
    });
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !visible && !paused && !preference.matches && stopMotion) render(active);
      visible = entry.isIntersecting;
      sync();
    },{threshold:0,rootMargin:'-12% 0px -18%'}).observe(root);
    updates.add(sync);
    select(0);
    return {choose:select,current:() => active};
  }
  return {rotate,button};
})();

(() => {
  'use strict';

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = document.querySelector('.lightbox');
  const artifacts = [...document.querySelectorAll('[data-gallery]')];

  if (typeof gallery.showModal === 'function') {
    const stage = gallery.querySelector('.lightbox-stage');
    const caption = gallery.querySelector('#lightbox-caption');
    const position = gallery.querySelector('[data-position]');
    const original = gallery.querySelector('[data-original]');
    const close = gallery.querySelector('[data-close]');
    let selected = 0;
    let opener;

    const zoom = gallery.querySelector('[data-zoom]');
    zoom.onclick = () => {
      const enlarged = stage.classList.toggle('zoomed');
      zoom.setAttribute('aria-pressed',String(enlarged));
      if (enlarged) stage.focus();
    };
    let panStart;
    stage.addEventListener('pointerdown',event=>{
      if(!stage.classList.contains('zoomed')||event.pointerType==='touch'||event.button!==0)return;
      event.preventDefault();
      panStart=[event.clientX,event.clientY,stage.scrollLeft,stage.scrollTop];
      stage.setPointerCapture(event.pointerId);
    });
    stage.addEventListener('pointermove',event=>{
      if(panStart)stage.scrollTo(panStart[2]+panStart[0]-event.clientX,panStart[3]+panStart[1]-event.clientY);
    });
    stage.addEventListener('lostpointercapture',()=>{panStart=null;});
    function showArtifact(index) {
      stage.classList.remove('zoomed');
      zoom.setAttribute('aria-pressed', 'false');
      selected = (index + artifacts.length) % artifacts.length;
      const link = artifacts[selected];
      const image = link.querySelector('img').cloneNode();
      image.removeAttribute('loading');
      caption.textContent = link.dataset.galleryCaption || link.closest('figure').querySelector('figcaption').textContent;
      position.textContent = `${selected + 1} / ${artifacts.length}`;
      original.href = link.href;
      image.src = link.href;
      stage.replaceChildren(image);
      stage.scrollTo(0,0);
      image.decode().then(() => {
        if (image.isConnected && !motion.matches && typeof image.animate === 'function') {
          image.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
        }
      }).catch(() => {
        // The original link remains available if image decoding fails.
      });
    }

    artifacts.forEach((link, index) => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        opener = link;
        showArtifact(index);
        gallery.showModal();
        gallery.dispatchEvent(new CustomEvent('evidence-open',{detail:link}));
        close.focus();
      });
    });

    close.addEventListener('click', () => gallery.close());
    gallery.querySelector('[data-prev]').addEventListener('click', () => showArtifact(selected - 1));
    gallery.querySelector('[data-next]').addEventListener('click', () => showArtifact(selected + 1));
    gallery.addEventListener('keydown', event => {
      if (event.target === stage && stage.classList.contains('zoomed')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      showArtifact(selected + (event.key === 'ArrowRight' ? 1 : -1));
    });
    gallery.addEventListener('close', () => {
      stage.replaceChildren();
      opener?.focus({ preventScroll: true });
    });
  }

  const heroPlayer = document.querySelector('[data-hero-video]');
  const playbackArea = heroPlayer.querySelector('.hero-playback');
  const playControl = heroPlayer.querySelector('[data-hero-play]');
  const videoStatus = heroPlayer.querySelector('.hero-video-status');
  const videoId = 'rNXQirdwtNo';
  const videoOrigin = 'https://www.youtube-nocookie.com';
  let heroFrame;
  let videoState = -1;
  let userPaused = false;
  let heroVisible = false;
  let videoFallback;

  function videoCommand(func, args = []) {
    heroFrame?.contentWindow.postMessage(JSON.stringify({event:'command',func,args}),videoOrigin);
  }

  function startVideo() {
    if (!window.portfolioYouTube.allowed || heroFrame || location.protocol === 'file:') return;
    const params = new URLSearchParams({
      autoplay:'1',mute:'1',playsinline:'1',controls:'1',loop:'1',playlist:videoId,enablejsapi:'1',origin:location.origin,
    });
    const iframe = document.createElement('iframe');
    iframe.title = 'Original Carrier robotic-cell simulation';
    iframe.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.src = videoOrigin + '/embed/' + videoId + '?' + params;
    heroFrame = iframe;
    iframe.addEventListener('load', () => {
      if (heroFrame !== iframe) return;
      iframe.contentWindow.postMessage(JSON.stringify({event:'listening',id:'carrier-hero'}),videoOrigin);
      videoCommand('addEventListener',['onStateChange']);
      videoCommand('addEventListener',['onError']);
      videoCommand('mute');
      if (heroVisible && !userPaused) videoCommand('playVideo');
    });
    playbackArea.append(iframe);
    playControl.hidden = true;
    videoFallback = setTimeout(() => {
      if (videoState === -1) {
        iframe.remove();
        heroFrame = undefined;
        playControl.hidden = false;
        videoStatus.textContent = 'Embedded playback is unavailable here. Watch the original recording on YouTube.';
      }
    }, 9500);
  }

  window.addEventListener('message', event => {
    if (event.origin !== videoOrigin || event.source !== heroFrame?.contentWindow || typeof event.data !== 'string') return;
    let update;
    try { update = JSON.parse(event.data); } catch { return; }
    if (update.event === 'onError') {
      clearTimeout(videoFallback);
      heroFrame.remove();
      heroFrame = undefined;
      videoState = -1;
      playControl.hidden = false;
      videoStatus.textContent = 'Embedded playback is unavailable here. Watch the original recording on YouTube.';
      return;
    }
    const state = update.event === 'onStateChange' ? update.info : update.info?.playerState;
    if (typeof state !== 'number') return;
    videoState = state;
    if (state >= 0) clearTimeout(videoFallback);
    if (state === 1) userPaused = false;
    if (state === 2 && update.event === 'onStateChange' && heroVisible && !motion.matches && !document.hidden) userPaused = true;
    if (state === 1) {
      videoStatus.textContent = 'Original Siemens Process Simulate recording';
      if (!heroVisible || document.hidden) videoCommand('pauseVideo');
    } else if (state === 0 && heroVisible && !userPaused) {
      videoCommand('seekTo',[0,true]);
      videoCommand('playVideo');
    }
  });

  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    if (!heroVisible || document.hidden) videoCommand('pauseVideo');
    else if (!userPaused && !motion.matches) {
      startVideo();
      videoCommand('playVideo');
    }
  }, {threshold:.22}).observe(heroPlayer);

  motion.addEventListener('change', () => {
    if (motion.matches) videoCommand('pauseVideo');
    else if (heroVisible && !userPaused) {
      startVideo();
      videoCommand('playVideo');
    }
  });

  playControl.onclick = () => {
    if (location.protocol === 'file:') {
      window.location.href = 'https://www.youtube.com/watch?v=' + videoId;
      return;
    }
    userPaused = videoState === 1;
    if (!userPaused) startVideo();
    videoCommand(userPaused ? 'pauseVideo' : 'playVideo');
  };
  window.portfolioYouTube.offer(playControl);
  document.addEventListener('portfolio-youtube-allowed', () => {
    if (heroVisible && !document.hidden && !userPaused && !motion.matches) startVideo();
  });
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) videoCommand('pauseVideo');
    else if (heroVisible && !userPaused && !motion.matches) videoCommand('playVideo');
  });

  const collection = document.querySelector('[data-collection]');
  const exhibits = [...collection.querySelectorAll('figure')];
  const exhibitNotes = [
    'The poka-yoke fixture locates three inverted T-shaped components before the conveyor transfer.',
    'The proposed end effector addresses handling of the components, fixture, and heat shields.',
    'The proposed checkpoint looks over the loaded fixture to verify presence, orientation, and positioning.',
    'The original dimensioned drawing records the locating geometry and detail views.',
    'Horizontal process map illustrating tray positioning, conveyor transfer, inspection checkpoints, robotic heat-shield placement, and final assembly release.',
    'The In-Sight 2800 was proposed to check the condition and placement of parts at inspection.',
    'Two UR5e robots were selected for station loading and heat-shield placement.',
    'Selection considered 850 mm reach, 5 kg payload, and ±0.03 mm specified repeatability.',
    'The proposed industrial network connects the PLC, UR5e robots, vision equipment, and remote I/O.',
    'The original Process Simulate overview shows both robots and the U-shaped conveyor in the proposed layout.',
  ];
  const menu = document.createElement('div');
  menu.className = 'collection-menu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Choose an original design artifact');

  function selectExhibit(index) {
    exhibits.forEach((figure,position) => { figure.hidden = position !== index; });
    indicator.textContent = (index + 1) + ' / ' + exhibits.length;
    const figure = exhibits[index];
    if (!motion.matches) {
      const image = figure.querySelector('img');
      const caption = figure.querySelector('figcaption');
      for (const node of [image,caption]) {
        node.getAnimations().forEach(animation => animation.cancel());
        node.animate([{opacity:.64,translate:'4px 0'},{opacity:1,translate:'0 0'}],{duration:380,easing:'ease-out'});
      }
    }

  }
  exhibits.forEach((figure, index) => {
    const caption = figure.querySelector('figcaption');
    const title = caption.textContent;
    figure.querySelector('[data-gallery]').dataset.galleryCaption = title;
    const description = document.createElement('p');
    description.textContent = exhibitNotes[index];
    const name = document.createElement('strong');
    name.textContent = title;
    caption.replaceChildren(name,description);
    const button = document.createElement('button');
    const evidence = figure.querySelector('img');
    figure.style.setProperty('--evidence-ratio',Number(evidence.getAttribute('width')) / Number(evidence.getAttribute('height')));
    const thumb = evidence.cloneNode();
    thumb.alt = '';
    thumb.removeAttribute('width');
    thumb.removeAttribute('height');
    const label = document.createElement('span');
    label.textContent = title;
    button.type = 'button';
    button.append(thumb,label);
    menu.append(button);
  });
  collection.className = 'collection';
  collection.prepend(menu);
  const galleryControls = document.createElement('div');
  galleryControls.className = 'gallery-controls';
  const previousExhibit = carrierPlayback.button('Previous');
  const nextExhibit = carrierPlayback.button('Next');
  const indicator = document.createElement('span');
  galleryControls.append(previousExhibit,indicator,nextExhibit);
  collection.append(galleryControls);
  const exhibitPlayback = carrierPlayback.rotate({
    root:collection,controls:galleryControls,steps:[...menu.children],interval:2000,
    render:selectExhibit,
  });
  previousExhibit.onclick = () => exhibitPlayback.choose(exhibitPlayback.current() - 1);
  nextExhibit.onclick = () => exhibitPlayback.choose(exhibitPlayback.current() + 1);

  const baseline = document.querySelector('[data-baseline]');
  const baselineStages = [...baseline.querySelectorAll('[data-baseline-stage]')];
  const baselineControls = baseline.querySelector('.story-controls');
  carrierPlayback.rotate({
    root:baseline,controls:baselineControls,steps:[...baselineControls.children],interval:3600,
    render(index) {
      baselineStages.forEach((stage,i) => { stage.hidden = stage.inert = i !== index; });
      const stage = baselineStages[index];
      stage.getAnimations().forEach(animation => animation.cancel());
      if (!motion.matches) stage.animate([{opacity:.3,translate:'0 8px'},{opacity:1,translate:'none'}],{duration:470,easing:'ease-out'});
    },
  });

  const intro = document.querySelector('.hero h1');
  intro.setAttribute('aria-label', intro.textContent);
  let letterIndex = 0;
  for (const parent of [intro, intro.querySelector('em')]) {
    for (const node of [...parent.childNodes].filter(child => child.nodeType === Node.TEXT_NODE)) {
      const words = node.textContent.split(/(\s+)/).map(word => {
        if (!word.trim()) return document.createTextNode(word);
        const group = document.createElement('span');
        group.className = 'case-word';
        group.setAttribute('aria-hidden','true');
        for (const char of [...word]) {
          const letter = document.createElement('span');
          letter.className = 'case-letter';
          letter.style.setProperty('--letter', letterIndex++);
          letter.textContent = char;
          group.append(letter);
        }
        return group;
      });
      node.replaceWith(...words);
    }
  }

  const model = document.querySelector('.sequence-visual');
  const diagram = model.querySelector('svg');
  const path = diagram.querySelector('#fixture-path');
  const pathLength = path.getTotalLength();
  const fixture = diagram.querySelector('.fixture');
  const parts = [...diagram.querySelectorAll('.part')];
  const shields = [...diagram.querySelectorAll('.shield')];
  const arms = [...diagram.querySelectorAll('.arm')];
  const carried = diagram.querySelector('.carried-piece');
  const phaseButtons = [...document.querySelectorAll('[data-phase-button]')];
  const replay = model.querySelector('.sequence-replay');
  const pauseSequence = model.querySelector('.sequence-pause');
  const clamp = value => Math.max(0, Math.min(1,value));
  const mix = (start, end, amount) => start + (end - start) * amount;
  let playback;

  function placeArm(arm, index, x, y) {
    const baseX = 102;
    const baseY = index ? 109 : 312;
    const upper = 105;
    const forearm = 96;
    const direction = Math.atan2(y - baseY,x - baseX);
    const distance = Math.min(upper + forearm - 1,Math.max(upper - forearm + 1,Math.hypot(x - baseX,y - baseY)));
    const bend = Math.acos((upper ** 2 + distance ** 2 - forearm ** 2) / (2 * upper * distance));
    const elbowX = baseX + Math.cos(direction - bend) * upper;
    const elbowY = baseY + Math.sin(direction - bend) * upper;
    x = baseX + Math.cos(direction) * distance;
    y = baseY + Math.sin(direction) * distance;
    const [, segments, elbow, tool] = arm.children;
    segments.setAttribute('d', `M${baseX} ${baseY}L${elbowX} ${elbowY}L${x} ${y}`);
    elbow.setAttribute('cx', elbowX);
    elbow.setAttribute('cy', elbowY);
    tool.setAttribute('cx', x);
    tool.setAttribute('cy', y);
  }

  function paint(phase, progress) {
    model.style.setProperty('--scan', progress);
    diagram.style.setProperty('--roller-offset',phase === 1 || phase === 3 ? -progress * 90 : 0);
    diagram.style.setProperty('--transfer-offset',String(1 - progress));
    diagram.style.setProperty('--completion',phase === 4 ? String(progress) : '0');
    const transfer = [0, .75 * progress, .75, .75 + .25 * clamp(progress * 5), 1][phase];
    const point = path.getPointAtLength(transfer * pathLength);
    fixture.setAttribute('transform', `translate(${point.x} ${point.y})`);
    const trip = phase === 3 ? clamp((progress - .20) / .8) * 3 : progress * 3;
    const index = Math.min(2, Math.floor(trip));
    const cycle = trip - index;
    const slots = [-22,0,22];
    const busy = phase === 0 || (phase === 3 && progress >= .20);
    const actor = phase === 3 ? 1 : 0;
    const advance = cycle < .68 ? clamp(cycle / .68) : 1 - clamp((cycle - .68) / .32);
    arms.forEach((arm, armIndex) => {
      const idleX = 158;
      const idleY = armIndex ? 81 : 289;
      const reach = busy && actor === armIndex ? advance : 0;
      placeArm(arm, armIndex, mix(idleX, point.x + slots[index], reach), mix(idleY,point.y,reach));
    });
    const placed = Math.floor(trip + .32);
    parts.forEach((piece, position) => piece.style.opacity = phase > 0 || position < placed ? 1 : 0);
    shields.forEach((shield, position) => shield.style.opacity = phase === 4 || (phase === 3 && position < placed) ? 1 : 0);
    carried.style.opacity = busy && cycle > .12 && cycle < .68 ? 1 : 0;
    carried.setAttribute('x', mix(158,point.x + slots[index],advance) - 5);
    carried.setAttribute('y', mix(actor ? 81 : 289,point.y,advance) - 6);
  }

  carrierPlayback.rotate({
    root:document.querySelector('.sequence'),controls:model.querySelector('figcaption'),
    steps:phaseButtons,interval:3400,pause:pauseSequence,replay,stopMotion:() => cancelAnimationFrame(playback),
    render(phase) {
      cancelAnimationFrame(playback);
      model.dataset.phase = phase;
      model.querySelector('.workflow-status').textContent = phaseButtons[phase].querySelector('strong').textContent;
      if (motion.matches) { paint(phase,1); return; }
      const duration = [2650,2350,1750,2750,900][phase];
      const start = performance.now();
      function tick(now) {
        const progress = clamp((now - start) / duration);
        paint(phase,progress);
        if (progress < 1) playback = requestAnimationFrame(tick);
      }
      paint(phase,0);
      playback = requestAnimationFrame(tick);
    },
  });

  const roles = document.querySelector('[data-roles]');
  const roleItems = [...roles.querySelectorAll('article')];
  const roleMenu = document.createElement('div');
  roleMenu.className = 'role-menu';
  roleMenu.setAttribute('role','group');
  roleMenu.setAttribute('aria-label','Explore engineering contribution');
  roleItems.forEach((item,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = String(index + 1).padStart(2,'0') + ' / ' + item.querySelector('h3').textContent;
    roleMenu.append(button);
  });
  const roleDetails = [
    'Cell layout and fixture accessibility · CAD / SOLIDWORKS',
    'Handling sequence and conveyor transfer · Process Simulate / UR5e',
    'Motion assessment and team production comparison · Process Simulate / Plant Simulation',
  ];
  roleItems.forEach((item,index) => {
    const annotation = document.createElement('p');
    annotation.className = 'role-annotation';
    annotation.textContent = roleDetails[index];
    item.append(annotation);
  });
  roles.prepend(roleMenu);
  roles.classList.add('enhanced');
  carrierPlayback.rotate({
    root:roles,controls:roleMenu,steps:[...roleMenu.children],interval:4000,
    render(index) {
      roleItems.forEach((item,i) => { item.hidden = item.inert = i !== index; });
      const item = roleItems[index];
      item.getAnimations().forEach(animation => animation.cancel());
      if (!motion.matches) item.animate([{opacity:.3,translate:'10px 0'},{opacity:1,translate:'none'}],{duration:480,easing:'ease-out'});
    },
  });

  const chart = document.querySelector('.cash-chart');
  new IntersectionObserver(([entry],observer) => {
    if (!entry.isIntersecting) return;
    chart.classList.add('chart-entered');
    observer.disconnect();
  },{threshold:.28}).observe(chart);
})();
