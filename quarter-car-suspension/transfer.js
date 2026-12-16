(() => {
  const section = document.getElementById('transfer-function');
  if (!section) return;
  const $ = id => document.getElementById(id);
  const c = (r,i=0)=>[r,i], add=(a,b)=>[a[0]+b[0],a[1]+b[1]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]], div=(a,b)=>{const d=b[0]**2+b[1]**2;return [(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]}, mag=a=>Math.hypot(...a);
  const M1=2500,M2=320,K1=80000,K2=500000,B1=350,B2=15020,amplitude=10,span=6;
  let freq=.5,omega=2*Math.PI*freq,H1,H2,Hrel,scale=20,time=0,last=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false;
  const canvases=['tf-input','tf-mechanism','tf-output'].map($);
  function calculate(){
    omega=2*Math.PI*freq;
    // At s=jω, solve the two original force-balance equations for X1/W and X2/W.
    const S=c(K1,B1*omega),T=c(K2,B2*omega);
    const A=add(c(-M1*omega**2),S),D=add(c(-M2*omega**2),add(S,T));
    const det=sub(mul(A,D),mul(S,S));
    H1=div(mul(S,T),det);H2=div(mul(A,T),det);Hrel=sub(H1,H2);
    const gain=mag(Hrel);
    const peak=amplitude*gain;
    const max=Math.max(amplitude,peak)*1.12;
    scale=Math.max(15,Math.ceil(max/5)*5);
    $('tf-amplitude').textContent=peak.toFixed(1)+' mm';
    $('tf-gain').textContent=gain.toFixed(2)+'×';
    $('tf-message').textContent=gain>1.015?'At this frequency, relative suspension travel is larger than the road wave.':gain<.985?'At this frequency, relative suspension travel is smaller than the road wave.':'At this frequency, relative suspension travel is close to the road wave amplitude.';
    $('tf-frequency-value').textContent=freq.toFixed(1)+' Hz';
    const slider=$('tf-frequency');
    slider.style.setProperty('--progress',((freq-.2)/1.8*100)+'%');
  }
  function sample(H,t){return amplitude*(H[0]*Math.sin(omega*t)+H[1]*Math.cos(omega*t))}
  function setup(canvas){
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
    if(!w||!h)return null;
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
    const g=canvas.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return [g,w,h];
  }
  function line(g,x1,y1,x2,y2,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
  function label(g,t,x,y,color='#635c55',size=11,align='left'){g.font=size+'px system-ui';g.fillStyle=color;g.textAlign=align;g.fillText(t,x,y);g.textAlign='left'}
  function plot(canvas,H,color){
    const r=setup(canvas);if(!r)return;
    const [g,w,h]=r,l=42,rgt=w-12,top=18,bt=h-28,center=(top+bt)/2;
    const xx=t=>l+t/span*(rgt-l),yy=v=>center-v/scale*(bt-top)/2;
    for(let i=0;i<5;i++){const val=scale*(1-i/2),y=yy(val);line(g,l,y,rgt,y,i===2?'#bcb1a8':'#e9dfd6');label(g,Number(val.toFixed(1)).toString(),l-7,y+4,'#73675d',10,'right')}
    for(let i=0;i<=6;i+=2){const x=xx(i);line(g,x,top,x,bt,'#e9dfd6');label(g,i+'s',x,bt+16,'#73675d',10,'center')}
    label(g,'mm',7,12,'#73675d',10);
    const draw=(end,col,width)=>{g.beginPath();g.strokeStyle=col;g.lineWidth=width;const n=Math.max(2,Math.ceil(end*80));for(let i=0;i<=n;i++){const t=end*i/n;const x=xx(t),y=yy(sample(H,t));i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()};
    draw(span,color+'32',1.8);draw(time,color,2.4);
    const x=xx(time),y=yy(sample(H,time));g.setLineDash([3,3]);line(g,x,top,x,bt,'#ae8b74',1.2);g.setLineDash([]);g.fillStyle=color;g.beginPath();g.arc(x,y,4,0,Math.PI*2);g.fill();
  }
  function spring(g,x,y1,y2,color){g.beginPath();g.moveTo(x,y1);for(let i=1;i<=9;i++)g.lineTo(x+(i%2?7:-7),y1+(y2-y1)*i/10);g.lineTo(x,y2);g.strokeStyle=color;g.lineWidth=2;g.stroke()}
  function damper(g,x,y1,y2){let mid=(y1+y2)/2;line(g,x,y1,x,mid-6,'#7b695e',2);g.strokeStyle='#7b695e';g.lineWidth=1.8;g.strokeRect(x-7,mid-6,14,16);line(g,x,mid+10,x,y2,'#7b695e',2)}
  function mechanism(){
    const r=setup($('tf-mechanism'));if(!r)return;const [g,w,h]=r;
    const f=Math.min(w/280,h/205);g.save();g.translate((w-280*f)/2,(h-205*f)/2);g.scale(f,f);
    const maxMotion=Math.max(amplitude,mag(H1)*amplitude,mag(H2)*amplitude),motionScale=Math.min(1.05,16/Math.max(1,maxMotion));
    const y1=27-sample(H1,time)*motionScale,y2=103-sample(H2,time)*motionScale,road=174-sample(c(1),time)*motionScale;
    const cx=126;
    g.fillStyle='#f9e3dc';g.strokeStyle='#b93121';g.lineWidth=1.7;g.fillRect(cx-66,y1,132,34);g.strokeRect(cx-66,y1,132,34);label(g,'Body · x₁',cx,y1+22,'#79251b',12,'center');
    spring(g,cx-26,y1+34,y2,'#d6321e');damper(g,cx+26,y1+34,y2);
    g.fillStyle='#ffeab0';g.strokeStyle='#c39820';g.fillRect(cx-47,y2,94,27);g.strokeRect(cx-47,y2,94,27);label(g,'Wheel · x₂',cx,y2+18,'#694d09',11,'center');
    spring(g,cx-19,y2+27,road,'#c89b26');damper(g,cx+19,y2+27,road);
    g.fillStyle='#e7d8ca';g.fillRect(40,road,173,10);line(g,40,road,213,road,'#594e45',2);label(g,'Road · w',cx,road+23,'#62554b',11,'center');
    const x=208,top=y1+17,bt=y2+13;line(g,x-10,top,x,top,'#b52e1f',1.4);line(g,x-10,bt,x,bt,'#b52e1f',1.4);line(g,x,top,x,bt,'#b52e1f',1.4);label(g,'gap',x+6,(top+bt)/2-2,'#a72b1d',11);label(g,'y = x₁ − x₂',x+6,(top+bt)/2+11,'#a72b1d',10);
    g.restore();
  }
  function paint(){if(section.hidden||$('tf-visual').hidden)return;plot($('tf-input'),c(1),'#706964');mechanism();plot($('tf-output'),Hrel,'#cc3021')}
  function step(now){const dt=last?Math.min(.06,(now-last)/1000):0;last=now;if(visible&&!section.hidden&&!$('tf-visual').hidden){if(playing)time=(time+dt*.56)%span;paint()}requestAnimationFrame(step)}
  function setFreq(v){freq=Math.max(.2,Math.min(2,Math.round(v*10)/10));$('tf-frequency').value=freq;time=0;calculate();paint()}
  $('tf-frequency').addEventListener('input',e=>setFreq(+e.target.value));
  $('tf-minus').onclick=()=>setFreq(freq-.1);$('tf-plus').onclick=()=>setFreq(freq+.1);
  function playLabel(){$('tf-play').textContent=playing?'Pause':'Play'}
  $('tf-play').onclick=()=>{playing=!playing;playLabel()};
  $('tf-replay').onclick=()=>{time=0;playing=true;playLabel();paint()};
  function tab(name){$('tf-visual').hidden=name!=='visual';$('tf-derive').hidden=name!=='derive';section.querySelectorAll('[data-tf-tab]').forEach(b=>{const on=b.dataset.tfTab===name;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});if(name==='visual')paint();}
  section.querySelectorAll('[data-tf-tab]').forEach(b=>b.onclick=()=>tab(b.dataset.tfTab));
  section.querySelector('[data-tf-open-derive]').onclick=()=>{tab('derive');section.querySelector('.tf-tabs').scrollIntoView({block:'center',behavior:'smooth'})};
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)paint()}).observe(section.querySelector('.tf-lab'));
  new ResizeObserver(paint).observe(section.querySelector('.tf-stage-grid'));
  calculate();playLabel();requestAnimationFrame(step);
})();
