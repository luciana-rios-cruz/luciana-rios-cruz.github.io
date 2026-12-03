(() => {
  const root = document.querySelector('[data-hydraulic-preview]');
  if (!root) return;
  const original = (file, caption) => ({ file: '../media/hydraulic-' + file + '.png', caption });
  const chart = (n, caption) => original('attachment-' + n, caption);
  // Each evidence plate belongs to exactly one stage. Variants retain their source resolution.
  const stages = [
    {tab:'System Overview', heading:'Integrated Cutting & Gripping Concept',
      intro:'Developed as an academic engineering proposal for the John Deere 512 front loader, the attachment integrates hydraulic actuation, cutting and timber retention into one mechanical assembly.',
      details:[['Design challenge','Coordinate cutting and gripping mechanisms within a loader-compatible structure.'],['Design objective','Develop a CAD-based attachment concept with a target jaw opening of 30–40 cm.']],
      specs:[['John Deere 512','Proposed compatibility'],['Four hydraulic cylinders','Design concept'],['30–40 cm','Target jaw opening']],
      views:[original('front-back','Hydraulic attachment · front and back views')]},
    {tab:'Mechanical Design & Actuation',heading:'From CAD Geometry to Hydraulic Motion',
      intro:"Original CAD models define the attachment's mechanical assemblies, while hydraulic actuation enables the proposed gripping and cutting movements.",
      views:[
        {...original('assembly-a','Mounting frame and upright supports'),label:'Mounting frame',page:'05',note:'Structural members and joining interfaces.'},
        {...original('assembly-b','Lower frame and cutting-base geometry'),label:'Cutting base',page:'05',region:[13,80,83,17],note:'Blade-support and actuation arrangement.'},
        {...original('assembly-b','Upper jaw pair and pivot pins'),label:'Gripping jaws',page:'05',region:[19,5,36,23],note:'Pivot geometry and jaw connections.'},
        {...original('assembly-b','Loader-side hooked mounting members'),label:'Mounting brackets',page:'05',region:[48,27,11,13],note:'Proposed loader-side connection geometry.'}]},
    {tab:'Material Selection',heading:'Materials Behind the Design',
      intro:'The team evaluated candidate steels for the cutting blade and structural frame according to their mechanical requirements.',
      views:[
        {...chart(8,'Blade yield strength versus price'),label:'Blade yield / price',pick:'Blade · AISI 9260',page:'08',note:'Higher yield strength favored AISI 9260 for the proposed blade.'},
        {...chart(9,'Blade stiffness versus density'),label:'Stiffness / density',pick:'Blade · stiffness',page:'08',note:'The two blade steels have similar density, with a small stiffness advantage for AISI 9260.'},
        {...chart(12,'Frame fatigue strength versus price'),label:'Frame fatigue / price',pick:'Frame · S355',page:'09–10',note:'S355 offered the highest fatigue strength among the frame steels compared.'}]},
    {tab:'Manufacturing & Feasibility',heading:'Manufacturing Strategy',
      intro:'The team proposed a blade fabrication route covering material preparation, processing, finishing and inspection.',
      details:[['Estimated manufacturing cost',"USD 163.50 per attachment under the team's documented assumptions."]],
      views:[{file:'../media/proceso_de_fabricación_de_cuchillas.png',caption:'Blade manufacturing process · proposed fabrication route'}]}
  ];
  const escapeText = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;');
  const buttons=(items,attr,active)=>items.map((name,i)=>`<button type="button" data-${attr}="${i}" aria-pressed="${active===i}">${escapeText(name)}</button>`).join('');
  const states=stages.map(()=>({view:0,mode:0}));
  let current=0;
  root.innerHTML='<div class="hy-tabs" role="tablist" aria-label="Attachment design stages">'+stages.map((s,i)=>`<button role="tab" id="hy-tab-${i}" data-tab="${i}" aria-controls="hy-panel">${escapeText(s.tab)}</button>`).join('')+'</div><div id="hy-panel" role="tabpanel"></div>';
  const panel=root.querySelector('#hy-panel');
  // Paths follow the visible contours in the original 1084 × 1015 CAD export.
  const overviewParts=[
    ['Cutting blade','Hydraulic blade cuts supported timber.','M342 876 L419 772 L469 748 L560 752 L493 843 L469 851 L466 883 Z'],
    ['Gripping jaws','Articulated jaws secure the timber.','M35 269 Q40 188 171 110 L230 108 L233 139 Q80 199 65 280 L38 289 Z M206 231 Q387 184 492 96 L519 94 L521 121 Q412 214 230 252 L208 250 Z M235 790 Q414 780 422 689 L423 670 L485 658 L511 684 L515 725 Q415 819 240 823 Z'],
    ['Structural frame','Supports the main mechanical assemblies.','M231 252 L279 246 L338 744 L285 753 Z M409 209 L457 208 L499 648 L456 664 Z M482 438 L735 479 L701 511 L488 471 Z'],
    ['Hydraulic actuation','Cylinders drive the mechanical movements.','M553 689 L747 646 L752 677 L562 719 Z M544 826 L915 792 L922 860 L550 897 Z'],
    ['Loader interface','Mounting brackets connect the attachment.','M761 541 L790 520 L797 522 L799 550 L791 555 L786 548 L790 594 L775 603 L766 604 Z']
  ];
  let partIndex=0, observationIndex=0;
  const compactOverview = matchMedia('(max-width: 480px)');
  function placeOverviewParts(){
    const parts=panel.querySelector('.ho-parts');
    if(!parts)return;
    const target=panel.querySelector(compactOverview.matches?'.hy-evidence figure':'.ho-observations');
    if(parts.previousElementSibling!==target)target.after(parts);
  }
  compactOverview.addEventListener('change',()=>{placeOverviewParts();resetRotation?.();});
  function overviewInfo(s){
    return '<div class="ho-observations"><div class="ho-controls" role="group" aria-label="Design observations">'+buttons(s.details.map(x=>x[0]),'observation',observationIndex)+'</div><p class="ho-note" aria-live="polite">'+s.details[observationIndex][1]+'</p></div>'+
      '<div class="ho-parts"><small>Inspect a component</small><div class="ho-controls" role="group" aria-label="Attachment components" aria-describedby="ho-role">'+buttons(overviewParts.map(x=>x[0]),'part',partIndex)+'</div><p id="ho-role" class="ho-role">'+overviewParts[partIndex][1]+'</p></div>';
  }
  function overviewMedia(evidence){
    const figure=evidence.querySelector('figure'),plate=figure.querySelector('button');
    // Overlay coordinates are in the new comparison plate's native pixel space.
    // The independent motion study still uses its original assembly outline.
    const frontDetails=[
      'M126 486l29-30 31-3-17 27-12 11z',
      'M60 180q13 19 45 27l-5 8q-33-6-41-26z M112 204q51-3 101-16l-1 10q-49 16-98 16z M69 426q62 5 107-21l11-4 19-1 4 10q-61 38-139 34z',
      'M77 206l16 7 8 208-19 2z M159 212l19-4 8 183-19 6z M184 326l108 11-1 12-106-10z',
      'M254 400l39-9 4 13-41 9z M221 478l156-7 1 24-156 2z',
      'M225 231l10-4 2 3-1 13-4 1-1-5-2 17-6 2z M311 339l11-4 1 4-2 12-3 2-1-5-1 16-7 3z'
    ];
    plate.insertAdjacentHTML('beforeend','<svg class="ho-overlay" viewBox="0 0 882 543" aria-hidden="true">'+frontDetails.map((d,i)=>'<path class="'+(i===partIndex?'selected':'')+'" d="'+d+'"/>').join('')+'</svg>');
    figure.classList.add('ho-pair');
  }
  // A mounted stage owns one rotation clock, independent of its motion studies.
  let stopRotation, resetRotation;
  function mountRotation(region,delay,advance){
    const events=new AbortController(), options={signal:events.signal};
    const viewer=document.querySelector('.inspection-viewer');
    let timer,onScreen=false,hovering=region.matches(':hover') && matchMedia('(hover:hover)').matches;
    function schedule(){
      clearTimeout(timer);
      if(!onScreen || hovering || region.contains(document.activeElement) || document.hidden || reduced.matches ||
        viewer?.open)return;
      timer=setTimeout(()=>{advance();schedule()},delay);
    }
    region.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'){hovering=true;schedule()}},options);
    region.addEventListener('pointerleave',()=>{hovering=false;schedule()},options);
    region.addEventListener('focusin',schedule,options);
    region.addEventListener('focusout',()=>queueMicrotask(schedule),options);
    document.addEventListener('visibilitychange',schedule,options);
    reduced.addEventListener('change',schedule,options);
    const visibility=new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;schedule()});
    visibility.observe(region);
    const inspection=new MutationObserver(schedule);
    if(viewer)inspection.observe(viewer,{attributes:true,attributeFilter:['open']});
    resetRotation=schedule;
    stopRotation=()=>{onScreen=false;clearTimeout(timer);events.abort();visibility.disconnect();inspection.disconnect();resetRotation=null};
  }
  function updateOverview(key,index){
    const isPart=key==='part';
    if(isPart)partIndex=index;else observationIndex=index;
    panel.querySelectorAll('[data-'+key+']').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    if(isPart)panel.querySelectorAll('.ho-overlay path').forEach((p,i)=>p.classList.toggle('selected',i===index));
    const copy=panel.querySelector(isPart?'.ho-role':'.ho-note');
    copy.textContent=isPart?overviewParts[index][1]:stages[0].details[index][1];
    if(!reduced.matches && !(isPart && compactOverview.matches))copy.animate([{opacity:.5,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:230,easing:'ease-out'});
  }
  function renderEvidence(){
    const stage=stages[current], view=stage.views[states[current].view];
    const evidence=panel.querySelector('.hy-evidence');
    const previous=evidence.querySelector('figure');
    evidence.innerHTML=`<figure><button type="button" class="hy-plate" data-full aria-label="Inspect ${escapeText(view.caption)}"><img src="${view.file}" alt="${escapeText(view.caption)}">${view.region?'<i class="hy-region" aria-hidden="true" style="left:'+view.region[0]+'%;top:'+view.region[1]+'%;width:'+view.region[2]+'%;height:'+view.region[3]+'%"></i>':''}</button><figcaption>${view.caption} ${view.page?`<span>/ Report pp. ${view.page}</span>`:''}</figcaption></figure>
      ${stage.specs?'<dl class="hy-specs">'+stage.specs.map(([value,unit])=>'<div><dt>'+unit+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>':''}`;
    if(current===0)overviewMedia(evidence);
    if(previous && !reduced.matches){
      previous.classList.add('hy-outgoing');
      previous.inert=true;
      evidence.append(previous);
      previous.animate([{opacity:1},{opacity:0}],{duration:360,easing:'ease-in-out',fill:'forwards'}).finished.then(()=>previous.remove());
    }
    if(current===2)renderApplication(states[2].view);
    const note=panel.querySelector('.hy-choice');
    if(note){
      note.innerHTML='<small>'+escapeText(view.pick||view.label)+'</small><p>'+escapeText(view.note)+'</p>';
      if(!reduced.matches)note.animate([{opacity:.3,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:260});
    }
  }
  // The application drawing uses the same view index as the original report plate.
  let drawLoad;
  function renderApplication(index){
    const frame=index===2;
    const material=frame?'S355':'AISI 9260';
    const property=['Yield strength','Stiffness / density','Fatigue strength'][index];
    const svg=panel.querySelector('.hy-application svg');
    const geometry=frame?
      '<path d="M37 77V23l7-3v55zm52-10V14l7-3v53z M42 24l51-12v7L42 30zm1 28 46-10v8L43 60z M39 74l52-12 27 4-54 15z"/><path class="hy-route" d="M115 65L92 65V45L42 56V74"/><path class="hy-load" d="M115 35v23m-5-5 5 5 5-5"/>':
      '<circle class="hy-stock" cx="118" cy="44" r="17"/><circle class="hy-contour" cx="118" cy="44" r="11"/><path d="M22 69l9-10 61-14 28-3-22 15-66 20z"/><path class="hy-edge" d="M55 67l43-12 22-13"/><circle cx="34" cy="67" r="3"/><path class="hy-load" d="M63 42l33-9m-8-2 8 2-5 6"/>';
    svg.setAttribute('aria-label',material+' · '+property+' · conceptual '+(frame?'frame load transfer':'blade loading'));
    svg.innerHTML=geometry+'<text x="154" y="42" class="hy-grade">'+material+'</text><text x="154" y="62">'+property+'</text>';
    const load=svg.querySelector('.hy-load'),route=svg.querySelector('.hy-route');
    drawLoad=u=>{
      const shift=wave(u)*6;
      load.setAttribute('transform',frame?'translate(0 '+shift+')':'translate('+shift+' '+(-shift*.27)+')');
      if(route)route.style.strokeDashoffset=String(-u*32);
    };
    drawLoad(elapsed/6000);
  }
  function mountIntegration(){
    const svg=panel.querySelector('.hy-integration svg');
    const blade=overviewParts[0][2];
    const support='M149 783Q150 747 291 709L410 690 425 713Q406 760 237 790L218 822 155 809Z M522 730L780 727 986 761 997 784 971 805 727 785 521 789Z';
    // Use the existing CAD contours in their common coordinates. The offset is an exploded view.
    svg.innerHTML='<g transform="translate(490 8)"><g class="hy-integration-frame"><path d="'+support+'"/>'+overviewParts.slice(1).map(part=>'<path d="'+part[2]+'"/>').join('')+'</g><path class="hy-blade-seat" d="'+blade+'"/><path class="hy-blade-part" d="'+blade+'"/></g>';
    const part=svg.querySelector('.hy-blade-part'),seat=svg.querySelector('.hy-blade-seat');
    const label=panel.querySelector('.hy-integration output');
    const phases=['Blade component','Positioning','Lower assembly interface','Completed assembly'];
    return u=>{
      const phase=u<.18?0:u<.52?1:u<.71?2:3;
      const align=ease((u-.18)/.43);
      const visibility=1-ease((u-.92)/.08)+ease(u/.08)-1;
      part.setAttribute('transform','translate('+(-650*(1-align))+' '+(-145*(1-align))+')');
      part.style.opacity=Math.max(0,visibility);
      seat.style.opacity=phase===2?.9:.3;
      if(label.value!==phases[phase])label.value=phases[phase];
    };
  }
  let drawIntegration;
  const motionModes=['Gripping motion','Cutting motion'];
  function mechanismInfo(){
    return '<div class="hy-mechanism"><div class="ho-controls" role="group" aria-label="Actuation mode">'+buttons(motionModes,'mode',states[1].mode)+'</div><svg viewBox="0 0 240 90" role="img" aria-label="Conceptual kinematics of the selected mechanism"></svg><small>Conceptual kinematics</small><p class="hy-motion-note"></p></div>';
  }
  let drawMechanism,strokeTime=0;
  const strokeDuration=4800;
  function selectMode(index){
    states[1].mode=index;
    strokeTime=0;
    const region=panel.querySelector('.hy-mechanism'),svg=region.querySelector('svg');
    region.querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    const pin=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.5"/>';
    const jaw='<path d="M-4 0h8l1 24q0 13 18 22Q-2 44-3 28z"/>';
    const wood='<circle class="hy-wood" cx="120" cy="58" r="17"/><circle fill="none" cx="120" cy="58" r="11"/>';
    const actuator='<line class="hy-rod"/><line class="hy-cylinder"/>';
    if(index===0){
      svg.innerHTML='<path d="M53 12h134v7H53z M86 16h7v12h-7z M147 16h7v12h-7z M69 18h5v61h81v4H69z M111 79v-6l9 2 9-2v6z"/>'+wood+
        [false,true].map(mirror=>'<g transform="'+(mirror?'translate(240 0) scale(-1 1)':'translate(0 0)')+'"><g class="hy-jaw">'+jaw+'</g>'+actuator+pin(90,25)+pin(54,16)+'</g>').join('');
    }else{
      svg.innerHTML='<path d="M51 78h94l12-9v9l-12 6H51z M51 78V29h7v49z M65 79v-6a6 6 0 0 1 12 0v6z M111 78v-5l9 2 9-2v5z"/>'+wood+
        '<g class="hy-knife"><path d="M0 -4l48 -2 18 3-20 7L0 5z"/></g>'+actuator+pin(71,73)+pin(54,30);
    }
    const rods=svg.querySelectorAll('.hy-rod'),barrels=svg.querySelectorAll('.hy-cylinder'),links=svg.querySelectorAll('.hy-jaw,.hy-knife');
    const origin=index===0?[90,25]:[71,73],anchor=index===0?[54,16]:[54,30];
    function line(el,end){['x1','y1','x2','y2'].forEach((k,i)=>el.setAttribute(k,[...anchor,...end][i]))}
    drawMechanism=u=>{
      const angle=index===0?25-31*ease(u):-48+44*ease(u);
      const end=pivot(...origin,index===0?1:24,index===0?18:0,angle*Math.PI/180);
      const length=Math.hypot(end[0]-anchor[0],end[1]-anchor[1]);
      links.forEach((link,i)=>{
        link.setAttribute('transform','translate('+origin.join(' ')+') rotate('+angle+')');
        line(rods[i],end);
        line(barrels[i],anchor.map((a,k)=>a+(end[k]-a)*21/length));
      });
    };
    drawMechanism(0);
    region.querySelector('.hy-motion-note').textContent=index===0?'Jaws close around the supported timber.':'The blade sweeps across the cutting support.';
    if(!reduced.matches)svg.animate([{opacity:.55},{opacity:1}],{duration:250,easing:'ease-out'});
  }
  function selectView(index){
    if(states[current].view!==index || current===1){
      states[current].view=index;
      panel.querySelectorAll('[data-view]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
      renderEvidence();
    }
    resetRotation?.();
  }
  function render(){
    stopRotation?.();stopRotation=null;drawMechanism=null;drawLoad=null;drawIntegration=null;if(current===0)partIndex=0;
    const s=stages[current];root.dataset.hydraulicStage=current;
    root.querySelectorAll('[role=tab]').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===current));b.tabIndex=i===current?0:-1});
    panel.setAttribute('aria-labelledby','hy-tab-'+current);
    panel.innerHTML=`<div class="hy-layout"><div class="hy-media">${s.views.length>1?'<div class="hy-views" role="group" aria-label="Evidence views">'+buttons(s.views.map(v=>v.label),'view',states[current].view)+'</div>':''}<div class="hy-evidence"></div></div>
      <div class="hy-copy"><small>Engineering overview</small><h3>${s.heading}</h3><p>${s.intro}</p>
      ${current===0?overviewInfo(s):(s.details||[]).map(([name,body])=>'<div><h4>'+name+'</h4><p>'+body+'</p></div>').join('')}${s.views.length>1?'<div class="hy-choice"></div>':''}${current===1?mechanismInfo():''}${current===2?'<figure class="hy-application"><figcaption>Material performance · Engineering application</figcaption><svg viewBox="0 0 315 88" role="img"></svg></figure>':''}${current===3?'<figure class="hy-integration"><figcaption>Blade Integration — Assembly Concept</figcaption><div><svg viewBox="100 30 1480 925" role="img" aria-label="Exploded CAD illustration of the blade locating in the lower cutting assembly"></svg><output aria-live="off">Blade component</output></div><small>Conceptual blade integration</small></figure>':''}</div></div>
      <div class="hy-motion-head"><small>Conceptual motion studies</small><button data-play>Pause</button><button data-replay>Replay</button></div><div class="hy-strip"></div>`;
    renderEvidence();
    if(current===3)drawIntegration=mountIntegration();
    mountMotion();
    if(current===0)placeOverviewParts();
    if(current===0)mountRotation(panel.querySelector('.ho-parts'),3000,()=>updateOverview('part',(partIndex+1)%overviewParts.length));
    if(current===1)selectMode(0);
    if(s.views.length>1)s.views.forEach(view=>{new Image().src=view.file});
    if(s.views.length>1)mountRotation(panel.querySelector(current===1?'.hy-layout':'.hy-media'),current===1?3000:4000,()=>selectView((states[current].view+1)%s.views.length));
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-tab')){current=+b.dataset.tab;render()}
    if(b.hasAttribute('data-part')){updateOverview('part',+b.dataset.part);resetRotation?.()}
    if(b.hasAttribute('data-observation'))updateOverview('observation',+b.dataset.observation);
    if(b.hasAttribute('data-view'))selectView(+b.dataset.view);
    if(b.hasAttribute('data-mode')){selectMode(+b.dataset.mode);if(!reduced.matches)paused=false;sync()}
    if(b.hasAttribute('data-play')){paused=!paused;sync()}
    if(b.hasAttribute('data-replay')){elapsed=0;paused=false;if(current===1)selectMode(0);sync()}
  });
  root.addEventListener('keydown',e=>{if(!e.target.matches('[role=tab]'))return;const i={Home:0,End:stages.length-1,ArrowLeft:(current+stages.length-1)%stages.length,ArrowRight:(current+1)%stages.length}[e.key];if(i===undefined)return;e.preventDefault();current=i;render();root.querySelector('[aria-selected=true]').focus()});
  // Schematic coordinates describe the drawing only. Pin-to-pin cylinders follow the moving linkage.
  const tau=2*Math.PI, silver='#b4c4d3', edge='#e7edf1', steel='#425568', dark='#192837', muted='#75899b';
  function drafting(ctx){
    function line(points,color=silver,width=1.6,fill){
      ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    function ring(x,y,r,fill=dark,color=edge){ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.4;ctx.stroke()}
    function text(x,y,s,color=edge,size=12){ctx.fillStyle=color;ctx.font=size+'px Consolas, monospace';ctx.fillText(s,x,y)}
    function local(x,y,angle,fn){ctx.save();ctx.translate(x,y);ctx.rotate(angle);fn();ctx.restore()}
    function ram(a,b){
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      local(...a,Math.atan2(dy,dx),()=>{line([[0,0],[length,0]],edge,3.5);line([[3,-4],[length*.55,-4],[length*.55,4],[3,4]],silver,1,steel);ring(0,0,2.6);ring(length,0,2.6)});
    }
    function arrow(x,y,X,Y){const a=Math.atan2(Y-y,X-x);line([[x,y],[X,Y]],edge);local(X,Y,a,()=>line([[-5,-3],[0,0],[-5,3]],edge))}
    return {line,ring,text,local,ram,arrow};
  }
  const pivot=(x,y,dx,dy,a)=>[x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a)];
  const wave=u=>(1-Math.cos(tau*u))/2;
  const ease=x=>{const n=Math.max(0,Math.min(1,x));return n*n*(3-2*n)};
  function frame(d,luminous=false){
    const c=luminous?edge:muted;
    d.line([[9,72],[6,12],[13,10],[18,67]],c,1.5,steel);
    d.line([[40,67],[38,6],[46,4],[48,64]],c,1.5,steel);
    d.line([[6,12],[38,6],[46,4],[15,16]],c,1.3,dark);
    d.line([[12,39],[40,32],[45,35],[14,44]],c,1.3,steel);
    d.line([[8,66],[-4,69],[-4,75],[12,73]],c,1.2,steel);
  }
  function base(d,bright=false){d.line([[4,72],[38,61],[77,62],[96,68],[100,75],[87,83],[55,87],[67,80],[84,74],[76,70],[43,70],[16,81]],bright?edge:muted,1.6,steel)}
  function jaw(d,x,y,a,flip=1,bright=false){
    d.local(x,y,a,()=>{d.line([[0,-3],[20,-3*flip],[33,2*flip],[38,9*flip],[38,17*flip],[33,23*flip],[34,12*flip],[26,6*flip],[13,4*flip],[0,4]],bright?edge:silver,1.5,steel);d.ring(0,0,2.6)});
  }
  function blade(d,a){d.local(26,71,a,()=>{d.line([[0,-3],[44,-5],[63,-1],[44,5],[0,6]],edge,1.4,'#738697');d.ring(0,0,3)})}
  function timber(d,x,y){d.ring(x,y,11,'#283745',silver);d.ring(x,y,7,'#283745',muted);d.ring(x,y,3,'#283745',muted)}
  function assembly(d,{grip=.55,cut=0,explode=0,highlight=-1}={}){
    frame(d,highlight===0);d.local(0,6*explode,0,()=>base(d,highlight===1));
    d.local(0,-9*explode,0,()=>{jaw(d,12,13,-.37+.45*grip,1,highlight===2);jaw(d,42,7,.29-.44*grip,-1,highlight===2)});
    d.local(7*explode,3*explode,0,()=>blade(d,-.25+.32*cut));
    const end=pivot(26,71,27,4,-.25+.32*cut);d.ram([9,55],end);
    if(highlight===3)d.ring(10,55,5,'#637a8b');
  }
  function blank(d,x,y){
    d.local(x,y,0,()=>{d.line([[0,-10],[85,-10],[111,-3],[86,7],[0,10]],silver,1.5,steel);d.ring(10,0,3)});
  }
  const scenes=[null,[
      ['Assembly relationships',(d,u)=>{const k=wave(u);d.local(42,5,0,()=>assembly(d,{explode:k*1.5}));d.line([[140,23],[157,15],[175,15]],muted);d.text(180,19,'Jaw pair');d.line([[130,80],[151,71],[175,71]],muted);d.text(180,75,'Blade / base')}],
      ['Pivot & linkage',(d,u)=>{const a=-.55+.9*wave(u);d.local(83,41,a,()=>{d.line([[0,-5],[42,-7],[68,0],[79,14],[76,27],[64,37],[68,17],[54,7],[28,5],[0,6]],edge,1.8,steel)});d.ram([45,84],pivot(83,41,27,1,a));d.ring(83,41,5);d.text(174,36,'Pinned jaw');d.text(174,58,'Cylinder linkage')}],
      ['Cutting force path',(d,u)=>{d.local(22,2,0,()=>{base(d);blade(d,-.15);d.ram([3,38],[51,68]);const pts=[[3,38],[51,68],[85,62]];d.line(pts,muted);const k=u*2,i=Math.min(1,Math.floor(k)),a=pts[i],b=pts[i+1];d.arrow(...a,a[0]+(b[0]-a[0])*(k-i),a[1]+(b[1]-a[1])*(k-i))});d.text(161,31,'Actuator → pin');d.text(161,54,'Blade → timber')}]
    ],[
      ['Blade loading',(d,u)=>{d.local(32,1,0,()=>{base(d);timber(d,79,64);blade(d,-.42+.33*wave(u));d.ram([8,38],pivot(26,71,26,2,-.42+.33*wave(u)))});d.text(172,52,'Cutting load')}],
      ['Structural load transfer',(d,u)=>{d.local(52,0,0,()=>{frame(d,true);base(d);d.arrow(75,18+15*wave(u),75,57);d.arrow(48,65,18,69)});d.text(171,52,'Load to frame')}],
      ['Material selection trade-off',(d,u)=>{const paths=[[[14,28],[68,28],[92,17],[149,17]],[[14,64],[68,64],[92,77],[149,77]]];paths.forEach((p,i)=>{d.line(p,muted);const reach=3*((u+i*.5)%1);const j=Math.floor(reach),a=p[j],b=p[j+1];d.line([...p.slice(0,j+1),[a[0]+(b[0]-a[0])*(reach-j),a[1]+(b[1]-a[1])*(reach-j)]],edge,3)});d.text(12,18,'Blade yield');d.text(12,55,'Frame fatigue');d.text(158,22,'AISI 9260');d.text(158,82,'S355')}]
    ],[
      ['Material preparation',(d,u)=>{const lift=12*wave(u);d.line([[35,39],[183,39],[183,72],[35,72]],muted,1.5,dark);blank(d,53,55-lift);d.text(190,61,'Steel stock')}],
      ['Blade processing',(d,u)=>{const feed=ease((u-.28)*2)*(1-ease((u-.85)*7));
        blank(d,17+106*feed,64);
        const laserX=36+72*ease(u/.28)*(1-ease((u-.7)/.3));
        d.local(laserX,12,0,()=>{d.line([[-6,0],[6,0],[3,15],[-3,15]],silver,1.5,steel);if(u<.28)d.line([[0,16],[0,42]],edge)});d.line([[137,72],[137,34],[238,34],[238,72]],silver,3);for(let i=0;i<3;i++){const x=161+20*i;d.line([[x,53],[x-2,47],[x+2,42]],u>.40 && u<.85?edge:muted)}d.text(19,92,'Laser cut');d.text(147,92,'Heat treatment')}],
      ['Finish & inspection',(d,u)=>{blank(d,40,56);const x=58+67*wave(u);d.line([[x,32],[x,77],[x+11,77],[x+11,66]],edge,2);d.line([[x,37],[x+11,37],[x+11,45]],edge,2);d.text(178,56,'Inspect blade')}]

    ]
  ];
  function overviewStudies(strip){
    const texts=items=>items.map((s,i)=>'<text x="174" y="'+(18+i*20)+'">'+s+'</text>').join('');
    const frame='<path d="M54 87V22l7-2v65zm32-8V15l7-2v64z M54 27l37-10v6L58 34zm4 36 32-8v5l-32 9z"/>';
    const shoe='<path d="M48 85l39-13 38 2 15 8-13 8-36 4 18-9 13-4-30-2-35 13z"/>';
    const studies=[
      ['Component integration','<g transform="translate(32 1) scale(.095)"><path d="M149 783Q150 747 291 709L410 690 425 713Q406 760 237 790L218 822 155 809Z M522 730L780 727 986 761 997 784 971 805 727 785 521 789Z"/>'+overviewParts.map((p,i)=>'<path class="ho-part-'+i+'" d="'+p[2]+'"/>').join('')+'</g>'+texts(['Structural frame','Cutting assembly','Gripping jaws','Hydraulic cylinders'])],
      ['Grip and cut sequence','<g transform="translate(9 0)"><path d="M31 20h84v10H31z M33 23v55h10V28z M33 76h79l16-9v12l-15 8H33z"/><circle class="ho-wood" cx="76" cy="53" r="13"/><circle cx="76" cy="53" r="8" fill="none"/><g class="ho-left"><path d="M49 25q-4 25 6 38 7 8 18 9-14-10-16-21l1-26z"/></g><g class="ho-right"><path d="M103 25q4 25-6 38-7 8-18 9 14-10 16-21l-1-26z"/></g><g class="ho-blade"><path d="M36 79l49-27 18-2-18 13-46 22z"/></g><path class="ho-rod"/><path class="ho-barrel"/><circle cx="54" cy="25" r="3"/><circle cx="99" cy="25" r="3"/><circle cx="39" cy="80" r="3"/><circle cx="29" cy="54" r="3"/></g>'+texts(['Open','Grip','Cut','Hold'])],
      ['Loader mounting','<path d="M8 68l37-32 21 4v7L47 44 16 75z M57 39h9v38h-9z"/><circle cx="61" cy="44" r="3"/><circle cx="61" cy="73" r="3"/><g class="ho-coupler">'+frame+shoe+'<path d="M54 37H42v11h5v-5h7z M54 67H42v11h5v-5h7z"/></g><text x="172" y="41">Align brackets</text><text x="172" y="63">Seat attachment</text>']
    ];
    strip.innerHTML=studies.map(([title,svg])=>'<figure><figcaption>'+title+'</figcaption><svg class="ho-study" viewBox="0 0 303 100" role="img" aria-label="'+title+' conceptual view">'+svg+'</svg></figure>').join('');
    const [integration,sequence,mount]=strip.querySelectorAll('svg');
    const parts=[2,0,1,3].map(i=>integration.querySelector('.ho-part-'+i));
    const info=integration.querySelectorAll('text'),steps=sequence.querySelectorAll('text'),left=sequence.querySelector('.ho-left'),right=sequence.querySelector('.ho-right'),knife=sequence.querySelector('.ho-blade'),rod=sequence.querySelector('.ho-rod'),barrel=sequence.querySelector('.ho-barrel'),coupler=mount.querySelector('.ho-coupler');
    return u=>{
      const index=Math.floor(4*u);
      parts.forEach((part,i)=>{part.classList.toggle('lit',i===index);info[i].classList.toggle('lit',i===index);steps[i].classList.toggle('lit',i===index)});
      const grip=ease((u-.22)*5)*(1-ease((u-.92)*12.5)),cut=ease((u-.50)*4.5)*(1-ease((u-.83)*11));
      left.setAttribute('transform','rotate('+(21-24*grip)+' 54 25)');
      right.setAttribute('transform','rotate('+(-21+24*grip)+' 99 25)');
      const angle=24-29*cut;
      knife.setAttribute('transform','rotate('+angle+' 39 80)');
      const pin=pivot(39,80,23,-12,angle*Math.PI/180);
      rod.setAttribute('d','M29 54L'+pin.join(' '));
      const length=Math.hypot(pin[0]-29,pin[1]-54);
      barrel.setAttribute('d','M29 54l'+(pin[0]-29)*14/length+' '+(pin[1]-54)*14/length);
      const dock=ease(u*2)*(1-ease((u-.76)/.24));
      coupler.setAttribute('transform','translate('+(52-33*dock)+' '+(-5+6*dock)+')');
    };
  }
  let drawOverview;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let paused=reduced.matches,visible=false,elapsed=0,last=0,raf=0,drawings=[];
  function paint(){drawIntegration?.(reduced.matches && paused ? .86 : elapsed/6000);drawMechanism?.(strokeTime/strokeDuration);drawLoad?.(elapsed/6000);if(current===0 && drawOverview){drawOverview(elapsed/6000);return}
    for(const {canvas,draw} of drawings){
      const {width,height}=canvas.getBoundingClientRect(),dpr=devicePixelRatio||1;
      const w=Math.round(width*dpr),h=Math.round(height*dpr);if(!w||!h)continue;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      const ctx=canvas.getContext('2d'),k=Math.min(w/300,h/100);
      ctx.resetTransform();ctx.clearRect(0,0,w,h);ctx.setTransform(k,0,0,k,(w-300*k)/2,(h-100*k)/2);
      ctx.lineJoin='round';ctx.lineCap='round';draw(drafting(ctx),elapsed/6000);
    }
  }
  function tick(now){
    const delta=last?Math.min(now-last,100):0;
    last=now;
    elapsed=(elapsed+delta)%6000;
    if(drawMechanism){
      // Render the end stop for one frame before mounting the next mechanism.
      if(strokeTime===strokeDuration)selectMode(1-states[1].mode);
      else strokeTime=Math.min(strokeDuration,strokeTime+delta);
    }
    paint();
    raf=requestAnimationFrame(tick);
  }
  function sync(){cancelAnimationFrame(raf);last=0;panel.querySelector('[data-play]').textContent=paused?'Play':'Pause';paint();if(visible&&!document.hidden&&!paused)raf=requestAnimationFrame(tick)}
  const observer=new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()});
  function mountMotion(){elapsed=reduced.matches?2000:0;const strip=panel.querySelector('.hy-strip');if(current===0){drawings=[];drawOverview=overviewStudies(strip)}else drawings=scenes[current].map(([title,draw])=>{const card=document.createElement('figure');card.innerHTML='<figcaption>'+title+'</figcaption><canvas role="img" aria-label="'+title+' schematic"></canvas>';strip.append(card);return {canvas:card.lastElementChild,draw}});observer.disconnect();observer.observe(current===0?strip:panel);sync()}
  document.addEventListener('visibilitychange',()=>{sync()});reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
  new ResizeObserver(paint).observe(root);render();
})();
