(() => {
  const root = document.querySelector('[data-carrier-preview]');
  if (!root) return;
  // The original cell map identifies operation stations in process order.
  const stations = [
    [39,71,15,24,'Station 01 · Loading','The first UR5e loads three T-shaped parts into the locating fixture.'],
    [85,55,17,34,'Conveyor transfer','The U-shaped conveyor carries the loaded fixture to the vision checkpoint.'],
    [55,37,15,24,'Station 02 · Shield placement','At the second UR5e station, each component receives one heat shield.']
  ];
  const overview="Developed as an academic automation proposal for Carrier's SUMCHX-400 heating-system tray subassembly, the project combines two UR5e robots, a locating fixture, a U-shaped conveyor, and a proposed Cognex inspection checkpoint to improve handling consistency and production flow.";
  const stages = [
    {name:'Load Components', title:'Three parts, one fixture.', text:'The first robot seats three inverted T-shaped components in a fixture for transfer to inspection.', main:['carrier-film-preview.png','Siemens Process Simulate / Proposed cell','carrier-film.jpg'], steps:['Grip & lift','Transfer','Seat & release']},
    {name:'Transfer and Verify', title:'Verify before the next operation.', text:'The conveyor moves the fixture to a proposed Cognex In-Sight 2800 checkpoint. The inspection would check presence, orientation and position before shield placement.', main:['../carrier-vision-checkpoint.png','Cognex inspection checkpoint / CAD'], support:['../carrier-cognex-camera.png','Cognex In-Sight 2800 / Camera photograph'], steps:['Transfer','Detect','Verify'], notes:['The loaded fixture advances into the camera’s field of view.','The field of view covers all three inspection locations.','The proposed sequence uses the inspection result before placement.']},
    {name:'Place Heat Shields', title:'From positioned parts to shield assembly.', text:'UR5e 02 aligns and seats one heat shield over each of the three located components. A proposed final inspection would check the assembly before downstream release.', support:['../carrier-robot-gripper.png','Second UR5e / Handling tool'], main:['../project-carrier-v2.png','Process Simulate / Robot stations and workpieces'], steps:['Approach','Align','Place'], notes:['Bring the shield above the located component.','Register its orientation with the intended seat.','Lower the shield into its final position.']}
  ];
  // Front elevations used only in the illustrative sequences; dimensions are schematic.
  const part='<path class="cr-part" d="M-4 -29h8v23h10v6h-28v-6h10z"/>';
  const shield='<g class="cr-sleeve"><path d="M-7 -3l14 1-5 4z" class="cr-mouth"/><path d="M-7 -3l9 5v31l-9-5z"/><path d="M2 2l5-4v31l-5 4z"/></g>';
  const seats=[180,226,272];
  const at=(x,y,body)=>'<g transform="translate('+x+' '+y+')">'+body+'</g>';
  const fixture='<path class="cr-base" d="M156 116h142v12H156z"/>'+seats.map(x=>at(x,116,'<path data-seat d="M-17 -5v5h34v-5"/>')).join('');
  const robot='<path class="cr-link" data-arm></path><path class="cr-arm-shell" data-shell/><circle class="cr-joint" data-elbow r="5"/><circle class="cr-joint" cx="37" cy="120" r="7"/><path class="cr-pedestal" d="M22 135v-4l6-3 2-13h14l2 13 6 3v4z"/><g data-tool><circle class="cr-joint" cy="-7" r="5"/><path d="M-7 -5h14v4h-14z"/><path data-jaws/></g>';
  const transport='<path d="M23 119h275v10H23z"/>'+[38,75,112,149,186,223,260].map(x=>'<circle cx="'+x+'" cy="124" r="3"/>').join('');
  const diagrams=[
    fixture+robot+'<path d="M86 116h40"/>'+seats.map(x=>at(x,114,'<g data-seated>'+part+'</g>')).join('')+'<g data-held>'+part+'</g>',
    transport+'<path d="M186 20h12v20h-12zM198 24h20V10"/><path data-field d="M187 41l-50 69h110l-51-69z"/><g data-tray><path class="cr-base" d="M0 110h98v7H0z"/>'+[17,49,81].map(x=>at(x,108,part)).join('')+'</g><g data-roi></g><path data-scan d="M0 72v37"/><path data-message d="M221 24h34v23h22"/><rect x="275" y="36" width="46" height="22"/><text x="286" y="51">PLC</text>',
    '<path class="cr-base" d="M28 109l42-20 211 15-38 25z M28 109v10l215 20v-10l38-25v10l-38 25"/>'+
      [75,153,231].map((x,j)=>at(x,106+j*5,'<g transform="scale(1.28 1.5)">'+part+'</g><g data-installed>'+at(0,-44,shield)+'</g>')).join('')+
      '<path class="guide" data-guide/><g data-wrist><path class="cr-link" d="M43 -40l-18 14-13 3L0 -9"/><circle class="cr-joint" cx="25" cy="-26" r="4"/><path d="M-8 -10h16v6H-8z"/><path data-jaws/></g><g data-held>'+shield+'</g>'

  ];
  let location=0,criterion=0,detail=2;
  const criteria=['Presence','Orientation','Position'];
  const criteriaNotes=['Check all three fixture locations for a component.','Compare each upright profile with its expected orientation.','Compare the stem centerline with the fixture datum.'];
  const details=['Second UR5e','Handling tool','Heat shield','Inverted T','Tray assembly'];
  const detailNotes=['Robot model selected for the second station.','End effector proposed for handling.','A hollow triangular shield fits over the upright structural part.','Each upright stem registers on a wider base.','Original SUMCHX-400 subassembly.'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let stage=0, station=-1, step=-1, elapsed=0, frame=0, previous=null, visible=false, paused=reduced.matches;
  const cycleTime=[13200,6600,14800];
  const stageCycles=[3,1,3];
  let completedCycles=0;
  let stationTime=0;
  const stationInterval=5000;
  // Leave the initial setup and the released part visible at either end of each robot cycle.
  const initialHold=.09, finalHold=.13;
  function motionTime(){
    const fraction=elapsed/cycleTime[stage];
    return stage===1?fraction:Math.max(0,Math.min(1,(fraction-initialHold)/(1-initialHold-finalHold)));
  }
  const q=s=>root.querySelector(s);
  const buttons=(items,key)=>items.map((label,i)=>'<button type="button" data-'+key+'="'+i+'">'+label+'</button>').join('');
  root.innerHTML='<div class="cr-tabs" role="tablist" aria-label="Carrier operations">'+buttons(stages.map(s=>s.name),'stage')+'</div><div class="cr-content" id="carrier-operation" role="tabpanel"></div>';
  const tabs=[...root.querySelectorAll('[data-stage]')];
  function inspect(asset){
    return '<button type="button" data-full class="cr-inspect" aria-label="Inspect '+asset[1]+'"><img hidden src="'+(asset[2]||asset[0])+'" alt="'+asset[1]+'">Inspect image ↗</button>';
  }
  const bottom = root.closest('#carrier').querySelector('[data-carrier-modules]');
  const steel = '#7d9cb7', pale = '#dbe7f0', dim = '#455c70', navy = '#193044', green = '#a6c3ae', amber = '#cda89c';
  const limit = t => Math.max(0,Math.min(1,t));
  const tween = (t,a,b) => { const k=limit((t-a)/(b-a)); return k*k*(3-2*k); };
  function path(ctx, points, color=steel, width=1.4) {
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  function box(ctx,x,y,w,h,fill=navy,stroke=steel) {
    ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);
  }
  function dot(ctx,x,y,r,color) {
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  function text(ctx,label,x,y,color=pale) {
    ctx.font='11px ui-monospace, monospace';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(label,x,y);
  }
  function arrow(ctx,a,b,color=steel) {
    path(ctx,[a,b],color);
    const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    path(ctx,[[b[0]-5*Math.cos(angle-.5),b[1]-5*Math.sin(angle-.5)],b,[b[0]-5*Math.cos(angle+.5),b[1]-5*Math.sin(angle+.5)]],color);
  }
  function component(ctx,x,y,color=pale) {
    ctx.fillStyle=color;ctx.fillRect(x-3,y-24,6,20);ctx.fillRect(x-11,y-5,22,5);
  }
  function cover(ctx,x,y,color=steel) {
    ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x-7,y-22);ctx.lineTo(x+8,y-18);ctx.lineTo(x+9,y);ctx.closePath();
    ctx.fillStyle=navy;ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.stroke();
    path(ctx,[[x-7,y-22],[x-1,y-16],[x+8,y-18]],color);
  }
  const slots = [76,150,224];
  function dotAlong(ctx,a,b,f,color=pale) {
    dot(ctx,a[0]+(b[0]-a[0])*limit(f),a[1]+(b[1]-a[1])*limit(f),2.9,color);
  }
  function locating(ctx,t) {
    const y=71-23*(1-tween(t,.10,.58));
    const x=144-10*tween(t,.32,.64);
    const stop=240-77*tween(t,.58,.80);
    path(ctx,[[47,74],[253,74]],dim);
    box(ctx,70,75,171,10,'#1e3449');
    box(ctx,104,57,18,18,'#344c65');
    box(ctx,stop,60,14,15,'#344c65');
    path(ctx,[[134,24],[134,72]],steel,.8);
    component(ctx,x,y,pale);
    arrow(ctx,[189,44],[stop+7,55],steel);
    arrow(ctx,[83,46],[109,56],steel);
    text(ctx,'FIXED STOP',61,39);
    text(ctx,'SIDE GUIDE',222,39);
    text(ctx,'BASE DATUM',151,102,t>.62?green:pale);
    arrow(ctx,[151,90],[151,85],t>.62?green:steel);
  }
  function fixtureLoad(ctx,t) {
    slots.forEach((x,i)=>{
      const f=tween(t,.04+i*.28,.25+i*.28);
      box(ctx,x-31,29,62,48,f===1?'#1b3344':'#0c1723',f===1?green:dim);
      path(ctx,[[x-19,57],[x-19,68],[x+19,68],[x+19,57]],steel);
      if(f>0)component(ctx,x,65-20*(1-f),pale);
      text(ctx,'0'+(i+1),x,20);
      text(ctx,f===1?'SEATED':f>0?'LOADING':'EMPTY',x,97,f===1?green:pale);
    });
  }
  function loadingTimeline(ctx,t) {
    const x=85, width=192;
    const tracks=[['GRIP',.02,.21],['TRANSFER',.21,.55],['PLACE',.55,.79],['CONFIRM',.79,.98]];
    for(let repeat=0;repeat<3;repeat++){
      text(ctx,'PART '+(repeat+1),x+(repeat+.5)*width/3,15);
      path(ctx,[[x+repeat*width/3,20],[x+repeat*width/3,100]],dim);
    }
    tracks.forEach(([label,start,end],i)=>{
      const y=26+i*18;
      text(ctx,label,41,y+8);
      for(let repeat=0;repeat<3;repeat++){
        const left=x+(repeat+start)*width/3, size=(end-start)*width/3;
        box(ctx,left,y,size,10,'#192c41',steel);
        const fill=limit((t*3-repeat-start)/(end-start));
        if(fill>0)box(ctx,left,y,size*fill,10,i===3?green:'#869fb5',steel);
      }
    });
    path(ctx,[[x+t*width,21],[x+t*width,99]],pale,1.4);
  }
  function conveyor(ctx,t) {
    const line=(radius,color,width)=>{
      ctx.beginPath();ctx.moveTo(23,58+radius);ctx.lineTo(222,58+radius);
      ctx.arc(222,58,radius,Math.PI/2,-Math.PI/2,true);ctx.lineTo(23,58-radius);
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    };
    line(29,navy,22);line(19,steel,1.2);line(39,steel,1.2);
    const distance=t*(398+Math.PI*29);
    const point=d=>{
      if(d<199)return [23+d,87,0];
      if(d<199+Math.PI*29){
        const z=Math.PI/2-(d-199)/29;return [222+29*Math.cos(z),58+29*Math.sin(z),z-Math.PI/2];
      }
      return [222-(d-199-Math.PI*29),29,Math.PI];
    };
    for(let d=6;d<483;d+=13){const [x,y,a]=point(d);const dx=7*Math.sin(a),dy=7*Math.cos(a);path(ctx,[[x-dx,y+dy],[x+dx,y-dy]],dim);}
    arrow(ctx,[110,87],[126,87]);arrow(ctx,[126,29],[109,29]);
    box(ctx,31,17,24,24,'#162b3f',pale);text(ctx,'VISION',42,12);
    const [x,y,a]=point(distance);ctx.save();ctx.translate(x,y);ctx.rotate(a);
    box(ctx,-13,-7,26,14,'#49667d',pale);[-8,0,8].forEach(v=>box(ctx,v-2,-4,4,8,'#b3c4d0',navy));ctx.restore();
  }
  function vision(ctx,t) {
    box(ctx,51,12,198,76,'#0b2130',steel);
    path(ctx,[[59,23],[59,18],[73,18],[73,23]],pale);
    path(ctx,[[227,77],[242,77],[242,65]],pale);
    const move=-31*(1-tween(t,0,.28));
    [105,150,195].forEach((x,i)=>{
      const px=x+move;
      component(ctx,px,69,'#7998ab');
      if(t>.30+i*.15){
        box(ctx,px-16,36,32,36,'#57738320',green);
        path(ctx,[[px-21,55],[px+21,55]],green,.65);path(ctx,[[px,31],[px,75]],green,.65);
      }
    });
    if(t>.24&&t<.83) {
      const x=73+154*limit((t-.24)/.59), scan=ctx.createLinearGradient(x-13,0,x+4,0);
      scan.addColorStop(0,'#729cb700');scan.addColorStop(1,'#729cb76a');ctx.fillStyle=scan;ctx.fillRect(x-13,20,17,58);
      path(ctx,[[x,20],[x,78]],pale);
    }
    text(ctx,t<.24?'ACQUIRING FRAME':t<.43?'PRESENCE':t<.60?'POSITION':t<.83?'ORIENTATION':'PROPOSED OK / NG',150,101,t>.83?green:pale);
  }
  function inspectionLogic(ctx,t) {
    const A=[42,54], B=[111,54], C=[174,54], O=[242,26], N=[242,81];
    const good=t<.5, f=(t*2)%1;
    const route=good?O:N;
    arrow(ctx,A,B);arrow(ctx,B,C);
    arrow(ctx,C,O,good?green:dim);arrow(ctx,C,N,good?dim:amber);
    if(f<.3)dotAlong(ctx,A,B,f/.3);
    else if(f<.58)dotAlong(ctx,B,C,(f-.3)/.28);
    else dotAlong(ctx,C,route,(f-.58)/.31,good?green:amber);
    box(ctx,13,43,58,22,'#14273a');
    text(ctx,'ARRIVAL',42,58);
    box(ctx,84,43,54,22,'#14273a');
    text(ctx,'VERIFY',111,58);
    path(ctx,[[174,42],[186,54],[174,66],[162,54],[174,42]],pale);
    text(ctx,'OK · CONTINUE',242,13,green);
    text(ctx,'NG · INTERVENE',242,103,amber);
    dot(ctx,...O,5,good&&f>.87?green:dim);dot(ctx,...N,5,!good&&f>.87?amber:dim);
  }
  function pickShield(ctx,t) {
    const grip=tween(t,.22,.50), lift=tween(t,.53,.86);
    const jawY=22+20*tween(t,.04,.24)-28*lift;
    const jawGap=23-12*grip;
    box(ctx,100,84,100,11,'#1c3044');
    path(ctx,[[123,73],[123,84],[177,84],[177,73]],steel,2);
    box(ctx,133,jawY,34,12,'#314d66',pale);
    path(ctx,[[150,5],[150,jawY]],steel,4);
    for(const side of [-1,1]){
      const x=150+side*jawGap;
      path(ctx,[[150+side*14,jawY+12],[x,jawY+19],[x,jawY+31],[x-side*4,jawY+31]],pale,2.5);
    }
    cover(ctx,150,81-28*lift,pale);
    arrow(ctx,[214,76],[183,83]);
    arrow(ctx,[88,39],[127,52]);
    text(ctx,'GRIP JAWS',62,32);
    text(ctx,'FEEDER',232,73);
    text(ctx,t>.53?'SHIELD ACQUIRED':'SHIELD IN NEST',150,107,t>.53?green:pale);
  }
  function assembly(ctx,t) {
    const completed=slots.filter((_,i)=>t>=.27+i*.25).length;
    box(ctx,43,78,214,8,'#25384b');
    slots.forEach((x,i)=>{
      const f=tween(t,.04+i*.25,.27+i*.25);
      path(ctx,[[x,32],[x,73]],dim,.8);
      component(ctx,x,76,steel);
      cover(ctx,x,74-29*(1-f),f===1?green:pale);
      text(ctx,'0'+(i+1),x,19,f===1?green:pale);
    });
    text(ctx,completed+' / 3 SHIELDED',150,104,completed===3?green:pale);
  }
  function finalVerify(ctx,t) {
    const pass=t<.5, f=(t*2)%1;
    ['SHIELDS','ALIGNMENT','SEATING'].forEach((label,i)=>{
      const y=32+i*24, checked=f>.12+i*.14, failed=checked&&!pass&&i===2;
      box(ctx,37,y-12,14,14,'#13263a',checked?(failed?amber:green):dim);
      if(failed)path(ctx,[[40,y-9],[48,y-1],[44,y-5],[48,y-9],[40,y-1]],amber);
      else if(checked)path(ctx,[[40,y-5],[43,y-2],[49,y-9]],green,1.8);
      text(ctx,label,96,y);
    });
    path(ctx,[[145,43],[163,43],[163,65],[145,65]],steel);
    arrow(ctx,[163,54],[184,54]);
    const result=f>.55;
    box(ctx,190,33,101,43,'#13263a',result?(pass?green:amber):dim);
    text(ctx,result?(pass?'RELEASE':'INTERVENTION'):'CHECKING',240,59,result?(pass?green:amber):pale);
    text(ctx,'CONCEPTUAL OUTCOMES',153,103);
  }
  const moduleSets = [
    [
      ['Fixture locating principle','The base datum, fixed stop and side guide constrain the T-shaped part.',locating],
      ['Three-slot loading state','Each numbered slot changes from empty to seated in order.',fixtureLoad],
      ['Operation timing and sequence','Conceptual timing shows grip, transfer, placement and confirmation.',loadingTimeline],
    ],
    [
      ['Conveyor transfer','The loaded fixture follows the U-shaped conveyor toward inspection.',conveyor],
      ['Vision inspection','Proposed Cognex checks for presence, position, and orientation.',vision],
      ['Inspection decision logic','OK continues downstream. NG calls for rejection, rework, or intervention.',inspectionLogic],
    ],
    [
      ['Shield pickup principle','The gripper closes on the shield before lifting it clear of the feeder.',pickShield],
      ['Assembly completion states','One shield is seated on each of the three located components.',assembly],
      ['Final quality gate','Proposed final inspection routes the assembly to release or intervention.',finalVerify],
    ],
  ];
  let bottomStage = -1;
  let moduleCanvases = [];
  function renderBottom() {
    if (bottomStage===stage) return;
    bottomStage=stage;
    bottom.dataset.stage=stage;
    bottom.replaceChildren(...moduleSets[stage].map(([title,caption])=>{
      const card=document.createElement('article');
      const heading=document.createElement('h3');
      const canvas=document.createElement('canvas');
      const description=document.createElement('p');
      heading.textContent=title;
      canvas.width=600;canvas.height=220;canvas.setAttribute('aria-hidden','true');
      description.textContent=caption;
      card.append(heading,canvas,description);return card;
    }));
    moduleCanvases=[...bottom.querySelectorAll('canvas')].map(canvas=>canvas.getContext('2d'));
    if (!reduced.matches) {
      bottom.getAnimations().forEach(animation=>animation.cancel());
      bottom.animate([{opacity:.28,translate:'5px 0'},{opacity:1,translate:'0 0'}],{duration:550,easing:'ease-out'});
    }
  }
  function drawBottom() {
    const t=reduced.matches?.94:limit(elapsed/cycleTime[stage]);
    moduleCanvases.forEach((ctx,i)=>{
      ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,300,110);
      moduleSets[stage][i][2](ctx,t);
    });
  }

  function render(){
    renderBottom();
    const s=stages[stage];
    tabs.forEach((b,i)=>{b.id='carrier-tab-'+i;b.setAttribute('role','tab');b.setAttribute('aria-controls','carrier-operation');b.setAttribute('aria-selected',i===stage);b.tabIndex=i===stage?0:-1});
    root.dataset.operation=stage;root.dataset.feature=detail;
    const route='<svg class="cr-route" viewBox="13.5 43 613 274" aria-hidden="true"><path d="M166 291L461 275Q539 270 544 215Q546 159 468 147L139 176"/></svg>';
    const pins=stage===0?route+'<i class="cr-ring"></i>'+stations.map(([x,y,w,h,name],i)=>'<button class="cr-pin" data-pin="'+i+'" style="left:'+mapX(x)+'%;top:'+mapY(y)+'%" aria-label="'+(i+1)+' · '+name+'">'+(i+1)+'</button>').join(''):'';
    const evidence=(asset,classes,extra='')=>'<figure class="'+classes+'"><div class="cr-window"><div class="cr-plane"><img src="'+asset[0]+'" alt="'+asset[1]+'">'+extra+'</div></div><figcaption><span>'+asset[1]+'</span>'+inspect(asset)+'</figcaption></figure>';
    const selectRow=(items,key)=>'<div class="cr-select">'+buttons(items,key)+'</div>';
    let auxiliary=s.support;
    if(stage===2&&detail===0)auxiliary=['../carrier-ur5e.png','UR5e / Robot model'];
    if(stage===2&&detail===2)auxiliary=['carrier-shield-cad.bmp','Heat shield / Original Siemens CAD'];
    if(stage===2&&detail===4)auxiliary=['../carrier-tray-assembly.png','SUMCHX-400 / Tray subassembly'];
    if(stage===2&&detail===3)auxiliary=['../carrier-fixture-drawing.png','Fixture / Locating geometry'];
    const scene='<svg class="cr-scene" viewBox="-16 -15 350 163" aria-label="Illustrative '+s.steps.join(', ')+'" role="img">'+diagrams[stage]+'</svg>';
    const hero=evidence(s.main,'cr-main',pins);
    const mapControls=stage===0?'<div class="cr-map-tools" role="group" aria-label="Cell framing">'+['Overview','Station 01','Conveyor','Station 02'].map((name,i)=>'<button data-frame="'+(i-1)+'">'+name+'</button>').join('')+'</div>':'';
    const study='<div class="cr-study"><div class="cr-tools"><small>Illustrative sequence</small><button data-play></button><button data-replay>Replay</button></div>'+
      scene+(stage===1?selectRow(criteria,'criterion'):'')+'<div class="cr-steps">'+buttons(s.steps,'step')+'</div>'+
      (stage!==1?selectRow(['Seat 1','Seat 2','Seat 3'],'location'):'')+'</div>';
    const panel=q('.cr-content');panel.setAttribute('aria-labelledby',tabs[stage].id);
    const media=hero+(auxiliary?evidence(auxiliary,'cr-secondary'):'');
    const mediaControls=stage===0?mapControls:stage===2?selectRow(details,'detail'):'';
    panel.innerHTML='<div class="cr-media">'+media+mediaControls+'</div>'+
      '<div class="cr-copy"><div class="cr-kicker">Engineering overview</div>'+
      (stage===0?'<p class="cr-project-intro">'+overview+'</p>':'')+'<h3>'+s.title+'</h3><p>'+s.text+'</p>'+
      '<div class="cr-current"><span class="cr-kicker">Current step</span><span data-current></span></div>'+
      '<div class="cr-lower">'+study+'</div></div>';
    for(const [key,value] of [['criterion',criterion],['detail',detail]])mark(key,value);
    if(stage===0)selectStation(station);
    if(stage===1)root.querySelectorAll('[data-criterion]').forEach((b,i)=>b.title=criteriaNotes[i]);
    if(stage===2)root.querySelectorAll('[data-detail]').forEach((b,i)=>b.title=detailNotes[i]);
    step=-1;elapsed=0;sync();
  }
  const mapX = percent => (percent * 12.8 - 27) / 12.26;
  const mapY = percent => (percent * 7.2 - 86) / 5.48;
  function selectStation(i){
    station=i;stationTime=0;root.dataset.station=i;
    const plate=q('.cr-main .cr-plane');
    const ring=q('.cr-ring');
    ring.hidden=i<0;
    if(i>=0){
      const [x,y,w,h,title,note]=stations[i];
      // Clamp the framing to the shared bounds of both robots and the conveyor turn.
      plate.style.setProperty('--cr-pan-x',['-14.5%','-14%','-19%'][i]);
      plate.style.setProperty('--cr-pan-y',['-17%','-9%','-6%'][i]);
      Object.assign(ring.style,{left:mapX(x)+'%',top:mapY(y)+'%',width:w*1280/1226+'%',height:h*720/548+'%'});
      currentStep((i+1)+' / '+note);
      q('.cr-main figcaption span').textContent=title;
    }else{
      plate.style.setProperty('--cr-pan-x','0%');plate.style.setProperty('--cr-pan-y','0%');
      q('.cr-main figcaption span').textContent=stages[0].main[1];
      currentStep('Overview — Both robot stations share the conveyor loop.');
    }
    plate.style.setProperty('--cr-scale',i===-1?1:i===1?1.19:1.29);
    mark('frame',i);mark('pin',i);
  }
  function currentStep(text){
    const line=q('[data-current]');
    if(line.textContent===text)return;
    line.textContent=text;
    if(!reduced.matches)line.animate([{opacity:.35,transform:'translateY(2px)'},{opacity:1,transform:'none'}],{duration:290});
  }
  function draw(){
    drawBottom();
    const u=motionTime(),phase=u*3,i=Math.min(2,Math.floor(phase)),t=phase-i,e=t*t*(3-2*t);
    if(step!==i){
      step=i;root.querySelectorAll('[data-step]').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
      
    }
    if(stage===1)currentStep(i===1?criteriaNotes[criterion]:stages[1].notes[i]);
    if(stage===2)currentStep(stages[2].notes[i]);
    if(stage===1){
      const offset= i===0?16+128*e:144;
      move('[data-tray]',offset,0);
      q('[data-field]').style.opacity=i===1?.35+.3*t:.09;
      const symbol=[
        '<rect x="-14" y="-34" width="28" height="38" rx="3"/>',
        '<path d="M0 -38v42m-8-34 8-8 8 8"/>',
        '<path d="M-14 -10h28M0 -26v32"/><circle cy="-10" r="6"/>'
      ][criterion];
      const roi=q('[data-roi]');
      if(roi.dataset.mode!==String(criterion)){
        roi.innerHTML=[17,49,81].map(x=>at(x,108,symbol)).join('');roi.dataset.mode=criterion;
      }
      Array.from(roi.children).forEach((region,j)=>region.style.opacity=i===2||j===Math.min(2,Math.floor(t*3))?1:.16);
      move('[data-scan]',151+89*t,0);q('[data-scan]').style.opacity=i===1?.8:0;
      move('[data-roi]',offset,0);roi.style.opacity=i===0?0:i===2?.48:e;
      q('[data-message]').style.strokeDashoffset=i===2?80*(1-e):80;
      return;
    }
    root.querySelectorAll('[data-seat]').forEach((seat,j)=>seat.classList.toggle('cr-chosen',j===location));
    const ramp=(start,end)=>{const v=Math.max(0,Math.min(1,(u-start)/(end-start)));return v*v*(3-2*v)};
    const mix=(a,b,f)=>a+(b-a)*f;
    if(stage===2){
      // Oblique tool detail: all structural bases stay fixed. Only the cover travels.
      const target=75+78*location, seatY=62+5*location;
      const homeX=target+50,homeY=seatY-44;
      const x=mix(homeX,target,ramp(.03,.49));
      const y=homeY+8*ramp(.32,.52)+(seatY-homeY-8)*ramp(.52,.76);
      const release=ramp(.78,.84);
      const jaw=8+5*release;
      q('[data-jaws]').setAttribute('d','M-'+jaw+' -4v6h3M'+jaw+' -4v6h-3');
      move('[data-held]',x,y);
      const nextHome=75+78*((location+1)%3)+50;
      move('[data-wrist]',x+(nextHome-target)*ramp(.90,1),y-30*ramp(.82,.90)+(62+5*((location+1)%3)-44-(seatY-30))*ramp(.90,1));
      q('[data-guide]').setAttribute('d','M'+target+' '+(seatY-30)+'v45');
      root.querySelectorAll('[data-installed]').forEach((g,j)=>g.style.opacity=j<location?1:0);
    }else{
      // Pick with open jaws, close, lift vertically, translate, lower, release and retract.
      const pickup=106,target=seats[location],prev=seats[(location+2)%3];
      const x=mix(pickup,target,ramp(.32,.63));
      const y=114-32*ramp(.21,.32)+32*ramp(.64,.79);
      const wristX=u<.17?mix(prev,pickup,ramp(0,.15)):x;
      const wristY=y-28-23*(1-ramp(.10,.18))+23*(-ramp(.86,.98));
      const jaw=4+5*(1-ramp(.18,.21)+ramp(.80,.86));
      q('[data-jaws]').setAttribute('d','M-'+jaw+' -3v8h2M'+jaw+' -3v8h-2');
      const dx=wristX-37,dy=wristY-120,d=Math.hypot(dx,dy);
      const h=Math.sqrt(Math.max(0,125*125-d*d/4));
      const ex=37+dx/2+dy*h/d,ey=120+dy/2-dx*h/d;
      q('[data-arm]').setAttribute('d','M37 120L'+ex+' '+ey+'L'+wristX+' '+wristY);
      q('[data-shell]').setAttribute('d','M'+mix(37,ex,.16)+' '+mix(120,ey,.16)+'L'+mix(37,ex,.84)+' '+mix(120,ey,.84)+'M'+mix(ex,wristX,.16)+' '+mix(ey,wristY,.16)+'L'+mix(ex,wristX,.82)+' '+mix(ey,wristY,.82));
      q('[data-elbow]').setAttribute('cx',ex);q('[data-elbow]').setAttribute('cy',ey);
      move('[data-tool]',wristX,wristY);move('[data-held]',x,y);
      root.querySelectorAll('[data-seated]').forEach((g,j)=>g.style.opacity=j<location?1:0);
    }
    mark('location',location);
  }
  function move(selector,x,y){q(selector).setAttribute('transform','translate('+x+' '+y+')')}
  function mark(key,value){root.querySelectorAll('[data-'+key+']').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset[key])===value))}
  function tick(now){
    if(previous!==null){
      const delta=now-previous;
      elapsed+=Math.min(delta,100);
      if(stage===0){
        const inspecting=document.querySelector('dialog[open]')||
          root.querySelector('.cr-main:hover,.cr-map-tools:hover,.cr-main [data-pin]:focus-visible,.cr-map-tools :focus-visible');
        if(inspecting)stationTime=0;
        else if((stationTime+=delta)>=stationInterval)selectStation((station+1)%stations.length);
      }
      if(elapsed>=cycleTime[stage]){
        if(++completedCycles>=stageCycles[stage]) { activate((stage+1)%3); return; }
        elapsed%=cycleTime[stage];
        if(stage!==1)location=(location+1)%3;
      }
    }
    previous=now;draw();frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);previous=null;draw();q('[data-play]').textContent=paused?'Play':'Pause';
    if(visible&&!paused&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function activate(i){stage=i;station=-1;location=0;completedCycles=0;render()}
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-stage'))activate(+b.dataset.stage);
    else if(b.hasAttribute('data-location')){location=+b.dataset.location;elapsed=0;sync()}
    else if(b.hasAttribute('data-detail')){detail=+b.dataset.detail;render();q('[data-detail="'+detail+'"]').focus({preventScroll:true});if(detail===2||detail===3){elapsed=cycleTime[stage]*.79;sync()}}
    else if(b.hasAttribute('data-criterion')){criterion=+b.dataset.criterion;mark('criterion',criterion);elapsed=cycleTime[stage]*.55;sync()}
    else if(b.hasAttribute('data-frame'))selectStation(+b.dataset.frame);
    else if(b.hasAttribute('data-pin'))selectStation(+b.dataset.pin);
    else if(b.hasAttribute('data-play')){paused=!paused;sync()}
    else if(b.hasAttribute('data-replay')){elapsed=0;location=0;completedCycles=0;if(stage===0)selectStation(0);paused=reduced.matches;sync()}
    else if(b.hasAttribute('data-step')){const fraction=(+b.dataset.step+.45)/3;elapsed=cycleTime[stage]*(stage===1?fraction:initialHold+fraction*(1-initialHold-finalHold));sync()}
  });
  for(const event of ['pointerover','focusin'])root.addEventListener(event,e=>{if(e.target.matches('[data-pin]'))selectStation(+e.target.dataset.pin)});
  root.addEventListener('keydown',e=>{
    if(!tabs.includes(e.target))return;
    const i={ArrowRight:(stage+1)%3,ArrowLeft:(stage+2)%3,Home:0,End:2}[e.key];
    if(i!==undefined){e.preventDefault();activate(i);tabs[i].focus()}
  });
  render();
  const visibleAreas = new Set();
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visibleAreas.add(entry.target);
      else visibleAreas.delete(entry.target);
    });
    const next = visibleAreas.size > 0;
    if (next !== visible) {
      visible=next;
      sync();
    }
  });
  observer.observe(root);
  observer.observe(bottom);
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
  document.addEventListener('visibilitychange',sync);
})();
