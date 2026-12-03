(() => {
  const root = document.getElementById('puzzlebot');
  if (!root) return;
  const stages = [
  {
    "id": "architecture",
    "label": "Cell Architecture",
    "title": "Automated Packaging & Inspection Cell",
    "views": [
      {
        "main": [
          "pb-cell.png",
          "AutoKit Cell / proposed workstation"
        ],
        "text": "Developed as an industrial automation concept, this workcell integrates robotic packaging, Cognex vision inspection, conveyor transfer and palletizing into a coordinated production process.",
        "support": [
          "anatomy-review/pb-station-plan-english.png",
          "Numbered station plan"
        ]
      }
    ],
    "equipment": [
      [
        "IRB 1200",
        22,
        49,
        14,
        16,
        "Equipment 02 · IRB 1200",
        "Handles components at the feeders and conveyor."
      ],
      [
        "Conveyor",
        44,
        39,
        22,
        12,
        "Equipment 03 · Conveyor",
        "Transfers boxes between packaging and inspection."
      ],
      [
        "IRB 1300",
        62,
        44,
        17,
        16,
        "Equipment 06 · IRB 1300",
        "Palletizes accepted boxes with the vacuum tool."
      ],
      [
        "Pallet",
        66,
        57,
        21,
        13,
        "Equipment 07 · Pallet",
        "Collects accepted boxes for removal."
      ]
    ]
  },
  {
    "id": "robots",
    "label": "Robot Selection",
    "title": "Why these two robots?",
    "views": [
      {
        "main": [
          "anatomy-review/pb-1200-envelope.png",
          "ABB IRB 1200 / operating envelope"
        ],
        "text": "The IRB 1200 was selected to pack components at the feeder and conveyor. Its specified reach is 0.9 m and its rated payload is 5 kg.",
        "support": [
          "pb-irb1300-reach.png",
          "IRB 1200 / reach and load limits"
        ],
        "label": "IRB 1200",
        "note": [
          "Packaging · IRB 1200",
          "Inspect the operating envelope and corresponding load chart."
        ]
      },
      {
        "label": "IRB 1300",
        "main": [
          "anatomy-review/pb-1300-envelope.png",
          "ABB IRB 1300 / operating envelope"
        ],
        "support": [
          "pb-irb1200-reach.png",
          "IRB 1300 / reach and load limits"
        ],
        "text": "The IRB 1300-7/1.4 was selected to stack closed boxes across the 1 × 1.2 m pallet. Its specified reach is 1.4 m and its rated payload is 7 kg.",
        "note": [
          "Palletizing · IRB 1300",
          "Inspect the operating envelope and corresponding load chart."
        ]
      }
    ]
  },
  {
    "id": "grippers",
    "label": "Gripper Design",
    "title": "How does each tool handle its load?",
    "views": [
      {
        "main": [
          "pb-electric-gripper.png",
          "Packaging / electric gripper CAD"
        ],
        "text": "The electric packaging tool is based on the SCHUNK EZU 30. Its aluminum 6061 fingers use shaped contact surfaces to hold delicate kit components.",
        "support": [
          "pb-electric-gripper.png",
          "Packaging / electric gripper CAD"
        ],
        "label": "Electric Gripper",
        "note": [
          "Finger contact",
          "The shaped fingers contact individual kit components."
        ]
      },
      {
        "label": "Vacuum Gripper",
        "main": [
          "pb-vacuum-gripper.png",
          "Palletizing / vacuum gripper CAD"
        ],
        "support": [
          "pb-vacuum-gripper.png",
          "Palletizing / vacuum gripper CAD"
        ],
        "text": "The pneumatic palletizing tool uses nitrile suction cups on a stainless-steel structure to lift closed cardboard boxes. Physical load and durability tests remained future work.",
        "note": [
          "Vacuum contact",
          "The suction cups distribute contact across the box surface."
        ]
      }
    ]
  },
  {
    "id": "vision",
    "label": "Vision Inspection",
    "title": "What does the inspection catch?",
    "views": [
      {
        "main": [
          "anatomy-review/pb-component-inspection-results.png",
          "In-Sight / component inspection results"
        ],
        "text": "Two proposed In-Sight 2800 stations check component presence and orientation, then label presence and QR readability. The kit screenshot shows a failed component match among the detected features.",
        "support": [
          "anatomy-review/pb-component-inspection-results.png",
          "In-Sight / component inspection results"
        ],
        "label": "Kit contents",
        "frameRatio": 1.8768328445747802,
        "region": [
          85,
          35,
          23,
          3.7
        ],
        "note": [
          "Component result",
          "The red “Component” row identifies the failed pattern match."
        ]
      },
      {
        "label": "Box label",
        "frameRatio": 1.671018276762402,
        "main": [
          "anatomy-review/pb-label-qr-inspection.png",
          "In-Sight / label and QR inspection"
        ],
        "support": [
          "anatomy-review/pb-label-qr-inspection.png",
          "In-Sight / label and QR inspection"
        ],
        "text": "The label inspection checks identification marks and QR readability. In this recorded example the QR pattern is present and the logo pattern is missing.",
        "note": [
          "Label region",
          "The label and QR are visible on the lower-right face of the box."
        ]
      }
    ]
  },
  {
    "id": "simulation",
    "label": "Simulation & Results",
    "title": "Did the cell meet the batch target?",
    "views": [
      {
        "main": [
          "anatomy-review/pb-studio-workcell.jpg",
          "RobotStudio / simulated packaging cell"
        ],
        "text": "The target was to pack 18 kits in less than nine minutes. RobotStudio completed the batch in 8 minutes 24 seconds. Physical production throughput and tooling durability still require validation."
      }
    ],
    "batch": {
      "kits": 18,
      "seconds": 504,
      "limit": 540
    }
  }
];
  const nav = root.querySelector('.step-nav');
  const main = root.querySelector('.system-image');
  const evidence = root.querySelector('.evidence');
  const secondary = evidence.querySelector('img');
  const caption = root.querySelector('.system-view figcaption');
  const description = root.querySelector('.description');
  const markers = root.querySelector('.markers');
  const plate = document.createElement('div');
  plate.className = 'pb-plate';
  const trigger = main.closest('.inspect-main');
  trigger.before(plate);
  plate.append(trigger, markers);
  const options = document.createElement('div');
  options.className = 'pb-options';
  evidence.before(options);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scenes = [...root.querySelectorAll('.pb-strip button')];
  const annotation=document.createElement('p');
  annotation.className='pb-annotation';annotation.id='pb-equipment-detail';
  options.after(annotation);
  const timing=document.createElement('figure');
  timing.className='pb-timing';
  evidence.after(timing);
  const selections = new Map();
  let selectedEquipment=0, selectionTimer, selectEquipment, process;
  let paused=false, robotsPreloaded=false;
  const playback=document.createElement('button');
  playback.type='button';
  playback.className='pb-playback';
  options.before(playback);

  const architectureView = stages[0].views[0];
  let exchangeAnimations = [];
  let architectureVisible = false;

  function setImageRole(role, motion = true) {
    if (root.dataset.imageRole === role) return;
    exchangeAnimations.forEach(animation => animation.cancel());
    root.dataset.imageRole = role;

    const [primary, supporting] = role === 'plan'
      ? [architectureView.support, architectureView.main]
      : [architectureView.main, architectureView.support];
    main.src = '../' + primary[0];
    caption.textContent = main.alt = primary[1];
    secondary.src = '../' + supporting[0];
    secondary.alt = supporting[1];
    evidence.querySelector('span').textContent = supporting[1] + ' \u2197';

    if (!motion || reduced.matches) return;
    exchangeAnimations = [main, secondary].map(image =>
      image.animate([{opacity: .3}, {opacity: 1}], {duration: 500, easing: 'ease-out'})
    );
  }

  new IntersectionObserver(([entry]) => {
    architectureVisible = entry.isIntersecting;
    if (root.dataset.stage === 'architecture') syncPlayback();
  }, {threshold:.2}).observe(plate.parentElement);

  const rotatingViews = new Map([['robots',3000],['grippers',3600],['vision',3600]]);
  const isEvidenceTab = id => id==='grippers' || id==='vision';

  function syncPlayback(delay) {
    const id=root.dataset.stage;
    const interval=rotatingViews.get(id) ?? 3000;
    clearTimeout(selectionTimer);
    const blocked=paused || reduced.matches || document.hidden || Boolean(document.querySelector('dialog[open]')) || (id==='architecture' && !architectureVisible);
    process?.paused(blocked || root.dataset.imageRole==='plan');
    root.classList.toggle('pb-paused',blocked);
    playback.hidden=reduced.matches || id!=='architecture' && !rotatingViews.has(id);
    playback.textContent=paused?'Play autoplay':'Pause autoplay';
    if(blocked || playback.hidden)return;
    selectionTimer=setTimeout(()=>{
      if (id === 'architecture') {
        if (root.dataset.imageRole === 'plan') {
          setImageRole('cell');
          process?.seek(0);
          selectEquipment(0);
        } else if (selectedEquipment === 3) {
          setImageRole('plan');
          syncPlayback(9000);
          return;
        } else {
          selectEquipment(selectedEquipment + 1);
        }
      } else {
        changeView(id,1-(selections.get(id) ?? 0));
      }
      syncPlayback();
    },delay ?? (id==='architecture' && root.dataset.imageRole==='plan' ? 9000 : interval));
  }
  playback.onclick=()=>{paused=!paused;syncPlayback();};
  const inspector=new MutationObserver(records=>{
    if(records.some(record=>record.target instanceof HTMLDialogElement))syncPlayback();
  });
  inspector.observe(document.body,{attributes:true,subtree:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',()=>syncPlayback());
  reduced.addEventListener('change',()=>{
    if (reduced.matches && root.dataset.stage==='architecture') setImageRole('cell',false);
    syncPlayback();
  });
  const strip=root.querySelector('.pb-strip');
  function animate(el, frames, duration, delay=0) {
    if (!reduced.matches) el.animate(frames,{duration,delay,easing:'ease-in-out',fill:'backwards'});
  }
  const visibleScenes=new Set();
  let motionContext, loops=[];
  function buildMotion(){
    if(motionContext || reduced.matches)return;
    motionContext=gsap.context(()=>{
      loops=scenes.map(()=>gsap.timeline({paused:true,repeat:-1,defaults:{ease:'sine.inOut'}}));
      const [handle,inspect,deliver]=loops;
      const find=s=>strip.querySelector(s);
      const all=s=>strip.querySelectorAll(s);
      // The CAD plates stay rigid. Only the opposing vectors and contact marks move.
      handle.fromTo(all('.pb-jaw-a,.pb-jaw-b'),{opacity:0},{opacity:1,duration:.35},.15)
        .fromTo(find('.pb-jaw-a'),{x:-14,y:-12},{x:9,y:8,yoyo:true,repeat:1,duration:.75},.3)
        .fromTo(find('.pb-jaw-b'),{x:14,y:12},{x:-9,y:-8,yoyo:true,repeat:1,duration:.75},.3)
        .fromTo(find('.pb-contact'),{opacity:0},{opacity:1,yoyo:true,repeat:1,duration:.48},.84)
        .to(all('.pb-jaw-a,.pb-jaw-b'),{opacity:0,duration:.35},1.8)
        .to(find('.film-0 .pb-second'),{opacity:1,duration:.65},2.45)
        .fromTo(all('.pb-cups ellipse'),{scale:1.25,opacity:0,transformOrigin:'50% 50%'},{scale:1,opacity:1,duration:.7,repeat:3,yoyo:true},3.15)
        .to(find('.film-0 .pb-second'),{opacity:0,duration:.65},6.1);
      function scan(line,distance,start){
        inspect.fromTo(line,{opacity:0,y:0},{opacity:1,duration:.2},start)
          .to(line,{y:distance,duration:1.45},start+.16)
          .to(line,{opacity:0,duration:.25},start+1.55);
      }
      scan(find('.pb-scan'),245,.18);
      inspect.fromTo(all('.pb-detect circle'),{opacity:0},{opacity:1,duration:.32,stagger:.13},.5)
        .to(all('.pb-detect circle'),{opacity:0,duration:.4},2.25)
        .to(find('.film-1 .pb-second'),{opacity:1,duration:.65},2.85);
      scan(find('.pb-label-scan'),66,3.62);
      inspect.fromTo(find('.pb-label-target'),{opacity:0},{opacity:1,duration:.6},4.25)
        .to(find('.pb-label-target'),{opacity:0,duration:.4},5.8)
        .to(find('.film-1 .pb-second'),{opacity:0,duration:.65},6.25);
      const route=find('.pb-flow'),dot=find('.pb-runner'),length=route.getTotalLength();
      const progress={distance:0};
      deliver.fromTo(dot,{opacity:0},{opacity:1,duration:.35},0)
        .fromTo(progress,{distance:0},{distance:length,duration:5.5,ease:'none',onUpdate(){
          const point=route.getPointAtLength(progress.distance);
          dot.setAttribute('cx',point.x);dot.setAttribute('cy',point.y);
        }},.35)
        .fromTo(route,{strokeDashoffset:1},{strokeDashoffset:0,duration:5.5,ease:'none'},.35);
      all('.pb-stations circle').forEach((station,i)=>{
        deliver.fromTo(station,{opacity:0},{opacity:1,duration:.4},[0,1.9,2.45,3.7,5.45][i]);
      });
      deliver.to([dot,route,...all('.pb-stations circle')],{opacity:0,duration:.55},6.2)
        .set(route,{opacity:1,strokeDashoffset:1},6.75);
    },strip);
  }
  function syncMotion(){
    if(reduced.matches){
      motionContext?.revert();motionContext=null;loops=[];return;
    }
    if(visibleScenes.size && !document.hidden)buildMotion();
    loops.forEach((loop,i)=>loop.paused(document.hidden || !visibleScenes.has(scenes[i])));
  }
  function enterStage(){
    loops.forEach(loop=>loop.pause(0));
    syncMotion();
  }
  function reveal() {
    [main,secondary].forEach(img=>{
      img.getAnimations().forEach(a=>a.cancel());
      animate(img,[{opacity:.6,transform:'translateY(4px)'},{opacity:1,transform:'none'}],320);
    });
  }
  function sizePlate(){if(main.naturalWidth && root.dataset.imageRole!=='plan')plate.style.setProperty('--pb-ratio', main.dataset.frameRatio || main.naturalWidth/main.naturalHeight);}
  main.addEventListener('load',sizePlate);
  function highlight(x,y,w,h) {
    markers.querySelector('.pb-region')?.remove();
    const region=document.createElement('i');
    region.className='pb-region';region.setAttribute('aria-hidden','true');
    Object.assign(region.style,{left:(x-w/2)+'%',top:(y-h/2)+'%',width:w+'%',height:h+'%'});
    markers.prepend(region);
    animate(region,[{opacity:.2},{opacity:1}],320);
  }
  function note(title,text){
    annotation.replaceChildren();
    const name=document.createElement('b');name.textContent=title;
    const detail=document.createElement('span');detail.textContent=text;
    annotation.append(name,detail);
  }
  const plane=plate.parentElement;
  const rails=document.createElement('div');
  rails.className='pb-equipment-rails';
  rails.id='pb-equipment-rails';
  rails.setAttribute('role','status');
  rails.setAttribute('aria-atomic','true');
  rails.innerHTML='<div class="pb-identity"><small></small><strong></strong></div><p class="pb-function"></p>';
  const identity=rails.firstElementChild;
  const role=rails.lastElementChild;
  let railMotion;
  function fitEquipmentRails(){
    if(!rails.isConnected)return;
    const gutter=(plane.clientWidth-plate.getBoundingClientRect().width)/2;
    rails.style.setProperty('--rail-width',Math.max(0,gutter)+'px');
    const minGutter = root.dataset.imageRole === 'plan' ? 100 : 145;
    rails.classList.toggle('below-image',gutter<minGutter || matchMedia('(max-width:780px)').matches);
  }
  const railObserver=new ResizeObserver(fitEquipmentRails);
  railObserver.observe(plane);
  railObserver.observe(plate);
  function equipment(stations){
    plane.append(rails);
    fitEquipmentRails();
    let initialized=false;
    stations.forEach(([label,x,y,,,name],i)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=label;button.setAttribute('aria-controls',rails.id);
      button.style.left=x+'%';button.style.top=y+'%';
      button.setAttribute('aria-label',name);button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        setImageRole('cell');
        selectEquipment(i);
        syncPlayback(6000);
      };
      markers.append(button);
      animate(button,[{opacity:0},{opacity:1}],220,i*70);
    });
    selectEquipment=i=>{
      const [label,x,y,w,h,name,text]=stations[i];
      const button=markers.querySelectorAll('button')[i];
      if(initialized && selectedEquipment===i)return;
      selectedEquipment=i;
      railMotion?.kill();
      const parts=[identity,role];
      const update=()=>{
        markers.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
        highlight(x,y,w,h);
        identity.querySelector('small').textContent=name.split(' · ')[0];
        identity.querySelector('strong').textContent=label;
        role.textContent=text;
      };
      if(!initialized || reduced.matches){
        gsap.set(parts,{clearProps:'opacity,transform'});
        update();
      }else{
        railMotion=gsap.timeline()
          .to(parts,{opacity:0,duration:.15})
          .call(update)
          .fromTo(parts,{opacity:0,y:5},{opacity:1,y:0,duration:.28,ease:'power2.out',immediateRender:false});
      }
      initialized=true;
    };
    selectEquipment(selectedEquipment);
  }
  const tabs = new Map();
  const panel=root.querySelector('.explore-grid');
  nav.setAttribute('role','tablist');
  panel.id='pb-stage-panel';
  panel.setAttribute('role','tabpanel');
  panel.tabIndex=0;
  function positionUnderline(){
    const tab=nav.querySelector('[aria-selected="true"]');
    if(!tab)return;
    nav.style.setProperty('--tab-left',tab.offsetLeft+'px');
    nav.style.setProperty('--tab-width',tab.offsetWidth+'px');
  }
  new ResizeObserver(positionUnderline).observe(nav);
  function renderBatch(batch) {
    const clock = seconds => Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
    timing.innerHTML = `<figcaption>RobotStudio / ${batch.kits}-kit batch</figcaption>
      <p><strong>${clock(batch.seconds)}</strong> simulated <span>${clock(batch.limit)} target limit</span></p>
      <div class="pb-time-track"><i></i></div><small>${batch.limit-batch.seconds} s inside target · ${batch.seconds/batch.kits} s/kit average</small>`;
    const bar = timing.querySelector('i');
    bar.style.width = (100*batch.seconds/batch.limit)+'%';
    animate(bar,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],1250);
  }
  function updateView(view) {
    if (view.frameRatio) main.dataset.frameRatio = view.frameRatio;
    else delete main.dataset.frameRatio;
    main.src='../'+view.main[0];
    caption.textContent=main.alt=view.main[1];
    description.textContent=view.text;
    annotation.replaceChildren();
    evidence.hidden=!view.support;
    const credit=evidence.querySelector('span');
    if(view.support){
      secondary.src='../'+view.support[0];
      secondary.alt=view.support[1];
      credit.textContent=view.support[1]+' ↗';
    }else{
      secondary.removeAttribute('src');
      secondary.alt='';credit.textContent='';
    }
    if(view.note)note(...view.note);
  }

  function changeView(id,index) {
    if(root.dataset.stage!==id || index===(selections.get(id) ?? 0))return;
    const view=stages.find(stage=>stage.id===id).views[index];
    const evidenceTab=isEvidenceTab(id);
    [main,secondary].forEach(img=>{
      img.parentElement.querySelector('.pb-outgoing')?.remove();
      if(reduced.matches || !img.complete || !img.naturalWidth)return;
      const copy=img.cloneNode();
      copy.classList.add('pb-outgoing');
      copy.alt='';
      copy.removeAttribute('tabindex');
      copy.setAttribute('aria-hidden','true');
      Object.assign(copy.style,{
        inset:`${img.offsetTop}px auto auto ${img.offsetLeft}px`,
        width:`${img.offsetWidth}px`,height:`${img.offsetHeight}px`
      });
      img.after(copy);
      const fade=copy.animate([{opacity:1},{opacity:0,transform:evidenceTab?'translateY(-3px)':'none'}],{duration:340,easing:'ease-in-out'});
      fade.finished.then(()=>copy.remove(),()=>copy.remove());
    });
    selections.set(id,index);
    updateView(view);
    if(evidenceTab){
      markers.replaceChildren();
      if(view.region)highlight(...view.region);
      [description,annotation,caption,evidence.querySelector('span')].forEach(el=>{
        el.getAnimations().forEach(animation=>animation.cancel());
        animate(el,[{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],320);
      });
    }
    [...options.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  }

  function buildProcess(list) {
    const layer=document.createElementNS('http://www.w3.org/2000/svg','svg');
    layer.classList.add('pb-process-layer');
    layer.setAttribute('viewBox','0 0 100 100');
    layer.setAttribute('preserveAspectRatio','none');
    layer.setAttribute('aria-hidden','true');
    layer.innerHTML=`
      <g data-process="pack"><circle cx="22" cy="49" r="8"/><path pathLength="1" d="M14 61L22 57L35 49"/><rect x="12" y="59" width="4" height="4" class="pb-pack-part"/></g>
      <g data-process="inspect"><path d="M35 31H53V38H35Z"/><path class="pb-process-scan" d="M35 32H53"/><circle class="pb-process-check" cx="40" cy="35" r="1"/><circle class="pb-process-check" cx="48" cy="35" r="1"/></g>
      <g data-process="palletize"><circle cx="62" cy="44" r="8"/><path pathLength="1" d="M59 47Q60 56 66 63"/><rect x="57" y="45" width="4" height="4" class="pb-pallet-box"/><path class="pb-process-check" d="m68 64 2 2 4-5"/></g>`;
    markers.append(layer);
    const phases=['pack','inspect','palletize'];
    const show=index=>{
      layer.dataset.active=phases[index];
      [...list.children].forEach((item,i)=>item.classList.toggle('pb-process-active',i===index));
    };
    show(0);
    process=gsap.timeline({paused:true,repeat:-1}).to({}, {duration:9})
      .call(()=>show(1),[],3).call(()=>show(2),[],6).call(()=>show(0),[],9);
  }

  function render(stage) {
    if(stage.id==='robots' && root.dataset.stage!=='robots'){
      selections.set('robots',0);
      if(!robotsPreloaded){
        const alternate=stage.views[1];
        for(const path of [alternate.main[0],alternate.support[0]]) new Image().src='../'+path;
        robotsPreloaded=true;
      }
    }
    if(stage.id==='architecture' && root.dataset.stage!=='architecture') selectedEquipment=0;
    process?.kill();
    process=undefined;
    const selected = selections.get(stage.id) ?? 0;
    railMotion?.kill();
    rails.remove();
    exchangeAnimations.forEach(animation => animation.cancel());
    exchangeAnimations = [];
    if (stage.id === 'architecture') root.dataset.imageRole = 'cell';
    else delete root.dataset.imageRole;
    root.dataset.stage=stage.id;
    root.querySelectorAll('.pb-outgoing').forEach(copy=>copy.remove());
    const view = stage.views[selected];
    if(isEvidenceTab(stage.id))new Image().src='../'+stage.views[1-selected].main[0];
    tabs.forEach((tab,id)=>{
      const active=stage.id===id;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
    });
    panel.setAttribute('aria-labelledby',tabs.get(stage.id).id);
    positionUnderline();
    root.querySelector('.stage-id').textContent='ENGINEERING OVERVIEW';
    root.querySelector('.explanation h2').textContent=stage.title;
    root.querySelector('.pb-objective')?.remove();
    root.querySelector('.pb-workflow')?.remove();
    markers.replaceChildren(); options.replaceChildren();
    if(stage.id==='architecture'){
      const objective=document.createElement('div');
      objective.className='pb-objective';
      objective.innerHTML='<strong>Engineering Objective</strong><span>Coordinate robotic handling and machine-vision inspection within an integrated packaging cell.</span>';
      root.querySelector('.system-view').append(objective);
      const workflow=document.createElement('ol');
      workflow.className='pb-workflow';
      workflow.setAttribute('aria-label','Packaging cell workflow');
      const steps=[
        ['01','Pack','ABB IRB 1200 handles components and assembles kits.','M2 17l9-5 9 5-9 5z M2 17v7l9 5 9-5v-7 M11 22v7 M7 2h9v5l-2 3m-7-8v5l2 3'],
        ['02','Inspect','Cognex vision stations verify kit contents and labeling.','M2 10h5l2-4h8l2 4h6v14H2z M18 17a5 5 0 1 1-10 0 5 5 0 0 1 10 0'],
        ['03','Palletize','ABB IRB 1300 handles accepted boxes.','M2 25h24m-22 3v-3m10 3v-3m10 3v-3 M3 15h9v8H3z M15 15h9v8h-9z M9 5h9v8H9z']
      ];
      workflow.innerHTML=steps.map(([number,label,role,path])=>`<li><div><svg viewBox="0 0 30 30" aria-hidden="true"><path d="${path}"/></svg><strong>${number} — ${label}</strong></div><p>${role}</p></li>`).join('');
      description.after(workflow);
      buildProcess(workflow);
    }
    annotation.removeAttribute('aria-live');
    timing.replaceChildren();
    timing.hidden=!stage.batch;
    updateView(view);
    if(stage.batch)renderBatch(stage.batch);
    if(stage.equipment)equipment(stage.equipment);
    if(view.region)highlight(...view.region);
    if(stage.views.length>1)stage.views.forEach((variant,j)=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=variant.label;
      button.setAttribute('aria-pressed',String(selected===j));
      button.onclick=()=>{
        changeView(stage.id,j);
        syncPlayback(6000);
      };
      options.append(button);
    });
    sizePlate();reveal();
    enterStage();
    syncPlayback();
  }
  stages.forEach((stage,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=stage.label;
    button.id='pb-tab-'+stage.id;
    button.setAttribute('role','tab');
    button.setAttribute('aria-controls',panel.id);
    button.onclick=()=>{
      if(root.dataset.stage!==stage.id)render(stage);
      const left=button.offsetLeft, right=left+button.offsetWidth;
      if(left<nav.scrollLeft || right>nav.scrollLeft+nav.clientWidth)
        nav.scrollTo({left:left<nav.scrollLeft?left:right-nav.clientWidth,behavior:reduced.matches?'instant':'smooth'});
    };
    button.onkeydown=event=>{
      const count=stages.length;
      const next={ArrowLeft:(i+count-1)%count,ArrowRight:(i+1)%count,Home:0,End:count-1}[event.key];
      if(next===undefined)return;
      event.preventDefault();
      const target=tabs.get(stages[next].id);
      target.focus({preventScroll:true});
      target.click();
    };
    tabs.set(stage.id,button);
    nav.append(button);
  });
  const motionObserver=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting)visibleScenes.add(entry.target);
      else visibleScenes.delete(entry.target);
    });
    syncMotion();
  });
  scenes.forEach((scene,i)=>{
    const activity=()=>loops[i]?.timeScale(scene.matches(':hover,:focus-visible')?1.16:1);
    for(const event of ['pointerenter','pointerleave','focus','blur'])scene.addEventListener(event,activity);
    scene.onclick=()=>{loops[i]?.pause(0);syncMotion();};
    motionObserver.observe(scene);
  });
  document.addEventListener('visibilitychange',syncMotion);
  reduced.addEventListener('change',syncMotion);
  window.addEventListener('pagehide',()=>{
    motionObserver.disconnect();visibleScenes.clear();
    motionContext?.revert();motionContext=null;loops=[];
  });
  window.addEventListener('pageshow',()=>scenes.forEach(scene=>motionObserver.observe(scene)));
  render(stages[0]);
  requestAnimationFrame(()=>{nav.dataset.ready="";});
})();
