const shelf = document.querySelector('.shelf');
const volumes = [...shelf.querySelectorAll('.volume')];
const featured = document.querySelector('.featured');
const featuredCopy = featured.querySelector('.featured-copy');
const featuredTitle = featured.querySelector('h3');
const featuredDescription = featured.querySelector('p');
const explore = featured.querySelector('a');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let selected = volumes.find(volume => volume.getAttribute('aria-pressed') === 'true');
const featuredStack = featured.querySelector('.featured-stack');
let selectionAnimation;

// Size the shared slot for its longest project at the current width.
const copySizes = document.createDocumentFragment();
for (const volume of volumes) {
  const size = document.createElement('div');
  size.className = 'featured-size';
  size.setAttribute('aria-hidden', 'true');
  const title = document.createElement('h3');
  const description = document.createElement('p');
  title.textContent = volume.dataset.title;
  description.textContent = volume.dataset.description;
  size.append(title, description);
  copySizes.append(size);
}
featuredStack.append(copySizes);

function selectVolume(volume) {
  if (selected === volume) return;
  selectionAnimation?.cancel();
  selected?.setAttribute('aria-pressed', 'false');
  selected = volume;
  selected.setAttribute('aria-pressed', 'true');
  featuredTitle.textContent = volume.dataset.title;
  featuredDescription.textContent = volume.dataset.description;
  explore.href = volume.dataset.href;
  if (!reducedMotion.matches) {
    selectionAnimation = featuredCopy.animate(
      [{opacity: .3, transform: 'translateY(4px)'}, {opacity: 1, transform: 'none'}],
      {duration: 285, delay: 0, fill: 'backwards', easing: 'ease-out'}
    );
  }
}

let archiveGesture;
shelf.addEventListener('pointerdown', event => {
  archiveGesture = {x: event.clientX, y: event.clientY, left: shelf.scrollLeft, moved: false};
  stopArchiveGuidance();
  archiveGesture.left = shelf.scrollLeft;
}, {passive: true});
shelf.addEventListener('pointermove', event => {
  if (archiveGesture && Math.hypot(event.clientX - archiveGesture.x, event.clientY - archiveGesture.y) > 10) {
    archiveGesture.moved = true;
  }
}, {passive: true});
shelf.addEventListener('pointercancel', () => {
  if (archiveGesture) archiveGesture.moved = true;
});
for (const volume of volumes) {
  volume.addEventListener('click', event => {
    if (event.detail && archiveGesture &&
        (archiveGesture.moved || Math.abs(shelf.scrollLeft - archiveGesture.left) > 4)) return;
    selectVolume(volume);
  });
}
shelf.addEventListener('keydown', event => {
  const step = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
  const current = volumes.indexOf(event.target);
  if (!step || current < 0) return;
  event.preventDefault();
  volumes[(current + step + volumes.length) % volumes.length].focus();
});

const journey = document.querySelector('.journey');
const profile = journey.querySelector('.intro');
const projects = journey.querySelector('#projects');
const archive = shelf.closest('.archive');
const archiveControls = archive.querySelector('.archive-rail-controls');
const archiveSegments = [...archiveControls.querySelectorAll('.archive-rail-segments span')];
const archiveCounter = archiveControls.querySelector('.archive-rail-count');
const archivePrevious = archiveControls.querySelector('.archive-previous');
const archiveNext = archiveControls.querySelector('.archive-next');
const narrowArchive = matchMedia('(max-width: 1100px)');
let archivePosition = 0;
let archiveNudgeFrame;
let archiveInteracted = false;

function cardOffset(index) {
  return volumes[index].offsetLeft - volumes[0].offsetLeft;
}

function updateArchivePosition() {
  if (!narrowArchive.matches || shelf.classList.contains('is-nudging')) return;
  const left = shelf.scrollLeft;
  archivePosition = volumes.reduce((closest, _, index) =>
    Math.abs(cardOffset(index) - left) < Math.abs(cardOffset(closest) - left) ? index : closest, 0);
  archiveSegments.forEach((segment, index) => segment.classList.toggle('is-current', index === archivePosition));
  archiveCounter.value = String(archivePosition + 1).padStart(2, '0') + ' / ' + String(volumes.length).padStart(2, '0') + ' PROJECTS';
  archivePrevious.setAttribute('aria-disabled', archivePosition === 0);
  archiveNext.setAttribute('aria-disabled', archivePosition === volumes.length - 1);
}

function stopArchiveGuidance() {
  archiveInteracted = true;
  cancelAnimationFrame(archiveNudgeFrame);
  shelf.classList.remove('is-nudging');
  archive.classList.remove('archive-guidance');
}

function introduceArchive() {
  if (!narrowArchive.matches || reducedMotion.matches || archiveInteracted || shelf.scrollLeft > 1) return;
  archive.classList.add('archive-guidance');
  shelf.classList.add('is-nudging');
  let started;
  function nudge(now) {
    started ??= now;
    const progress = Math.min(1, (now - started) / 850);
    shelf.scrollTo({left: 24 * Math.sin(Math.PI * progress) ** 2, behavior: 'instant'});
    if (progress < 1) archiveNudgeFrame = requestAnimationFrame(nudge);
    else shelf.classList.remove('is-nudging');
  }
  archiveNudgeFrame = requestAnimationFrame(nudge);
}

function sizeArchiveRail() {
  archiveControls.hidden = !narrowArchive.matches;
  updateArchivePosition();
}
sizeArchiveRail();
new ResizeObserver(sizeArchiveRail).observe(shelf);
narrowArchive.addEventListener('change', sizeArchiveRail);
reducedMotion.addEventListener('change', stopArchiveGuidance);
shelf.addEventListener('scroll', updateArchivePosition, {passive: true});
archive.addEventListener('wheel', stopArchiveGuidance, {passive: true});
archive.addEventListener('keydown', stopArchiveGuidance);
for (const [button, step] of [[archivePrevious, -1], [archiveNext, 1]]) {
  button.addEventListener('click', () => {
    stopArchiveGuidance();
    const next = archivePosition + step;
    if (next < 0 || next >= volumes.length) return;
    shelf.scrollTo({left: cardOffset(next), behavior: reducedMotion.matches ? 'instant' : 'smooth'});
  });
}

const archiveEntrance = new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  projects.classList.add('archive-entered');
  introduceArchive();
  observer.disconnect();
}, {threshold: .10});
archiveEntrance.observe(projects);

const archiveFinePointer = matchMedia('(hover: hover) and (pointer: fine)');
let archivePointerFrame = 0;
projects.addEventListener('pointermove', event => {
  if (reducedMotion.matches || !archiveFinePointer.matches || event.pointerType !== 'mouse') return;
  cancelAnimationFrame(archivePointerFrame);
  archivePointerFrame = requestAnimationFrame(() => {
    const bounds = projects.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    projects.style.setProperty('--light-x', ((x + .5) * 100).toFixed(1) + '%');
    projects.style.setProperty('--light-y', ((y + .5) * 100).toFixed(1) + '%');
  });
}, {passive: true});
projects.addEventListener('pointerleave', () => {
  cancelAnimationFrame(archivePointerFrame);
  projects.style.removeProperty('--light-x');
  projects.style.removeProperty('--light-y');
});

const returnUrl = new URL(location.href);
if (returnUrl.hash === '#projects' && returnUrl.searchParams.get('from') === 'preview') {
  returnUrl.searchParams.delete('from');
  history.replaceState(history.state, '', returnUrl);
}

const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

function splitHeading(heading) {
  const label = heading.textContent;
  let index = 0;
  heading.setAttribute('aria-label', label);
  heading.replaceChildren();
  for (const [wordIndex, word] of label.split(/\s+/).entries()) {
    if (wordIndex) heading.append(' ');
    const group = document.createElement('span');
    group.className = 'motion-word';
    group.setAttribute('aria-hidden', 'true');
    for (const char of word) {
      const letter = document.createElement('span');
      letter.className = 'motion-letter';
      letter.textContent = char;
      letter.style.setProperty('--letter', index);
      letter.style.setProperty('--fall', (index % 4 < 3 ? -1 : 1) * (36 + (index % 4) * 10) + 'px');
      letter.style.setProperty('--letter-x', ((index % 5) - 2) * 9 + 'px');
      letter.style.setProperty('--turn', (index % 3 - 1) * 12 + 'deg');
      group.append(letter);
      index++;
    }
    heading.append(group);
  }
}

splitHeading(profile.querySelector('h1'));

// Keep the original strong elements and text order in the supporting copy.
profile.querySelectorAll('.intro-copy > p:not(.eyebrow,.availability)').forEach((paragraph, row) => {
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let order = 0;
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const words = document.createDocumentFragment();
    for (const token of node.data.split(/(\s+)/)) {
      if (!token) continue;
      if (!token.trim()) {
        words.append(token);
        continue;
      }
      const word = document.createElement('span');
      word.className = 'copy-word';
      word.style.setProperty('--copy-delay', 1510 + row * 300 + order++ * 12 + 'ms');
      word.textContent = token;
      words.append(word);
    }
    node.replaceWith(words);
  }
});
if (scrollY < 30 && !location.hash && !reducedMotion.matches) {
  document.documentElement.classList.add('title-sequence');
  setTimeout(() => document.documentElement.classList.remove('title-sequence'), 3230);
}

const motionTargets = document.querySelectorAll('.major, .contact');
const reveal = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in-view');
    reveal.unobserve(entry.target);
  });
}, {threshold: .12});
document.documentElement.classList.add('motion-ready');
motionTargets.forEach(target => reveal.observe(target));

const field = document.querySelector('.technical-field');
const context = field.getContext('2d');
const particles = Array.from({length: 22}, (_, index) => ({
  x: (index * .6180339887) % 1,
  y: (index * .4142135624) % 1,
  z: (index % 7 + 1) / 7
}));
const pointer = {x: .5, y: .5, currentX: .5, currentY: .5};
window.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  pointer.x = event.clientX / innerWidth;
  pointer.y = event.clientY / innerHeight;
}, {passive: true});
document.documentElement.addEventListener('pointerleave', () => {
  pointer.x = pointer.y = .5;
});
const columns = 42;
const rows = 26;
const wire = Array.from({length: rows}, () => new Float32Array(columns * 2));
let fieldFrame;
let fieldTime = 0;
let fieldLast;
let width;
let height;
let pixelRatio;

function drawField(time, camera) {
  if (!context) return;
  const scroll = scrollY;
  const depth = reducedMotion.matches ? 0 : (scroll / (scroll + height * 3)) * height * .32;
  pointer.currentX += (pointer.x - pointer.currentX) * .055;
  pointer.currentY += (pointer.y - pointer.currentY) * .055;
  const driftX = reducedMotion.matches ? 0 : (pointer.currentX - .5) * width * .018;
  const driftY = reducedMotion.matches ? 0 : (pointer.currentY - .5) * height * .018;
  context.clearRect(0, 0, width, height);
  const size = Math.max(width, height);
  const lightX = width * (.76 - camera * .24 + Math.sin(time * .43) * .045) + driftX;
  const sidelight = context.createRadialGradient(lightX, height * (.63 - camera * .11) + driftY, 0, lightX, height * (.63 - camera * .11) + driftY, size * .69);
  sidelight.addColorStop(0, '#141414');
  sidelight.addColorStop(.43, '#0b0b0b');
  sidelight.addColorStop(1, '#05050600');
  context.globalAlpha = 1;
  context.fillStyle = sidelight;
  context.fillRect(0, 0, width, height);

  for (let row = 0; row < rows; row++) {
    const distance = row / (rows - 1);
    const scale = (.29 + distance * (1.05 + camera * .35));
    for (let column = 0; column < columns; column++) {
      const lateral = column / (columns - 1) * 2 - 1;
      const ridge = Math.sin(lateral * 5.7 + distance * 3.2 - time * .25);
      const ripple = Math.sin(lateral * 9.6 - distance * 7 + time * .22);
      const envelope = .42 + .58 * Math.exp(-((lateral - .32) ** 2) * 1.4);
      const x = width * (.59 - camera * .13 + lateral * scale) + driftX * scale;
      const y = height * (.58 - .175 - camera * .14 + distance ** (1.82 - camera * .5) * .68)
        + (ridge * .12 + ripple * .034) * envelope * height * scale
        + driftY * scale - Math.min(depth * .053, height * .21);
      wire[row][column * 2] = x;
      wire[row][column * 2 + 1] = y;
    }
  }

  // A distant triangulated layer bends behind the tighter foreground mesh.
  context.beginPath();
  for (let row = 2; row < rows - 3; row += 3) {
    for (let column = 0; column < columns - 3; column += 3) {
      const i = column * 2;
      const far = wire[row];
      const near = wire[row + 3];
      const offset = height * (.16 - camera * .046) + driftY * .35;
      context.moveTo(far[i] - driftX * .48, far[i + 1] - offset);
      context.lineTo(near[i + 6] - driftX * .48, near[i + 7] - offset);
      context.lineTo(far[i + 6] - driftX * .48, far[i + 7] - offset);
    }
  }
  context.globalAlpha = .4;
  context.strokeStyle = '#98989828';
  context.lineWidth = .62;
  context.stroke();

  const light = context.createLinearGradient(0, height * .26, width, height * .94);
  light.addColorStop(0, '#90909014');
  light.addColorStop(.43, '#96969639');
  light.addColorStop(.73, '#b0b0b053');
  light.addColorStop(1, '#85858522');
  context.strokeStyle = light;
  context.lineWidth = .75;
  for (const [row, points] of wire.entries()) {
    context.globalAlpha = .18 + .62 * (row / (rows - 1)) ** .7;
    context.beginPath();
    context.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) context.lineTo(points[i], points[i + 1]);
    context.stroke();
  }
  context.globalAlpha = .52;
  for (let column = 0; column < columns; column++) {
    const i = column * 2;
    context.beginPath();
    context.moveTo(wire[0][i], wire[0][i + 1]);
    for (let row = 1; row < rows; row++) context.lineTo(wire[row][i], wire[row][i + 1]);
    context.stroke();
  }
  context.globalAlpha = 1;
  context.fillStyle = '#b6b6b6';
  for (let row = 4; row < rows; row += 2) {
    const points = wire[row];
    for (let i = (row % 6) * 2; i < points.length; i += 8) {
      context.globalAlpha = .09 + .20 * (row / rows);
      const radius = .45 + row / rows * .55;
      context.fillRect(points[i], points[i + 1], radius * 2, radius * 2);
    }
  }
  context.globalAlpha = 1;
  particles.forEach(({x, y, z}) => {
    const horizontal = (x * width + time * (2 + z * 4) + driftX * z + width) % width;
    const vertical = ((y * height - depth * z * .064 + driftY * z + Math.sin(time * .35 + x * 9) * 8) % height + height) % height;
    const radius = .6 + z * 1.4;
    if (z > .8) {
      const halo = context.createRadialGradient(horizontal, vertical, 0, horizontal, vertical, radius * 3.7);
      halo.addColorStop(0, '#b0b0b04c');
      halo.addColorStop(1, '#b0b0b000');
      context.fillStyle = halo;
      context.fillRect(horizontal - radius * 4, vertical - radius * 4, radius * 8, radius * 8);
    } else {
      context.fillStyle = 'rgba(180,180,180,' + (.15 + z * .38) + ')';
      context.fillRect(horizontal, vertical, radius, radius);
    }
  });

  context.globalAlpha = 1;
}

function renderAtmosphere(time) {
  const scroll = Math.max(0, scrollY);
  const camera = reducedMotion.matches ? 0 : .14 * scroll / (scroll + height * 2);
  drawField(time, camera);
}

function resizeField() {
  width = field.clientWidth;
  height = field.clientHeight;
  pixelRatio = Math.min(devicePixelRatio || 1, 1.5);
  field.width = Math.round(width * pixelRatio);
  field.height = Math.round(height * pixelRatio);
  context?.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  renderAtmosphere(fieldTime);
}

function fieldTick(now) {
  if (fieldLast === undefined || now - fieldLast >= 30) {
    if (fieldLast !== undefined) fieldTime += Math.min(now - fieldLast, 60) / 1000;
    fieldLast = now;
    renderAtmosphere(fieldTime);
  }
  fieldFrame = requestAnimationFrame(fieldTick);
}

function updateField() {
  cancelAnimationFrame(fieldFrame);
  fieldLast = undefined;
  if (reducedMotion.matches) {
    renderAtmosphere(0);
  } else if (!document.hidden && context) {
    fieldFrame = requestAnimationFrame(fieldTick);
  }
}
window.addEventListener('resize', resizeField);
window.addEventListener('scroll', () => {
  if (reducedMotion.matches) renderAtmosphere(0);
}, {passive: true});
document.addEventListener('visibilitychange', updateField);
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) selectionAnimation?.cancel();
  updateField();
});
resizeField();
updateField();

const contactGrid = document.querySelector('#contact .contact-grid');
if (contactGrid) {
  const status = document.querySelector('#contact-copy-status');
  let statusTimer;
  for (const button of contactGrid.querySelectorAll('[data-copy-contact]')) {
    const value = document.getElementById(button.dataset.copyContact);
    button.hidden = false;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(value.textContent.trim());
        status.textContent = button.dataset.copyContact === 'contact-email' ? 'Email address copied.' : 'Phone number copied.';
      } catch {
        const selection = window.getSelection();
        if (selection) {
          const range = document.createRange();
          range.selectNodeContents(value);
          selection.removeAllRanges();
          selection.addRange(range);
        }
        status.textContent = selection ? 'Selected. Use your device’s Copy command.' : 'Select the contact detail to copy it manually.';
      }
      clearTimeout(statusTimer);
      status.classList.add('is-visible');
      statusTimer = setTimeout(() => status.classList.remove('is-visible'), 2800);
    });
  }
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      contactGrid.classList.add('contact-animate');
      observer.disconnect();
    }, {threshold: 0.15});
    observer.observe(contactGrid);
  }
}

const feedbackForm = document.querySelector('#feedback-form');
if (feedbackForm && typeof fetch === 'function') {
  const submitButton = feedbackForm.querySelector('button[type="submit"]');
  const feedbackStatus = document.querySelector('#feedback-status');
  feedbackForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitButton.disabled) return;

    const data = new FormData(feedbackForm);
    if (!data.get('message').trim()) {
      feedbackStatus.textContent = 'Please enter your feedback.';
      feedbackForm.elements.message.focus();
      return;
    }
    submitButton.disabled = true;
    submitButton.textContent = 'Sending…';
    feedbackStatus.textContent = 'Sending your feedback…';

    try {
      const response = await fetch(feedbackForm.action, {
        method: 'POST',
        body: data,
        headers: { Accept: 'application/json' }
      });
      if (response.ok) {
        feedbackForm.reset();
        feedbackStatus.textContent = 'Thank you! Your feedback has been sent.';
      } else {
        feedbackStatus.textContent = response.status === 429
          ? 'Too many submissions. Please wait a moment and try again.'
          : 'Your feedback could not be sent. Please try again.';
      }
    } catch {
      feedbackStatus.textContent = 'Could not connect. Check your connection and try again.';
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Send Feedback';
    }
  });
}
