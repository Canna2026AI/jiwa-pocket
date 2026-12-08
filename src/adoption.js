// Both the flat LCD and the 3D screen texture use the current movie frame.
export function createAdoption(g,{save,sound}){
 const video=document.createElement('video');
 video.playsInline=true;video.setAttribute('playsinline','');video.preload='auto';
 video.muted=true;video.src='/assets/adoption.mp4';
 let generation=0,attempted=false;
 function play(){
  const run=generation;
  video.play().catch(()=>{if(run===generation&&g.boot&&video.paused&&!document.hidden&&g.powered&&!g.paused)g.boot.fallback=true;});
 }
 function begin(kind,gesture=false){
  generation++;video.pause();video.currentTime=0;attempted=false;
  g.boot={kind,phase:'movie',gesture,time:0,fallback:false,video};
  sync();
 }
 function finish(){
  generation++;video.pause();g.boot=null;
  if(!g.save.adopted){g.save.adopted=true;save();}
 }
 function end(){
  if(!g.boot)return;
  if(g.boot.gesture||g.boot.kind==='power'){finish();return;}
  g.boot.phase='ready';video.pause();
 }
 video.addEventListener('ended',end);
 video.addEventListener('error',()=>{if(g.boot)g.boot.fallback=true;});
 function sync(){
  const b=g.boot;if(!b)return;
  const active=g.powered&&!g.paused&&!document.hidden;
  video.muted=!b.gesture||!sound.enabled||!active;
  video.volume=sound.level/100;
  if(!active){video.pause();attempted=false;return;}
  if(!attempted&&b.phase==='movie'&&!b.fallback){attempted=true;play();}
 }
 function key(k){
  const b=g.boot;if(!b)return;
  if(k==='c'||b.phase==='ready'){finish();return;}
  if(!b.gesture){b.gesture=true;sound.unlock();video.muted=!sound.enabled;video.volume=sound.level/100;
   if(video.paused&&!b.fallback)play();}
 }
 function step(dt){
  const b=g.boot;if(!b||!g.powered||g.paused||document.hidden)return;
  b.time+=dt;
  if(b.phase==='movie'&&(b.kind==='power'&&b.time>=1.8||b.fallback&&b.time>=3||b.time>23))end();
 }
 return {begin,step,key,sync};
}
export function drawAdoption(g,{c,box,text,cover}){
 const b=g.boot,v=b.video;
 const moving=b.phase==='movie'&&!b.fallback&&v.readyState>=2;
 c.save();c.fillStyle='#13212b';c.fillRect(0,0,480,480);
 if(moving)c.drawImage(v,0,0,480,480);
 else{
  const zoom=b.fallback?1+.024*Math.sin(b.time*2):1;
  c.save();c.translate(240,240);c.scale(zoom,zoom);c.drawImage(cover,-240,-240,480,480);c.restore();
 }
 const shade=c.createLinearGradient(0,324,0,480);shade.addColorStop(0,'#10202a00');shade.addColorStop(1,'#10202ac9');c.fillStyle=shade;c.fillRect(0,324,480,156);
 if(b.kind==='power'){text('开机中…',240,431,20,'#fff9e6','center',650);}
 else if(b.phase==='ready'){
  box(140,385,200,53,26,'#eef7bc');text('领养吉蛙',240,412,23,'#2d482e','center',700);
 }else{
  text('吉蛙来啦',27,403,29,'#fff9e4','left',700);
  text(b.gesture?'即将到达小屋':'轻点屏幕，开启原声',28,439,16,'#eff4dd');
  text('蓝键跳过',448,439,14,'#fff8dd','right');
 }
 c.restore();
}
