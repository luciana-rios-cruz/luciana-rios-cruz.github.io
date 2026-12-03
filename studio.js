const reduced = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('.reel').forEach(reel => {
  const rail = reel.querySelector('.rail');
  const controls = reel.querySelector('.reel-controls');
  const count = rail.children.length;
  if (count < 2) return;
  controls.hidden = false;
  const buttons = controls.querySelectorAll('button');
  const index = () => Math.round(rail.scrollLeft / rail.clientWidth);
  function update() {
    const current = index();
    controls.querySelector('output').textContent = (current + 1) + ' / ' + count;
    buttons[0].disabled = current === 0;
    buttons[1].disabled = current === count - 1;
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    rail.scrollTo({left:(index() + (i ? 1 : -1)) * rail.clientWidth,behavior:reduced.matches ? 'instant' : 'smooth'});
  }));
  rail.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  update();
});

if(document.querySelector('main a[data-inspect],main a[data-gallery]')){
  const style=document.createElement('link');
  style.rel='stylesheet';style.href='anatomy-review/inspector-surface.css';
  document.head.append(style);
  const inspector=document.createElement('script'); inspector.src='anatomy-review/inspection.js'; document.head.append(inspector);
}

// Give long visual reviews direct access to individual exhibits.
document.querySelectorAll('.case-opening .reel').forEach(reel => {
  const rail = reel.querySelector('.rail');
  const frames = [...rail.children];
  if (frames.length < 2) return;
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Choose project exhibit');
  frames.forEach((frame, i) => select.add(new Option((i + 1) + ' · ' + frame.querySelector('figcaption').textContent, i)));
  reel.querySelector('.reel-controls').prepend(select);
  select.addEventListener('change', () => rail.scrollTo({
    left: select.selectedIndex * rail.clientWidth,
    behavior: reduced.matches ? 'instant' : 'smooth'
  }));
  rail.addEventListener('scroll', () => {
    select.selectedIndex = Math.round(rail.scrollLeft / rail.clientWidth);
  }, { passive: true });
});

