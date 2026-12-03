(() => {
  const root=document.querySelector('#computed-torque');
  if (!root) return;
  const stages=root.querySelector('[data-explorer]');
  const evidence=stages.querySelector('.evidence');
  const imagePlane=stages.querySelector('.image-plane');
  const mediaPanel=stages.querySelector('.explore-grid');
  const primaryCaption=stages.querySelector('.system-view figcaption');
  const configurations=[...imagePlane.querySelectorAll('.inspect-main')];
  const diagram=document.createElement('figure');
  diagram.className='ctc-document';
  diagram.innerHTML=`<figcaption>CTC CONTROL ALGORITHM</figcaption>
    <div class="ctc-document-frame"><div class="ctc-document-scroll"></div></div>`;
  const secondary=diagram.querySelector('.ctc-document-scroll');
  const secondaryCaption=diagram.querySelector('figcaption');
  const configurationPair=document.createElement('div');
  configurationPair.className='ctc-secondary-configurations';
  const workflow=document.createElement('button');
  workflow.type='button';
  workflow.className='inspect-main ctc-workflow';
  workflow.innerHTML='<img alt="Computed Torque Control Workflow">';
  workflow.querySelector('img').src=evidence.querySelector('img').src;
  secondary.append(workflow);
  evidence.before(diagram);

  let workflowPrimary=false, swapTimer, mediaVisible=false, mediaHovered=false;
  let mediaAnimations=[];
  function presentWorkflow(primary, animate=true) {
    if(primary===workflowPrimary)return;
    workflowPrimary=primary;
    mediaAnimations.forEach(animation=>animation.cancel());
    if(primary){
      configurationPair.append(...configurations);
      secondary.replaceChildren(configurationPair);
      imagePlane.append(workflow);
    }else{
      imagePlane.append(...configurations);
      secondary.replaceChildren(workflow);
    }
    const model=stages.dataset.controlStage==='0';
    if(model)primaryCaption.textContent=primary?'CTC CONTROL ALGORITHM':'RVIZ / TWO-LINK ROBOT CONFIGURATIONS';
    secondaryCaption.textContent=primary?'RVIZ / TWO-LINK ROBOT CONFIGURATIONS':'CTC CONTROL ALGORITHM';
    if(animate && model && !reduced.matches){
      mediaAnimations=[imagePlane,secondary].map(slot=>
        slot.animate([{opacity:.25},{opacity:1}],{duration:570,easing:'ease-out'}));
    }
  }

  const mainImage=imagePlane.querySelector('.system-image');
  const evidenceImage=evidence.querySelector('img');
  const evidenceCaption=evidence.querySelector('span');
  const jointResponse=document.createElement('div');
  jointResponse.className='ctc-joint-response';
  jointResponse.hidden=true;
  jointResponse.innerHTML=`
    <svg viewBox="0 0 280 220" role="img" aria-label="Illustrative planar arm with a rotating base joint and elbow joint">
      <path class="ctc-concept-datum" d="M56 202H231M104 202V192H143V202"/>
      <path class="ctc-concept-links" data-links/>
      <circle class="ctc-concept-halo" data-base-halo cx="124" cy="188" r="13"/>
      <circle class="ctc-concept-halo" data-elbow-halo r="13"/>
      <circle class="ctc-concept-joint" cx="124" cy="188" r="6"/>
      <circle class="ctc-concept-joint" data-elbow r="6"/>
      <circle class="ctc-concept-tip" data-tip r="4"/>
      <text x="144" y="185">q₁</text>
      <text data-elbow-label>q₂</text>
    </svg>
    <span>Conceptual joint response</span>`;
  imagePlane.append(jointResponse);
  const links=jointResponse.querySelector('[data-links]');
  const elbow=jointResponse.querySelector('[data-elbow]');
  const baseHalo=jointResponse.querySelector('[data-base-halo]');
  const elbowHalo=jointResponse.querySelector('[data-elbow-halo]');
  const elbowLabel=jointResponse.querySelector('[data-elbow-label]');
  const tip=jointResponse.querySelector('[data-tip]');
  let conceptFrame=0, conceptTime=0, conceptPrevious=0;

  function drawConcept(time) {
    const phase=time/1100;
    const q1=1.5+.43*Math.sin(phase);
    const q2=.56+.47*Math.sin(phase+1.6);
    const [base,joint,end]=pose(124,188,77,64,q1,q2);
    links.setAttribute('d',`M${base[0]} ${base[1]}L${joint[0]} ${joint[1]}L${end[0]} ${end[1]}`);
    for(const [mark,[x,y]] of [[elbow,joint],[elbowHalo,joint],[tip,end]]){
      mark.setAttribute('cx',x);
      mark.setAttribute('cy',y);
    }
    elbowLabel.setAttribute('x',joint[0]+16);
    elbowLabel.setAttribute('y',joint[1]+4);
    baseHalo.style.opacity=.35+.55*(1+Math.cos(phase))/2;
    elbowHalo.style.opacity=.35+.55*(1-Math.cos(phase))/2;
  }

  function tickConcept(now) {
    if(conceptPrevious)conceptTime+=Math.min(now-conceptPrevious,100);
    conceptPrevious=now;
    drawConcept(conceptTime);
    conceptFrame=requestAnimationFrame(tickConcept);
  }

  function syncConcept() {
    cancelAnimationFrame(conceptFrame);
    conceptPrevious=0;
    jointResponse.hidden=stages.dataset.controlStage!=='3'||stages.hasAttribute('data-ctc-pair-swapped');
    if(jointResponse.hidden)return;
    drawConcept(conceptTime);
    if(mediaVisible&&!paused&&!document.hidden&&!reduced.matches)conceptFrame=requestAnimationFrame(tickConcept);
  }

  // Read the original composite down the left column, then down the right.
  const trackingCode=document.createElement('div');
  trackingCode.className='ctc-tracking-code';
  trackingCode.hidden=true;
  trackingCode.innerHTML=`
    <svg role="img" aria-label="Section of the original Python joint trajectory code">
      <defs><clipPath id="ctc-tracking-code-mask"><rect/></clipPath></defs>
      <image href="../ctc-python-ctc-script.png" width="982" height="886" clip-path="url(#ctc-tracking-code-mask)"/>
    </svg>
    <span class="ctc-code-progress"></span>`;
  imagePlane.append(trackingCode);
  const codeCrop=trackingCode.querySelector('svg');
  const codeProgress=trackingCode.querySelector('.ctc-code-progress');
  const codeMask=codeCrop.querySelector('rect');
  const codeSections=[[0,7,587,376],[0,414,587,454],[594,7,374,507],[594,520,374,358]];
  let codeSection=0, trackingRequest=0;
  function showCodeSection(){
    const bounds=codeSections[codeSection];
    codeCrop.setAttribute('viewBox',bounds.join(' '));
    ['x','y','width','height'].forEach((attribute,index)=>codeMask.setAttribute(attribute,bounds[index]));
    codeProgress.textContent=`${codeSection+1} / ${codeSections.length}`;
  }
  function syncTrackingCode(){
    trackingCode.hidden=stages.dataset.controlStage!=='2'||!originalPair;
  }
  async function resetTrackingCode(){
    const request=++trackingRequest;
    codeSection=0;
    showCodeSection();
    syncTrackingCode();
    if(stages.dataset.controlStage!=='2'||originalPair)return;
    try{
      await Promise.all([mainImage.decode(),evidenceImage.decode()]);
    }catch{
      return;
    }
    if(request!==trackingRequest)return;
    exchangePair();
    scheduleSwap();
  }

  let originalPair;

  function clearPair({restore=false}={}) {
    if(!originalPair)return;
    for(const {image,caption,src,alt,label} of originalPair){
      image.style.removeProperty('height');
      if(restore){
        image.src=src;
        image.alt=alt;
        caption.textContent=label;
      }
    }
    delete stages.dataset.ctcPairSwapped;
    originalPair=null;
    syncConcept();
  }

  function exchangePair() {
    if(originalPair){
      clearPair({restore:true});
    }else{
      const images=[mainImage,evidenceImage];
      if(images.some(image=>!image.naturalWidth))return;
      const captions=[primaryCaption,evidenceCaption];
      originalPair=images.map((image,index)=>({
        image,caption:captions[index],src:image.src,alt:image.alt,
        label:captions[index].textContent,height:image.getBoundingClientRect().height
      }));
      stages.dataset.ctcPairSwapped='';
      originalPair.forEach(({image,caption,height},index)=>{
        const incoming=originalPair[1-index];
        image.style.height=height+'px';
        image.src=incoming.src;
        image.alt=incoming.alt || incoming.label.replace(/ ↗$/,'');
        caption.textContent=incoming.label;
      });
    }
    mediaAnimations.forEach(animation=>animation.cancel());
    syncConcept();
    syncTrackingCode();
    if(reduced.matches)return;
    mediaAnimations=[trackingCode.hidden?mainImage:trackingCode,evidenceImage,...(jointResponse.hidden?[]:[jointResponse])].map(image=>
      image.animate([{opacity:.25},{opacity:1}],{duration:570,easing:'ease-out'}));
  }

  function scheduleSwap() {
    clearTimeout(swapTimer);
    if(paused||reduced.matches||!mediaVisible||
      mediaHovered||mediaPanel.contains(document.activeElement)||document.hidden||document.querySelector('dialog[open]'))return;
    const tracking=stages.dataset.controlStage==='2';
    swapTimer=setTimeout(()=>{
      if(tracking){
        if(!originalPair){
          codeSection=0;
          showCodeSection();
          exchangePair();
        }else if(codeSection<codeSections.length-1){
          codeSection++;
          showCodeSection();
          codeCrop.animate([{opacity:.3},{opacity:1}],{duration:570,easing:'ease-out'});
        }else exchangePair();
      }else if(stages.dataset.controlStage==='0')presentWorkflow(!workflowPrimary);
      else exchangePair();
      scheduleSwap();
    },tracking?(originalPair?4000:8500):(workflowPrimary||originalPair?8500:6500));
  }

  const strip=root.querySelector('.results');
  strip.className='ctc-strip';
  const bar=document.createElement('div');
  bar.className='ctc-playback';
  bar.innerHTML='<span>Illustrative motion studies</span><button data-ctc-toggle>Pause</button><button data-ctc-replay>Replay</button>';
  strip.before(bar);
  const tau=2*Math.PI;
  const point=(x,y,r,a)=>[x+r*Math.cos(a),y-r*Math.sin(a)];
  const pose=(x,y,l1,l2,q1,q2)=>{
    const elbow=point(x,y,l1,q1);
    return [[x,y],elbow,point(...elbow,l2,q1+q2)];
  };
  // Logical drawing coordinates are shared; link lengths here are schematic.
  const white='#edf2f6',silver='#a5b3c3',guide='#5b6a7d';
  function pen(ctx){
    function line(pts,color=white,width=2,dash=[]){
      ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
      pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
    }
    function dot([x,y],r=3,color=white){ctx.beginPath();ctx.fillStyle=color;ctx.arc(x,y,r,0,tau);ctx.fill()}
    function text(x,y,s){ctx.font='13px Consolas, monospace';ctx.fillStyle=white;ctx.fillText(s,x,y)}
    function arm(points,color=white){line(points,color,3);points.forEach(p=>dot(p,3.7,color))}
    function arc(x,y,r,a,b,color=guide){line(Array.from({length:30},(_,i)=>point(x,y,r,a+(b-a)*i/29)),color)}
    return {line,dot,text,arm,arc};
  }
  const curve=(fn)=>Array.from({length:101},(_,i)=>[18+244*i/100,fn(i/100)]);
  const scenes=[
    [
      ['Joint configuration','Two degrees of freedom',(d,t)=>{const q1=.9+.32*Math.sin(t),q2=.65+.55*Math.cos(t),p=pose(77,79,44,39,q1,q2);d.line([[40,79],[150,79]],guide);d.arm(p);d.arc(77,79,17,0,q1);d.arc(...p[1],15,q1,q1+q2);d.text(173,34,'q₁  base');d.text(173,60,'q₂  elbow')}],
      ['Forward kinematics','Joint space to Cartesian space',(d,t)=>{const p=pose(68,78,50,48,.8+.3*Math.cos(t),.18+.65*Math.sin(t)),[x,y]=p[2];d.line([[68,9],[68,78],[213,78]],guide);d.line([[68,y],[x,y],[x,78]],silver,1,[3,3]);d.arm(p);d.text(x+9,y+9,'(x, y)')}],
      ['Workspace','Reachable end-effector positions',(d,t)=>{const p=pose(93,44,26,13,t,1.45*Math.sin(t));d.arc(93,44,39,0,tau);d.arc(93,44,13,0,tau);d.arm(p);d.dot(p[2],4);d.text(151,40,'Reach limits');d.text(151,60,'|L₁−L₂| … L₁+L₂')}]
    ],[
      ['Dynamic compensation','Model-based control',(d,t)=>{['M(q)v','C(q,q̇)q̇','G(q)'].forEach((s,i)=>{const y=17+i*26;d.text(12,y+4,s);d.line([[87,y],[158,42]],guide);const u=(t/tau+i/3)%1;d.dot([87+71*u,y+(42-y)*u])});d.text(165,47,'Σ → τ')}],
      ['Error feedback','Position and velocity correction',(d,t)=>{['e = qd − q','ė = q̇d − q̇'].forEach((s,i)=>{const y=24+40*i,phase=t+i*Math.PI/2,x=170+42*Math.sin(phase),z=170+38*Math.sin(phase-.55);d.text(5,y+4,s);d.line([[114,y],[230,y]],guide);d.line([[z,y+5],[x,y-5]],white,2);d.dot([x,y-5]);d.dot([z,y+5],3,silver)})}],
      ['Torque command','Joint actuation',(d,t)=>{const p=pose(81,64,62,35,.3+.16*Math.sin(t),.85+.2*Math.cos(t));d.arm(p);p.slice(0,2).forEach(([x,y],i)=>{const a=.5+.65*Math.sin(t+i);d.arc(x,y,19,a,a+3,silver);const tip=point(x,y,19,a+3);d.line([point(...tip,7,a+4),tip,point(...tip,6,a+5.4)],white)});d.text(184,37,'τ₁ / τ₂');d.text(184,58,'Joint effort')}]
    ],[
      ['Joint 1','Position tracking',(d,t)=>{const ref=u=>43-20*Math.sin(tau*u),actual=u=>45-18*Math.sin(tau*u-.23);d.line(curve(ref));d.line(curve(actual),silver,1.5,[4,3]);const u=t/tau;d.dot([18+244*u,ref(u)]);d.dot([18+244*u,actual(u)],3,silver);d.text(18,82,'Desired ─   Actual ···')}],
      ['Joint 2','Angular tracking',(d,t)=>{const a=1.55+.83*Math.sin(t),b=1.55+.76*Math.sin(t-.3);d.arc(95,73,54,.36,2.8);d.line([[95,73],point(95,73,52,a)]);d.line([[95,73],point(95,73,43,b)],silver,3);d.arc(95,73,24,a,b,white);d.text(166,36,'Desired angle');d.text(166,60,'Actual angle')}],
      ['Motion response','Position and velocity relationship',(d,t)=>{d.arm([[47,68],point(47,68,41,1.55+.7*Math.sin(t))]);[Math.sin(t),Math.cos(t)].forEach((v,i)=>{const y=26+33*i;d.text(97,y+4,i?'q̇':'q');d.line([[127,y],[244,y]],guide);d.line([[185,y-6],[185,y+6]],silver,1);d.line([[185,y],[185+55*v,y]],white,4)})}]
    ],[
      ['Tracking error','Desired vs. measured',(d,t)=>{const ref=148+48*Math.sin(t),act=148+43*Math.sin(t-.6);d.text(8,25,'Desired');d.text(8,67,'Measured');d.line([[85,22],[242,22]],guide);d.line([[85,64],[242,64]],guide);d.dot([ref,22]);d.dot([act,64],4,silver);d.line([[ref,27],[ref,43],[act,43],[act,59]],silver);d.text(248,47,'e')}],
      ['Control response','Error behavior',(d,t)=>{const f=u=>48-34*Math.exp(-4*u)*Math.cos(8*u);d.line([[18,48],[264,48]],guide,1,[4,4]);const u=t/tau;d.line(curve(f).slice(0,Math.max(2,Math.ceil(101*u))));d.dot([18+244*u,f(u)]);d.text(155,76,'Reference error: 0')}],
      ['Joint coordination','Coupled robot motion',(d,t)=>{const at=k=>pose(92,78,42,40,.88+.43*Math.sin(k),.79+.6*Math.cos(k));d.line(Array.from({length:81},(_,i)=>at(i*tau/80)[2]),guide,1,[2,3]);d.arm(at(t));d.text(173,38,'q₁ + q₂ motion');d.text(173,58,'Tool path')}]
    ]
  ];
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let paused=reduced.matches,visible=false,time=0,previous=0,frame=0,drawings=[];
  function draw(){for(const {canvas,paint} of drawings){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)continue;
    const ratio=devicePixelRatio||1,w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const ctx=canvas.getContext('2d'),scale=Math.min(w/280,h/90);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.setTransform(scale,0,0,scale,(w-280*scale)/2,(h-90*scale)/2);paint(pen(ctx),time);
  }}
  function tick(now){if(previous)time=(time+Math.min(now-previous,100)*tau/6000)%tau;previous=now;draw();frame=requestAnimationFrame(tick)}
  function sync(){syncConcept();scheduleSwap();cancelAnimationFrame(frame);previous=0;draw();bar.querySelector('[data-ctc-toggle]').textContent=paused?'Play':'Pause';if(visible&&!paused&&!document.hidden)frame=requestAnimationFrame(tick)}
  function render(){clearPair();resetTrackingCode();presentWorkflow(false,false);time=reduced.matches?1.4:0;strip.replaceChildren();drawings=scenes[Number(stages.dataset.controlStage||0)].map(([name,caption,paint])=>{
    const card=document.createElement('figure');card.innerHTML='<figcaption class="ctc-module-name">'+name+'</figcaption><canvas role="img" aria-label="'+name+' illustration"></canvas><small>'+caption+'</small>';strip.append(card);return {canvas:card.querySelector('canvas'),paint}
  });sync()}
  bar.querySelector('[data-ctc-toggle]').onclick=()=>{paused=!paused;sync()};
  bar.querySelector('[data-ctc-replay]').onclick=()=>{
    if(stages.dataset.controlStage!=='2')clearPair({restore:true});
    resetTrackingCode();
    presentWorkflow(false,false);conceptTime=0;time=0;paused=false;sync()};
  new MutationObserver(render).observe(stages,{attributes:true,attributeFilter:['data-control-stage']});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(strip);
  new ResizeObserver(draw).observe(strip);
  reduced.addEventListener('change',()=>{
    paused=reduced.matches;
    if(reduced.matches){
      if(stages.dataset.controlStage!=='2')clearPair({restore:true});
      resetTrackingCode();
      presentWorkflow(false,false);
    }
    sync();
  });
  new IntersectionObserver(([entry])=>{
    mediaVisible=entry.isIntersecting;
    syncConcept();
    scheduleSwap();
  },{threshold:.2}).observe(mediaPanel);
  mediaPanel.addEventListener('pointerenter',event=>{
    if(event.pointerType==='touch')return;
    mediaHovered=true;
    scheduleSwap();
  });
  mediaPanel.addEventListener('pointerleave',()=>{mediaHovered=false;scheduleSwap()});
  mediaPanel.addEventListener('focusin',scheduleSwap);
  mediaPanel.addEventListener('focusout',()=>queueMicrotask(scheduleSwap));
  new MutationObserver(scheduleSwap).observe(document.querySelector('.inspection-viewer'),{
    attributes:true,attributeFilter:['open']
  });
  window.addEventListener('resize',()=>{
    if(!originalPair)return;
    clearPair({restore:true});
    resetTrackingCode();
    scheduleSwap();
  });
  document.addEventListener('visibilitychange',sync);
  render();
})();
