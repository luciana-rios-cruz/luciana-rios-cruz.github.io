(() => {
  const root = document.querySelector('[data-tractor-preview]');
  if (!root) return;
  const labels = ['System Overview','Speed control','Autonomous navigation','Obstacle detection','Testing & results'];
  const titles = ['What does it take to drive a square?','How did the tractor regulate its speed?','How did the tractor attempt to follow its route?','How did the tractor respond to obstacles?','What worked, and what still needed improvement?'];
  const descriptions = [
    'A scale tractor prototype developed in academic collaboration with John Deere.',
    'The blue SP_Vel trace is the commanded speed. The orange speed_ms trace is the encoder measurement. Every 50 ms, TIM2 updates the PID command to regulate motor speed through PWM.',
    'The target was a square with 5 m sides. Integrated MPU6050 yaw guided proportional steering corrections during straight travel. The prototype produced an irregular square and did not consistently complete all four sides.',
    'The HC-SR04 measures distance using ultrasonic pulses and returning echoes. When an obstacle is detected within the configured threshold, the controller commands the propulsion system to stop.',
    'Speed and displacement were logged in STM32CubeMonitor. The team also tested stopping, wireless commands and heading correction on the physical vehicle.'
  ];
  const captions={0:'Physical prototype',1:'Assembled prototype / side and top views',2:'Two-level chassis / original CAD',3:'Electronics / original wiring schematic',4:'Recorded velocity / STM32CubeMonitor',5:'Recorded displacement / STM32CubeMonitor',6:'STM32 / peripheral configuration',7:'MPU6050 / heading sensor',8:'HC-SR04 / range sensor',9:'Embedded control / software flow'};
  const src=id=>{
    if(id===8&&stage===3)return '../media/scale-tractor-ultrasonic-principle.png';
    return id===9&&stage===2?'../media/scale-tractor-navigation-architecture.png':id===9?'../media/scale-tractor-architecture.png':id?'../media/scale-tractor-'+id+'.png':'../project-scale-tractor.png';
  };
  const photo=(id,extra='',preview=src(id),className='tr-photo')=>`<figure class="${className}"><div class="tr-image"><button data-full="${id}" data-inspection-original="${src(id)}" aria-label="Enlarge ${captions[id]}"><img src="${preview}" alt="${captions[id]}"></button>${extra}</div><figcaption>${captions[id]} ↗</figcaption></figure>`;
  const txt=(x,y,t)=>`<text x="${x}" y="${y}">${t}</text>`;
  const vehicle='<g class="tr-vehicle"><rect x="-21" y="-12" width="42" height="24" rx="4"/><path d="M-16 -15h9m14 0h9m-32 30h9m14 0h9M4 -8l11 8-11 8"/></g>';
  const scene=(body,label,viewBox="0 0 600 265")=>`<svg class="tr-scene" viewBox="${viewBox}" role="img" aria-label="${label}">${body}</svg>`;
  // Connect at the block boundaries. The arrow tip is the marker's reference point.
  const speed=()=>scene(`
    <defs><marker id="tr-speed-arrow" viewBox="0 0 10 10" refX="8" refY="5"
      markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto">
      <path class="tr-wire" d="M1 1L8 5L1 9"/>
    </marker></defs>
    ${[[100,'Reference'],[305,'PID'],[465,'DC motor']].map(([x,t])=>`<rect x="${x-56}" y="69" width="112" height="44" rx="3"/>${txt(x,97,t)}`).join('')}
    <g marker-end="url(#tr-speed-arrow)">
      <path class="tr-wire" data-speed-wire d="M156 91H249"/>
      <path class="tr-wire" data-speed-wire d="M361 91H409"/>
      <path class="tr-wire" data-speed-wire d="M465 113V182H305V113"/>
    </g>
    ${txt(203,61,'speed error')}${txt(385,61,'PWM')}${txt(385,208,'Encoder → measured speed')}
    <circle data-signal r="4"/>`,'Reference speed, PID motor control and encoder feedback');
  let speedWires=[];
  // Horizontal positions in the 1290 × 661 plot, read from the blue reference trace.
  const speedPhases=[
    {name:'Acceleration',label:'Ramp-up',start:128,end:425,y0:323,y1:261,note:'The reference rises steadily. The tractor starts moving and gains speed.'},
    {name:'Constant Speed',label:'Hold',start:425,end:865,y0:261,y1:261,note:'The speed target holds steady. The controller makes small corrections as measured speed tracks it.'},
    {name:'Deceleration',label:'Ramp-down',start:865,end:1170,y0:261,y1:323,note:'The reference ramps down to zero. The measured speed follows as the tractor slows to a stop.'}
  ];
  const sweepDuration=14000;
  const profileCycle=sweepDuration+1400;
  const sweepSpan=speedPhases[2].end-speedPhases[0].start;
  let profileOffset=0, shownPhase=-1;
  function speedProfile(){
    const overlay=`<svg class="tr-profile-overlay" viewBox="0 0 1290 661" aria-hidden="true">
      ${speedPhases.map(p=>`<g class="tr-profile-segment">
        <path d="M${p.start} ${p.y0} L${p.end} ${p.y1} V326 H${p.start} Z" fill="#446489" opacity=".18"/>
        <path d="M${p.start} ${p.y0+13} L${p.end} ${p.y1+13}" stroke="#314d6b" stroke-width="4"/>
        <text x="${(p.start+p.end)/2}" y="${Math.min(p.y0,p.y1)-35}">${p.label}</text>
      </g>`).join('')}
      <g data-time-cursor><path d="M0 10v36" stroke="#314d6b" stroke-width="2"/>
        <circle r="8" fill="none" stroke="#142746" stroke-width="3"/></g></svg>`;
    return photo(4,overlay,'../media/scale-tractor-velocity-plot.png')+`<div class="tr-profile-guide">
      <div class="tr-profile-controls" role="group" aria-label="Illustrative motion phase"><div class="tr-motion-lane"><small>Illustrative motion</small>
        <svg viewBox="0 0 160 30" aria-hidden="true"><path d="M2 25h156" stroke="#647184"/>
          <g data-profile-tractor fill="#c1cad6"><path d="M-11 18v-9h9l3 6h8v5h-21z"/><path d="M-8 11h4l2 5h-6z" fill="#142746"/>
          <circle cx="-7" cy="20" r="4"/><circle cx="7" cy="21" r="3"/></g></svg></div>
      ${speedPhases.map((p,i)=>`<button type="button" data-speed-phase="${i}" aria-pressed="false">${p.name}</button>`).join('')}</div>
      <p data-phase-note></p></div>`;
  }
  function paintProfile(){
    const elapsed=(base+profileOffset+profileCycle)%profileCycle;
    const dx=Math.min(1,elapsed/sweepDuration)*sweepSpan;
    const x=speedPhases[0].start+dx;
    const i=x<speedPhases[0].end?0:x<speedPhases[1].end?1:2;
    const p=speedPhases[i];
    if(i!==shownPhase){
      shownPhase=i;
      root.querySelectorAll('.tr-profile-segment').forEach((el,index)=>el.classList.toggle('active',index===i));
      q('[data-phase-note]').textContent=p.note;
      root.querySelectorAll('[data-speed-phase]').forEach((b,index)=>b.setAttribute('aria-pressed',String(index===i)));
    }
    // Integrate the piecewise-linear command for illustrative travel, in screen units.
    const rise=425-128,hold=865-425,fall=1170-865;
    const u=x-p.start;
    const travel=i===0?u*u/(2*rise):i===1?rise/2+u:rise/2+hold+u-u*u/(2*fall);
    const fraction=u/(p.end-p.start);
    q('[data-time-cursor]').setAttribute('transform',`translate(${x} ${p.y0+(p.y1-p.y0)*fraction})`);
    q('[data-profile-tractor]').setAttribute('transform',`translate(${14+132*travel/(rise/2+hold+fall/2)} 0)`);
    q('[data-speed-phase][aria-pressed="true"]').style.setProperty('--phase-progress',fraction);
    const opacity=paused?1:Math.min(1,(elapsed+16)/220,(profileCycle-elapsed)/450);
    q('[data-time-cursor]').style.opacity=opacity;
    q('[data-profile-tractor]').style.opacity=opacity;
  }
  const route=()=>scene(`<path class="tr-wire" stroke-dasharray="5 5" d="M215 53h160v160H215z"/>${txt(295,35,'5 m')}<g data-vehicle>${vehicle}</g><g transform="translate(436 125)"><circle r="24" class="tr-compass"/><g data-bearing><path d="M-14 0h28l-6 -5m6 5-6 5" class="tr-wire"/></g></g>${txt(436,171,'Reference')}${txt(436,190,'heading')}${txt(295,241,'Target route')}`,'Illustrative square reference with rotating vehicle heading','182 12 302 240');
  const obstacle=()=>scene(`<g data-approach>${vehicle}<path class="tr-cone" d="M22 0l110 -46q19 46 0 92z"/></g><g transform="translate(397 132)"><rect x="-6" y="-48" width="12" height="96"/>${txt(0,78,'Obstacle')}</g>`,'Illustrative ultrasonic detection region and vehicle stop');
  const strip='<div class="tr-strip"></div>';
  const moduleSvg=(title,drawing)=>`<div><small>${title}</small><svg viewBox="0 0 320 58" role="img" aria-label="${title}">${drawing}</svg></div>`;
  const arrow=(x,y)=>`<path d="M${x-5} ${y-4}l5 4-5 4"/>`;
  function speedModules(host){
    host.innerHTML=moduleSvg('Encoder measurement / Wheel rotation to speed feedback',`
      <circle class="tr-disc" cx="27" cy="28" r="22"/><g data-encoder-disc>
      ${Array.from({length:8},(_,i)=>`<path transform="rotate(${45*i} 27 28)" d="M27 9v10"/>`).join('')}</g>
      <path d="M50 25l-6 3 6 3zM53 28h14"/><path class="axis" d="M73 44h102"/>
      <path data-encoder-wave/><text x="219" y="18">Window</text><g data-count-bars>
      ${[0,1,2,3].map(i=>`<rect x="${197+i*12}" y="27" width="7" height="13"/>`).join('')}</g>
      <path d="M258 41a22 22 0 0 1 44 0"/><path data-speed-needle d="M280 41h-19"/>`)+
      moduleSvg('Motor dynamics / Physical response to speed commands',`
      <rect x="60" y="13" width="106" height="32" rx="7"/><path d="M52 19h8m-8 20h8m50-24v28m8-28v28m8-28v28M165 24h36v9h-36"/>
      ${txt(85,34,'DC')}<circle class="tr-disc" cx="218" cy="28" r="21"/><g data-motor-shaft><path d="M218 10v18l13 10m-13-10-15 6"/><circle cx="218" cy="12" r="3"/></g>
      <path class="axis" d="M253 40h50"/><rect data-motor-level x="253" y="28" height="8" width="1"/>`)+
      moduleSvg('Control cycle / Periodic embedded execution',`
      <rect x="6" y="7" width="55" height="34" rx="4"/><path d="M13 3v4m10-4v4m10-4v4m10-4v4m10-4v4m-40 34v4m10-4v4m10-4v4m10-4v4m10-4v4"/>
      ${txt(34,29,'STM32')}<path d="M61 17h233v14h-8"/>
      ${['Sample','Error','PID','Apply'].map((name,i)=>`<g data-cycle-step><circle cx="${91+i*63}" cy="17" r="5"/>${txt(91+i*63,40,name)}</g>`).join('')}
      <text x="169" y="56">20 Hz / 50 ms update period</text>`);
    const disc=host.querySelector('[data-encoder-disc]'),wave=host.querySelector('[data-encoder-wave]');
    const bars=host.querySelectorAll('[data-count-bars] rect'),needle=host.querySelector('[data-speed-needle]');
    const shaft=host.querySelector('[data-motor-shaft]'),level=host.querySelector('[data-motor-level]');
    const steps=host.querySelectorAll('[data-cycle-step]');
    return ()=>{
      // Slow-motion sampling illustration. Slot count and gauge are schematic.
      const windowIndex=Math.floor(base/1600),u=(base%1600)/1600;
      const counts=[2,3,4,3],count=counts[windowIndex%4],pulses=u*count;
      const turns=counts.slice(0,windowIndex%4).reduce((sum,v)=>sum+v,0)+12*Math.floor(windowIndex/4)+pulses;
      disc.setAttribute('transform',`rotate(${turns*45} 27 28)`);
      let trace='M73 38';
      for(let i=0;i<Math.ceil(pulses);i++){
        const f=Math.min(1,pulses-i),dx=100/count;
        trace+=`v-21h${Math.min(.5,f)*dx}`;
        if(f>=.5)trace+=`v21h${(f-.5)*dx}`;
      }
      wave.setAttribute('d',trace);bars.forEach((el,i)=>el.classList.toggle('counted',i<Math.floor(pulses)));
      needle.setAttribute('transform',`rotate(${counts[(windowIndex+3)%4]*34} 280 41)`);
      const t=(base%8000)/8000;
      const speed=t<.3?t/.3:t<.65?1:Math.max(0,1-(t-.65)/.3);
      const down=Math.min(.3,Math.max(0,t-.65));
      const travel=t<.3?t*t/.6:t<.65?.15+t-.3:.5+down-down*down/.6;
      shaft.setAttribute('transform',`rotate(${travel*720/.65} 218 28)`);
      level.setAttribute('width',50*speed);
      steps.forEach((step,i)=>step.classList.toggle('executing',i===Math.floor((base%3200)/800)));
    };
  }
  function navigationModules(host){
    const corners=[[88,49],[88,8],[129,8],[129,49]];
    host.innerHTML=moduleSvg('Waypoint sequencing',`
      ${corners.map(([x,y],i)=>{const b=corners[(i+1)%4];return `<path data-leg d="M${x} ${y}L${b[0]} ${b[1]}"/><circle cx="${x}" cy="${y}" r="3"/>`;}).join('')}
      <circle data-waypoint r="5"/>${txt(211,24,'Planned route')}<text data-waypoint-label x="211" y="46"></text>`)+
      moduleSvg('Heading correction',`
      <path class="axis" d="M26 42h125"/><path data-heading-ray d="M47 42h96m-8-5 8 5-8 5"/>
      <g data-heading-body>${vehicle}</g><path data-heading-arc/>${txt(223,22,'Desired heading')}${txt(223,45,'Yaw correction')}`)+
      moduleSvg('Navigation state machine',`
      <path d="M22 19h252"/>${[22,112,193,274].map((x,i)=>`<circle data-state cx="${x}" cy="19" r="5"/>${txt(x,47,['Drive','Prepare turn','Turn','Next segment'][i])}`).join('')}<circle data-state-flow r="3"/>`);
    const legs=host.querySelectorAll('[data-leg]'),dot=host.querySelector('[data-waypoint]'),label=host.querySelector('[data-waypoint-label]');
    const ray=host.querySelector('[data-heading-ray]'),body=host.querySelector('[data-heading-body]'),arc=host.querySelector('[data-heading-arc]');
    const nodes=host.querySelectorAll('[data-state]'),flow=host.querySelector('[data-state-flow]');
    return ()=>{
      const leg=Math.floor(base/2400)%4,u=(base%2400)/2400,a=corners[leg],b=corners[(leg+1)%4],travel=Math.min(1,u/.8);
      legs.forEach((el,i)=>el.classList.toggle('lit',i===leg));dot.setAttribute('cx',a[0]+(b[0]-a[0])*travel);dot.setAttribute('cy',a[1]+(b[1]-a[1])*travel);
      label.textContent=`W${leg+1} → W${(leg+1)%4+1}`;
      const yaw=-35*Math.sin(Math.PI*u)*(1-u),rad=yaw*Math.PI/180;
      ray.setAttribute('transform',`rotate(${yaw} 47 42)`);body.setAttribute('transform',`translate(47 42) rotate(${yaw}) scale(.65)`);
      arc.setAttribute('d',`M110 42A63 63 0 0 0 ${47+63*Math.cos(rad)} ${42+63*Math.sin(rad)}`);
      const limits=[0,.62,.8,.96,1],state=u<.62?0:u<.8?1:u<.96?2:3,xs=[22,112,193,274,274];
      nodes.forEach((el,i)=>el.classList.toggle('selected',i===state));
      flow.setAttribute('cx',xs[state]+(xs[state+1]-xs[state])*(u-limits[state])/(limits[state+1]-limits[state]));flow.setAttribute('cy',19);
    };
  }
  function obstacleModules(host){
    host.innerHTML=moduleSvg('Ultrasonic echo timing',`
      <path d="M49 12v32m5-28 5 5v13l-5 5"/><path data-echo-wall d="M267 6v40m0-32 6-6m-6 16 6-6m-6 16 6-6"/>
      <g data-echo-wave><path d="M0-7q6 7 0 14m5-18q9 11 0 22"/></g>`)+
      moduleSvg('Distance estimation',`
      <path data-echo-gate/><path class="axis" d="M30 44h76m-76-4v8m76-8v8"/><path data-time-span d="M30 44h76" pathLength="1"/>
      <circle data-time-sample r="4"/>${txt(222,26,'d = (v × tₑ) / 2')}<path class="axis" d="M159 40h128"/><path data-range-bar d="M159 40h128" pathLength="1"/>`)+
      moduleSvg('Safety decision logic',`
      ${txt(34,20,'Distance')}${txt(34,39,'input')}<path data-input-line d="M68 29H85"/>${arrow(85,29)}
      <path data-condition d="M85 29L147 1L209 29L147 57Z"/><text x="147" y="29" dominant-baseline="middle">In range?</text>
      <g data-yes><path d="M178 15H250"/>${arrow(250,15)}<text x="218" y="12">YES</text><text x="294" y="20">Stop cmd</text></g>
      <g data-no><path d="M178 43H250"/>${arrow(250,43)}<text x="218" y="40">NO</text><text x="294" y="49">Continue</text></g>
      <circle data-decision-dot r="3"/>`);
    const wave=host.querySelector('[data-echo-wave]'),sample=host.querySelector('[data-time-sample]'),span=host.querySelector('[data-time-span]'),bar=host.querySelector('[data-range-bar]');
    const cond=host.querySelector('[data-condition]'),yes=host.querySelector('[data-yes]'),no=host.querySelector('[data-no]'),dot=host.querySelector('[data-decision-dot]');
    return ()=>{
      const t=(base%6000)/6000,echo=(base%1800)/1800;
      const distance=1-.6*Math.min(1,t/.63);
      const gate=Math.min(1,echo/distance);
      const returning=gate>=.5,wall=67+185*distance;
      host.querySelector('[data-echo-wall]').setAttribute('transform',`translate(${wall-267} 0)`);
      wave.setAttribute('transform',`translate(${67+(wall-67)*(returning?2-2*gate:2*gate)} ${returning?35:16}) scale(${returning?-1:1} 1)`);
      wave.style.opacity=gate===1?0:1;
      host.querySelector('[data-echo-gate]').setAttribute('d',`M10 34h20V12h${76*distance}v22H124`);
      sample.setAttribute('cx',30+76*gate*distance);sample.setAttribute('cy',12);
      span.style.strokeDasharray=`${gate*distance} 1`;bar.style.strokeDasharray=`${distance} 1`;
      const stop=t>=.63;
      const f=(base%1800)/1800,y=stop?15:43;
      cond.classList.toggle('lit',f>=.27);
      yes.classList.toggle('chosen',stop&&f>=.48);no.classList.toggle('chosen',!stop&&f>=.48);
      dot.setAttribute('cx',f<.27?68+17*f/.27:178+72*Math.min(1,Math.max(0,(f-.48)/.35)));
      dot.setAttribute('cy',f<.27?29:y);
      dot.style.opacity=f<.27||f>=.48?1:0;
    };
  }
  let paintModules;

  root.innerHTML=`<div class="tr-tabs" role="tablist" aria-label="Scale tractor stages">${labels.map((s,i)=>`<button role="tab" id="tr-tab-${i}" aria-controls="tr-panel" data-tab="${i}">${s}</button>`).join('')}</div><div id="tr-panel" role="tabpanel"></div><div class="tr-foot"><small>Illustrative signal motion</small><div><button data-play>Pause</button><button data-replay>Replay</button></div></div>${strip}<dialog aria-label="Original engineering image"><button class="tr-close">Close ×</button><img alt=""></dialog>`;
  const q=s=>root.querySelector(s);
  const panel=q('#tr-panel'), dialog=q('dialog'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let stage=0, side=0, base=0, last=null, frame=0, visible=false, paused=reduced.matches;
  let overviewPaused=false;
  const overviewPhoto='../media/scale-tractor-overview.png';
  const domains=[
    {name:'Vehicle hardware',part:'Front sensing',note:'The sensing module sits on the front chassis bracket.',x:68,y:68,icon:'<path d="m7 28 25-9 25 8-26 10z M7 28v5l24 9 26-10v-5"/><ellipse cx="17" cy="37" rx="4" ry="6"/><ellipse cx="47" cy="37" rx="4" ry="6"/>'},
    {name:'Embedded processing',part:'Embedded electronics',note:'The upper deck carries the prototype’s control electronics.',x:32,y:39,icon:'<rect x="20" y="16" width="24" height="22" rx="2"/><rect x="26" y="21" width="12" height="12"/><path d="M25 11v5m7-5v5m7-5v5m-14 22v5m7-5v5m7-5v5M14 21h6m-6 6h6m-6 6h6m24-12h6m-6 6h6m-6 6h6"/>'},
    {name:'Vehicle response',part:'Drive system',note:'The rolling chassis carries the wheels and drive hardware.',x:25,y:82,icon:'<path d="M13 29h38M23 20h18l5 9H18z M22 36h20"/><rect x="8" y="21" width="8" height="18" rx="2" transform="rotate(-18 12 30)"/><rect x="49" y="21" width="8" height="18" rx="2" transform="rotate(-18 53 30)"/>'}
  ];
  function selectDomain(index){
    const d=domains[index];
    if(q('.ov-detail strong').textContent===d.part)return;
    root.querySelectorAll('[data-domain]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.domain===index)));
    q('.ov-detail strong').textContent=d.part;
    q('.ov-detail p').textContent=d.note;
    q('.ov-component-id').textContent='Inspecting component 0'+(index+1)+' / 03';
    if(!reduced.matches)q('.ov-detail').animate([{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
  }
  const assemblyParts=[
    {part:'board',label:'Control electronics',x:159,y:49,dx:5,dy:-30},
    {part:'drive',label:'Drive &amp; steering',x:140,y:56,dx:16,dy:-15},
    {part:'sensor',label:'Front sensor',x:63,y:66,dx:-24,dy:-8},
    {part:'chassis',label:'Rolling chassis',x:162,y:76,dx:0,dy:0}
  ];
  function overview(){
    return `<div class="tr-reveal ov-system">
      <figure class="ov-photo">
        <div class="ov-pair">
          <div class="ov-frame"><button class="ov-open" data-full="0" aria-label="Enlarge tractor front view"><img src="${src(0)}" alt="Front view of the scale tractor, showing the wheels, chassis and raised electronics deck"></button></div>
          <div class="ov-frame"><div class="ov-photograph">
            <button class="ov-open" data-full="0" data-closeup aria-label="Enlarge tractor close-up"><img src="${overviewPhoto}" alt="Close-up of the scale tractor with front ultrasonic transducers and exposed control electronics"></button>
            ${domains.map((d,i)=>`<button type="button" class="ov-pin" style="left:${d.x}%;top:${d.y}%" data-domain="${i}" aria-label="Inspect ${d.part}" aria-controls="tractor-part-note">${i+1}</button>`).join('')}
            <i class="ov-scan" aria-hidden="true"></i>
          </div></div>
        </div>
        <figcaption><small>Physical prototype / Front view &amp; close-up</small><button type="button" data-inspect-closeup>Inspect close-up ↗</button></figcaption>
      </figure>
      <div class="ov-copy"><small>Engineering overview</small><h3>From a scale prototype to autonomous motion.</h3>
        <p>Developed in academic collaboration with John Deere, this prototype brought embedded sensing, electronic control and actuation into one small vehicle.</p>
        <dl class="ov-aim"><dt>Challenge</dt><dd>Coordinate speed and steering while sensing obstacles.</dd><dt>Objective</dt><dd>Follow a predefined square and stop when the path is blocked. Full-route completion remained inconsistent in testing.</dd></dl>
        <div class="ov-integration"><small>Vehicle integration</small><div class="ov-domains">
        ${domains.map((d,i)=>`<button data-domain="${i}" aria-controls="tractor-part-note"><svg viewBox="0 0 64 52" aria-hidden="true">${d.icon}</svg>${d.name}</button>`).join('')}
        <i class="ov-signal" aria-hidden="true"></i></div>
        <div class="ov-detail" id="tractor-part-note" aria-live="polite"><strong></strong><small class="ov-component-id"></small><p></p></div></div>
      </div>
      <div class="ov-strip">
        <figure><figcaption>Prototype assembly <small>Conceptual layers</small></figcaption>
          <svg class="ov-exploded" viewBox="0 -5 414 115" role="img" aria-label="Electronics, drive and steering hardware, and the front sensor join the wheeled chassis">
            <g class="ov-drawing" transform="translate(12 0)">
              <g><path d="m31 62 76-24 75 20-75 27z M31 62v6l76 25 75-27v-8"/><g fill="#142746"><ellipse cx="55" cy="76" rx="8" ry="12"/><ellipse cx="148" cy="73" rx="8" ry="12"/><ellipse cx="84" cy="85" rx="8" ry="12"/></g></g>
              <g data-assembly="drive"><path d="m77 57 25-8 24 7-24 9z M77 57v6l25 8 24-9v-6 M62 65l75-22"/><ellipse cx="122" cy="55" rx="6" ry="8"/></g>
              <g data-assembly="board"><path d="m62 52 49-16 44 12-48 18z"/><path d="m85 50 20-6 19 5-19 7z M122 42l13 4m-20-2 13 4"/></g>
              <g data-assembly="sensor"><path d="M32 62v-13l21 6v13z"/><ellipse cx="38" cy="57" rx="3" ry="4"/><ellipse cx="47" cy="60" rx="3" ry="4"/></g>
            </g>
            <g class="ov-key">${assemblyParts.map(({label},i)=>`<g data-callout><path fill="none"/><text x="246" y="${18+i*25}">${label}</text></g>`).join('')}</g>
          </svg></figure>
        <figure><figcaption>System readiness <small>Illustrative sequence</small></figcaption>
          <svg viewBox="0 0 360 100" role="img" aria-label="Illustrative startup sequence: initialization, sensor acquisition, controller active, drive command ready">
            <path d="M42 40H315" class="ov-wire"/><path d="M42 40H315" class="ov-progress" pathLength="1"/>
            ${[['Power','initialize'],['Acquire','sensors'],['Controller','active'],['Drive command','ready']].map(([first,last],i)=>`<g data-ready-step transform="translate(${42+91*i} 40)"><circle r="6"/><text y="28">${first}</text><text y="43">${last}</text></g>`).join('')}
          </svg>
          <ol class="ov-ready-mobile" aria-label="Illustrative startup sequence"><li>Power initialize</li><li>Acquire sensors</li><li>Controller active</li><li>Drive command ready</li></ol></figure>
        <button class="tr-motion-toggle" data-overview-motion>Pause</button>
      </div></div>`;
  }
  const choices=(items,key,selected)=>`<div class="tr-options">${items.map((s,i)=>`<button data-${key}="${i}" aria-pressed="${i===selected}">${s}</button>`).join('')}</div>`;
  const resultStageDuration=3600;
  const resultStages=[
    {title:'Position Reference',heading:'A 4 m travel command',description:'The controller commands a 4 m forward displacement. The orange SP_Pos curve shows the reference trajectory, which rises and then remains constant.',support:'SP_Pos — Commanded position',diagram:`<svg viewBox="0 0 290 48" role="img" aria-label="Commanded displacement increases to a four metre target">
      <path d="M9 34H209m-200-6v12m50-8v5m50-5v5m50-5v5m50-12v15"/><path class="story-command" data-command-rail d="M9 34H209" pathLength="1"/>
      <text x="242" y="39">4 m</text></svg>`},
    {title:'Encoder Feedback',heading:'Wheel motion as feedback',description:"Wheel encoder pulses provide the measurements used to estimate actual travel. The blue position_mm curve shows the tractor's recorded displacement, initially lagging behind the commanded position.",support:'position_mm — Measured displacement',diagram:`<svg viewBox="0 0 290 48" role="img" aria-label="Wheel rotation produces encoder pulses used to estimate travel">
      <circle cx="27" cy="24" r="19"/><g data-story-wheel><path d="M27 5v38M8 24h38M14 11l26 26m-26 0 26-26"/></g>
      <path d="M53 24h16m-5-4 5 4-5 4"/><defs><clipPath id="tr-encoder-window"><rect x="76" y="8" width="81" height="30"/></clipPath></defs>
      <g clip-path="url(#tr-encoder-window)"><path data-story-pulses d="M52 33${'h12V14h12v19'.repeat(6)}"/></g>
      <path d="M163 24h14m-5-4 5 4-5 4M189 35h88"/><text x="232" y="18">Travel</text>
      <circle data-story-travel cy="35" r="4"/></svg>`},
    {title:'Tracking Convergence',heading:'Closing the position gap',description:'The reference reaches 4 m before the measured displacement. The blue curve continues rising and approaches the target near the end of the recorded test.',support:'SP_Pos vs. position_mm',diagram:`<svg viewBox="0 0 290 48" role="img" aria-label="Reference and measured positions on a shared scale; their separation narrows toward the target">
      <text x="29" y="18">Ref.</text><text x="29" y="41">Meas.</text><path d="M64 13h205M64 36h205" stroke-dasharray="2 4"/>
      <path data-story-gap/><circle data-story-ref cy="13" r="4"/><circle data-story-meas cy="36" r="4"/></svg>`}
  ];
  function resultsDashboard(){
    const cursor=`<svg class="tr-result-cursor" viewBox="0 0 1176 646" aria-hidden="true"><g data-position-readout opacity="0">
      <path d="M0 69V534" stroke="#33465d" stroke-dasharray="4 5"/><line data-position-gap stroke="#25364c" stroke-width="3"/>
      <circle data-command-mark r="6"/><circle data-encoder-mark r="6"/></g></svg>`;
    return `<div class="tr-results-board">
      <div class="tr-evidence-head"><h3>Displacement Tracking — Experimental Validation</h3></div>
      ${photo(5,cursor,src(5),'tr-photo tr-result-evidence')}
      <div class="tr-result-guide"><small>Engineering Overview</small>
        <div class="tr-result-steps" role="group" aria-label="Displacement tracking stages">
          ${resultStages.map(({title},i)=>`<button type="button" data-result-step="${i}" aria-pressed="${i===0}">${title}</button>`).join('')}
        </div>
        <div class="tr-result-details">
          ${resultStages.map(({heading,description,support,diagram},i)=>`<div class="tr-result-step" aria-hidden="${i!==0}"><div class="tr-result-animation">${diagram}</div><div class="tr-result-copy"><h4>${heading}</h4><p>${description}</p><small>${support}</small></div></div>`).join('')}
        </div>
      </div></div>`;
  }
  // Locate the two visible ink traces in the plot area of the original PNG.
  // Missing/occluded pixels are left unmarked.
  let positionTraces;
  let storyPositions;
  function readPositionTraces(img){
    if(positionTraces||!img.naturalWidth)return;
    const canvas=document.createElement('canvas');
    canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    positionTraces=[];
    storyPositions=[];
    let lastCommand=0,lastEncoder=0;
    for(let x=91;x<=1115;x++){
      let command=0,encoder=0,nCommand=0,nEncoder=0;
      for(let y=193;y<=446;y++){
        const offset=4*(y*canvas.width+x),r=pixels[offset],g=pixels[offset+1],b=pixels[offset+2];
        if(r>200&&g>75&&r-g>65&&g-b>55){command+=y;nCommand++;}
        if(b-r>65&&g-r>35&&b-g>20){encoder+=y;nEncoder++;}
      }
      positionTraces[x]=[command/nCommand,encoder/nEncoder];
      // 0 and 4 m are at rows 443 and 200. Hold the last visible sample at occlusions.
      if(nCommand)lastCommand=(443-command/nCommand)/243;
      if(nEncoder)lastEncoder=(443-encoder/nEncoder)/243;
      storyPositions[x]=[lastCommand,lastEncoder];
    }
  }
  function paintResults(){
    const cycle=base%(3*resultStageDuration);
    const step=Math.floor(cycle/resultStageDuration);
    const progress=reduced.matches&&paused ? .65 : (cycle%resultStageDuration)/resultStageDuration;
    const board=q('.tr-results-board');
    if(board.dataset.resultStage!==String(step)){
      board.dataset.resultStage=step;
      board.querySelectorAll('[data-result-step]').forEach((button,i)=>button.setAttribute('aria-pressed',i===step));
      board.querySelectorAll('.tr-result-step').forEach((card,i)=>card.setAttribute('aria-hidden',i!==step));
    }
    const [start,end]=[[91,620],[280,865],[865,1115]][step];
    const x=Math.round(start+(end-start)*progress);
    if(positionTraces){
      const [command,encoder]=positionTraces[x], group=q('[data-position-readout]');
      group.setAttribute('transform',`translate(${x} 0)`);
      group.setAttribute('opacity',Math.min(1,(1-progress)/.06,(progress+.02)/.05));
      for(const [key,y] of [['command',command],['encoder',encoder]]){
        const dot=q(`[data-${key}-mark]`);dot.style.display=Number.isFinite(y)?'':'none';
        if(Number.isFinite(y))dot.setAttribute('cy',y);
      }
      const gap=q('[data-position-gap]');
      gap.style.display=Number.isFinite(command+encoder)?'':'none';
      if(Number.isFinite(command+encoder)){gap.setAttribute('y1',command);gap.setAttribute('y2',encoder);}
      const [reference,measured]=storyPositions[x];
      const refX=64+reference*205,measX=64+measured*205;
      q('[data-command-rail]').style.strokeDasharray=`${Math.min(1,reference)} 1`;
      q('[data-story-wheel]').setAttribute('transform',`rotate(${measured*720} 27 24)`);
      // Eight illustrated spoke passages per revolution; the waveform uses the same wheel angle.
      q('[data-story-pulses]').setAttribute('transform',`translate(${(measured*16%1)*24} 0)`);
      q('[data-story-travel]').setAttribute('cx',189+measured*88);
      q('[data-story-gap]').setAttribute('d',`M${refX} 13V24.5H${measX}V36`);
      q('[data-story-ref]').setAttribute('cx',refX);q('[data-story-meas]').setAttribute('cx',measX);

    }

  }
  const playbackControls=q('.tr-foot');
  function render(){
    // Return the shared controls before replacing the stage that currently owns them.
    if(playbackControls.parentElement!==root)root.insertBefore(playbackControls,q('.tr-strip'));
    let main='', detail='';
    if(stage===0){
      main=overview();
    }else if(stage===1){
      profileOffset=0;shownPhase=-1;
      main=speedProfile();
      detail=speed()+'<small>Illustrative closed-loop signal flow</small><div class="tr-detail"><strong>20 Hz control loop</strong><p>Kp 8.0 · Ki 2.0 · Kd 0.4</p></div>';
    }else if(stage===2){
      main=photo(9);
      detail=`<div class="tr-route-study">
        ${route()}
        <div class="tr-route-controls"><small>Intended trajectory / illustrative motion</small>
          ${choices([1,2,3,4].map(n=>'Side '+n),'side',side)}
          <strong data-heading></strong>
        </div>
      </div><button data-full="7">Inspect orientation sensor ↗</button>`;
    }else if(stage===3){
      main=photo(8);
      detail=obstacle()+'<div class="tr-status"><strong data-stop></strong><small>Illustrative sequence · uncalibrated distance</small></div><div class="tr-detail"><strong>Echo timing</strong><p>TIM3 measures the return pulse at 1 µs resolution.</p></div>';
    }else{
      main=resultsDashboard();
    }
    panel.innerHTML=stage===0||stage===4?main:`<div class="tr-main">${main}</div><aside><small>Engineering overview</small><h3>${titles[stage]}</h3><p>${descriptions[stage]}</p>${detail}</aside>`;
    if(stage===4){
      q('.tr-evidence-head').append(playbackControls);
      const img=q('.tr-result-evidence img');
      if(img.complete)readPositionTraces(img);
      else img.addEventListener('load',()=>{readPositionTraces(img);if(stage===4)paintResults();},{once:true});
    }
    speedWires=Array.from(panel.querySelectorAll('[data-speed-wire]'),path=>({path,length:path.getTotalLength()}));
    if(stage===0)selectDomain(0);
    panel.classList.toggle('tr-evidence-first',stage>=1&&stage<=3);
    panel.setAttribute('aria-labelledby','tr-tab-'+stage);
    root.querySelectorAll('[data-tab]').forEach((b,i)=>{b.setAttribute('aria-selected',String(i===stage));b.tabIndex=i===stage?0:-1;});

    const host=q('.tr-strip');
    playbackControls.querySelector('small').textContent=stage===2?'Illustrative route / conceptual states':'Illustrative signal motion';
    host.replaceChildren();
    const mount=[null,speedModules,navigationModules,obstacleModules][stage];
    paintModules=mount?mount(host):null;
    paint();
  }
  function paint(){
    if(stage===4){paintResults();q('[data-play]').textContent=paused?'Play':'Pause';return;}
    const phase=(base%6000)/6000;
    if(stage===0){
      const cycle=reduced.matches ? 0.5 : (base%6400)/6400;
      const separation=(1+Math.cos(2*Math.PI*cycle))/2;
      const callouts=root.querySelectorAll('[data-callout]');
      assemblyParts.forEach(({part,x,y,dx,dy},i)=>{
        const offsetX=dx*separation,offsetY=dy*separation;
        if(part!=='chassis')q(`[data-assembly="${part}"]`).setAttribute('transform',`translate(${offsetX} ${offsetY})`);
        const targetY=13+i*25;
        const callout=callouts[i];
        callout.querySelector('path').setAttribute('d',`M${x+offsetX} ${y+offsetY} L208 ${targetY} H238`);
        const reveal=Math.max(0,Math.min(1,(cycle-.14-i*.065)*9));
        callout.style.opacity=reduced.matches?1:.64+.36*reveal;
      });
      const advance=reduced.matches?1:Math.min(1,cycle*1.28);
      q('.ov-progress').style.strokeDasharray=advance+' 1';
      root.querySelectorAll('[data-ready-step]').forEach((el,i)=>el.classList.toggle('active',advance*3>=i));
      return;
    }
    if(stage===1){
      paintProfile();
      let distance=phase*speedWires.reduce((total,wire)=>total+wire.length,0);
      for(const {path,length} of speedWires){
        if(distance<=length){
          const point=path.getPointAtLength(distance);
          const pulse=q('[data-signal]');
          pulse.setAttribute('cx',point.x);
          pulse.setAttribute('cy',point.y);
          // Fade through the block handoff instead of drawing across its label.
          pulse.style.opacity=Math.min(1,distance/8,(length-distance)/8);
          break;
        }
        distance-=length;
      }
    }
    if(stage===2){
      const corners=[[215,53],[375,53],[375,213],[215,213]],leg=Math.floor(base/2400)%4,t=(base%2400)/2400;
      const a=corners[leg],b=corners[(leg+1)%4],travel=Math.min(1,t/.8);
      q('[data-vehicle]').setAttribute('transform',`translate(${a[0]+(b[0]-a[0])*travel} ${a[1]+(b[1]-a[1])*travel}) rotate(${leg*90+Math.max(0,(t-.8)*450)})`);
      q('[data-bearing]').setAttribute('transform',`rotate(${leg*90+Math.max(0,(t-.8)*450)})`);
      q('[data-heading]').textContent=t<.8?'Straight travel · yaw feedback trims steering':'Corner · turn and update heading reference';
      if(side!==leg){side=leg;root.querySelectorAll('[data-side]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===side)));}
    }
    if(stage===3){const t=Math.min(phase/.63,1);q('[data-approach]').setAttribute('transform',`translate(${88+170*t} 132)`);q('[data-approach]').style.opacity=Math.min(1,phase/.055,(1-phase)/.065);q('[data-approach]').classList.toggle('detected',t===1);q('[data-stop]').textContent=t===1?'Obstacle detected · drive stopped':'Approaching obstacle';}
    paintModules();
    q('[data-play]').textContent=paused?'Play':'Pause';
  }
  function sync(){
    // A stage can be replayed before the observer delivers its first entry after a jump.
    if(stage>=1&&stage<=3){
      const bounds=root.getBoundingClientRect();
      visible=bounds.bottom>0&&bounds.top<innerHeight;
    }
    if(stage===0){
      q('.tr-reveal').toggleAttribute('data-motion-idle',overviewPaused||!visible||document.hidden||dialog.open);
      const toggle=q('[data-overview-motion]');
      toggle.hidden=reduced.matches;
      toggle.textContent=overviewPaused?'Play':'Pause';
      toggle.setAttribute('aria-label',toggle.textContent+' overview motion');
    }
    cancelAnimationFrame(frame);last=null;if(visible&&!(stage===0?(reduced.matches||overviewPaused):paused)&&!document.hidden&&!dialog.open)frame=requestAnimationFrame(tick);}
  function tick(time){if(last!==null)base+=time-last;last=time;paint();frame=requestAnimationFrame(tick);}
  function revealCopy(){
    if(reduced.matches||stage===4)return;
    const groups=[
      '.ov-copy>small,aside>small:first-child',
      '.ov-copy>h3,aside>h3',
      '.ov-copy>p,aside>p',
      '.ov-aim,.tr-route-controls small,.tr-status',
      '.ov-integration,.tr-detail,.tr-route-controls strong'
    ];
    groups.forEach((selector,i)=>panel.querySelectorAll(selector).forEach(el=>el.animate(
      [{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'translateY(0)'}],
      {duration:i===1?680:500,delay:i*100,easing:'cubic-bezier(.2,.75,.22,1)',fill:'backwards'})));
  }
  function select(i){stage=i;base=0;side=0;render();sync();revealCopy();}
  root.addEventListener('focusin',event=>{const pin=event.target.closest('.ov-pin');if(pin)selectDomain(+pin.dataset.domain);});
  root.addEventListener('pointerover',event=>{
    const pin=event.target.closest('.ov-pin');
    if(pin && event.pointerType!=='touch')selectDomain(+pin.dataset.domain);
  });
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-tab'))select(+b.dataset.tab);
    else if(b.hasAttribute('data-overview-motion')){overviewPaused=!overviewPaused;sync();}
    else if(b.hasAttribute('data-inspect-closeup'))q('[data-closeup]').click();
    else if(b.hasAttribute('data-domain'))selectDomain(+b.dataset.domain);
    else if(b.hasAttribute('data-side')){base=2400*Number(b.dataset.side);last=null;paint();}
    else if(b.hasAttribute('data-full')){if(b.querySelector('img')&&!b.dispatchEvent(new Event('inspection-request',{bubbles:true,cancelable:true}))){e.stopPropagation();return;}const id=Number(b.dataset.full);dialog.querySelector('img').src=b.hasAttribute('data-closeup')?overviewPhoto:src(id);dialog.querySelector('img').alt=b.querySelector('img')?.alt||captions[id];if(stage===2&&id===9)inspectArchitecture();dialog.showModal();sync();}
    else if(b.matches('.tr-close'))dialog.close();
    else if(b.hasAttribute('data-speed-phase')){
      const start=speedPhases[Number(b.dataset.speedPhase)].start;
      profileOffset=Math.ceil((start-speedPhases[0].start)*sweepDuration/sweepSpan)-base%profileCycle;
      paint();
    }
    else if(b.hasAttribute('data-result-step')){base=resultStageDuration*(Number(b.dataset.resultStep)+(paused ? .65 : 0));last=null;paint();}
    else if(b.hasAttribute('data-play')){paused=!paused;paint();sync();}
    else if(b.hasAttribute('data-replay')){base=0;profileOffset=0;paused=reduced.matches;paint();sync();}
  });
  // Use native scrolling for touch, trackpad and keyboard panning.
  function inspectArchitecture(){
    const picture=dialog.querySelector('img');
    const pane=document.createElement('div');
    pane.className='tr-diagram-pan';
    pane.tabIndex=0;
    pane.setAttribute('aria-label','Embedded control architecture. Zoom in to pan the diagram.');
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='tr-diagram-zoom';
    toggle.textContent='Zoom in';
    toggle.setAttribute('aria-pressed','false');
    dialog.prepend(toggle);
    picture.before(pane);
    pane.append(picture);
    dialog.classList.add('tr-diagram-viewer');
    toggle.onclick=()=>{
      const zoomed=pane.classList.toggle('zoomed');
      if(zoomed){
        const fit=Math.min(pane.clientWidth,pane.clientHeight*picture.naturalWidth/picture.naturalHeight);
        picture.style.width=Math.max(fit*2,picture.naturalWidth)+'px';
      }else picture.style.width='';
      toggle.textContent=zoomed?'Fit diagram':'Zoom in';
      toggle.setAttribute('aria-pressed',String(zoomed));
    };
    let drag=null;
    pane.onpointerdown=e=>{
      if(e.pointerType!=='mouse'||e.button!==0||!pane.classList.contains('zoomed'))return;
      e.preventDefault();pane.setPointerCapture(e.pointerId);
      drag=[e.clientX,e.clientY,pane.scrollLeft,pane.scrollTop];
    };
    pane.onpointermove=e=>{if(drag)pane.scrollTo(drag[2]+drag[0]-e.clientX,drag[3]+drag[1]-e.clientY);};
    pane.onlostpointercapture=()=>{drag=null;};
    dialog.addEventListener('close',()=>{
      pane.before(picture);picture.style.width='';pane.remove();toggle.remove();dialog.classList.remove('tr-diagram-viewer');
    },{once:true});
  }
  root.addEventListener('keydown',e=>{if(!e.target.matches('[data-tab]'))return;const i={ArrowRight:(stage+1)%5,ArrowLeft:(stage+4)%5,Home:0,End:4}[e.key];if(i!==undefined){e.preventDefault();select(i);q('#tr-tab-'+i).focus();}});
  reduced.addEventListener('change',()=>{paused=reduced.matches;paint();sync();});
  dialog.addEventListener('close',sync);document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(root);
  render();
  const firstReveal=new IntersectionObserver(([entry])=>{
    if(entry.isIntersecting){if(stage===0)revealCopy();firstReveal.disconnect();}
  });
  firstReveal.observe(root);
})();
