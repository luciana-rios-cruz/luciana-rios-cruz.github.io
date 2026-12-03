const studies = {
  cell: [
    {label:'Load components', point:[39,71], radius:[15,24], title:'Three parts, one fixture.', text:'The first UR5e loads three T-shaped components into a dedicated fixture. Its locating features constrain part position for transfer.', file:'carrier-fixture-model.png', caption:'Inspect the three-position fixture CAD'},
    {label:'Transfer and verify', point:[85,55], radius:[17,34], title:'Move the loaded fixture.', text:'The U-shaped conveyor carries the fixture to a proposed Cognex In-Sight 2800 checkpoint for presence and orientation checks.', file:'carrier-vision-checkpoint.png', caption:'Inspect the separate vision checkpoint model'},
    {label:'Place heat shields', point:[55,37], radius:[15,24], title:'Coordinate the second robot.', text:'The second UR5e places one heat shield on each component. The proposal calls for a final alignment check before downstream transfer.', file:'carrier-robot-gripper.png', caption:'Inspect the handling tool concept'}
  ],
  vision: [
    {label:'Detect',title:'Locate the workpiece.',text:'Cognex pattern, circle and edge tools locate the part relative to a fixed conveyor sensor plate. I configured edge detection and distance measurements.', view:'mv-orientation.png',alt:'Cognex edge and circle tools measuring the workpiece against the fixed reference',file:'mv-detection-results.png',caption:'Inspect the Cognex detection results'},
    {label:'Calibrate',title:'Convert pixels to distance.',text:'I established a scale of 70.172 pixels per 10 mm. Multiplying image distances by approximately 0.1425 converts pixels into millimetres.',view:'mv-calibration-setup.png',alt:'Cognex In-Sight calibration settings',file:'mv-calibration-setup.png',supportAlt:'Checkerboard calibration pattern beside the equipment',caption:'Inspect the reference measurement'},
    {label:'Transform',title:'Resolve the gripper angle.',text:'The team calculated orientation from center-to-corner displacement using atan2 and a 45° reference correction. I helped align camera and robot offsets.',view:'anatomy-review/mv-rotated-workpiece.jpg',alt:'Rotated workpiece in Cognex In-Sight Vision Suite with a 19.8° angle measurement',file:'anatomy-review/camera-to-robot-transformation.png',caption:'CAMERA-TO-ROBOT COORDINATE TRANSFORMATION',evidenceAlt:'Illustrative calculation: camera coordinates shift by +100 mm in X and +50 mm in Y. Adding the 45° reference correction to the measured 19.8° gives a calculated gripper angle of 64.8°.'},
    {label:'Transmit',title:'Hand off the target pose.',text:'A Python TCP server on port 3000 receives a flag, X, Y and angle from the camera. It parses the message and checks robot availability.',view:'mv-python-server.png',alt:'Python communication implementation',file:'anatomy-review/Registro de mediciones en consola.png',caption:'TCP DATA TRANSMISSION',evidenceAlt:'Illustrative reconstruction of three TCP measurement blocks. The 19.8° angle comes from a separate Cognex screenshot.'},
    {label:'Execute',title:'Approach, pick and release.',text:'The xArm approaches above the part, adjusts yaw, descends, grips, lifts and releases at the destination. The team tested aligned and rotated parts in physical pick-and-place cycles.',view:'anatomy-review/vision-pick-place.jpg',alt:'xArm gripper handling the workpiece above the conveyor in the project demonstration',file:'anatomy-review/mv-robot-handling-horizontal.png',caption:'Robot handling sequence',evidenceAlt:'Horizontal robot handling flowchart from PC-robot communication through workpiece placement and the return loop'}
  ]
};

function mountExplorer(root) {
  const mode = root.dataset.explorer;
  const stages = studies[mode] ?? window.portfolioStudies?.[mode];
  const spatial = mode === 'cell';
  root.innerHTML = `<div class="step-nav" aria-label="Choose an engineering stage"></div>
    <div class="explore-grid"><figure class="system-view"><div class="image-plane"><img class="system-image" alt=""><div class="markers"></div></div>
    <figcaption></figcaption></figure><aside class="explanation" aria-live="polite"><p class="micro stage-id"></p><h2></h2><p class="description"></p>
    <button class="evidence"><img alt=""><span></span></button></aside></div>
    <dialog aria-label="Technical evidence"><button class="close">Close ×</button><img alt=""></dialog>`;
  const image = root.querySelector('.system-image');
  const ring = document.createElement('span');
  ring.className = 'highlight';
  if (spatial) root.querySelector('.markers').append(ring);
  const choices = [], pins = [];
  const illuminatedTabs = ['vision','control','learning'].includes(mode);
  const nav = root.querySelector('.step-nav');
  const panel = root.querySelector('.explore-grid');
  function positionUnderline(){
    const active = choices[selected];
    nav.style.setProperty('--tab-left',active.offsetLeft+'px');
    nav.style.setProperty('--tab-width',active.offsetWidth+'px');
  }
  if(illuminatedTabs){
    nav.setAttribute('role','tablist');
    panel.id=mode+'-stage-panel';
    panel.setAttribute('role','tabpanel');
    panel.tabIndex=0;
  }
  const detail = root.querySelector('.explanation');
  const evidence = root.querySelector('.evidence');
  const dialog = root.querySelector('dialog');
  const vision = root.closest('#machine-vision');
  const exchangeStages = new Set(['Calibrate', 'Transform', 'Transmit', 'Execute']);
  const supportingImage = evidence.querySelector('img');
  const supportingCaption = evidence.querySelector('span');
  const primaryCaption = root.querySelector('figcaption');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let transmitCode;
  let calibrationPair;
  let calibrationSupportFrame;
  let exchangeTimer;
  let exchangeAnimations = [];
  let visible = false;

  function showTransmitCode(show) {
    if (show && !transmitCode) {
      transmitCode = document.createElement('span');
      transmitCode.className = 'vision-transmit-code';
      for (const [file, alt] of [
        ['mv-transmit-robot-setup.png', 'Python code initializing the xArm and robot state'],
        ['mv-transmit-tcp-setup.png', 'Python code setting up the TCP server and accepting a connection']
      ]) {
        const crop = document.createElement('img');
        crop.src = file;
        crop.alt = alt;
        transmitCode.append(crop);
      }
      image.after(transmitCode);
    }
    if (transmitCode) transmitCode.hidden = !show;
  }

  function placeCalibrationPair(slot) {
    if (calibrationSupportFrame?.isConnected && slot !== supportingImage) {
      calibrationSupportFrame.replaceWith(supportingImage);
    }
    if (!slot) {
      calibrationPair?.remove();
      return;
    }
    if (!calibrationPair) {
      calibrationPair = document.createElement('span');
      calibrationPair.className = 'vision-calibration-pair';
      for (const [file, alt] of [
        ['mv-calibrate-distance-settings.png', 'Distance_2 inspection settings showing 70.172'],
        ['mv-calibrate-measurement-config.png', 'Mid-Point to Line configuration for Edge_2.Edge and Edge_3.Edge with measurement limits']
      ]) {
        const screenshot = document.createElement('img');
        screenshot.src = file;
        screenshot.alt = alt;
        calibrationPair.append(screenshot);
      }
    }
    if (slot === supportingImage && !calibrationSupportFrame?.isConnected) {
      calibrationSupportFrame = document.createElement('span');
      calibrationSupportFrame.className = 'vision-calibration-support-frame';
      slot.before(calibrationSupportFrame);
      calibrationSupportFrame.append(slot);
    }
    slot.after(calibrationPair);
  }

  function setProminence(role, animate = true) {
    if (panel.dataset.visionRole === role) return;
    const swapped = role === 'support';
    const stage = stages[selected];
    const images = [image, supportingImage];
    if (swapped && images.some(img => !img.naturalWidth)) return;
    exchangeAnimations.forEach(animation => animation.cancel());
    panel.dataset.visionRole = role;
    const showCode = stage.label === 'Transmit' && !swapped;
    showTransmitCode(showCode);
    const calibrating = stage.label === 'Calibrate';
    if (calibrating) placeCalibrationPair(swapped ? supportingImage : image);

    // Keep each slot sized by its original artwork's ratio at every viewport.
    images.forEach(img => {
      img.style.aspectRatio = swapped ? `${img.naturalWidth} / ${img.naturalHeight}` : '';
    });
    image.src = '../' + (swapped ? stage.file : stage.view);
    supportingImage.src = '../' + (swapped ? stage.view : stage.file);
    image.alt = swapped ? stage.evidenceAlt || stage.supportAlt || stage.caption : stage.alt;
    supportingImage.alt = swapped ? stage.alt : stage.evidenceAlt || stage.supportAlt || '';
    const supportLabel = stage.evidenceAlt ? stage.caption : stage.caption + ' \u2197';
    if (swapped) {
      const workpieceLabel = stage.label === 'Transform' ? 'Cognex angle measurement: 19.8\u00b0' : stage.alt;
      showSwappedCaption(primaryCaption, stage.alt, stage.caption);
      showSwappedCaption(supportingCaption, supportLabel, workpieceLabel + ' \u2197');
    } else {
      primaryCaption.textContent = stage.alt;
      supportingCaption.textContent = supportLabel;
    }

    if (!animate || reduced.matches) return;
    const primaryVisual = calibrating && !swapped ? calibrationPair : showCode ? transmitCode : image;
    const supportVisual = calibrating && swapped ? calibrationPair : supportingImage;
    exchangeAnimations = [primaryVisual, supportVisual].map(img =>
      img.animate([{opacity: .3}, {opacity: 1}], {duration: 600, easing: 'ease-out'})
    );
  }

  function showSwappedCaption(caption, original, replacement) {
    const label = document.createElement('b');
    label.textContent = replacement;
    caption.dataset.originalCaption = original;
    caption.replaceChildren(label);
  }

  function scheduleExchange(role, delay) {
    clearTimeout(exchangeTimer);
    if (!panel.dataset.visionRole || reduced.matches) return;
    exchangeTimer = setTimeout(() => {
      if (!visible || document.hidden || document.querySelector('dialog[open]')) {
        scheduleExchange(role, 500);
        return;
      }
      setProminence(role);
      if (role === 'support') scheduleExchange('main', 6200);
      else vision.dispatchEvent(new Event('vision-replay-stage'));
    }, delay);
  }

  if (vision) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, {threshold: .2}).observe(panel);
    vision.addEventListener('vision-motion-start', () => {
      clearTimeout(exchangeTimer);
      if (panel.dataset.visionRole) setProminence('main');
    });
    vision.addEventListener('vision-motion-complete', () => scheduleExchange('support', 1600));
    reduced.addEventListener('change', () => {
      clearTimeout(exchangeTimer);
      if (!panel.dataset.visionRole) return;
      exchangeAnimations.forEach(animation => animation.cancel());
      setProminence('main', false);
      if (!reduced.matches) vision.dispatchEvent(new Event('vision-replay-stage'));
    });
  }
  let selected = 0;
  function choose(index) {
    const changed = selected !== index;
    selected = index;
    const stage = stages[index];
    if (vision) {
      clearTimeout(exchangeTimer);
      exchangeAnimations.forEach(animation => animation.cancel());
      image.style.aspectRatio = '';
      supportingImage.style.aspectRatio = '';
      if (exchangeStages.has(stage.label)) panel.dataset.visionRole = 'main';
      else delete panel.dataset.visionRole;
      showTransmitCode(stage.label === 'Transmit');
      placeCalibrationPair(stage.label === 'Calibrate' ? image : null);
    }
    image.src = spatial ? 'carrier-film.jpg' : '../'+stage.view;
    image.alt = spatial ? 'Full simulated U-shaped conveyor with loading robot, workpieces and heat-shield placement robot' : stage.alt;
    root.querySelector('figcaption').textContent = spatial ? 'Siemens Process Simulate  /  Proposed automation cell' : stage.alt;
    if(mode==='learning')root.dataset.learningStage=String(index);
    if(mode==='control')root.dataset.controlStage=String(index);
    detail.querySelector('.stage-id').textContent = (mode==='control'||mode==='learning')?'ENGINEERING OVERVIEW':'Stage '+String(index+1).padStart(2,'0')+' / '+stage.label;
    detail.querySelector('h2').textContent = stage.title;
    detail.querySelector('.description').textContent = stage.text;
    supportingImage.src = '../'+stage.file;
    supportingImage.alt = stage.evidenceAlt || stage.supportAlt || '';
    if (mode === 'vision') evidence.dataset.stage = stage.label;
    supportingCaption.textContent = stage.evidenceAlt ? stage.caption : stage.caption+' ↗';
    choices.forEach((button,i)=>{
      button.setAttribute(illuminatedTabs?'aria-selected':'aria-pressed',String(i===index));
      if(illuminatedTabs)button.tabIndex=i===index?0:-1;
    });
    if(illuminatedTabs){
      panel.setAttribute('aria-labelledby',choices[index].id);
      positionUnderline();
    }
    pins.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    if (spatial) {
      const [x,y] = stage.point;
      Object.assign(ring.style,{left:x+'%',top:y+'%',width:stage.radius[0]+'%',height:stage.radius[1]+'%'});
    }
    if (changed && vision) {
      root.dispatchEvent(new CustomEvent('vision-stage-change', {bubbles:true, detail:stage.label}));
    }
    if (!reduced.matches) {
      detail.animate([{opacity:.55},{opacity:1}],{duration:220});
    }
  }
  stages.forEach((stage,i)=>{
    const num = String(i+1).padStart(2,'0');
    const control = document.createElement('button');
    control.textContent = illuminatedTabs ? stage.label : num+'  '+stage.label;
    control.onclick = ()=>{
      if(!illuminatedTabs || selected!==i)choose(i);
      if(!illuminatedTabs)return;
      const left=control.offsetLeft, right=left+control.offsetWidth;
      if(left<nav.scrollLeft || right>nav.scrollLeft+nav.clientWidth)
        nav.scrollTo({left:left<nav.scrollLeft?left:right-nav.clientWidth,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    };
    if(illuminatedTabs){
      control.id=mode+'-tab-'+stage.label.toLowerCase().replaceAll(' ','-');
      control.setAttribute('role','tab');
      control.setAttribute('aria-controls',panel.id);
      control.onkeydown=event=>{
        const n=stages.length;
        const next={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[event.key];
        if(next===undefined)return;
        event.preventDefault();
        choices[next].focus({preventScroll:true});
        choices[next].click();
      };
    }
    choices.push(control);
    root.querySelector('.step-nav').append(control);
    if (spatial) {
      const pin = document.createElement('button');
      pin.textContent = num;
      pin.setAttribute('aria-label',stage.label);
      pin.style.left = stage.point[0]+'%';
      pin.style.top = stage.point[1]+'%';
      pin.onclick = ()=>choose(i);
      pins.push(pin);
      root.querySelector('.markers').append(pin);
    }
  });
  evidence.onclick = ()=>{
    const stage = stages[selected];
    Object.assign(dialog.querySelector('img'),{src:'../'+stage.file,alt:stage.caption});
    dialog.showModal();
  };
  dialog.querySelector('.close').onclick = ()=>dialog.close();
  dialog.addEventListener('close',()=>evidence.focus({preventScroll:true}));
  choose(0);
  if(illuminatedTabs){
    new ResizeObserver(positionUnderline).observe(nav);
    requestAnimationFrame(()=>{nav.dataset.ready="";});
  }
}
document.querySelectorAll('[data-explorer]').forEach(mountExplorer);




