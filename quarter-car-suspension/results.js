(() => {
  const section=document.getElementById('results');if(!section)return;
  const $=id=>document.getElementById(id);
  const M1=2500,M2=320,K1=80000,K2=500000,B1=350,B2=15020,dt=.005,duration=20;
  const road=(t,kind)=>kind==='step'?[t>=1?.01:0,0]:[.01*Math.sin(Math.PI*t),.01*Math.PI*Math.cos(Math.PI*t)];
  function derivative(t,z,kind,stepHeight){const [w,dw]=kind==='step'?[stepHeight,0]:road(t,kind),[x1,v1,x2,v2]=z;const f=K1*(x1-x2)+B1*(v1-v2);return [v1,-f/M1,v2,(f+K2*(w-x2)+B2*(dw-v2))/M2]}
  function advance(t,z,kind,stepHeight){const calc=(tt,zz)=>derivative(tt,zz,kind,stepHeight),a=calc(t,z),b=calc(t+dt/2,z.map((v,i)=>v+a[i]*dt/2)),c=calc(t+dt/2,z.map((v,i)=>v+b[i]*dt/2)),d=calc(t+dt,z.map((v,i)=>v+c[i]*dt));return z.map((v,i)=>v+dt*(a[i]+2*b[i]+2*c[i]+d[i])/6)}
  function generate(kind){let z=[0,0,0,0],out=[];for(let i=0;i<=Math.round(duration/dt);i++){const t=i*dt,stepHeight=t>=1?.01:0;if(kind==='step'&&i===Math.round(1/dt))z[3]+=B2*.01/M2;const a=derivative(t,z,kind,stepHeight);if(i%4===0)out.push({t,x1:z[0]*1000,x2:z[2]*1000,v1:z[1],v2:z[3],a1:a[1],a2:a[3],w:road(t,kind)[0]*1000,rel:(z[0]-z[2])*1000});if(i*dt<duration)z=advance(t,z,kind,stepHeight)}return out}
  const sine=generate('sine'),step=generate('step');
  const configs={
    states:{title:'What happens to the body and wheel?',brief:'A continuously changing road makes both masses move. Their position, velocity and acceleration reveal different aspects of the same motion.',units:'0.5 Hz · 10 mm',source:'MATLAB',asset:'matlab.webp'},
    sine:{title:'What if the road keeps rising and falling?',brief:'A sine wave continuously excites the suspension. After the initial transient, an oscillating response remains because the disturbance keeps repeating.',units:'0.5 Hz · 10 mm',source:'Simulink',asset:'sine.webp',observation:'The road continues moving up and down, so relative suspension travel continues to oscillate even as the initial transient fades.',caption:'Original sine-input Simulink model and Scope: the initial oscillations reduce, leaving a continuous periodic response.'},
    step:{title:'What if the road rises and stays there?',brief:'A step represents a sudden change in road height. The wheel responds first, then the suspension oscillates as the system approaches its new equilibrium.',units:'10 mm · step at 1 s',source:'Simulink',asset:'step.webp',observation:'Unlike a sine wave, the step stops changing after the rise. The relative travel of this model oscillates and tends toward zero as both masses settle at the new height.',caption:'Original step-input Simulink model and Scope: the oscillations decrease as the displayed signal approaches a steady value.'}
  };
  const quantity={
    position:{keys:['x1','x2'],units:'mm',observation:'Position shows how far each mass moves vertically. The body and wheel respond with different amplitudes and timing.',crop:[115,0,976,763],name:'position'},
    velocity:{keys:['v1','v2'],units:'m/s',observation:'Velocity shows how quickly the body and wheel move. Positive and negative values indicate opposite vertical directions.',crop:[0,783,571,481],name:'velocity'},
    acceleration:{keys:['a1','a2'],units:'m/s²',observation:'Acceleration shows how rapidly velocity changes. The body acceleration is particularly relevant to passenger comfort.',crop:[591,783,616,486],name:'acceleration'}
  };
  const originalCrops={sine:[710,188,650,590],step:[689,237,615,560]};
  const images={}, models={};
  const modelButton=document.createElement("button"); modelButton.type="button"; modelButton.id="result-model"; modelButton.textContent="Simulink Model"; $("result-full").after(modelButton);
  let modelView=false;
  let scenario='states',metric='position',focused=true,time=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,last=0,hold=0,lastRead=-1;
  let data=sine,keys=quantity.position.keys,units=quantity.position.units,scale=30;
  function fitCanvas(canvas){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return null;const ratio=Math.min(devicePixelRatio,2);if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)}const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);return [ctx,w,h]}
  function line(ctx,x1,y1,x2,y2,color,width=1){ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
  function label(ctx,t,x,y,align='left'){ctx.font='11px system-ui';ctx.textAlign=align;ctx.fillStyle='#72675e';ctx.fillText(t,x,y);ctx.textAlign='left'}
  function chooseScale(){let peak=.001;for(const p of data)for(const k of keys)peak=Math.max(peak,Math.abs(p[k]));const p=10**Math.floor(Math.log10(peak*1.12));scale=Math.ceil(peak*1.12/p)*p}
  function drawPlot(){const c=fitCanvas($('result-plot'));if(!c)return;const [ctx,w,h]=c,l=52,r=w-14,t=18,b=h-30,x=s=>l+s/duration*(r-l),y=v=>(t+b)/2-v/scale*(b-t)/2,colors=scenario==='states'?['#d6321e','#d4a01e']:['#716b65','#d6321e'];
    const decimals=scale>=10?1:scale>=1?1:scale>=.1?2:3;
    for(let i=0;i<=4;i++){const value=scale*(1-i/2);line(ctx,l,y(value),r,y(value),i===2?'#bdb1a7':'#e6ded6');label(ctx,Number(value.toFixed(decimals)).toString(),l-7,y(value)+4,'right')}
    for(let i=0;i<=duration;i+=5){line(ctx,x(i),t,x(i),b,'#e6ded6');label(ctx,i+'s',x(i),b+17,'center')}
    label(ctx,units,6,12);
    keys.forEach((key,j)=>{function trace(limit,color,width){ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=color;let first=true;for(const p of data){if(p.t>limit)break;const px=x(p.t),py=y(p[key]);first?ctx.moveTo(px,py):ctx.lineTo(px,py);first=false}ctx.stroke()}
      trace(duration,colors[j]+'28',1.6);trace(time,colors[j],2.2);
    });
    const sample=data[Math.min(data.length-1,Math.floor(time/.02))];ctx.setLineDash([4,3]);line(ctx,x(time),t,x(time),b,'#b29a85');ctx.setLineDash([]);keys.forEach((key,j)=>{ctx.beginPath();ctx.fillStyle=colors[j];ctx.arc(x(sample.t),y(sample[key]),3.4,0,Math.PI*2);ctx.fill()});
  }
  function drawEvidence(){const c=fitCanvas($('result-evidence-canvas'));if(!c)return;const [ctx,w,h]=c,im=modelView?models[scenario]:images[scenario];ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);if(!im||!im.complete||!im.naturalWidth)return;const crop=focused&&!modelView&&scenario==='states'?quantity[metric].crop:[0,0,im.naturalWidth,im.naturalHeight];const [sx,sy,sw,sh]=crop,fit=Math.min((w-10)/sw,(h-10)/sh);ctx.drawImage(im,sx,sy,sw,sh,(w-sw*fit)/2,(h-sh*fit)/2,sw*fit,sh*fit)}
  for(const key of Object.keys(configs)){const im=new Image();im.onload=()=>{if(scenario===key)drawEvidence()};im.src='assets/'+configs[key].asset;images[key]=im}
  for(const key of ['sine','step']){const im=new Image();im.onload=()=>{if(scenario===key&&modelView)drawEvidence()};im.src='assets/'+key+'-model.webp';models[key]=im}
  modelButton.onclick=()=>{modelView=true;updateEvidence()};
  function readTime(){const slider=$('result-time');slider.value=time;slider.style.setProperty('--progress',time/duration*100+'%');$('result-time-value').textContent=time.toFixed(1)+' / 20 s'}
  function playLabel(){$('result-play').textContent=playing?'Pause':'Play'}
  function updateEvidence(){
    const config=configs[scenario];$('result-image-button').dataset.img='assets/'+(modelView?scenario+'-model.webp':config.asset);$('result-image-button').setAttribute('aria-label','Enlarge original '+config.source+' screenshot');$('result-evidence-canvas').setAttribute('aria-label',scenario==='states'?'Original MATLAB '+(focused?metric+' response plot':'response plots'):'Original Simulink '+scenario+' '+(focused?'Scope':'diagram and Scope'));
    $('result-focus').textContent=scenario==='states'?'Focused plot':'Focused Scope';
    modelButton.hidden=scenario==='states'; modelButton.style.display=scenario==='states'?'none':''; modelButton.classList.toggle('active',modelView);modelButton.setAttribute('aria-pressed',String(modelView)); $('result-focus').classList.toggle('active',focused&&!modelView);$('result-full').classList.toggle('active',!focused&&!modelView);$('result-focus').setAttribute('aria-pressed',String(focused&&!modelView));$('result-full').setAttribute('aria-pressed',String(!focused&&!modelView));
    $('result-evidence-caption').textContent=scenario==='states'?'Original MATLAB '+metric+' plot showing body (blue) and wheel (red) over 20 seconds.':modelView?'Original Simulink block diagram and Scope for '+scenario+' excitation.':config.caption;
    $('result-provenance').textContent=scenario==='states'?'The interactive graph is recomputed from the original parameters; the image is the saved MATLAB output.':'The replay uses the original quarter-car parameters over 20 s; the saved Scope has its own signal and simulation time.';
    drawEvidence();
  }
  function update(){
    const config=configs[scenario];data=scenario==='step'?step:sine;keys=scenario==='states'?quantity[metric].keys:['w','rel'];units=scenario==='states'?quantity[metric].units:'mm';chooseScale();
    $('result-title').textContent=config.title;$('result-brief').textContent=config.brief;$('result-units').textContent=config.units;$('result-source-tag').textContent=config.source;$('result-state-controls').hidden=scenario!=='states';$('result-road-controls').hidden=scenario==='states';
    $('result-observation').textContent=scenario==='states'?quantity[metric].observation:config.observation;
    $('result-legend').innerHTML=scenario==='states'?'<span><i class="result-dot red"></i>Body</span><span><i class="result-dot gold"></i>Wheel</span>':'<span><i class="result-dot gray"></i>Road height</span><span><i class="result-dot red"></i>Relative suspension travel</span>';
    $('result-plot').setAttribute('aria-label',scenario==='states'?'Animated '+metric+' response of the body and wheel':'Animated '+scenario+' road height and suspension travel');
    section.querySelectorAll('[data-result]').forEach(btn=>{const on=btn.dataset.result===scenario;btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',String(on))});
    section.querySelectorAll('[data-result-quantity]').forEach(btn=>{const on=btn.dataset.resultQuantity===metric;btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',String(on))});
    updateEvidence();readTime();drawPlot();
  }
  section.querySelectorAll('[data-result]').forEach(btn=>btn.onclick=()=>{scenario=btn.dataset.result;time=0;hold=0;focused=true;modelView=false;update()});
  section.querySelectorAll('[data-result-quantity]').forEach(btn=>btn.onclick=()=>{metric=btn.dataset.resultQuantity;focused=true;modelView=false;update()});
  $('result-focus').onclick=()=>{focused=true;modelView=false;updateEvidence()};$('result-full').onclick=()=>{focused=false;modelView=false;updateEvidence();$('zoom').src=$('result-image-button').dataset.img;const dialog=$('dialog');if(!dialog.open)dialog.showModal()};
  $('result-play').onclick=()=>{playing=!playing;playLabel()};
  $('result-replay').onclick=()=>{time=0;hold=0;playing=true;playLabel();readTime();drawPlot()};
  $('result-time').oninput=e=>{time=+e.target.value;hold=0;playing=false;playLabel();readTime();drawPlot()};
  new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible){drawPlot();drawEvidence()}}).observe(section.querySelector('.results-lab'));
  new ResizeObserver(()=>{drawPlot();drawEvidence()}).observe(section.querySelector('.results-columns'));
  function frame(now){const delta=last?Math.min(.06,(now-last)/1000):0;last=now;if(visible&&!section.hidden&&playing){if(time>=duration){hold+=delta;if(hold>2.2){time=0;hold=0}}else time=Math.min(duration,time+delta*1.1);drawPlot();if(now-lastRead>=120){readTime();lastRead=now}}requestAnimationFrame(frame)}
  update();playLabel();requestAnimationFrame(frame);
})();
