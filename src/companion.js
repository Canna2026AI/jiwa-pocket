// Dragging the neighboring sample checks contact against the visible 3D shell.
export function bindCompanion({preview,available,contact,draw}){
 const el=document.querySelector('#companion'),handle=el.querySelector('.guest-toy'),screen=el.querySelector('canvas');
 let drag=null,lastPaint=0;
 function release(){
  if(!drag)return;
  drag=null;handle.classList.remove('dragging');handle.style.transform='';
 }
 handle.addEventListener('pointerdown',e=>{
  if(e.button!==0||!available()||drag)return;
  e.preventDefault();handle.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,hit:false};
  handle.classList.add('dragging');
 });
 handle.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId||drag.hit)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  handle.style.transform='translate('+dx+'px,'+dy+'px)';
  if(Math.hypot(dx,dy)<6)return;
  const r=handle.getBoundingClientRect();
  const touching=[.15,.5,.85].some(h=>[.07,.5,.93].some(w=>preview()?.touchesToy(r.x+r.width*w,r.y+r.height*h)));
  if(touching&&contact()){drag.hit=true;release();}
 });
 handle.addEventListener('pointerup',release);handle.addEventListener('pointercancel',release);
 window.addEventListener('blur',release);
 function frame(now){
  if(now-lastPaint>90){
   lastPaint=now;el.hidden=!preview()?.getState||!available();
   if(!el.hidden&&!document.hidden)draw(screen,now/1000);
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
