const stage=document.querySelector('.stage'),toggle=document.querySelector('#motion');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let active=!reduce.matches;
(()=>{
 const canvas=document.querySelector('#portrait'),ctx=canvas.getContext('2d');
 const photo=new Image();
 let points=[],frame=0,start=0,ready=false;
 function draw(progress){
  ctx.clearRect(0,0,1000,1000);
  for(const [x,y,size,delay,dx,dy,light] of points){
   const t=Math.min(1,Math.max(0,(progress-delay)*1.8));
   if(!t)continue;
   const spread=(1-t)**3;
   ctx.globalAlpha=light*t;
   ctx.fillRect(x+dx*spread,y+dy*spread,size,size);
  }
 }
 function finish(){
  cancelAnimationFrame(frame);
  stage.classList.remove('playing');
  toggle.textContent='Replay';
  toggle.setAttribute('aria-label','Replay introduction');
  if(ready)draw(1);
 }
 function tick(now){
  const time=now-start;
  if(time>=5200)return finish();
  if(time>=2400&&ready)draw((time-2400)/2800);
  frame=requestAnimationFrame(tick);
 }
 function play(){
  if(reduce.matches)return finish();
  ctx.clearRect(0,0,1000,1000);
  stage.classList.add('playing');
  toggle.textContent='Skip';
  toggle.setAttribute('aria-label','Skip introduction');
  start=performance.now();
  frame=requestAnimationFrame(tick);
 }
 toggle.onclick=()=>stage.classList.contains('playing')?finish():play();
 reduce.addEventListener('change',()=>{active=!reduce.matches;finish()});
 photo.onload=()=>{
  const sample=document.createElement('canvas');
  sample.width=sample.height=800;
  const source=sample.getContext('2d');
  source.drawImage(photo,0,0,800,800);
  const data=source.getImageData(0,0,800,800).data;
  const shape=new Path2D('M0 800 L0 685 Q15 623 65 598 L265 490 Q275 461 302 457 L302 429 Q265 405 279 368 Q263 371 249 304 Q215 259 233 195 L223 181 Q244 185 251 144 Q310 24 397 75 Q467 6 559 171 L578 193 Q557 283 546 305 L533 363 Q542 406 500 429 L501 459 Q534 463 544 505 L772 636 L800 720 L800 800Z');
  for(let y=44;y<800;y+=3.6)for(let x=0;x<800;x+=3.6){
   const a=x+Math.random()*3,b=y+Math.random()*3;
   if(!source.isPointInPath(shape,a,b))continue;
   const i=(Math.floor(b)*800+Math.floor(a))*4;
   const l=(.3*data[i]+.6*data[i+1]+.1*data[i+2])/255;
   const tone=Math.pow(l,1.65)*(b>455&&l>.84?.38:1);
   if(Math.random()>.35+tone*.95)continue;
   const drift=Math.random()<.09?85:2;
   const size=1+Math.random()*2.7+tone*1.5;
   points.push([a+100+(Math.random()-.5)*drift,b+(Math.random()-.5)*drift,size,
    Math.random()*.32+b*.00014,(Math.random()-.5)*900,(Math.random()-.5)*760,
    Math.min(1,(.085+tone*1.6)*(.5+Math.random()))]);
  }
  ctx.fillStyle='#e0e5ff';
  ready=true;
  if(!stage.classList.contains('playing'))draw(1);
 };
 photo.src='portrait.webp';
 if(!location.hash&&active)play();
})();

// Short, tapered liquid trail on fine pointers. The native cursor stays usable.
(()=>{
 const fine=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
 const layer=document.createElement('canvas');
 layer.id='liquid';layer.setAttribute('aria-hidden','true');
 const ctx=layer.getContext('2d');
 if(!ctx)return;
 const ratio=Math.min(2,devicePixelRatio||1);
 layer.width=layer.height=380*ratio;
 ctx.scale(ratio,ratio);
 document.body.append(layer);
 let points=[],frame=0,pressed=false,last=0,hover=false;
 function stop(){
  cancelAnimationFrame(frame);frame=0;points=[];pressed=false;layer.hidden=true;
 }
 function draw(now){
  frame=0;
  if(!active||!fine.matches||!points.length||now-last>340)return stop();
  const first=points[0],cx=first.x,cy=first.y;
  layer.style.transform='translate3d('+(cx-190)+'px,'+(cy-190)+'px,0)';
  ctx.clearRect(0,0,380,380);
  ctx.save();ctx.translate(190-cx,190-cy);
  const fade=Math.min(1,(340+last-now)/150);
  const r=pressed?4:hover?8:5.4;
  for(let i=1;i<points.length;i++){
   const p=points[i],lead=points[i-1];
   p.x+=(lead.x-p.x)*.43;p.y+=(lead.y-p.y)*.43;
  }
  ctx.lineCap='round';
  for(let i=points.length-1;i>0;i--){
   const a=points[i],b=points[i-1],u=1-i/points.length;
   const dist=Math.hypot(a.x-cx,a.y-cy);
   if(dist>178)continue;
   ctx.globalAlpha=fade*u*Math.min(1,(178-dist)/60)*.82;
   ctx.lineWidth=Math.max(.35,r*1.72*u*u);
   ctx.strokeStyle='hsl('+(332+13*u)+' 80% '+(74-34*u)+'%)';
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  }
  ctx.globalAlpha=fade;
  const g=ctx.createRadialGradient(cx-r*.36,cy-r*.44,0,cx,cy,r);
  g.addColorStop(0,'#fff');g.addColorStop(.33,'#fa819b');g.addColorStop(.78,'#a70636');g.addColorStop(1,'#670321');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#fff9';ctx.lineWidth=.8;ctx.stroke();ctx.restore();
  layer.hidden=false;frame=requestAnimationFrame(draw);
 }
 function track(e){
  if(!active||!fine.matches||e.pointerType!=='mouse'||e.target.closest('input,textarea,select,dialog,[contenteditable]'))return stop();
  const x=e.clientX+6,y=e.clientY+7;
  hover=!!e.target.closest('button,a,summary,label');
  pressed=e.buttons===1;last=performance.now();
  if(!points.length||Math.hypot(points[0].x-x,points[0].y-y)>240)points=Array.from({length:18},()=>({x,y}));
  points[0]={x,y};if(!frame)frame=requestAnimationFrame(draw);
 }
 for(const event of ['pointermove','pointerdown','pointerup'])window.addEventListener(event,track,{passive:true});
 document.documentElement.addEventListener('pointerleave',stop);
 window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
 fine.addEventListener('change',stop);
})();
