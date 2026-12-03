(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.querySelector('.carrier-environment');
  const ink = canvas.getContext('2d');
  if (!ink) return;
  const focus = {x:0,y:0,scroll:0};
  const aim = {x:0,y:0};
  const particles = Array.from({length:23},(_,i)=>({
    x:((i*73+21)%113)/113,y:((i*47+15)%107)/107,depth:(i%6+1)/6,
  }));
  let width,height,frame,last = 0, time=0;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const density = Math.min(devicePixelRatio,1.35);
    canvas.width = width * density;
    canvas.height = height * density;
    ink.setTransform(density,0,0,density,0,0);
    draw(performance.now(),true);
  }

  function draw(now, force=false) {
    if (!force && now-last < 33) return;
    time += motion.matches ? 0 : Math.min(55,now-last)/1000;
    last = now;
    const progress = motion.matches ? 0 : scrollY / Math.max(1,document.documentElement.scrollHeight-height);
    focus.scroll += (progress-focus.scroll)*.12;
    focus.x += ((motion.matches ? 0 : aim.x)-focus.x)*.08;
    focus.y += ((motion.matches ? 0 : aim.y)-focus.y)*.08;
    ink.clearRect(0,0,width,height);
    const cols = width < 700 ? 15 : 27;
    const rows = width < 700 ? 11 : 18;
    const expansion = 1 + .12*Math.sin(time*.23+focus.scroll*8);
    const field = (x,y) => {
      const z = (y/rows);
      const horizontal = (x/cols-.5)*(width*(.7+z*.95))*expansion;
      const drift = Math.sin(x*.34+y*.48+time*1.05+focus.scroll*8)*z*height*.11;
      return [width*.51+horizontal+focus.x*23*z+Math.sin(focus.scroll*7)*width*.1*z,
        height*(.39+z*z*.64)+drift+focus.y*15*z+(x/cols-.5)*focus.scroll*height*.17];
    };
    ink.lineWidth=.7;
    for (let y=0;y<=rows;y++) {
      ink.beginPath();
      for(let x=0;x<=cols;x++) {
        const [px,py]=field(x,y);
        if(x===0)ink.moveTo(px,py);else ink.lineTo(px,py);
      }
      ink.strokeStyle=y%4===0?'rgba(119,149,182,.32)':'rgba(117,133,153,.20)';
      ink.stroke();
    }
    for(let x=0;x<=cols;x++) {
      ink.beginPath();
      for(let y=0;y<=rows;y++) {
        const [px,py]=field(x,y);
        if(y===0)ink.moveTo(px,py);else ink.lineTo(px,py);
      }
      ink.strokeStyle='rgba(140,156,178,.21)';
      ink.stroke();
    }
    for (let curve=0;curve<3;curve++) {
      ink.beginPath();
      for (let x=0;x<=cols;x++) {
        const depth = rows * (.32 + curve * .19 + .07 * Math.sin(x*.29 - time*.42));
        const [px,py] = field(x,depth);
        if (x === 0) ink.moveTo(px,py);
        else ink.lineTo(px,py);
      }
      ink.strokeStyle='rgba(132,158,185,.22)';
      ink.stroke();
      const point = ((time * .16 + curve * .31) % 1) * cols;
      const depth = x => rows * (.32 + curve * .19 + .07 * Math.sin(x*.29 - time*.42));
      const start = Math.max(0,point-2.2);
      const [hx,hy] = field(start,depth(start));
      ink.beginPath();
      ink.moveTo(hx,hy);
      for (let x = start+.35; x <= point; x += .35) {
        const [px,py] = field(x,depth(x));
        ink.lineTo(px,py);
      }
      ink.strokeStyle='rgba(154,177,200,.38)';
      ink.stroke();
    }
    for(const particle of particles) {
      const x=((particle.x+time*.004*particle.depth)%1)*width+focus.x*particle.depth*19;
      const y=((particle.y+time*.007*particle.depth+focus.scroll*.31)%1)*height+focus.y*particle.depth*14;
      ink.fillStyle='rgba(147,173,200,'+(.13+particle.depth*.28)+')';
      ink.fillRect(x,y,particle.depth+1,particle.depth+1);
      if(particle.depth>.78) {
        ink.fillRect(x-3,y,7,1);
        ink.fillRect(x,y-3,1,7);
      }
    }
  }

  function tick(now) {
    if (document.hidden || motion.matches) return;
    draw(now);
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    if (motion.matches) {
      focus.x=focus.y=focus.scroll=0;
      time=0;
      draw(performance.now(),true);
    } else frame=requestAnimationFrame(tick);
  }
  addEventListener('resize',resize,{passive:true});
  addEventListener('pointermove',event => {
    if (event.pointerType==='mouse') {
      aim.x=2*event.clientX/width-1;
      aim.y=2*event.clientY/height-1;
    }
  },{passive:true});
  document.addEventListener('visibilitychange',sync);
  addEventListener('pagehide',() => cancelAnimationFrame(frame));
  addEventListener('pageshow',sync);
  motion.addEventListener('change',sync);
  resize();
  sync();

  const plant = document.querySelector('[data-plant]');
  if (!plant) return;
  const steps = [...plant.querySelectorAll('[data-plant-step]')];
  const zones = [...plant.querySelectorAll('[data-plant-zone]')];
  const panel = plant.querySelector('.plant-image');
  const pan = document.createElement('div');
  pan.className = 'plant-pan';
  panel.before(pan);
  pan.append(panel);
  const route = plant.querySelector('.plant-route');
  const cursor = plant.querySelector('.plant-cursor');
  const distance = route.getTotalLength();
  const stops = [0,200,1151,1441,1621,distance];
  let previous = 0;
  let travel;
  carrierPlayback.rotate({
    root:plant,controls:plant.querySelector('.plant-controls'),steps,interval:3000,
    stopMotion:() => cancelAnimationFrame(travel),
    render(index) {
      zones.forEach((zone,i) => zone.classList.toggle('is-current',i===index));
      plant.querySelector('.plant-note').textContent=steps[index].textContent + ' · ' + steps[index].dataset.note;
      cancelAnimationFrame(travel);
      const from = index === 0 ? 0 : stops[previous];
      const to = stops[index];
      const start = performance.now();
      function move(now) {
        const progress = motion.matches ? 1 : Math.min(1,(now-start)/800);
        const point = route.getPointAtLength(Math.min(distance,from + (to - from) * progress));
        cursor.setAttribute('cx',point.x);
        cursor.setAttribute('cy',point.y);
        if (progress < 1) travel=requestAnimationFrame(move);
      }
      move(start);
      previous=index;
      const zone = zones[index].getBBox();
      if (pan.scrollWidth > pan.clientWidth) {
        const target = ((zone.x + zone.width / 2) / 2048) * panel.clientWidth - pan.clientWidth / 2;
        pan.scrollTo({left:target,behavior:motion.matches ? 'instant' : 'smooth'});
      }
    },
  });

  const network = document.querySelector('.network-traces');
  const networkImage = document.querySelector('.network-image');
  const details = [...network.querySelectorAll('details')];
  const nav = document.createElement('div');
  nav.className='network-selector';
  const note = document.createElement('p');
  note.className='network-explanation';
  note.setAttribute('aria-live','polite');
  const buttons = details.map((item,index)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=item.querySelector('summary').textContent;
    nav.append(button);
    return button;
  });
  function trace(index){
    networkImage.dataset.active=index;
    note.textContent=details[index].querySelector('p').textContent;
  }
  const label=document.createElement('p');
  label.className='eyebrow';
  label.textContent='Proposed connections';
  networkImage.querySelectorAll('[data-trace] path').forEach(source => {
    const signal = source.cloneNode();
    signal.classList.add('network-signal');
    source.after(signal);
  });
  network.replaceChildren(label,nav,note);
  carrierPlayback.rotate({root:document.querySelector('.network-layout'),controls:nav,steps:buttons,interval:3000,render:trace});

  const chapters = [...document.querySelectorAll('main .chapter')];
  const appearance = new IntersectionObserver(entries=>{
    entries.forEach(entry=>entry.isIntersecting && entry.target.classList.add('carrier-in-view'));
  },{threshold:.12});
  chapters.forEach(chapter=>appearance.observe(chapter));
})();
