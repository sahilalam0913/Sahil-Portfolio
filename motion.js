const toggle=document.querySelector('#motion'),art=document.querySelector('.art');
let active=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function update(){
 art.classList.toggle('flow',active);
 toggle.classList.toggle('paused',!active);
 toggle.setAttribute('aria-label',active?'Pause animation':'Play animation');
}
toggle.onclick=()=>{active=!active;update()};
update();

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
