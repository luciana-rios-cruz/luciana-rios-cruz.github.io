(()=>{
const red='#d6321e',gold='#c28a12',ink='#352a24',muted='#79685d',paper='#fff6e8';
const $e=id=>document.getElementById(id), forceCanvas=$e('forceDiagram'), paramCanvases=[...document.querySelectorAll('[data-parameter]')];
let selected='body',highlight=null;
function canvas(c,W,H){const w=c.clientWidth,h=c.clientHeight,d=Math.min(devicePixelRatio||1,2);if(!w||!h)return null;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const k=Math.min(w/W,h/H);x.translate((w-W*k)/2,(h-H*k)/2);x.scale(k,k);return x}
function ln(x,a,b,c,d,col=ink,width=2){x.strokeStyle=col;x.lineWidth=width;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}
function label(x,t,a,b,c=ink,s=14,align='left'){x.fillStyle=c;x.font='600 '+s+'px system-ui';x.textAlign=align;x.fillText(t,a,b);x.textAlign='left'}
function rect(x,a,b,w,h,col,stroke){x.fillStyle=col;x.fillRect(a,b,w,h);if(stroke){x.strokeStyle=stroke;x.lineWidth=2;x.strokeRect(a,b,w,h)}}
function spring(x,a,b,c,co=red){x.beginPath();x.moveTo(a,b);for(let i=1;i<12;i++)x.lineTo(a+(i%2?8:-8),b+(c-b)*i/12);x.lineTo(a,c);x.strokeStyle=co;x.lineWidth=2.5;x.stroke()}
function piston(x,a,b,c,co=gold){let cy=(b+c)/2;ln(x,a,b,a,cy,co,3);rect(x,a-8,cy-7,16,19,paper,co);ln(x,a,cy+12,a,c,co,3)}
function arrow(x,a,b,dy,col,tag){if(Math.abs(dy)<2)dy=2*Math.sign(dy||1);let end=b+dy;ln(x,a,b,a,end,col,3);let s=Math.sign(dy);ln(x,a,end,a-5,end-s*7,col,3);ln(x,a,end,a+5,end-s*7,col,3);label(x,tag,a+8,end,col,12)}
function forceDraw(t){let x=canvas(forceCanvas,480,350);if(!x)return;let p=t*1.35, b=55+7*Math.sin(p-.8),w=185+14*Math.sin(p-.25),g=300+18*Math.sin(p);let pts={k1:Math.sin(p-.25)*14-Math.sin(p-.8)*7,b1:Math.cos(p-.25)*14-Math.cos(p-.8)*7,k2:Math.sin(p)*18-Math.sin(p-.25)*14,b2:Math.cos(p)*18-Math.cos(p-.25)*14}; // downward coordinates; upward force direction is opposite
const selectedCol=selected==='body'?red:gold;
rect(x,120,b,205,44,selected==='body'?'#fce5dc':'#f1e9e2',selected==='body'?red:muted);label(x,'M₁  Body',222,b+28,ink,16,'center');
rect(x,140,w,165,40,selected==='wheel'?'#ffe7a4':'#f1e9e2',selected==='wheel'?gold:muted);label(x,'M₂  Wheel',222,w+25,ink,16,'center');
spring(x,172,b+44,w,highlight==='k1'?red:'#b65a49');piston(x,266,b+44,w,highlight==='b1'?gold:muted);label(x,'K₁',148,(b+w)/2+18,red,13);label(x,'B₁',281,(b+w)/2+18,gold,13);
spring(x,172,w+40,g,highlight==='k2'?red:'#b65a49');piston(x,266,w+40,g,highlight==='b2'?gold:muted);label(x,'K₂',148,(w+g)/2+18,red,13);label(x,'B₂',281,(w+g)/2+18,gold,13);
rect(x,90,g,265,14,'#e3d5ca');ln(x,90,g,355,g,ink,2);label(x,'Road w(t)',222,g+31,muted,13,'center');arrow(x,35,142,-32,muted,'+ up');label(x,'x₁',83,b+22,muted,12);label(x,'x₂',83,w+20,muted,12);
// Each force occupies a separate fixed lane. Its label never follows the arrow tip.
function force(key,xx,yy,sign){if(highlight&&highlight!==key)return;const q=pts[key]*sign,col=key[0]==='k'?red:gold,dy=Math.abs(q)<.1?0:Math.sign(q)*(15+Math.min(16,Math.abs(q)));if(dy){let start=yy-dy/2,end=yy+dy/2,d=Math.sign(dy);ln(x,xx,start,xx,end,col,3);ln(x,xx,end,xx-5,end-d*7,col,3);ln(x,xx,end,xx+5,end-d*7,col,3)}else{ln(x,xx-4,yy,xx+4,yy,col,3)}label(x,({k1:'F K₁',b1:'F B₁',k2:'F K₂',b2:'F B₂'})[key],xx+10,yy+4,col,13)}
if(selected==='body'){force('k1',345,b+23,1);force('b1',411,b+23,1)}else{force('k1',345,w-17,-1);force('b1',411,w-17,-1);force('k2',345,w+60,1);force('b2',411,w+60,1)}
}
function wheel(x,cx,cy,r=34,flat=0){x.save();x.translate(cx,cy);x.scale(1,1-flat);x.fillStyle=ink;x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.fill();x.fillStyle='#f9c54c';x.beginPath();x.arc(0,0,r*.65,0,Math.PI*2);x.fill();x.fillStyle='#fff9f4';x.beginPath();x.arc(0,0,r*.25,0,Math.PI*2);x.fill();x.restore()}
function bump(x,x0=25,y=119){x.beginPath();x.moveTo(x0,y);x.lineTo(95,y);x.quadraticCurveTo(150,y-50,205,y);x.lineTo(275,y);x.strokeStyle=muted;x.lineWidth=3;x.stroke()}
function param(c,t){let x=canvas(c,300,155);if(!x)return;let k=c.dataset.parameter,phase=t*1.55,move=(1-Math.cos(phase))/2,cyc=t%4.5;
if(k==='m1'){let top=34+15*Math.sin(phase-.65);rect(x,60,top,180,35,'#f9d1c7',red);label(x,'BODY MASS',150,top+23,red,13,'center');spring(x,110,top+35,102);piston(x,190,top+35,102);ln(x,110,102,190,102,muted,3);wheel(x,150,116,22);ln(x,42,139,258,139,muted);label(x,'M₁', 258,top+22,red,15)}
if(k==='m2'){bump(x);let cx=44+212*(cyc/4.5);let h=25*Math.exp(-(((cx-150)/35)**2));wheel(x,cx,119-32-h,32);label(x,'M₂',cx,119-71-h,red,15,'center')}
if(k==='k1'){let top=18+33*move;rect(x,78,top,144,6,ink);spring(x,150,top+6,117);rect(x,78,117,144,6,ink);arrow(x,235,top+7,27,red,'F');label(x,move>.55?'Compressed':'Relaxed',150,143,red,13,'center')}
if(k==='k2'){let flat=.20*move,road=120-14*move;wheel(x,150,road-46*(1-flat),46,flat);rect(x,43,road,214,11,'#e4d7cb');ln(x,43,road,257,road,muted);arrow(x,215,road,-20-move*12,red,'F');label(x,'Tire deformation',150,147,red,13,'center')}
if(k==='b1'||k==='b2'){let tire=k==='b2';let d=22*Math.exp(-cyc*.85)*Math.sin(cyc*6);if(tire){wheel(x,54,76+d,34);rect(x,20,113,68,6,'#e3d5ca')}else{rect(x,25,35+d,60,12,'#f9d1c7',red);piston(x,55,47+d,115,gold);rect(x,25,115,60,6,ink)}ln(x,108,76,281,76,'#dacbc0',1);x.beginPath();for(let j=0;j<=140;j++){let v=j/31;let px=118+j*1.15,py=76-33*Math.exp(-v*.85)*Math.sin(v*6);j?x.lineTo(px,py):x.moveTo(px,py)}x.strokeStyle=muted;x.lineWidth=2;x.stroke();let px=118+cyc*31*1.15,py=76-33*Math.exp(-cyc*.85)*Math.sin(cyc*6);x.beginPath();x.arc(px,py,4,0,Math.PI*2);x.fillStyle=red;x.fill();label(x,'Energy dissipates',150,143,red,13,'center')}
}
const aSym=[['0','1','0','0'],['−K₁/M₁','−B₁/M₁','K₁/M₁','B₁/M₁'],['0','0','0','1'],['K₁/M₂','B₁/M₂','−(K₁+K₂)/M₂','−(B₁+B₂)/M₂']],bSym=[['0','0'],['0','0'],['0','0'],['K₂/M₂','B₂/M₂']];
const aNum=[[0,1,0,0],[-32,-.14,32,.14],[0,0,0,1],[250,1.09375,-1812.5,-48.03125]],bNum=[[0,0],[0,0],[0,0],[1562.5,46.9375]];
function matrix(id,rows){$e(id).innerHTML='<table class="matrix" aria-label="'+id+'">'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+String(v).replace(/^-/,'−')+'</td>').join('')+'</tr>').join('')+'</table>'}
function renderMatrix(n){matrix('matrixA',n?aNum:aSym);matrix('matrixB',n?bNum:bSym)}
renderMatrix(false);
document.querySelectorAll('[data-matrix]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-matrix]').forEach(i=>{i.classList.toggle('active',i===b);i.setAttribute('aria-pressed',String(i===b))});renderMatrix(b.dataset.matrix==='numeric')});
function setForce(m,h=null){selected=m;highlight=h;document.querySelectorAll('[data-force]').forEach(b=>{b.classList.toggle('active',b.dataset.force===m);b.setAttribute('aria-pressed',String(b.dataset.force===m))});document.querySelectorAll('[data-highlight]').forEach(b=>{let on=b.dataset.highlight===m+':'+h;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});let what=h?({k1:'Upper spring force',b1:'Upper damper force',k2:'Tire spring force',b2:'Tire damping force'}[h])+ ' highlighted. Its direction follows the relative motion.':m==='body'?'The body feels the upper spring and damper. The arrows reverse as displacement or velocity changes direction.':'The wheel feels the opposite upper suspension forces, plus the tire spring and damping forces from the road.';$e('forceCaption').textContent=what}
document.querySelectorAll('[data-force]').forEach(b=>b.onclick=()=>setForce(b.dataset.force));document.querySelectorAll('[data-highlight]').forEach(b=>b.onclick=()=>{let [m,h]=b.dataset.highlight.split(':');setForce(m,h);if(window.openForceDiagram)window.openForceDiagram();forceCanvas.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'center'})});
const visible=new Set();let obs=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?visible.add(e.target):visible.delete(e.target)));[forceCanvas,...paramCanvases].forEach(c=>obs.observe(c));let reduced=matchMedia('(prefers-reduced-motion: reduce)');function tick(now){let t=reduced.matches?1.2:now/1000;for(let c of visible)c===forceCanvas?forceDraw(t):param(c,t);requestAnimationFrame(tick)}requestAnimationFrame(tick);
})();
