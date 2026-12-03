(() => {
  const roots = [...document.querySelectorAll('.project-preview')];
  const viewer = document.createElement('dialog');
  viewer.className = 'inspection-viewer';
  viewer.setAttribute('aria-labelledby','inspection-title');
  viewer.innerHTML = '<header><p id="inspection-title"></p><div><button data-zoom aria-pressed="false">Zoom in</button><button data-close autofocus>Close ×</button></div></header><div class="inspection-pan" tabindex="0" aria-label="Image area. Use arrow keys to pan while zoomed."><img draggable="false" alt=""></div>';
  document.body.append(viewer);
  const pan = viewer.querySelector('.inspection-pan');
  const large = pan.querySelector('img');
  const zoom = viewer.querySelector('[data-zoom]');
  let opener, drag;

  const sourceImage=target=>target.matches('img')?target:target.querySelector('img');
  function imageURL(target, full=false) {
    const image=sourceImage(target);
    return (full && target.dataset.inspectionOriginal) || target.getAttribute('href') || image.currentSrc || image.src;
  }
  function resetZoom() {
    pan.classList.remove('zoomed'); large.style.width='';
    zoom.textContent='Zoom in'; zoom.setAttribute('aria-pressed','false');
    pan.scrollTo(0,0);
  }
  function inspect(target, returnFocus=target) {
    opener=returnFocus;
    const source=sourceImage(target);
    large.src=imageURL(target,true);
    large.alt=source.alt || target.textContent.trim();
    viewer.querySelector('#inspection-title').textContent=large.alt;
    const ctc=Boolean(target.closest('#computed-torque'));
    viewer.toggleAttribute('data-ctc',ctc);
    viewer.toggleAttribute('data-sign',Boolean(target.closest('#sign-classification')));
    resetZoom();viewer.showModal();
    if(ctc && source.naturalWidth){
      const ratio=source.naturalWidth/source.naturalHeight;
      const fit=Math.min(pan.clientWidth,pan.clientHeight*ratio);
      // Open portrait documents at reading width. Keep wide plots and tables in view.
      const width=Math.min(pan.clientWidth,Math.max(fit,Math.min(source.naturalWidth*1.6,pan.clientWidth*.92)));
      if(width>fit+1){
        large.style.width=width+'px';
        pan.classList.add('zoomed');
        zoom.textContent='Fit image';zoom.setAttribute('aria-pressed','true');
        pan.scrollTo(0,0);
      }
    }
  }
  zoom.onclick=()=>{
    if(pan.classList.contains('zoomed')) {resetZoom();return;}
    if(!large.naturalWidth||!large.naturalHeight)return;
    const fit=Math.min(pan.clientWidth, pan.clientHeight*large.naturalWidth/large.naturalHeight);
    large.style.width=Math.max(large.naturalWidth,fit*1.7)+'px';
    pan.classList.add('zoomed');zoom.textContent='Fit image';zoom.setAttribute('aria-pressed','true');
    pan.scrollTo((large.offsetWidth-pan.clientWidth)/2,(large.offsetHeight-pan.clientHeight)/2);
  };
  pan.onpointerdown=e=>{
    if(e.pointerType==='touch'||!pan.classList.contains('zoomed')||e.button!==0)return;
    e.preventDefault();
    drag={x:e.clientX,y:e.clientY,left:pan.scrollLeft,top:pan.scrollTop};
    pan.setPointerCapture(e.pointerId);
  };
  pan.onpointermove=e=>{if(drag)pan.scrollTo(drag.left+drag.x-e.clientX,drag.top+drag.y-e.clientY);};
  pan.onlostpointercapture=()=>{drag=null;};
  viewer.querySelector('[data-close]').onclick=()=>viewer.close();
  viewer.onclose=()=>{resetZoom();opener?.focus({preventScroll:true});};
  if(!roots.length){
    const main=document.querySelector('main');
    if(!main)return;
    for(const img of main.querySelectorAll('.hero-art img,.step-image')){
      if(img.closest('a,button,[aria-hidden=true]'))continue;
      img.setAttribute('data-inspect-photo','');img.setAttribute('role','button');
      img.setAttribute('aria-haspopup','dialog');img.tabIndex=0;
    }
    const exhibit=el=>el.closest('a[data-inspect],a[data-gallery],[data-inspect-photo]');
    main.addEventListener('keydown',event=>{
      if(event.target.matches('[data-inspect-photo]')&&['Enter',' '].includes(event.key)){
        event.preventDefault();inspect(event.target);
      }
    });
    main.addEventListener('click',event=>{
      const target=exhibit(event.target);
      if(!target||event.metaKey||event.ctrlKey||event.shiftKey)return;
      if(target.hasAttribute('data-gallery'))return;
      event.preventDefault();inspect(target);
    });
    return;
  }
  for(const root of roots) {
    if(root.id!=='scale-tractor' && !root.querySelector('[data-carrier-preview], [data-hydraulic-preview], [data-climate-preview]')){
      const main=root.querySelector('.system-image');
      const isPuzzlebot=root.id==='puzzlebot';
      const button=document.createElement(isPuzzlebot?'div':'button');
      button.className='inspect-main';
      if(!isPuzzlebot)button.type='button';
      main.before(button);button.append(main);
      const evidence=root.querySelector('.evidence');
      if(root.id==='machine-vision'){
        const panel=document.createElement('div');
        panel.className='sequence-document';
        panel.innerHTML='<p class="sequence-title">Robot handling sequence</p><button type="button" class="sequence-open">Explore full sequence ↗</button>';
        evidence.before(panel);
        const full=panel.querySelector('.sequence-open');
        panel.insertBefore(evidence,full);
        full.onclick=()=>{
          const diagram = root.querySelector('[data-vision-role="support"]') ? button : evidence;
          inspect(diagram,full);
        };
        evidence.addEventListener('keydown',event=>{
          if(evidence.dataset.stage!=='Execute')return;
          const offsets={ArrowDown:40,ArrowUp:-40,PageDown:evidence.clientHeight,PageUp:-evidence.clientHeight,Home:-evidence.scrollHeight,End:evidence.scrollHeight};
          if(!(event.key in offsets))return;
          event.preventDefault();
          evidence.scrollBy({top:offsets[event.key]});
        });
      }
      if(isPuzzlebot||root.id==='carrier'){
        const action=document.createElement('button');
        action.className=isPuzzlebot?'pb-inspect':'inspection-action';
        action.type='button';
        action.textContent='Inspect image ↗';
        action.setAttribute('aria-haspopup','dialog');
        root.querySelector('.system-view figcaption').after(action);
        action.onclick=()=>inspect(button,action);
      }
      if(root.id==='computed-torque'){
        const extended=document.createElement('button');
        extended.type='button';
        extended.className='inspect-main ctc-extended';
        extended.innerHTML='<img src="ctc-rviz-extended.png" alt="RViz / extended robot configuration">';
        button.before(extended);
      }
      evidence.onclick=null;
    }
    const selector='.inspect-main,.evidence,[data-sign-inspect],.ctc-document-scroll,button[data-full]';
    function eligible(el){
      if(!(el instanceof Element)||el.closest('[inert],dialog,.markers button,.ov-pin,.analysis-point'))return null;
      const target=el.closest(selector);
      return target?.querySelector('img')?target:null;
    }
    root.addEventListener('click',e=>{
      const target=eligible(e.target);
      if(!target||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();
      const calibration = target.querySelector('.vision-calibration-pair');
      const crop = e.target.closest('.vision-calibration-pair img') || calibration?.querySelector('img');
      inspect(crop || target, target);
    });
    root.addEventListener('inspection-request',e=>{
      const target=eligible(e.target);
      if(target){e.preventDefault();inspect(target);}
    });
  }
})();



