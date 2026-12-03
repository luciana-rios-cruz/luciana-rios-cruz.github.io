(() => {
  const root = document.querySelector('[data-climate-preview]');
  if (!root) return;
  const stages = window.portfolioStudies.climate;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const components = [
    ['Heater','Supplies heat in the simulated engine compartment.'],
    ['Fan','Transfers warm air from the engine compartment into the cab.'],
    ['Temperature Sensor','The LM35 senses cabin temperature for feedback.'],
    ['Analog Controller','Switches the ventilation fan to regulate heat delivery.']
  ];
  const phaseNames = ['Heating','Approaching equilibrium','Steady state'];
  const phaseNotes = ['The modeled temperature rises.','The heating rate decreases.','The model approaches its final temperature.'];
  const icon = {
    heater:'<path d="M2 17h5l3-9 5 18 5-18 5 18 4-9h11"/>',
    fan:'<circle cx="21" cy="17" r="14"/><g data-rotor><path class="cc-solid" d="M21 17q-15-5-6-13 8 0 6 13zm0 0q12-9 15 2-3 7-15-2zm0 0q1 15-10 11-5-7 10-11z"/></g>',
    sensor:'<path d="M16 21V7a4 4 0 0 1 8 0v14a7 7 0 1 1-8 0z"/><path d="M20 10v16m9-13h6m-6 5h4"/>',
    amplifier:'<path d="M6 3v28l25-14z M0 10h6m-6 14h6m25-7h10"/><path d="M10 10h5m-2.5-2.5v5M10 23h5"/>',
    comparator:'<path d="M1 17h6l4-12 23 12-23 13V5m23 12h7m-5 1v14H7V21"/>' 
  };
  const symbol = shape => '<svg aria-hidden="true" viewBox="0 0 42 34">'+shape+'</svg>';
  const circle = (x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
  const label = (x,y,text)=>'<text x="'+x+'" y="'+y+'">'+text+'</text>';
  const cab = '<path class="cc-solid" d="M22 56V39l48-5 10-21h47l8 32 18 4v12H23z"/><path d="M80 34l7-15h32l5 15zm-5 6v16"/>'+circle(45,61,10)+circle(120,59,16);
  const path = (d,attr='')=>'<path d="'+d+'" '+attr+'/>';
  const stroke = 'stroke="#eef3f7" stroke-width="2.6"';
  const travel = (name,d)=>path(d,'id="cc-'+name+'-path"')+'<circle data-travel="'+name+'" r="2.7" fill="#edf2f5"/>';
  const group = (x,y,body)=>'<g transform="translate('+x+' '+y+')">'+body+'</g>';
  const loopPath='M30 40h30q16 0 22-12t26-6q17 5 2 13l-20 5';
  const linkNames=['Heater','Airflow','Cab','LM35'];
  const studySets=[
    [
      ['Airflow path',cab+travel('air',loopPath)+label(168,30,'Engine → cab')+label(168,52,'Forced airflow')],
      ['Component integration',linkNames.map((name,i)=>group(8+i*71,12,'<g data-integration-step="'+i+'">'+symbolInStudy([icon.heater,icon.fan,path('M5 27V5h31v22z M11 11h19v9H11z'),icon.sensor][i])+label(0,55,name)+'</g>')).join('')+travel('chain','M22 54H243')],
      ['Sensor placement',cab+group(91,20,'<g transform="scale(.48)">'+icon.sensor+'</g>')+'<circle data-sense cx="101" cy="31" r="9"/>'+label(166,35,'Cab air')+label(166,55,'LM35 feedback')]
    ],[
      ['Sensor signal',label(12,20,'LM35')+path('M63 12v48h217')+path('M65 54l103-36 103 36','class="cc-reference"')+path('','data-voltage')+'<circle data-sample r="3" fill="white"/>'+label(66,76,'Conceptual sensor voltage')],
      ['Hysteresis switching',path('M24 18h250M24 52h250','stroke-dasharray="3 6"')+path('M24 18h97.5v34h125V18H274',stroke)+'<path data-cursor d="M24 10v51"/>'+label(24,76,'Retain state between boundaries')],
      ['Heater actuation',label(10,16,'Comparator')+label(173,16,'Ventilation command')+path('M12 44h68l10-9h34l10 9h25')+path('M12 44h68l10-9h34l10 9h25','data-command class="cc-command"')+'<rect x="162" y="29" width="118" height="29" rx="2" class="cc-gate"/><text data-demand x="173" y="49"></text>']

    ],[
      ['Heating progression',path('M34 49V9a6 6 0 0 1 12 0v40a12 12 0 1 1-12 0z')+'<path data-column d="M40 57V49" stroke-width="5"/>'+label(80,38,'Modeled cab air')+label(80,58,'Temperature rise')],
      ['Equilibrium approach',label(14,18,'Remaining temperature rise')+path('M26 42h237m0-8v17')+'<path data-remaining stroke-width="5"/><circle data-approach cy="42" r="4" class="cc-solid"/>'+label(174,70,'Equilibrium')],
      ['Thermal regulation concept',label(14,20,'Cabin feedback')+label(161,20,'Heat demand')+'<rect x="14" y="35" width="104" height="12"/><rect data-feedback x="15" y="36" height="10" fill="#9aaebe"/>'+path('M127 41h24l-4-3m4 3-4 3')+'<rect x="163" y="35" width="104" height="12"/><rect data-bar x="164" y="36" height="10" fill="#a7b7c6"/>'+label(14,70,'Conceptual regulation')]

    ]
  ];
  function symbolInStudy(shape){return '<g transform="translate(6 0)">'+shape+'</g>'}
  const media=n=>'../media/cab-climate-'+n+'.png';
  function photo(src,caption,alt){
    return '<figure class="cc-photo"><button type="button" data-full aria-label="Inspect '+alt+'"><img src="'+src+'" alt="'+alt+'"></button><figcaption>'+caption+'</figcaption></figure>';
  }
  function options(names,key,index){
    return '<div class="cc-options" role="group" aria-label="'+key+'">'+names.map((name,i)=>'<button type="button" data-'+key+'="'+i+'" aria-pressed="'+(i===index)+'">'+name+'</button>').join('')+'</div>';
  }
  // Mark visible structures, not hidden electrical connections. Percentages use the uncropped source.
  function annotatedPhoto(asset,caption,alt,regions){
    const src=media(asset);
    const pins=regions.map(([i,x,y,name])=>'<button type="button" class="cc-pin" data-component="'+i+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+name+'" title="'+name+'"><span>'+name+'</span></button>').join('');
    const zones=regions.map(([i,x,y])=>'<g data-zone="'+i+'"><ellipse cx="'+x+'" cy="'+y+'" rx="10" ry="8"/><path d="M'+x+' '+y+'l4 -9h7"/></g>').join('');
    const overlay='<svg class="cc-zones" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+zones+'</svg><span class="cc-function" hidden></span>';
    return '<figure class="cc-annotated"><div class="cc-stage-image"><img src="'+src+'" alt="'+alt+'">'+overlay+pins+'</div><figcaption>'+caption+' <button type="button" class="cc-open" data-full aria-label="Inspect '+alt+'"><img hidden src="'+src+'" alt="'+alt+'">Inspect ↗</button></figcaption></figure>';
  }
  function assemblyPair(){
    return '<div class="cc-pair">'+annotatedPhoto('lab','Physical prototype','Open tractor prototype with test equipment',[[0,42,59,'Heater bay'],[2,14,32,'Cab enclosure']])+annotatedPhoto('transparent-cad','Transparent CAD','Transparent tractor CAD with heater and cabin visible',[[0,36,73,'Heater'],[1,51,59,'Cab inlet region'],[2,68,27,'Cab enclosure']])+'</div>';
  }
  const signals=[
    ['Temperature input','LM35 senses cab temperature.',icon.sensor],
    ['Signal conditioning','741 gain, offset and inversion.',icon.amplifier],
    ['Hysteresis control','Previous state holds between thresholds.',icon.comparator],
    ['Heater output','Fan command regulates heat delivery.',icon.fan]
  ];
  let signal=0, stateTime=[0,0,0], motionTime=[0,0,0];
  const selectorInterval=2000;
  function flow(){
    return '<div class="cc-signal">'+options(signals.map(n=>n[0]),'signal',signal)+'<div class="cc-detail" aria-live="polite"></div></div>';
  }
  function selectSignal(i){
    signal=i;highlight('signal',i);
    panel.querySelector('.cc-signal .cc-detail').innerHTML=symbol(signals[i][2]+path('M1 32h40','class="cc-signal-rail"')+'<circle data-pulse cy="32" r="2" fill="white"/>')+'<span>'+signals[i][1]+'</span>';
  }
  const graphNames=['Engine compartment','Operator’s cab'];
  function thermalGraphs(){
    const layers=graphNames.map((name,i)=>photo(media(13+i),name+' · modeled temperature response',name+' modeled heating curve')).join('');
    return '<div class="cc-model">'+options(graphNames,'model',model)+'<div class="cc-graphs">'+layers+'</div></div>';
  }
  function selectGraph(i){
    model=i;
    highlight('model',i);
    panel.querySelectorAll('.cc-graphs figure').forEach((figure,index)=>{
      figure.inert=index!==i;
      figure.setAttribute('aria-hidden',String(index!==i));
    });
  }
  function thermalEvidence(){
    const arrows=(x,y,count)=>Array.from({length:count},(_,i)=>path('M'+(x+i*12)+' '+(y-4)+'l5 4-5 4')).join('');
    const states=[
      ['Heat entering',4,1],
      ['Slower net gain',3,2],
      ['Balanced exchange',3,3]
    ];
    const layers=states.map(([title,inlet,outlet],i)=>'<g data-thermal-state="'+i+'">'+
      label(14,23,title)+arrows(78,61,inlet)+arrows(254,61,outlet)+'</g>').join('');
    return '<figure class="cc-heat-balance"><svg viewBox="0 0 380 101" role="img" aria-label="Conceptual comparison of heat entering and leaving the cab">'+
      path('M140 80V54l18-22h53l18 22v26z M151 53l12-15h43l13 15z','class="cc-solid"')+
      label(157,73,'Cab air')+path('M18 61h115m102 0h125','class="cc-heat-line"')+
      layers+label(14,94,'Heat in')+label(287,94,'Heat out')+'</svg></figure>';

  }
  function demo(){
    return '<div class="cc-demo"><div class="cc-demo-title"><small>Conceptual switching thresholds</small><output></output></div><svg viewBox="0 0 355 86" role="img" aria-label="Temperature feedback crossing the lower and upper switching boundaries"><rect x="25" y="23" width="223" height="38" fill="#203247" stroke="none"/>'+path('M25 23h223M25 61h223','stroke-dasharray="4 4"')+path('M25 76L135 8l110 68')+label(254,27,'Upper · OFF')+label(254,65,'Lower · ON')+'<circle data-temp r="4" fill="white"/></svg><label>Temperature feedback<input type="range" min="0" max="100" aria-label="Illustrative temperature feedback"></label></div>';
  }
  let current=0,component=0,model=0,phase=-1,elapsed=0,last=null,request=0,visible=false,paused=reduced.matches,manualTemp=null,on=true;
  const cycle=9000;
  root.innerHTML='<div class="cc-tabs" role="tablist" aria-label="Cab climate engineering stages">'+stages.map((s,i)=>'<button role="tab" id="cc-tab-'+i+'" aria-controls="cc-panel">'+s.label+'</button>').join('')+'</div><div id="cc-panel" role="tabpanel"></div>';
  const panel=root.querySelector('#cc-panel');
  let marks={},tracks=[];
  function render(){
    const s=stages[current];root.dataset.stage=current;elapsed=motionTime[current];manualTemp=null;on=true;phase=-1;
    const primary=[
      assemblyPair,
      ()=>photo(media('breadboard'),'Analog control · breadboard assembly','Original wired breadboard with resistors and operational amplifiers')+flow(),
      thermalGraphs
    ];
    const support=[
      ()=>'<div class="cc-explore">'+options(components.map(a=>a[0]),'component',component)+'<div class="cc-detail" aria-live="polite"></div></div>',
      ()=>photo(media(8),'Original analog circuit schematic','Original operational amplifier circuit and resistor connections')+demo(),
      ()=>'<div class="cc-reading">'+options(phaseNames,'phase',0)+'<div class="cc-progress" aria-hidden="true"><i></i><i></i><i></i></div><p class="cc-stage-note"></p></div>'+thermalEvidence()
    ];
    root.querySelectorAll('[role=tab]').forEach((b,i)=>{b.tabIndex=i===current?0:-1;b.setAttribute('aria-selected',i===current)});
    panel.setAttribute('aria-labelledby','cc-tab-'+current);
    panel.innerHTML='<div class="cc-layout"><div class="cc-primary">'+primary[current]()+'</div><div class="cc-overview"><small>Engineering overview</small><h3>'+s.title+'</h3><p>'+s.text+'</p>'+support[current]()+'</div></div><div class="cc-play"><span>Conceptual motion studies</span><button data-play></button><button data-replay>Replay</button></div><div class="cc-studies">'+studySets[current].map(([name,art])=>'<figure><figcaption>'+name+'</figcaption><svg role="img" aria-label="'+name+' · conceptual illustration" viewBox="0 0 300 82">'+art+'</svg></figure>').join('')+'</div>';
    marks={};for(const name of ['sense','cursor','demand','rotor','column','approach','bar','temp','command','sample','voltage','remaining','feedback'])marks[name]=panel.querySelector('[data-'+name+']');
    tracks=[...panel.querySelectorAll('[data-travel]')].map(dot=>{const line=panel.querySelector('#cc-'+dot.dataset.travel+'-path');return {dot,line,length:line.getTotalLength()}});
    if(current===0)selectComponent(component);
    if(current===1)selectSignal(signal);
    if(current===2){selectGraph(model)}
    sync();
  }
  function highlight(key,index){panel.querySelectorAll('[data-'+key+']').forEach((b,i)=>b.setAttribute('aria-pressed',i===index))}
  function selectComponent(i){
    component=i;
    panel.querySelectorAll('[data-component]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.component)===i));
    panel.querySelectorAll('.cc-stage-image').forEach((plate,j)=>{
      const active=plate.querySelector('[data-zone="'+i+'"]');
      plate.querySelectorAll('[data-zone]').forEach(zone=>zone.classList.toggle('cc-lit',zone===active));
      const inset=plate.querySelector('.cc-function');
      inset.hidden=!!active;
      if(!active)inset.innerHTML=symbol(i===1?icon.fan:icon.comparator)+'<span>Functional view<br>'+ (i===1?'Warm-air transfer':j===0?'Temperature feedback':'Fan command')+'</span>';
    });
    panel.querySelector('.cc-detail').innerHTML=symbol([icon.heater,icon.fan,icon.sensor,icon.comparator][i])+'<span>'+components[i][1]+'</span>';
  }
  function paint(){
    const u=elapsed/(current===2?3*selectorInterval:cycle),rise=1-Math.pow(1-u,4),triangle=1-Math.abs(2*u-1);
    for(const {dot,line,length} of tracks){const pt=line.getPointAtLength(u*length);dot.setAttribute('cx',pt.x);dot.setAttribute('cy',pt.y)}
    if(current===0){
      panel.querySelector('.cc-pair').style.setProperty('--cc-pulse',String(.55+.4*Math.cos(u*Math.PI*8)));
      marks.sense.setAttribute('r',5+10*((u*3)%1));marks.sense.style.opacity=1-(u*3)%1;
      panel.querySelectorAll('[data-integration-step]').forEach((step,i)=>step.classList.toggle('cc-active',i===Math.floor(4*u)));
      marks.rotor.setAttribute('transform','rotate('+u*1080+' 21 17)');
    }else if(current===1){
      const t=manualTemp??triangle;
      panel.querySelector('[data-pulse]').setAttribute('cx',1+40*((u*3)%1));
      if(t>=.78)on=false;else if(t<=.22)on=true;
      marks.temp.setAttribute('cx',25+220*u);marks.temp.setAttribute('cy',76-68*t);
      panel.querySelector('input').value=Math.round(t*100);
      panel.querySelector('input').setAttribute('aria-valuetext',t>=.78?'Above upper boundary':t<=.22?'Below lower boundary':'Between boundaries');
      panel.querySelector('output').value='Heating '+(on?'ON':'OFF');
      panel.querySelector('.cc-demo').dataset.heating=on?'on':'off';
      marks.cursor.setAttribute('transform','translate('+250*u+' 0)');
      const waveform=marks.cursor.previousElementSibling;
      waveform.setAttribute('d',manualTemp===null?'M24 18h97.5v34h125V18H274':'M24 '+(on?18:52)+'H274');
      const x=65+206*u,y=54-36*t;
      marks.sample.setAttribute('cx',x);marks.sample.setAttribute('cy',y);
      marks.voltage.setAttribute('d','M65 54'+(u>.5?'L168 18':'')+'L'+x+' '+y);
      marks.demand.textContent=on?'ENABLED':'DISABLED';
      marks.command.style.opacity=on?1:.15;
      marks.command.style.strokeDashoffset=String(-u*160);
      marks.demand.parentElement.dataset.enabled=String(on);
    }else{
      const thermalPhase=Math.min(2,Math.floor(u*3));
      if(thermalPhase!==phase){
        panel.querySelectorAll('[data-thermal-state]').forEach((layer,i)=>layer.classList.toggle('cc-active',i===thermalPhase));
      }
      panel.querySelector('.cc-heat-line').style.strokeDashoffset=String(-96*u);
      panel.querySelector('.cc-progress').style.setProperty('--phase-fill',((u*3)%1*100)+'%');
      marks.column.setAttribute('d','M40 57V'+(48-37*rise));const position=26+237*rise;
      marks.approach.setAttribute('cx',position);marks.remaining.setAttribute('d','M'+position+' 42H263');
      marks.feedback.setAttribute('width',12+90*rise);marks.bar.setAttribute('width',12+90*(1-rise));
      const next=thermalPhase;
      if(next!==phase){phase=next;panel.querySelector('.cc-progress').dataset.currentPhase=next;highlight('phase',next);panel.querySelector('.cc-stage-note').textContent=phaseNotes[next]}
    }
  }
  function frame(now){
    const delta=last===null?0:Math.min(now-last,100);
    last=now;
    if(document.querySelector('dialog[open]')){request=requestAnimationFrame(frame);return}
    elapsed=(elapsed+delta)%(current===2?3*selectorInterval:cycle);
    motionTime[current]=elapsed;
    stateTime[current]+=delta;
    if(stateTime[current]>=selectorInterval){
      stateTime[current]%=selectorInterval;
      if(current===0)selectComponent((component+1)%components.length);
      if(current===1)selectSignal((signal+1)%signals.length);
      if(current===2)selectGraph(1-model);
    }
    paint();request=requestAnimationFrame(frame);
  }
  function sync(){
    cancelAnimationFrame(request);last=null;
    panel.querySelector('[data-play]').textContent=paused?'Play':'Pause';
    paint();if(visible&&!paused&&!document.hidden)request=requestAnimationFrame(frame);
  }
  function activate(i){current=i;render()}
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.matches('[role=tab]'))activate([...b.parentElement.children].indexOf(b));
    else if(b.hasAttribute('data-component')){stateTime[0]=0;selectComponent(+b.dataset.component)}
    else if(b.hasAttribute('data-signal')){stateTime[1]=0;selectSignal(+b.dataset.signal)}
    else if(b.hasAttribute('data-model')){stateTime[2]=0;selectGraph(+b.dataset.model)}
    else if(b.hasAttribute('data-phase')){elapsed=+b.dataset.phase*selectorInterval;motionTime[2]=elapsed;sync()}
    else if(b.hasAttribute('data-play')){paused=!paused;manualTemp=null;sync()}
    else if(b.hasAttribute('data-replay')){paused=false;elapsed=0;manualTemp=null;on=true;stateTime[current]=0;motionTime[current]=0;if(current===0)selectComponent(0);if(current===1)selectSignal(0);if(current===2){selectGraph(0)}sync()}
  });
  root.addEventListener('input',e=>{
    if(e.target.type!=='range')return;
    const t=Number(e.target.value)/100;
    if(t>=.78)on=false;else if(t<=.22)on=true;
    manualTemp=t;paused=true;elapsed=(on?t/2:1-t/2)*cycle;sync();
  });
  root.addEventListener('keydown',e=>{
    if(!e.target.matches('[role=tab]'))return;
    const i={Home:0,End:2,ArrowRight:(current+1)%3,ArrowLeft:(current+2)%3}[e.key];if(i===undefined)return;
    e.preventDefault();activate(i);root.querySelector('[aria-selected=true]').focus();
  });
  render();
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(panel);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
})();
