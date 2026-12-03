(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('.vc-viewer');
  const evidence = viewer.querySelector('img');
  const original = viewer.querySelector('a');
  const cycles = [];
  function cycle(count, interval, render, canPlay = () => true) {
    let selected = 0;
    let timer;
    function schedule() {
      clearTimeout(timer);
      if (!motion.matches && !document.hidden && !viewer.open && canPlay()) {
        timer = setTimeout(() => select(selected + 1), interval);
      }
    }
    function select(index) {
      selected = (index + count) % count;
      render(selected);
      schedule();
    }
    cycles.push(schedule);
    select(0);
    return {select, schedule, move: delta => select(selected + delta)};
  }
  const sync = () => cycles.forEach(schedule => schedule());
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  viewer.addEventListener('close', sync);

  const calibration = document.querySelector('.vc-calibration-pair');
  const calibrationFigures = [...calibration.querySelectorAll('figure')];
  const calibrationButtons = [...calibration.querySelectorAll('button[aria-pressed]')];
  const calibrationPlayback = calibration.querySelector('[data-calibration-play]');
  const mobileCalibration = matchMedia('(max-width: 768px)');
  let calibrationVisible = false;
  let calibrationPaused = false;
  const calibrationCycle = cycle(calibrationFigures.length, 4600, selected => {
    calibrationFigures.forEach((figure, index) => {
      const active = selected === index;
      figure.dataset.active = active;
      figure.inert = mobileCalibration.matches && !active;
      calibrationButtons[index].setAttribute('aria-pressed', String(active));
    });
  }, () => mobileCalibration.matches && calibrationVisible && !calibrationPaused &&
    !calibration.querySelector('figure :focus'));
  function updateCalibrationPlayback() {
    calibrationPlayback.hidden = motion.matches;
    calibrationPlayback.textContent = calibrationPaused ? 'Play' : 'Pause';
    calibrationPlayback.setAttribute('aria-label', (calibrationPaused ? 'Play' : 'Pause') + ' calibration image rotation');
  }
  calibrationButtons.forEach((button, index) => {
    button.onclick = () => calibrationCycle.select(index);
  });
  calibrationPlayback.onclick = () => {
    calibrationPaused = !calibrationPaused;
    updateCalibrationPlayback();
    calibrationCycle.schedule();
  };
  calibration.addEventListener('focusin', calibrationCycle.schedule);
  calibration.addEventListener('focusout', () => queueMicrotask(calibrationCycle.schedule));
  function updateCalibrationViewport() {
    calibration.toggleAttribute('data-rotation', mobileCalibration.matches);
    calibrationCycle.select(0);
  }
  new IntersectionObserver(([entry]) => {
    calibrationVisible = entry.isIntersecting;
    calibrationCycle.schedule();
  }, {threshold: .2}).observe(calibration);
  mobileCalibration.addEventListener('change', updateCalibrationViewport);
  motion.addEventListener('change', updateCalibrationPlayback);
  updateCalibrationViewport();
  updateCalibrationPlayback();

  const contribution = document.querySelector('[data-vc-contribution]');
  const contributionButtons = [...contribution.querySelectorAll('[aria-controls]')];
  const contributionSlides = [...contribution.querySelectorAll('.vc-contribution-slide')];
  const playback = contribution.querySelector('[data-play]');
  let contributionPaused = false;
  function updatePlayback() {
    playback.hidden = motion.matches;
    playback.textContent = contributionPaused ? 'Play' : 'Pause';
  }
  const contributionCycle = cycle(contributionSlides.length, 4000, selected => {
    contribution.dataset.step = selected;
    contributionSlides.forEach((slide, i) => {
      const active = i === selected;
      slide.dataset.active = active;
      slide.inert = !active;
      slide.setAttribute('aria-hidden', String(!active));
      contributionButtons[i].setAttribute('aria-pressed', String(active));
    });
  }, () => !contributionPaused);
  contributionButtons.forEach((button, i) => {
    button.onclick = () => contributionCycle.select(i);
  });
  contribution.querySelector('[data-prev]').onclick = () => contributionCycle.move(-1);
  contribution.querySelector('[data-next]').onclick = () => contributionCycle.move(1);
  contribution.querySelector('[data-replay]').onclick = () => {
    contributionPaused = false;
    updatePlayback();
    contributionCycle.select(0);
  };
  playback.onclick = () => {
    contributionPaused = !contributionPaused;
    updatePlayback();
    contributionCycle.schedule();
  };
  motion.addEventListener('change', updatePlayback);
  updatePlayback();

  viewer.querySelector('button').onclick = () => viewer.close();
  document.addEventListener('click', event => {
    const link = event.target.closest('[data-vc-inspect]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    evidence.src = original.href = link.href;
    evidence.alt = link.querySelector('img')?.alt || link.textContent.trim();
    viewer.showModal();
    viewer.scrollTop = 0;
    sync();
  });
  const marker = document.querySelector('.vc-marked');
  const highlights = [...document.querySelectorAll('[data-vc-mark]')];
  const notes = [...document.querySelectorAll('[data-feature-note]')];
  const detectCycle = cycle(highlights.length, 3000, selected => {
    const feature = highlights[selected].dataset.vcMark;
    marker.dataset.feature = feature;
    marker.closest('#detect').dataset.feature = feature;
    highlights.forEach((button, i) => button.setAttribute('aria-pressed', String(i === selected)));
    notes.forEach(note => note.setAttribute('aria-hidden', String(note.dataset.featureNote !== feature)));
  });
  highlights.forEach((button, i) => {
    button.onclick = () => detectCycle.select(i);
  });
  {
    const transform = document.querySelector('[data-transform]');
    const status = transform.querySelector('[data-transform-status]');
    const play = transform.querySelector('[data-transform-play]');
    const phases = [
      { start: 0, settled: 1400, label: 'Detect the target in the camera frame.' },
      { start: 1750, settled: 3380, label: 'Resolve the displacement along the camera X and Y axes.' },
      { start: 3450, settled: 5370, label: 'Transfer the target and apply the camera-to-robot X and Y offsets.' },
      { start: 5500, settled: 6650, label: 'Apply the documented 45° reference correction.' },
      { start: 7100, settled: 7650, label: 'Use the resulting target position and gripper yaw.' }
    ];
    const cycle = 10600;
    const scene = transform.querySelector('[data-coordinate-scene]');
    const transfer = transform.querySelector('[data-coordinate-transfer]');
    const routeLength = transfer.getTotalLength();
    const point = transform.querySelector('[data-coordinate-point]');
    const yaw = transform.querySelector('.vc-yaw');
    const detected = transform.querySelector('.vc-coordinate-target');
    const effects = [...scene.querySelectorAll('[data-coordinate-draw], [data-coordinate-fade]')].map(element => {
      const draw = element.hasAttribute('data-coordinate-draw');
      const [start, duration] = (element.dataset.coordinateDraw || element.dataset.coordinateFade).split(' ').map(Number);
      return { element, draw, start, duration };
    });
    const progress = (time, start, duration) => Math.max(0, Math.min(1, (time - start) / duration));
    const ease = value => value * value * (3 - 2 * value);
    let elapsed = 0, phase = -1, frame, previous, destination;
    let inView = false, paused = false;

    function renderCoordinate(time) {
      const next = phases.findLastIndex(stage => time >= stage.start);
      if (phase !== next) {
        phase = next;
        transform.dataset.phase = phase;
        status.textContent = phases[phase].label;
      }
      scene.style.opacity = 1 - ease(progress(time, 10100, 500));
      for (const { element, draw, start, duration } of effects) {
        const amount = ease(progress(time, start, duration));
        element.style.opacity = draw ? Math.min(1, amount * 12) : amount;
        if (draw) {
          element.style.strokeDashoffset = 1 - amount;
          if (element.classList.contains('vc-axis') || element.classList.contains('vc-displacement')) {
            element.style.markerEnd = amount === 1 ? 'url(#vc-tip)' : 'none';
          }
        }
      }
      detected.style.transform = `scale(${.65 + .35 * ease(progress(time, 950, 400))})`;
      const carried = ease(progress(time, 3450, 800));
      const location = transfer.getPointAtLength(routeLength * carried);
      transfer.style.opacity = .48 * ease(progress(time, 3450, 220)) * (1 - ease(progress(time, 4080, 250)));
      point.setAttribute('cx', location.x + 37 * ease(progress(time, 4250, 440)));
      point.setAttribute('cy', location.y - 30 * ease(progress(time, 4690, 440)));
      point.style.opacity = ease(progress(time, 3450, 150)) * (1 - ease(progress(time, 5050, 320)));
      yaw.setAttribute('transform', `rotate(${-45 * ease(progress(time, 5700, 950))} 441 112)`);
    }

    function canPlayCoordinate() {
      return inView && !document.hidden && !viewer.open && !motion.matches;
    }

    function tickCoordinate(now) {
      frame = undefined;
      const delta = previous === undefined ? 0 : Math.min(64, now - previous);
      previous = now;
      const nextTime = (elapsed + delta * (destination === undefined ? 1 : 2.6)) % cycle;
      elapsed = nextTime;
      if (destination !== undefined && nextTime >= destination && nextTime < 10100) {
        elapsed = destination;
        destination = undefined;
      }
      renderCoordinate(elapsed);
      if (!paused || destination !== undefined) frame = requestAnimationFrame(tickCoordinate);
      else previous = undefined;
    }

    function scheduleTransform() {
      play.hidden = motion.matches;
      play.textContent = paused ? 'Play' : 'Pause';
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = previous = undefined;
      if (canPlayCoordinate() && (!paused || destination !== undefined)) frame = requestAnimationFrame(tickCoordinate);
    }

    transform.querySelector('[data-transform-next]').onclick = () => {
      const next = ((destination === undefined ? phase : phases.findIndex(stage => stage.settled === destination)) + 1) % phases.length;
      const stage = phases[next];
      if (!canPlayCoordinate()) {
        destination = undefined;
        elapsed = stage.settled;
      } else {
        elapsed = next === 0 && phase === 4 ? Math.max(elapsed, 10100) : elapsed;
        destination = stage.settled;
      }
      renderCoordinate(elapsed);
      scheduleTransform();
    };
    play.onclick = () => {
      paused = !paused;
      destination = undefined;
      scheduleTransform();
    };
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .35;
      scheduleTransform();
    }, { threshold: .35 }).observe(transform);
    document.addEventListener('visibilitychange', scheduleTransform);
    motion.addEventListener('change', () => {
      destination = undefined;
      if (motion.matches) renderCoordinate(elapsed = phases[phase].settled);
      scheduleTransform();
    });
    new MutationObserver(scheduleTransform).observe(viewer, { attributes: true, attributeFilter: ['open'] });
    if (motion.matches) elapsed = phases[0].settled;
    renderCoordinate(elapsed);
    scheduleTransform();
  }

  const tools = document.querySelector('#tools-and-methods');
  const toolCards = [...tools.querySelectorAll('.vc-tools > li')];
  const toolsPause = tools.querySelector('[data-vc-tools-pause]');
  let toolsVisible = false;
  let toolsPaused = false;
  let activeTool = 0;
  const toolCycle = cycle(toolCards.length, 3500, index => {
    activeTool = index;
    toolCards.forEach((card, i) => card.toggleAttribute('data-tool-active', !motion.matches && i === index));
  }, () => toolsVisible && !toolsPaused);

  toolsPause.onclick = () => {
    toolsPaused = !toolsPaused;
    toolsPause.textContent = toolsPaused ? 'Play highlights' : 'Pause highlights';
    toolCycle.schedule();
  };
  new IntersectionObserver(([entry]) => {
    toolsVisible = entry.isIntersecting;
    toolCycle.schedule();
  }).observe(tools);
  function updateToolMotion() {
    toolsPause.hidden = motion.matches;
    toolCycle.select(activeTool);
  }
  motion.addEventListener('change', updateToolMotion);
  updateToolMotion();

  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('vc-revealed');
      reveal.unobserve(entry.target);
    });
  }, {threshold:.08});
  document.querySelectorAll('.chapter').forEach(section => reveal.observe(section));
})();
