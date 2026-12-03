(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('.ctc-viewer');
  let opener;
  const openingVideo = document.querySelector('[data-ctc-opening-video]');
  const openingSource = openingVideo.dataset.youtubeSrc;
  window.addEventListener('pagehide', () => openingVideo.removeAttribute('src'));
  window.addEventListener('pageshow', event => {
    if (event.persisted && window.portfolioYouTube.allowed) openingVideo.setAttribute('src', openingSource);
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-ctc-inspect]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    const caption = link.querySelector('img')?.alt || link.textContent.replace('â†—','').trim();
    const image = viewer.querySelector('img');
    image.src = link.href;
    image.alt = caption;
    viewer.querySelector('figcaption').textContent = caption;
    viewer.querySelector('[data-ctc-original]').href = link.href;
    viewer.showModal();
    syncLoop();
  });
  const expand = viewer.querySelector('[data-ctc-expand]');
  expand.onclick = () => {
    const expanded = viewer.classList.toggle('ctc-expanded');
    expand.textContent = expanded ? 'Exit fullscreen' : 'Enter fullscreen';
  };
  viewer.querySelector('[data-ctc-close]').onclick = () => viewer.close();
  viewer.addEventListener('close', () => {
    viewer.classList.remove('ctc-expanded');
    expand.textContent = 'Enter fullscreen';
    opener?.focus({preventScroll:true});
    syncLoop();
  });

  for (const group of document.querySelectorAll('[data-ctc-tabs]')) {
    const buttons = [...group.querySelectorAll('[role=tab]')];
    const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
    let current = 0;
    function select(index) {
      if (current === index) return;
      panels[current].hidden = true;
      panels[index].hidden = false;
      buttons.forEach((button, i) => {
        button.setAttribute('aria-selected', String(i === index));
        button.tabIndex = i === index ? 0 : -1;
      });
      if (!reduced.matches) panels[index].animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
      current = index;
      group.dispatchEvent(new CustomEvent('ctc-tab-change'));
    }
    buttons.forEach((button, index) => {
      button.onclick = () => select(index);
      button.onkeydown = event => {
        const last = buttons.length - 1;
        const next = {ArrowLeft:index === 0 ? last : index - 1, ArrowRight:index === last ? 0 : index + 1, Home:0, End:last}[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next);
        buttons[next].focus();
      };
    });
  }

  const results = document.querySelector('#results');
  const resultsTabs = results.querySelector('[data-ctc-tabs]');
  const resultsSequence = results.querySelector('[data-ctc-result-sequence]');
  const resultTabs = [...resultsTabs.querySelectorAll('[role=tab]')];
  let resultFrame, resultPlayer, resultsVisible = false;
  let apiRequested = false, sequenceEnabled = !reduced.matches, startAt = 0;

  function canPlayResult() {
    return resultsVisible && !document.hidden && !viewer.open;
  }

  function unloadResult() {
    const previousFrame = resultFrame;
    resultFrame = undefined;
    resultPlayer?.destroy();
    resultPlayer = undefined;
    previousFrame?.remove();
  }

  function syncResults() {
    resultsSequence.textContent = sequenceEnabled ? 'Pause video sequence' : 'Play video sequence';
    if (!canPlayResult()) {
      if (resultFrame) {
        startAt = Math.floor(resultPlayer?.getCurrentTime?.() || startAt);
        unloadResult();
      }
    } else if (sequenceEnabled) {
      loadResult();
    }
  }

  function connectResult() {
    if (!resultFrame || resultPlayer || !window.YT?.Player) return;
    const frame = resultFrame;
    resultPlayer = new window.YT.Player(frame, {
      events: {
        onAutoplayBlocked() {
          if (frame !== resultFrame) return;
          sequenceEnabled = false;
          syncResults();
        },
        onStateChange(event) {
          if (frame !== resultFrame || event.data !== window.YT.PlayerState.ENDED) return;
          startAt = 0;
          if (!sequenceEnabled || !canPlayResult()) return;
          const current = resultTabs.findIndex(tab => tab.getAttribute('aria-selected') === 'true');
          resultTabs[(current + 1) % resultTabs.length].click();
        }
      }
    });
  }

  function loadResult() {
    if (!window.portfolioYouTube.allowed || resultFrame) return;
    const slot = resultsTabs.querySelector('[role=tabpanel]:not([hidden]) [data-video]');
    resultFrame = document.createElement('iframe');
    resultFrame.title = slot.dataset.title;
    resultFrame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    resultFrame.allowFullscreen = true;
    resultFrame.referrerPolicy = 'strict-origin-when-cross-origin';
    const url = new URL('https://www.youtube.com/embed/' + slot.dataset.video);
    url.search = new URLSearchParams({
      enablejsapi: '1', origin: location.origin, playsinline: '1', rel: '0',
      autoplay: '1', mute: '1', start: String(startAt)
    });
    resultFrame.src = url.href;
    openingVideo.removeAttribute('src');
    slot.append(resultFrame);
    connectResult();
    if (!apiRequested) {
      apiRequested = true;
      window.onYouTubeIframeAPIReady = connectResult;
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.head.append(script);
    }
  }

  for (const slot of resultsTabs.querySelectorAll('[data-video]')) {
    const button = slot.querySelector('button');
    button.onclick = () => {
      if (canPlayResult()) loadResult();
    };
    window.portfolioYouTube.offer(button);
  }
  resultsSequence.onclick = () => {
    sequenceEnabled = !sequenceEnabled;
    if (!sequenceEnabled && resultFrame) {
      startAt = Math.floor(resultPlayer?.getCurrentTime?.() || startAt);
      unloadResult();
    } else if (resultFrame && canPlayResult()) {
      resultPlayer?.mute?.();
      resultPlayer?.playVideo?.();
    }
    syncResults();
  };
  resultsTabs.addEventListener('ctc-tab-change', () => {
    startAt = 0;
    unloadResult();
    syncResults();
  });
  new IntersectionObserver(([entry]) => {
    resultsVisible = entry.isIntersecting;
    syncResults();
  }).observe(resultsTabs);
  new MutationObserver(syncResults).observe(viewer, {attributes:true, attributeFilter:['open']});
  document.addEventListener('portfolio-youtube-allowed', syncResults);
  document.addEventListener('visibilitychange', syncResults);
  reduced.addEventListener('change', () => {
    if (reduced.matches && sequenceEnabled) resultsSequence.click();
  });

  new IntersectionObserver(([entry]) => {
    if (window.portfolioYouTube.allowed && entry.isIntersecting && !openingVideo.hasAttribute('src') && !resultFrame) {
      const url = new URL(openingSource);
      url.searchParams.set('autoplay', '0');
      openingVideo.src = url.href;
    }
  }).observe(openingVideo);
  window.addEventListener('pagehide', unloadResult);
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncResults();
  });

  const loop = document.querySelector('[data-ctc-loop]');
  const progress = loop.querySelector('.ctc-loop-progress i');
  const choices = [...loop.querySelectorAll('[data-ctc-step]')];
  const pause = loop.querySelector('[data-ctc-pause]');
  const status = loop.querySelector('[data-ctc-status]');
  const robot = loop.querySelector('svg');
  const duration = 1800;
  let elapsed = 0, last, frame, selected = -1, paused = false, loopVisible = false;
  function pose(a,b) {
    const x = 82 + 105 * Math.cos(a), y = 198 - 105 * Math.sin(a);
    return [x,y,x + 96 * Math.cos(a+b),y - 96 * Math.sin(a+b)];
  }
  function referencePose(phase) {
    return pose(1 + .27 * Math.sin(phase), .14 + .26 * Math.sin(phase + .3));
  }
  const referenceTrace = Array.from({length:65}, (_,index) => {
    const [, , x, y] = referencePose(index / 64 * Math.PI * 2);
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
  }).join(' ');
  robot.querySelector('.ctc-trace').setAttribute('d',referenceTrace);

  function draw() {
    const stage = Math.floor(elapsed / duration) % choices.length;
    progress.style.transform = `scaleX(${elapsed / (duration * choices.length)})`;
    if (stage !== selected) {
      choices.forEach((button, i) => {
        button.setAttribute('aria-pressed',String(i === stage));
        button.closest('li').dataset.state = i === stage ? 'active' : i < stage ? 'complete' : 'upcoming';
      });
      loop.dataset.stage = stage;
      status.textContent = choices[stage].dataset.detail;
      selected = stage;
    }
    const phase = elapsed / (duration * choices.length) * Math.PI * 2;
    const reference = referencePose(phase);
    const actual = pose(.97 + .25 * Math.sin(phase - .23), .11 + .24 * Math.sin(phase + .08));
    robot.querySelector('.ctc-reference').setAttribute('d',`M82 198L${reference[0]} ${reference[1]}L${reference[2]} ${reference[3]}`);
    robot.querySelector('.ctc-arm').setAttribute('d',`M82 198L${actual[0]} ${actual[1]}L${actual[2]} ${actual[3]}`);
    for (const [selector, index] of [['.ctc-elbow',0],['.ctc-tip',2]]) {
      robot.querySelector(selector).setAttribute('cx', actual[index]);
      robot.querySelector(selector).setAttribute('cy', actual[index+1]);
    }
  }
  function tick(now) {
    elapsed = (elapsed + (last === undefined ? 0 : Math.min(64,now - last))) % (duration * choices.length);
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function syncLoop() {
    cancelAnimationFrame(frame);
    last = undefined;
    pause.hidden = reduced.matches;
    pause.textContent = paused ? 'Play' : 'Pause';
    const running = loopVisible && !paused && !viewer.open && !document.hidden && !reduced.matches;
    loop.classList.toggle('ctc-playing', running);
    const returnPath = loop.querySelector('.ctc-return-path');
    if (running) {
      returnPath.unpauseAnimations();
      frame = requestAnimationFrame(tick);
    } else {
      returnPath.pauseAnimations();
    }
  }
  function step(index) {
    elapsed = index * duration;
    draw();
    syncLoop();
  }
  choices.forEach((button,index) => button.onclick = () => step(index));
  pause.onclick = () => {paused = !paused;syncLoop();};
  loop.querySelector('[data-ctc-next]').onclick = () => step((selected+1)%choices.length);
  loop.querySelector('[data-ctc-replay]').onclick = () => {paused = false;step(0);};
  new IntersectionObserver(([entry]) => {loopVisible = entry.isIntersecting;syncLoop();}).observe(loop);
  document.addEventListener('visibilitychange',syncLoop);
  reduced.addEventListener('change',syncLoop);
  draw();
  syncLoop();

  const gain = document.querySelector('[data-ctc-gain]');
  const profiles = {
    slow: {note:'Lower gains give the slowest, smoothest approach to the reference.', speed:3.2, frequency:0},
    balanced: {note:'The selected gains close the gap quickly with limited oscillation.', speed:6, frequency:2.6},
    fast: {note:'Higher proportional gain with less damping gives the fastest initial response and more oscillation.', speed:5, frequency:17.4}
  };
  const gainOrder = Object.keys(profiles);
  const gainButtons = [...gain.querySelectorAll('button[data-profile]')];
  const gainPause = gain.querySelector('[data-ctc-gain-pause]');
  const gainCurve = gain.querySelector('.ctc-plot-response');
  const gainPoint = gain.querySelector('.ctc-response-point');
  const gainCursor = gain.querySelector('.ctc-time-cursor');
  const gainDuration = 2700;
  const gainHold = 1000;
  let gainFrame, gainPrevious, gainElapsed = 0, gainVisible = false, gainPaused = false;

  function drawGain(t) {
    const {speed, frequency} = profiles[gain.dataset.profile];
    function responseAt(progress) {
      return 52 + 86 * Math.exp(-speed * progress) * Math.cos(frequency * progress);
    }
    const x = 54 + t * 562;
    const curve = ['M28 138H54'];
    for (let i = 1; i <= 100 && i / 100 < t; i++) {
      curve.push(`L${54 + i * 5.62} ${responseAt(i / 100)}`);
    }
    curve.push(`L${x} ${responseAt(t)}`);
    gainCurve.setAttribute('d', curve.join(' '));
    gainPoint.setAttribute('cx', x);
    gainPoint.setAttribute('cy', responseAt(t));
    gainCursor.setAttribute('x1', x);
    gainCursor.setAttribute('x2', x);
  }

  function selectGain(name) {
    gain.dataset.profile = name;
    gainElapsed = 0;
    gain.querySelector('[data-ctc-gain-note]').textContent = profiles[name].note;
    gainButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.profile === name)));
    drawGain(reduced.matches ? 1 : 0);
  }

  function tickGain(now) {
    if (reduced.matches || viewer.open || document.hidden) return;
    if (gainPrevious !== undefined) gainElapsed += Math.min(64, now - gainPrevious);
    gainPrevious = now;
    if (gainElapsed >= gainDuration + gainHold) {
      const current = gainOrder.indexOf(gain.dataset.profile);
      selectGain(gainOrder[(current + 1) % gainOrder.length]);
    }
    drawGain(Math.min(1, gainElapsed / gainDuration));
    gainFrame = requestAnimationFrame(tickGain);
  }

  function syncGain() {
    cancelAnimationFrame(gainFrame);
    gainPrevious = undefined;
    gainPause.hidden = reduced.matches;
    gainPause.textContent = gainPaused ? 'Play' : 'Pause';
    if (reduced.matches) {
      drawGain(1);
    } else if (gainVisible && !gainPaused && !viewer.open && !document.hidden) {
      gainFrame = requestAnimationFrame(tickGain);
    }
  }

  for (const button of gainButtons) button.onclick = () => {
    selectGain(button.dataset.profile);
    syncGain();
  };
  gain.querySelector('[data-ctc-gain-replay]').onclick = () => {
    gainPaused = false;
    selectGain(gain.dataset.profile);
    syncGain();
  };
  gainPause.onclick = () => {
    gainPaused = !gainPaused;
    syncGain();
  };
  new IntersectionObserver(([entry]) => {
    gainVisible = entry.isIntersecting;
    syncGain();
  }, {threshold:.15}).observe(gain);
  new MutationObserver(syncGain).observe(viewer, {attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange', syncGain);
  reduced.addEventListener('change', syncGain);
  selectGain(gain.dataset.profile);
  syncGain();

  const matlabSlider = document.querySelector('[data-ctc-matlab-slider]');
  const matlabSlides = [...matlabSlider.querySelectorAll('.ctc-matlab-slide')];
  const matlabIndicators = [...matlabSlider.querySelectorAll('[data-matlab-select]')];
  const matlabPause = matlabSlider.querySelector('[data-matlab-pause]');
  let matlabIndex = 0, matlabTimer, matlabVisible = false, matlabPaused = false;

  function selectMatlabSlide(index) {
    matlabIndex = index;
    matlabSlides.forEach((slide, i) => {
      slide.toggleAttribute('data-active', i === index);
      slide.inert = i !== index;
    });
    matlabIndicators.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }

  function syncMatlabSlider() {
    clearTimeout(matlabTimer);
    matlabPause.hidden = reduced.matches;
    if (!matlabVisible || matlabPaused || reduced.matches || document.hidden || viewer.open) return;
    matlabTimer = setTimeout(() => {
      selectMatlabSlide((matlabIndex + 1) % matlabSlides.length);
      syncMatlabSlider();
    }, 5000);
  }

  matlabIndicators.forEach((button, index) => {
    button.onclick = () => {
      selectMatlabSlide(index);
      syncMatlabSlider();
    };
  });
  matlabPause.onclick = () => {
    matlabPaused = !matlabPaused;
    matlabPause.textContent = matlabPaused ? 'Play' : 'Pause';
    syncMatlabSlider();
  };
  const matlabViewport = new IntersectionObserver(([entry]) => {
    matlabVisible = entry.isIntersecting;
    syncMatlabSlider();
  });
  const matlabViewer = new MutationObserver(syncMatlabSlider);
  function observeMatlabSlider() {
    matlabViewport.observe(matlabSlider);
    matlabViewer.observe(viewer, {attributes:true, attributeFilter:['open']});
  }
  observeMatlabSlider();
  document.addEventListener('visibilitychange', syncMatlabSlider);
  reduced.addEventListener('change', syncMatlabSlider);
  window.addEventListener('pagehide', () => {
    clearTimeout(matlabTimer);
    matlabVisible = false;
    matlabViewport.disconnect();
    matlabViewer.disconnect();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) observeMatlabSlider();
  });

  const tuning = document.querySelector('.ctc-tuning');
  const tuningPause = tuning.querySelector('[data-ctc-tuning-pause]');
  const tuningRoute = [
    'start', 'initial', 'simulate', 'evaluate', 'high', 'kp', 'high', 'proceed',
    'excessive', 'kd', 'excessive', 'validate', 'stable', 'evaluate', 'high',
    'proceed', 'excessive', 'validate', 'stable', 'end'
  ];
  let tuningStep = 0, tuningTimer, tuningVisible = false, tuningPaused = false;
  function showTuningStep() {
    tuning.querySelectorAll('[data-tuning-active]').forEach(item => item.removeAttribute('data-tuning-active'));
    const node = tuningRoute[tuningStep];
    const previous = tuningRoute[tuningStep - 1];
    tuning.querySelector(`[data-node="${node}"]`).setAttribute('data-tuning-active', '');
    tuning.querySelector(`[data-edge="${previous}-${node}"]`)?.setAttribute('data-tuning-active', '');
  }
  function syncTuning() {
    clearInterval(tuningTimer);
    tuningPause.hidden = reduced.matches;
    if (!tuningVisible || tuningPaused || reduced.matches || document.hidden || viewer.open) return;
    showTuningStep();
    tuningTimer = setInterval(() => {
      tuningStep = (tuningStep + 1) % tuningRoute.length;
      showTuningStep();
    }, 850);
  }
  tuningPause.onclick = () => {
    tuningPaused = !tuningPaused;
    tuningPause.textContent = tuningPaused ? 'Play' : 'Pause';
    tuningPause.setAttribute('aria-label', tuningPaused ? 'Play illustrative workflow' : 'Pause illustrative workflow');
    syncTuning();
  };
  new IntersectionObserver(([entry]) => {
    tuningVisible = entry.isIntersecting;
    syncTuning();
  }, {threshold:.2}).observe(tuning);
  new MutationObserver(syncTuning).observe(viewer, {attributes:true, attributeFilter:['open']});
  document.addEventListener('visibilitychange', syncTuning);
  reduced.addEventListener('change', syncTuning);

  const signalDemo = document.querySelector('[data-ctc-signal-demo]');
  const nodes = [...signalDemo.querySelectorAll('li,.ctc-feedback')];
  const signalPause = signalDemo.querySelector('[data-signal-pause]');
  let signalStep = 0, signalPaused = false, signalVisible = false, signalTimer;
  function showSignal(index) {
    signalStep = index % nodes.length;
    nodes.forEach((node, i) => node.classList.toggle('ctc-signal-active', i === signalStep));
  }
  function syncSignal() {
    clearInterval(signalTimer);
    signalPause.hidden = reduced.matches;
    signalPause.textContent = signalPaused ? 'Play' : 'Pause';
    const running = signalVisible && !signalPaused && !reduced.matches && !document.hidden;
    signalDemo.classList.toggle('ctc-playing', running);
    if (running) signalTimer = setInterval(() => showSignal(signalStep + 1), 1100);
  }
  signalPause.onclick = () => {
    signalPaused = !signalPaused;
    syncSignal();
  };
  signalDemo.querySelector('[data-signal-next]').onclick = () => {
    showSignal(signalStep + 1);
    syncSignal();
  };
  signalDemo.querySelector('[data-signal-replay]').onclick = () => {
    signalPaused = false;
    showSignal(0);
    syncSignal();
  };
  new IntersectionObserver(([entry]) => {
    signalVisible = entry.isIntersecting;
    syncSignal();
  }).observe(signalDemo);
  document.addEventListener('visibilitychange', syncSignal);
  reduced.addEventListener('change', syncSignal);
  showSignal(0);
  syncSignal();

  const contribution = document.querySelector('#contribution');
  const contributionCards = [...contribution.querySelectorAll('.ctc-contribution > li')];
  const contributionPause = contribution.querySelector('[data-ctc-contribution-pause]');
  let contributionIndex = 0, contributionTimer, contributionVisible = false, contributionPaused = false;

  function showContribution(index) {
    contributionCards.forEach((card, i) => card.toggleAttribute('data-contribution-active', i === index));
  }

  function syncContribution() {
    clearInterval(contributionTimer);
    contributionPause.hidden = reduced.matches;
    showContribution(reduced.matches ? -1 : contributionIndex);
    if (!contributionVisible || contributionPaused || reduced.matches || document.hidden || viewer.open) return;
    contributionTimer = setInterval(() => {
      contributionIndex = (contributionIndex + 1) % contributionCards.length;
      showContribution(contributionIndex);
    }, 4000);
  }

  contributionPause.onclick = () => {
    contributionPaused = !contributionPaused;
    contributionPause.textContent = contributionPaused ? 'Play highlights' : 'Pause highlights';
    syncContribution();
  };
  new IntersectionObserver(([entry]) => {
    contributionVisible = entry.isIntersecting;
    syncContribution();
  }).observe(contribution);
  new MutationObserver(syncContribution).observe(viewer, {attributes:true, attributeFilter:['open']});
  reduced.addEventListener('change', syncContribution);
  document.addEventListener('visibilitychange', syncContribution);
  window.addEventListener('pagehide', () => clearInterval(contributionTimer));
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncContribution();
  });
  syncContribution();

  const toolsSection = document.querySelector('#tools');
  const toolCards = [...toolsSection.querySelectorAll('.ctc-tools > li')];
  const toolsPause = toolsSection.querySelector('[data-ctc-tools-pause]');
  let toolIndex = 0, toolsTimer, toolsVisible = false, toolsPaused = false;

  function showTool() {
    toolCards.forEach((card, index) => {
      card.toggleAttribute('data-tool-active', !reduced.matches && index === toolIndex);
    });
  }

  function syncTools() {
    clearInterval(toolsTimer);
    toolsPause.hidden = reduced.matches;
    showTool();
    if (!toolsVisible || toolsPaused || reduced.matches || document.hidden || viewer.open) return;
    toolsTimer = setInterval(() => {
      toolIndex = (toolIndex + 1) % toolCards.length;
      showTool();
    }, 3500);
  }

  toolsPause.onclick = () => {
    toolsPaused = !toolsPaused;
    toolsPause.textContent = toolsPaused ? 'Play highlights' : 'Pause highlights';
    syncTools();
  };
  new IntersectionObserver(([entry]) => {
    toolsVisible = entry.isIntersecting;
    syncTools();
  }).observe(toolsSection);
  new MutationObserver(syncTools).observe(viewer, {attributes:true, attributeFilter:['open']});
  reduced.addEventListener('change', syncTools);
  document.addEventListener('visibilitychange', syncTools);
  window.addEventListener('pagehide', () => clearInterval(toolsTimer));
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncTools();
  });
  syncTools();

  const overview = document.querySelector('#overview');
  const overviewStages = [...overview.querySelectorAll('[data-overview-stage]')];
  const overviewPoses = [...overview.querySelectorAll('[data-overview-pose]')];
  const poseSelectors = [...overview.querySelectorAll('[data-overview-pose-select]')];
  const overviewPause = overview.querySelector('[data-ctc-overview-pause]');
  let overviewIndex = 0, poseIndex = 0, overviewTimer;
  let overviewVisible = false, overviewPaused = false, poseSelected = false;

  function showOverview() {
    overviewStages.forEach((stage, index) => {
      stage.toggleAttribute('data-overview-active', !reduced.matches && index === overviewIndex);
    });
    overviewPoses.forEach((pose, index) => {
      const active = (!reduced.matches || poseSelected) && index === poseIndex;
      pose.toggleAttribute('data-overview-active', active);
      poseSelectors[index].setAttribute('aria-pressed', String(active));
    });
  }

  function syncOverview() {
    clearInterval(overviewTimer);
    overviewPause.hidden = reduced.matches;
    showOverview();
    if (!overviewVisible || overviewPaused || reduced.matches || document.hidden || viewer.open) return;
    overviewTimer = setInterval(() => {
      overviewIndex = (overviewIndex + 1) % overviewStages.length;
      poseIndex = (poseIndex + 1) % overviewPoses.length;
      showOverview();
    }, 3000);
  }

  overviewPause.onclick = () => {
    overviewPaused = !overviewPaused;
    overviewPause.textContent = overviewPaused ? 'Play highlights' : 'Pause highlights';
    syncOverview();
  };
  poseSelectors.forEach((button, index) => {
    button.onclick = () => {
      poseSelected = true;
      poseIndex = index;
      syncOverview();
    };
  });
  new IntersectionObserver(([entry]) => {
    overviewVisible = entry.isIntersecting;
    syncOverview();
  }).observe(overview);
  new MutationObserver(syncOverview).observe(viewer, {attributes:true, attributeFilter:['open']});
  reduced.addEventListener('change', syncOverview);
  document.addEventListener('visibilitychange', syncOverview);
  window.addEventListener('pagehide', () => clearInterval(overviewTimer));
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncOverview();
  });
  syncOverview();

  const contentsLinks = [...document.querySelectorAll('.ctc-contents a')];
  const contentsSections = contentsLinks.map(link => document.getElementById(link.hash.slice(1)));
  function markContents(index) {
    contentsLinks.forEach((link, i) => {
      if (i === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function syncContents() {
    const threshold = Math.min(140, window.innerHeight * .25);
    let active = contentsSections.findLastIndex(section => section.getBoundingClientRect().top <= threshold);
    if (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) active = contentsSections.length - 1;
    markContents(active);
  }
  window.addEventListener('scroll', syncContents, {passive:true});
  window.addEventListener('resize', syncContents);
  window.addEventListener('hashchange', syncContents);
  syncContents();

  const subtitleSection = document.querySelector('#language');
  const subtitleCards = [...subtitleSection.querySelectorAll('.ctc-guide .ctc-figure')];
  const subtitlePause = subtitleSection.querySelector('[data-ctc-subtitle-pause]');
  let subtitleIndex = 0, subtitleTimer, subtitlesVisible = false, subtitlesPaused = false;

  function showSubtitleStep() {
    subtitleCards.forEach((card, index) => {
      card.toggleAttribute('data-subtitle-active', !reduced.matches && index === subtitleIndex);
    });
  }

  function syncSubtitleSteps() {
    clearInterval(subtitleTimer);
    subtitlePause.hidden = reduced.matches;
    showSubtitleStep();
    if (!subtitlesVisible || subtitlesPaused || reduced.matches || document.hidden || viewer.open) return;
    subtitleTimer = setInterval(() => {
      subtitleIndex = (subtitleIndex + 1) % subtitleCards.length;
      showSubtitleStep();
    }, 3000);
  }

  subtitlePause.onclick = () => {
    subtitlesPaused = !subtitlesPaused;
    subtitlePause.textContent = subtitlesPaused ? 'Play highlights' : 'Pause highlights';
    syncSubtitleSteps();
  };
  new IntersectionObserver(([entry]) => {
    subtitlesVisible = entry.isIntersecting;
    syncSubtitleSteps();
  }).observe(subtitleSection.querySelector('.ctc-guide'));
  new MutationObserver(syncSubtitleSteps).observe(viewer, {attributes:true, attributeFilter:['open']});
  reduced.addEventListener('change', syncSubtitleSteps);
  document.addEventListener('visibilitychange', syncSubtitleSteps);
  window.addEventListener('pagehide', () => clearInterval(subtitleTimer));
  window.addEventListener('pageshow', event => {
    if (event.persisted) syncSubtitleSteps();
  });
  syncSubtitleSteps();

  const observe = new IntersectionObserver(entries => {
    for (const entry of entries) {
      entry.target.classList.toggle('ctc-visible',entry.isIntersecting || entry.target.classList.contains('ctc-visible') && !entry.target.matches('.ctc-ros'));
    }
  },{threshold:.12});
  for (const item of document.querySelectorAll('.ctc-chapter,.ctc-figure,.ctc-ros,.ctc-gain,.ctc-pose-pair,.ctc-contribution')) observe.observe(item);
})();
