(() => {
  const root = document.querySelector('#sign-classification');
  if (!root) return;
  const explorer = root.querySelector('[data-explorer]');
  const figure = explorer.querySelector('.system-view');
  const detail = explorer.querySelector('.explanation');
  const evidence = detail.querySelector('.evidence');
  const canvas = document.createElement('div');
  canvas.className = 'sign-canvas';
  figure.prepend(canvas);
  const secondary = document.createElement('div');
  secondary.className = 'sign-secondary';
  detail.append(secondary);
  const strip = root.querySelector('.sign-strip');
  const letters = ['A','B','C','D'];
  const counts = [13,10,13,14];
  const resultPhoto = letter => 'sign-' + letter.toLowerCase() + '.png';
  const datasetPhoto = letter => 'sign-dataset-' + letter.toLowerCase() + '.png';
  const img = (src, alt) => `<img src="${src}" alt="${alt}">`;
  const inspect = (src, alt, label='') => `<a href="${src}" class="sign-inspect" data-sign-inspect aria-haspopup="dialog" aria-label="Inspect ${alt}">${img(src,alt)}${label}</a>`;
  const signal = '<i class="sign-signal" aria-hidden="true"></i>';
  const stack = '<div class="sign-stack" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>';
  const captions = ['Training photographs / original class folders','MATLAB / training evidence and network architecture','Test photograph / recorded MATLAB classification','Saved network / individual predictions'];
  let stage, active = 'A', test = 'A', saved = 'C', folder = 'A';
  function choices(options) {
    return '<div class="sign-choices" role="group" aria-label="Select photograph">'+options.map(l =>
      `<button type="button" data-sample="${l}" aria-label="Select example ${l}" aria-pressed="${active===l}">${img(resultPhoto(l),'')}${l}</button>`
    ).join('')+'</div>';
  }
  function head(title,meta) {
    return `<div class="sign-rule"><strong>${title}</strong><small>${meta}</small></div>`;
  }
  let collection;
  function mountCollection(view) {
    const group = new AbortController();
    const listen = (el, type, handler, options={}) =>
      el.addEventListener(type, handler, {...options, signal:group.signal});
    const nav=canvas.querySelector(".sign-folders");
    const buttons=[...nav.querySelectorAll("[data-folder]")];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const viewer = document.querySelector('.inspection-viewer');
    const pause = canvas.querySelector('.collection-pause');
    let track, moving=null, outgoing=null, timer=0;
    let hovered=false, inView=false, paused=false, dragging=false, pointer=null, rejectClick=false;
    // Use the original sheet tiles, including their filename captions and margins.
    const sheets={A:[3,1393,603], B:[4,1384,595], C:[5,1374,606], D:[6,1378,598]};
    const sheetReady=Object.fromEntries(letters.map(letter=>{
      const image=new Image();
      image.src='../media/sign-classification-'+sheets[letter][0]+'.png';
      return [letter,image.decode().then(()=>true,()=>false)];
    }));
    let request=0;
    function makeTrack(){
      const page=document.createElement('div');
      page.className='collection-track';
      const [sheet,width,height]=sheets[folder];
      page.style.setProperty('--sheet','url("../media/sign-classification-'+sheet+'.png")');
      page.style.setProperty('--tile-ratio',String((width/5)/(height/2)));
      for(let index=0;index<10;index++){
        page.insertAdjacentHTML('beforeend',inspect('sign-collection/'+folder.toLowerCase()+'-'+String(index+1).padStart(2,'0')+'.png','Class '+folder+' training photograph '+(index+1)));
        page.lastElementChild.style.setProperty('--tile-position',(index%5*25)+'% '+(Math.floor(index/5)*100)+'%');
      }
      return page;
    }
    function settle(){
      if(moving){moving.onfinish=null;moving.cancel();moving=null;}
      outgoing?.remove();outgoing=null;
    }
    function schedule(){
      clearTimeout(timer);
      if(inView&&!paused&&!hovered&&!dragging&&!motion.matches&&!document.hidden&&!viewer?.open)
        timer=setTimeout(()=>step(1),3000);
    }
    function showPage(){
      settle();
      const old=track;track=makeTrack();view.append(track);
      if(motion.matches){old.remove();}
      else {
        outgoing=old;old.inert=true;
        const timing={duration:900,easing:'ease-in-out',fill:'forwards'};
        old.animate([{opacity:1},{opacity:0}],timing);
        moving=track.animate([{opacity:0},{opacity:1}],timing);
        moving.onfinish=settle;
      }
      schedule();
    }
    function step(direction){
      const index=(letters.indexOf(folder)+direction+letters.length)%letters.length;
      changeClass(letters[index]);
    }
    async function changeClass(next){
      const current=++request;
      clearTimeout(timer);
      if(next===folder){schedule();return;}
      if(!await sheetReady[next]){if(current===request)schedule();return;}
      if(current!==request)return;
      folder=next;
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.folder===folder)));
      showPage();
    }
    for(const area of [view,nav]){
      listen(area,'pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;schedule();}});
      listen(area,'pointerleave',e=>{if(e.pointerType==='mouse'){hovered=false;schedule();}});
    }
    listen(view,'dragstart',e=>e.preventDefault());
    listen(view,'pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      rejectClick=false;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};dragging=true;schedule();
    });
    listen(view,'pointermove',e=>{
      if(!pointer||e.pointerId!==pointer.id||rejectClick)return;
      const dx=e.clientX-pointer.x;
      if(Math.abs(dx)<25||Math.abs(dx)<Math.abs(e.clientY-pointer.y)*1.4)return;
      rejectClick=true;view.setPointerCapture(e.pointerId);step(dx<0?1:-1);
    });
    function release(){if(!pointer)return;pointer=null;dragging=false;schedule();}
    listen(window,'pointerup',release);
    listen(window,'pointercancel',release);
    listen(view,'click',e=>{if(rejectClick){e.preventDefault();e.stopImmediatePropagation();rejectClick=false;}},{capture:true});
    listen(view,'keydown',e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();view.focus();step(e.key==='ArrowRight'?1:-1);}
    });
    listen(pause,'click',()=>{
      paused=!paused;pause.textContent=paused?'Play':'Pause';pause.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');schedule();
    });
    function motionChange(){pause.hidden=motion.matches;settle();schedule();}
    listen(document,'visibilitychange',schedule);listen(motion,'change',motionChange);
    const modal=new MutationObserver(schedule);if(viewer)modal.observe(viewer,{attributes:true,attributeFilter:['open']});
    const visibility=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;schedule();});
    track=makeTrack();view.append(track);visibility.observe(view);pause.hidden=motion.matches;
    return {changeClass,destroy(){++request;clearTimeout(timer);group.abort();modal.disconnect();visibility.disconnect();
      if(moving){moving.onfinish=null;moving.cancel();}outgoing?.remove();}};
  }

  function dataset() {
    canvas.innerHTML = head('Training collection','Original class folders <button type="button" class="collection-pause" aria-label="Pause slideshow">Pause</button>')+
      '<div class="collection-window" role="region" aria-roledescription="carousel" aria-label="Training photographs · use left and right arrow keys" tabindex="0"></div>'+
      '<div class="sign-folders" role="group" aria-label="Choose a dataset folder">'+letters.map(l=>
        `<button type="button" data-folder="${l}" aria-pressed="${l===folder}">${img(datasetPhoto(l),'')}Class ${l}</button>`
      ).join('')+'</div>'+head('Recorded training-set counts','Before augmentation')+'<div class="sign-counts">'+letters.map((l,i)=>
      `<div><span>${l}</span><i style="--count:${counts[i]/14*100}%"></i><strong>${counts[i]}</strong></div>`
    ).join('')+'</div>';
    secondary.innerHTML = head('Augmentation preview','Illustrative')+`<div class="sign-augment">${inspect(datasetPhoto(folder),'Class '+folder+' augmentation source')}<div role="group" aria-label="Preview image augmentation">${['Rotate','Translate','Scale'].map((s,i)=>`<button type="button" data-aug="${s}" aria-pressed="${i===0}">${s}</button>`).join('')}</div></div>`;
    secondary.dataset.effect='Rotate';
    collection=mountCollection(canvas.querySelector('.collection-window'));
  }
  function training() {
    canvas.innerHTML = head('MATLAB training log','Recorded run')+
      inspect('sign-training-log-en.png','English MATLAB training log and class counts')+
      '<div class="sign-architecture-heading">'+head('AlexNet architecture','Schematic — not to scale')+'</div>'+
      inspect('sign-alexnet-adaptation.svg','AlexNet feature extraction and four-output classification schematic');
    evidence.querySelector('img').src='sign-transfer.png';
    evidence.querySelector('img').alt='MATLAB code replacing AlexNet layers 23 and 25';
    evidence.querySelector('span').textContent='ALEXNET / OUTPUT LAYER ADAPTATION';
    secondary.innerHTML=inspect('sign-training-options.png','MATLAB optimizer and training parameters','<span>MATLAB / TRAINING CONFIGURATION</span>');
  }
  const inferenceModules=document.createElement('div');
  inferenceModules.className='sg-inference-modules';
  inferenceModules.hidden=true;
  strip.before(inferenceModules);

  function photoLayers(options){
    return options.map(l=>inspect(resultPhoto(l),'Original photograph for recorded prediction '+l)).join('');
  }
  function selectLayers(container,options,letter){
    [...container.children].forEach((el,i)=>{
      el.classList.toggle('current',options[i]===letter);
      el.inert=options[i]!==letter;
    });
  }
  // Coordinates locate clickable marks in the original PNGs; they are not score values.
  const records={
    A:{score:'43.28%',rank:'ADBC',width:1114,height:712,points:[[211,394],[456,508],[702,622],[947,506]]},
    B:{score:'68.97%',rank:'BADC',width:911,height:615,points:[[177,466],[376,200],[575,554],[774,507]]}
  };
  let analysisPlayer;
  function classification(){
    secondary.replaceChildren();
    const examples=Object.keys(records);
    canvas.innerHTML=`<div class="analysis-bar"><div role="group" aria-label="Test photograph">${examples.map(l=>`<button data-example="${l}">Example ${l}</button>`).join('')}</div>
      <div><button data-replay>Replay</button><button data-pause>Pause</button></div></div>
      <div class="analysis-field">
        <div class="analysis-specimen"><small>Test photograph</small><div class="analysis-photos"><div class="analysis-photo-blend">${photoLayers(examples)}</div>
          </div>
          <div class="analysis-verdict"><small>Recorded prediction</small><output aria-live="off">${examples.map(l=>`<span>Class ${l} &middot; ${records[l].score}</span>`).join('')}</output></div></div>
        <div class="analysis-record"><small>Recorded class scores <span>MATLAB / classify</span></small><div class="analysis-plates">${examples.map(l=>{
          const r=records[l];
          return `<div class="analysis-plate" data-record="${l}">${inspect('sign-scores-'+l.toLowerCase()+'.png','Original MATLAB score plot for example '+l)}
            ${r.points.map(([x,y],i)=>`<button class="analysis-point" style="left:${100*x/r.width}%;top:${100*y/r.height}%" data-point="${letters[i]}" aria-label="Inspect class ${letters[i]} score rank"></button>`).join('')}</div>`;
        }).join('')}</div><div class="analysis-readout"><small>Compare plotted points</small><output aria-live="polite"></output></div></div>
      </div>`;
    canvas.insertAdjacentHTML('beforeend',`<div class="classification-motion">
      <div class="motion-module"><h3>Score evolution</h3><div class="score-stems" role="img">${letters.map(l=>`<div><i><b></b></i><span>${l}</span></div>`).join('')}</div></div>
      <div class="motion-module"><h3>Class competition</h3><div class="rank-line"><i aria-hidden="true"></i>${letters.map(l=>`<button type="button" data-contender="${l}">${l}</button>`).join('')}</div></div>
      <div class="motion-module"><h3>Decision confirmation</h3><div class="confirm-line"><div>${letters.map(l=>`<span>${l}</span>`).join('')}<i></i></div><strong></strong></div></div>
    </div>`);
    const stems=canvas.querySelector('.score-stems');
    const bars=[...stems.querySelectorAll('b')];
    const contenders=[...canvas.querySelectorAll('[data-contender]')];
    const rankLine=canvas.querySelector('.rank-line i');
    const confirmation=canvas.querySelector('.confirm-line');
    const cursor=confirmation.querySelector('i');
    const confirmed=confirmation.querySelector('strong');
    const photos=[...canvas.querySelectorAll('.analysis-photos a')];
    const plates=[...canvas.querySelectorAll('.analysis-plate')];
    const verdict=canvas.querySelector('.analysis-verdict output');
    const readout=canvas.querySelector('.analysis-readout output');
    const pause=canvas.querySelector('[data-pause]');
    const controls=new AbortController();
    let elapsed=0,frame=0,last=null,paused=false,timer=0;
    const duration=3000;
    const interval=4000;
    const ease=(start,end)=>{
      const t=Math.max(0,Math.min(1,(elapsed-start)/(end-start)));
      return t*t*(3-2*t);
    };
    function compare(letter){
      const r=records[test];
      readout.textContent='Class '+letter+' / rank '+(r.rank.indexOf(letter)+1)+' of 4';
      for(const b of canvas.querySelectorAll('.analysis-point'))b.setAttribute('aria-pressed',String(b.dataset.point===letter && b.closest('.analysis-plate').dataset.record===test));
    }
    function paint(){
      const result=ease(2050,2750);
      const r=records[test];
      // Trace relative stem lengths from the plotted baseline and top gridline.
      // Only the winning score is available as a printed numeric measurement.
      const baseline=test==='A'?662:564;
      const plotHeight=baseline-(test==='A'?42:35);
      const growth=ease(150,1550);
      const winnerIndex=letters.indexOf(test);
      letters.forEach((l,i)=>{
        const height=l===test?parseFloat(r.score)/100:(baseline-r.points[i][1])/plotHeight;
        bars[i].style.transform='scaleY('+height*growth+')';
        bars[i].classList.toggle('leading',l===test && growth>.85);
        const rank=r.rank.indexOf(l);
        const activation=ease(600+(3-rank)*230,1150+(3-rank)*230);
        contenders[i].style.setProperty('--weight',activation*(1-rank*.17));
        contenders[i].classList.toggle('leading',rank===0 && activation>.9);
        confirmation.querySelectorAll('span')[i].classList.toggle('leading',l===test && result>.7);
      });
      rankLine.style.transform='scaleX('+ease(550,1800)+')';
      cursor.style.left=(12.5+25*winnerIndex)*ease(1400,2130)+'%';
      confirmed.style.opacity=result;
      pause.disabled=reduced.matches;
      pause.textContent=paused?'Resume':'Pause';
    }
    function tick(now){
      elapsed=Math.min(duration,elapsed+(last===null?0:now-last)*2);
      last=now;paint();
      frame=elapsed<duration?requestAnimationFrame(tick):0;
    }
    function stop(){cancelAnimationFrame(frame);frame=0;last=null;}
    function schedule(){
      clearTimeout(timer);
      if(!paused && !reduced.matches && !document.hidden){
        timer=setTimeout(()=>choose(test==='A'?'B':'A'),interval);
      }
    }
    function choose(l){
      stop();
      active=test=l;
      elapsed=(paused||reduced.matches)?duration:0;
      examples.forEach((example,i)=>{
        const showing=example===l;
        for(const layer of [photos[i],plates[i],verdict.children[i]]){
          layer.style.opacity=showing?'1':'0';
          layer.inert=!showing;
        }
      });
      stems.setAttribute('aria-label','Relative heights from the MATLAB plot. Class '+test+' leads at '+records[test].score);
      confirmed.textContent=test;
      contenders.forEach(b=>b.setAttribute('aria-label','Inspect class '+b.dataset.contender+', rank '+(records[test].rank.indexOf(b.dataset.contender)+1)+' of 4'));
      compare(l);
      canvas.querySelectorAll('[data-example]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.example===l)));
      paint();
      if(elapsed<duration)frame=requestAnimationFrame(tick);
      schedule();
    }
    canvas.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.example)choose(b.dataset.example);
      else if(b.hasAttribute('data-replay')){paused=false;choose(test);}
      else if(b===pause){paused=!paused;stop();paint();if(!paused && elapsed<duration)frame=requestAnimationFrame(tick);schedule();}
      else if(b.dataset.point || b.dataset.contender)compare(b.dataset.point || b.dataset.contender);
    },{signal:controls.signal});
    reduced.addEventListener('change',()=>choose(test),{signal:controls.signal});
    document.addEventListener('visibilitychange',schedule,{signal:controls.signal});
    readout.setAttribute('aria-live','off');
    analysisPlayer={destroy(){stop();clearTimeout(timer);controls.abort();}};
    choose(test);
  }

  let inferencePlayer;
  function inference(){
    const examples=['C','D'];
    canvas.innerHTML=head('Saved-model replay','Illustrative scan')+
      `<div class="sg-replay"><div class="sg-file"><i aria-hidden="true">.mat</i><strong>miRed_ABCD.mat</strong><small>Saved classifier</small></div>
      <div class="sg-scan-field"><div class="sg-photo-layers">${photoLayers(examples)}</div><i class="sg-scanline" aria-hidden="true"></i></div>
      <div class="sg-replay-result"><small>Recorded prediction</small><output></output></div></div>
      <div class="sg-playback">${choices(examples)}<button type="button" class="sg-pause">Pause replay</button></div>`;
    secondary.innerHTML='';
    evidence.querySelector('img').src='sign-save-model.png';
    evidence.querySelector('img').alt='Original MATLAB code training myNet and saving it to miRed_ABCD.mat';
    evidence.querySelector('span').textContent='MATLAB / saved network ↗';
    inferenceModules.innerHTML=`<div class="sg-inference-cell"><h3>Model loading</h3><div class="sg-load-path"><b>.mat</b><i></i><b>ƒ</b><i></i><b>✓</b></div><div class="sg-load-labels"><small>miRed_ABCD.mat</small><small>Classifier</small><small>Ready</small></div></div>
      <div class="sg-inference-cell"><h3>Input comparison <small>227 × 227 × 3</small></h3><div class="sg-compare-field"><img alt=""><img alt=""><i></i></div>
      <input class="sg-divider" type="range" min="0" max="100" value="50" aria-label="Compare original and resized input">
      <div class="sg-compare-links">${inspect(resultPhoto(saved),'Original input photograph', '<span>Original ↗</span>')}${inspect('sign-input-'+saved.toLowerCase()+'.png','Resized input illustration','<span>Resized ↗</span>')}</div></div>
      <div class="sg-inference-cell"><h3>Prediction history</h3><div class="sg-history">${examples.map(l=>`<button type="button" data-sample="${l}" aria-label="View documented example ${l}">${img(resultPhoto(l),'')}<b>${l}</b></button>`).join('')}</div></div>`;
    const layer=canvas.querySelector('.sg-photo-layers'), line=canvas.querySelector('.sg-scanline');
    const model=canvas.querySelector('.sg-file'), output=canvas.querySelector('output');
    const play=canvas.querySelector('.sg-pause'), compare=inferenceModules.querySelector('.sg-compare-field');
    const range=inferenceModules.querySelector('input'), steps=[...inferenceModules.querySelectorAll('.sg-load-path b')];
    const sources=[...inferenceModules.querySelectorAll('.sg-compare-links a')];
    const viewer=document.querySelector('.inspection-viewer');
    const events=new AbortController(), on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
    let time=0, last=null, frame=0, paused=false, hovering=false, focused=false, visible=false, loaded=false, disposed=false;
    function choose(letter){
      saved=active=letter;time=0;last=null;
      selectLayers(layer,examples,letter);
      root.querySelectorAll('[data-sample]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sample===letter)));
      output.textContent=letter;
      const paths=[resultPhoto(letter),'sign-input-'+letter.toLowerCase()+'.png'];
      paths.forEach((src,i)=>{
        compare.children[i].src=src;
        sources[i].href=src;sources[i].querySelector('img').src=src;
      });
      paint();
    }
    function paint(){
      const still=reduced.matches||paused||hovering||focused;
      const scan=time>=320&&time<1820, verified=time>=2150;
      line.style.top=(Math.max(0,Math.min(1,(time-320)/1500))*100)+'%';
      line.style.opacity=scan&&!reduced.matches?'1':'0';
      model.classList.toggle('loaded',time>=1820||still);
      output.classList.toggle('revealed',verified||still);
      steps.forEach((b,i)=>b.classList.toggle('loaded',still||time>=[0,1820,2150][i]));
    }
    function tick(now){
      time+=last===null?0:now-last;last=now;
      if(time>=3000){const carry=time%3000;choose(saved==='C'?'D':'C');time=carry;last=now;}
      paint();frame=requestAnimationFrame(tick);
    }
    function sync(){
      cancelAnimationFrame(frame);last=null;paint();
      play.hidden=reduced.matches;
      play.textContent=paused?'Resume replay':'Pause replay';
      if(loaded&&visible&&!paused&&!hovering&&!focused&&!document.hidden&&!viewer?.open&&!reduced.matches)frame=requestAnimationFrame(tick);
    }
    on(play,'click',()=>{paused=!paused;sync();});
    for(const area of [layer,canvas.querySelector('.sign-choices'),inferenceModules]){
      on(area,'pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;sync();}});
      on(area,'pointerleave',()=>{hovering=false;sync();});
      on(area,'focusin',()=>{focused=true;sync();});
      on(area,'focusout',e=>{if(!area.contains(e.relatedTarget)){focused=false;sync();}});
    }
    on(range,'input',()=>compare.style.setProperty('--division',range.value+'%'));
    const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
    visibility.observe(root);
    const modal=new MutationObserver(sync);
    if(viewer)modal.observe(viewer,{attributes:true,attributeFilter:['open']});
    on(document,'visibilitychange',sync);on(reduced,'change',sync);
    choose(saved);sync();
    Promise.all([...layer.querySelectorAll('img')].map(im=>im.decode())).then(()=>{
      if(!disposed){loaded=true;sync();}
    }).catch(()=>{});
    inferencePlayer={choose,destroy(){disposed=true;cancelAnimationFrame(frame);visibility.disconnect();modal.disconnect();events.abort();}};
  }

  // The six printed iterations in the original MATLAB CPU training log.
  const log = [[1,1.2652],[50,1.2860],[100,1.1489],[150,1.1165],[200,0.6640],[240,0.6492]];
  const plotX = iteration => 30 + (iteration-1)*262/239;
  const plotY = loss => 74-loss*62/1.5;
  const modes = ['Rotation','Translation','Scale'];
  strip.setAttribute('aria-label','Augmentation, training progression and dataset distribution');
  strip.innerHTML = `
    <div class="sg-module"><h3><i>01</i> Data augmentation</h3>
      <button class="sg-transform" type="button" aria-label="Hold or resume the current transformation" aria-pressed="false">
        <svg viewBox="-160 -146 320 292" aria-hidden="true"><path class="sg-guide" d="M-128 0h256M0-137v274"/><rect x="-87.5" y="-118.5" width="175" height="237" class="sg-outline"/><image href="${datasetPhoto('C')}" x="-87.5" y="-118.5" width="175" height="237"/></svg>
        <span><small></small><b></b></span>
      </button></div>
    <div class="sg-module"><h3><i>02</i> Training progression</h3>
      <svg class="sg-plot" viewBox="0 0 305 91" role="img" aria-label="Recorded mini-batch loss by iteration: ${log.map(([i,l])=>i+' at '+l.toFixed(4)).join(', ')}">
        ${[0,0.75,1.5].map(v=>`<path class="sg-guide" d="M30 ${plotY(v)}h262"/><text x="24" y="${plotY(v)+3}" text-anchor="end">${v}</text>`).join('')}
        <text x="30" y="89">1</text><text x="292" y="89" text-anchor="end">240</text>
        ${log.map(([i,l])=>`<circle cx="${plotX(i)}" cy="${plotY(l)}" r="3.8"/>`).join('')}
        <circle class="sg-marker" r="7"/>
      </svg><div class="sg-read"><small>Mini-batch loss</small><b></b></div></div>
    <div class="sg-module"><h3><i>03</i> Dataset distribution</h3>
      <div class="sg-bars">${letters.map((l,i)=>`<button type="button" aria-label="Class ${l}, ${counts[i]} images" aria-pressed="false"><span><i style="height:${counts[i]*100/14}%"></i></span><b>${l}</b></button>`).join('')}</div>
      <div class="sg-read"><small>Training images</small><b class="sg-count">50 total</b></div></div>`;
  const augControl=strip.querySelector('.sg-transform');
  const photo=augControl.querySelector('image');
  const augName=augControl.querySelector('small'), augValue=augControl.querySelector('b');
  const chart=strip.querySelector('.sg-plot'), points=[...chart.querySelectorAll('circle:not(.sg-marker)')];
  const marker=chart.querySelector('.sg-marker'), lossValue=chart.nextElementSibling.querySelector('b');
  const buttons=[...strip.querySelectorAll('.sg-bars button')], bars=buttons.map(b=>b.querySelector('i'));
  let pinned=-1;
  function highlight(i){
    strip.querySelector('.sg-count').textContent=i<0?'50 total':letters[i]+' · '+counts[i]+' images';
    buttons.forEach((b,j)=>{b.classList.toggle('sg-selected',i===j);b.setAttribute('aria-pressed',String(pinned===j));});
  }
  buttons.forEach((b,i)=>{
    b.onpointerenter=b.onfocus=()=>highlight(i);
    b.onpointerleave=b.onblur=()=>highlight(pinned);
    b.onclick=()=>{pinned=pinned===i?-1:i;highlight(pinned);};
  });
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed=0, augTime=0, previous=null, frame=0, visible=false, stripStage=-1, slow=false, held=false;
  function draw(){
    const phase=Math.floor(augTime/5400)%3;
    const cycle=Math.min(1,(augTime%5400)/4600);
    const wave=Math.sin(2*Math.PI*cycle)**3;
    const angle=15*wave, shift=10*wave, scale=1+.1*wave;
    const transform=['rotate('+angle+')','translate('+shift+' '+(-shift)+')','scale('+scale+')'][phase];
    photo.setAttribute('transform',transform);
    augName.textContent=modes[phase];
    augValue.textContent=[Math.round(angle)+'°',Math.round(shift)+', '+Math.round(-shift)+' px',scale.toFixed(2)+'×'][phase];
    const t=elapsed%5600;
    const iteration=1+239*Math.min(1,t/4200);
    const index=reduced.matches?log.length-1:log.findLastIndex(([i])=>i<=iteration);
    const [i,l]=log[index];
    points.forEach((point,n)=>point.style.opacity=n<=index?'1':'0');
    marker.setAttribute('cx',plotX(i));marker.setAttribute('cy',plotY(l));
    lossValue.textContent='Iter '+i+' · '+l.toFixed(4);
    bars.forEach((bar,n)=>{
      const progress=reduced.matches?1:Math.max(0,Math.min(1,(t-125*n)/2600));
      bar.style.transform='scaleY('+(1-(1-progress)**3)+')';
    });
  }
  function tick(now){
    const dt=previous===null?0:now-previous;
    previous=now;elapsed+=dt;
    if(!held)augTime+=dt*(slow ? .22 : 1);
    draw();frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);previous=null;
    if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(tick);
    else draw();
  }
  augControl.onpointerenter=()=>slow=true;augControl.onpointerleave=()=>slow=false;
  augControl.onclick=()=>{
    if(reduced.matches){augTime=(Math.floor(augTime/5400)+1)*5400+1150;draw();return;}
    held=!held;augControl.setAttribute('aria-pressed',String(held));
  };
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync();}).observe(strip);
  function renderStrip(){
    if(stripStage===stage)return;
    stripStage=stage;elapsed=0;augTime=reduced.matches?1150:0;held=false;
    augControl.setAttribute('aria-pressed','false');
    augControl.setAttribute('aria-label',reduced.matches?'Show next transformation':'Hold or resume the current transformation');
    draw();sync();
  }
  reduced.addEventListener('change',()=>{stripStage=-1;renderStrip();});
  document.addEventListener('visibilitychange',sync);

  function render() {
    inferencePlayer?.destroy(); inferencePlayer=null;
    collection?.destroy(); collection=null;
    stage = Number(explorer.dataset.learningStage);
    active = stage===3?saved:stage===2?test:stage===1?'B':folder;
    strip.hidden=stage!==0;
    inferenceModules.hidden=stage!==3;
    analysisPlayer?.destroy(); analysisPlayer=null;
    [dataset,training,classification,inference][stage]();
    figure.querySelector(':scope > figcaption').textContent=captions[stage];
    renderStrip();
  }
  root.addEventListener('click', event=>{
    const selectedFolder=event.target.closest('[data-folder]');
    if(selectedFolder){
      collection.changeClass(selectedFolder.dataset.folder);
      const original=secondary.querySelector('.sign-augment .sign-inspect');
      original.href=datasetPhoto(selectedFolder.dataset.folder);
      original.querySelector('img').src=datasetPhoto(selectedFolder.dataset.folder);
      original.querySelector('img').alt='Class '+selectedFolder.dataset.folder+' augmentation source';
      original.setAttribute('aria-label','Inspect Class '+selectedFolder.dataset.folder+' augmentation source');
    }
    const sample=event.target.closest('[data-sample]');
    if(sample && stage===3)inferencePlayer.choose(sample.dataset.sample);
    const aug=event.target.closest('[data-aug]');
    if(aug){
      secondary.dataset.effect=aug.dataset.aug;
      secondary.querySelectorAll('[data-aug]').forEach(b=>b.setAttribute('aria-pressed',String(b===aug)));
    }
  });
  new MutationObserver(render).observe(explorer,{attributes:true,attributeFilter:['data-learning-stage']});
  const observer = new IntersectionObserver(entries=>entries.forEach(e=>e.target.classList.toggle('in-view',e.isIntersecting)));
  observer.observe(canvas); observer.observe(strip);
  render();
})();
