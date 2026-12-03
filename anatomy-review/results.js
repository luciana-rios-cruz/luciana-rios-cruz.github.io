if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate([{opacity:.5, transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:400});
      const fill = entry.target.closest('.instrument')?.querySelector('.meter i');
      fill?.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:650,easing:'ease-out'});
      observer.unobserve(entry.target);
    }
  });
  document.querySelectorAll('.results strong, .reading strong').forEach(value => observer.observe(value));
}

const strip = document.querySelector('.motion-strip');
if (strip) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const preview = strip.closest('.project-preview');
  const scenes = [...strip.querySelectorAll('.motion-scene')];
  const running = new Map();
  const timers = [];
  function stopSequence() {
    timers.splice(0).forEach(clearTimeout);
  }
  function play(scene, stage) {
    running.get(scene)?.forEach(animation => animation.cancel());
    if (reduced.matches) return;
    const animations = [];
    function motion(selector, frames, duration, delay = 0) {
      const animation = scene.querySelector(selector).animate(frames, {
        duration, delay, easing:'cubic-bezier(.35,0,.22,1)', fill:'backwards'
      });
      animations.push(animation);
    }
    const draw = [{strokeDasharray:'1',strokeDashoffset:'1'},{strokeDasharray:'1',strokeDashoffset:'0'}];
    const show = [{opacity:0},{opacity:1}];
    switch (scene.dataset.motion) {
      case 'measure':
        motion('.sweep', [{opacity:0,transform:'translateX(0)'},{opacity:1,offset:.18},{opacity:1,offset:.8},{opacity:0,transform:'translateX(265px)'}],stage==='Calibrate'?800:1550);
        motion('.picks circle:first-child',show,300,300);
        motion('.picks circle:last-child',show,300,540);
        motion('.dimension',draw,stage==='Calibrate'?1300:750,650);
        motion('.scan-photo',[{opacity:.68},{opacity:.94},{opacity:.76}],1650);
        break;
      case 'rotate':
        motion('.rotor',[{transform:'rotate(0deg)'},{transform:'rotate(-45deg)'}],1400);
        motion('.angular',draw,900,650);
        motion('.angle-tag',show,300,1360);
        break;
      case 'transmit':
        motion('.message', [
          {transform:'translateX(35px)',opacity:0},{opacity:1,offset:.08},
          {transform:'translateX(83px)',opacity:1,offset:.42},{opacity:0,offset:.43},
          {transform:'translateX(187px)',opacity:0,offset:.57},{opacity:1,offset:.59},
          {transform:'translateX(269px)',opacity:1,offset:.93},{transform:'translateX(269px)',opacity:0}
        ],1560);
        motion('.camera-photo',[{opacity:.7},{opacity:1},{opacity:.85}],480);
        motion('.server',[{fill:'#0B1426'},{fill:'#596a7d'},{fill:'#0B1426'}],420,620);
        motion('.receipt',[{opacity:0,r:'6px'},{opacity:.95},{opacity:0,r:'18px'}],400,1360);
        if(stage==='Execute'){
          motion('.robot-photo',[{opacity:.42},{opacity:.88},{opacity:.42}],1050,1290);
          motion('.grip-cue',[
            {opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(7px)',offset:.5},
            {opacity:.9,transform:'translate(4px,-5px)',offset:.8},{opacity:0,transform:'translate(12px,-5px)'}
          ],900,1430);
        }
        break;
    }
    running.set(scene,animations);
    if (stage === activeStage) {
      preview.dispatchEvent(new Event('vision-motion-start'));
      Promise.all(animations.map(animation => animation.finished)).then(() => {
        if (stage === activeStage && running.get(scene) === animations) {
          preview.dispatchEvent(new Event('vision-motion-complete'));
        }
      }, () => {});
    }
  }
  const stageScenes = {Detect:'measure',Calibrate:'measure',Transform:'rotate',Transmit:'transmit',Execute:'transmit'};
  let activeStage='Detect', pendingScene, introduced=false;
  function interrupt() {
    stopSequence();
    pendingScene=null;
    running.forEach(list=>list.forEach(a=>a.cancel()));
  }
  function visible(scene) {
    const r=scene.getBoundingClientRect();
    return Math.min(r.bottom,innerHeight)-Math.max(r.top,0)>=r.height*.25;
  }
  function playActiveStage() {
    interrupt();
    const scene=scenes.find(s=>s.dataset.motion===stageScenes[activeStage]);
    if(!scene || reduced.matches)return;
    if(visible(scene) || preview.querySelector('[data-vision-role]')){introduced=true;play(scene,activeStage);}
    else pendingScene=scene;
  }
  preview.addEventListener('vision-stage-change', event => {
    activeStage = event.detail;
    playActiveStage();
  });
  preview.addEventListener('vision-replay-stage', playActiveStage);
  scenes.forEach(scene => {
    const replay = () => {interrupt();introduced=true;play(scene,activeStage);};
    scene.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')replay();});
    scene.addEventListener('focus',()=>{if(scene.matches(':focus-visible'))replay();});
    scene.addEventListener('click',replay);
  });
  reduced.addEventListener('change',interrupt);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>{
      if (!entries.some(entry=>entry.isIntersecting) || reduced.matches) return;
      if(pendingScene && visible(pendingScene)){
        play(pendingScene,activeStage);
        pendingScene=null;
        introduced=true;
      } else if(!introduced && !pendingScene){
        introduced=true;
        scenes.forEach((scene,i)=>timers.push(setTimeout(()=>play(scene),i*1500)));
      }
    },{threshold:.25});
    scenes.forEach(scene=>observer.observe(scene));
  }
}
