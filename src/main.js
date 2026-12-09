import {createCamera} from './jiwa-camera.js';
import {createAdoption} from './adoption.js';
import {bindCardSwipe,menuPoint} from './interaction-carousel.js';
import {drawGuest} from './meeting-view.js';
import {bindCompanion} from './companion.js';
import {createMeeting} from './meeting.js';
import {jumpRange,CHARGE_SECONDS} from './pond.js';
import {shopPoint} from './shop-view.js';
import {feedControlAt} from './feeding-view.js';
import {getFeedMenu,shopLevel} from './shop-catalog.js';
import {walkPosition,feedingMotion} from './movement.js';
import {createGame,isHungry,input,tick,serialize,setScene,say,roomPose,requestSleep,beginFeeding,go} from './model.js';
import {createRenderer,W,H,antidoteCard} from './renderer.js';
import {createSoundtrack} from './audio.js';
const canvas=document.querySelector('#game');
const device=document.querySelector('#device');
let preview=null;
let wantedView='3d';
const query=new URLSearchParams(location.search);
const growth=query.get('play')==='growth';
const storageKey=growth?'jiwa-pocket-growth-v1':'jiwa-pocket-v1';
let raw=null;try{raw=localStorage.getItem(storageKey);}catch{}
const g=createGame(raw,{growth});
if(query.get('shop')==='1'&&!g.save.poisoned&&!g.save.restPhase)go(g,'shop');
const switchSave=document.querySelector('#switch-save');
switchSave.href=growth?'?shop=1':'?play=growth&shop=1';
switchSave.textContent=growth?'打开 3 级展示档':'从 1 级开始体验成长';
const load=src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('图片加载失败：'+src));im.src=src;});
async function loadArt(src){
 try{return await load(src);}catch{return load(src+'?retry=1');}
}
const sources={pack:'weekend-jiwa.webp',cry:'hungry-jiwa.png',cover:'adoption-cover.jpg',hero:'pond-halo.webp',orders:'cafe-orders.webp',rooms:'rooms-v2.jpg',sprites:'sprites.png',actions:'actions-v2.png',food:'food-v2.png',world:'world-v2.jpg',motion:'room-motion-v5.webp',garden:'feeding-garden-v5.webp',mushroom:'mushroom-v6.png',antidote:'antidote-v6.png'};
let assets;
try{
 assets=Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([key,name])=>[key,await loadArt('/assets/'+name)])));
}catch(error){
 const status=document.querySelector('#load-state');status.textContent='图片暂时没加载好。';
 const retry=document.createElement('button');retry.textContent='重新打开';retry.onclick=()=>location.reload();status.append(retry);throw error;
}
document.querySelector('#load-state').remove();
const renderer=createRenderer(canvas,assets);
const soundtrack=createSoundtrack();
const volume=document.querySelector('#volume-range'),volumePanel=document.querySelector('#volume-panel'),volumeToggle=document.querySelector('#volume-toggle'),soundButton=document.querySelector('#sound');
const adoption=createAdoption(g,{save:persist,sound:soundtrack});
const phone=document.querySelector('#martube-app');
const phoneUrl='/martube/index.html?jiwa=home&slot='+(growth?'growth':'showcase');
phone.src=phoneUrl;
function openApp(upload=true){
 document.body.classList.add('app-open');
 if(upload){
  phone.contentWindow.postMessage({type:'jiwa-open-upload'},location.origin);
  if(!phone.dataset.ready)phone.src=phoneUrl.replace('jiwa=home','jiwa=upload');
 }
 phone.focus();
}
phone.addEventListener('load',()=>{phone.dataset.ready='true';});
document.querySelector('#app-switch').onclick=()=>openApp(false);
document.querySelector('#close-app').onclick=()=>{document.body.classList.remove('app-open');canvas.focus();};
const camera=createCamera({g,assets,render,notify:msg=>say(g,msg),openApp,showPhoto});
g.camera=camera;camera.startAlbum();
const meet=createMeeting(g,{storageKey,persist,render,onSound:s=>soundtrack.chime(s)});
if(!g.save.adopted)adoption.begin();
let last=performance.now(),lastSaved=0;
function beep(key){soundtrack.beep(key);}
function persist(){try{localStorage.setItem(storageKey,serialize(g));g.dirty=false;}catch{}}
function syncPondSound(){soundtrack.pond(g.powered&&!g.paused&&!document.hidden?g.pond:null);}
function render(){
 const canUse=g.mode==='camera'&&g.powered&&!g.boot&&!document.hidden;
 if(canUse&&!camera.active)camera.enter();
 else if(!canUse&&camera.active)camera.leave();
 canvas.classList.toggle('card-swipe',g.mode==='menu'&&!g.boot);adoption.sync();soundtrack.setCinematic(!!g.boot);renderer.draw(g);soundtrack.setActive(g.powered&&!g.paused&&!document.hidden);syncPondSound();document.querySelector('#power').classList.toggle('off',!g.powered);document.querySelector('#power').setAttribute('aria-label',g.powered?'关机':'开机');document.querySelector('#day').textContent=String(g.save.day).padStart(2,'0');document.querySelectorAll('#model-photo,#capture,#snapshot,#screen-photo').forEach(b=>{b.disabled=!!g.meet;});document.querySelectorAll('[data-readopt]').forEach(b=>{b.disabled=!!g.meet||g.paused;});document.querySelectorAll('[data-rest]').forEach(b=>{b.disabled=!!g.boot||!g.powered||g.paused||g.mode==='poisoned'||g.mode==='meeting';b.disabled||=g.mode==='waking';b.textContent=g.mode==='waking'?'天亮中':g.mode==='sleep'?'确认起床':isHungry(g.save)?'喂食':'睡觉';});document.querySelectorAll('[data-scene]').forEach(b=>{b.disabled=!!g.boot||!!g.save.restPhase||g.mode==='meeting';const active=b.dataset.scene===g.save.scene;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});}
function press(key){const prev=g.mode;
 if(key==='mute'){toggleMute();return;}
 if(key==='power'){
  cancelHold();input(g,key);render();return;
 }
 if(g.boot&&g.powered&&!g.paused){adoption.key(key);render();return;}
 if(prev==='camera'&&g.powered&&!g.paused&&['a','b'].includes(key)){
  if(key==='a')camera.lens(true);else camera.shoot();return;
 }
 if(prev==='meeting'&&['a','b','c'].includes(key)&&g.powered&&!g.paused){meet.key(key);beep(key);render();return;}
 if(key==='power'||(inPond()&&['a','c'].includes(key)))cancelHold();input(g,key);beep(key);if(['a','b','c'].includes(key)){const el=document.querySelector('#key-'+key);el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),100);}if(prev==='shake'&&['a','b'].includes(key)){device.classList.remove('shaking');void device.offsetWidth;device.classList.add('shaking');}if(prev==='album'&&g.mode==='album'&&g.powered&&!g.paused&&key==='b'&&g.album.length){showPhoto(photoSource(g.album[g.cursor%g.album.length]));}document.querySelector('#live-status').textContent=g.toastTime>0?g.toast:g.mode;persist();render();}
let jumpSource=null,holdStarted=0;
function syncHold(){
 if(jumpSource!==null&&g.pond?.phase==='charging'){
  const elapsed=(performance.now()-holdStarted)/1000;
  g.pond.charge=Math.max(g.pond.charge,Math.min(1,elapsed/CHARGE_SECONDS));
 }
}
const inPond=()=>!g.boot&&g.powered&&!g.paused&&g.mode==='park';
const jumpPoint=(x,y)=>y<438||(x>=160&&x<320);
function startHold(source){
 if(!inPond())return false;
 if(jumpSource===null){
  input(g,'jumpDown');syncPondSound();
  if(g.pond.phase==='charging'){jumpSource=source;holdStarted=performance.now();}
 }
 return true;
}
function endHold(source,cancel=false){
 if(jumpSource!==source)return;
 if(!cancel)syncHold();
 input(g,cancel?'jumpCancel':'jumpUp');jumpSource=null;render();
}
function cancelHold(){if(jumpSource!==null)endHold(jumpSource,true);}
function bindPhysicalButton(el,key){
 let timer=null,held=false,pondPress=false;
 el.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  el.focus({preventScroll:true});
  e.preventDefault();el.setPointerCapture(e.pointerId);held=false;el.classList.add('pressed');
  pondPress=key==='b'&&startHold(el);
  if(key==='b'&&!pondPress)timer=setTimeout(()=>{held=true;press('power');},850);
 });
 el.addEventListener('pointerup',e=>{
  if(!e.isPrimary||e.button!==0)return;
  clearTimeout(timer);el.classList.remove('pressed');
  if(pondPress)endHold(el);else if(!held)press(key);
 });
 el.addEventListener('pointercancel',()=>{clearTimeout(timer);el.classList.remove('pressed');endHold(el,true);});
 el.addEventListener('click',e=>{if(e.detail===0)press(key);});
}
for(const key of ['a','b','c'])bindPhysicalButton(document.querySelector('#key-'+key),key);
function dialog(id){const d=document.querySelector(id);if(!d.open){cancelHold();g.paused=true;d.showModal();}render();}
for(const d of document.querySelectorAll('dialog')){d.querySelector('.dialog-close')?.addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close();});d.addEventListener('close',()=>{g.paused=false;render();});}
document.querySelector('.dialog-start').addEventListener('click',()=>document.querySelector('#help-dialog').close());
document.querySelector('#help').addEventListener('click',()=>dialog('#help-dialog'));
function renderAudio(){
 adoption.sync();
 soundButton.classList.toggle('muted',!soundtrack.enabled);
 soundButton.setAttribute('aria-pressed',String(!soundtrack.enabled));
 const label=soundtrack.enabled?'静音':'恢复声音';
 const sideMute=document.querySelector('#device-mute');
 sideMute.setAttribute('aria-label','机身'+label);
 sideMute.setAttribute('aria-pressed',String(!soundtrack.enabled));
 sideMute.title=label;
 soundButton.querySelector('.music-label').textContent=label;soundButton.setAttribute('aria-label',label);
 volume.value=soundtrack.level;document.querySelector('#volume-value').textContent=soundtrack.level+'%';
}
function volumeOpen(open){volumePanel.hidden=!open;volumeToggle.setAttribute('aria-expanded',String(open));}
function toggleMute(){
 soundtrack.unlock();soundtrack.toggle();renderAudio();
 document.querySelector('#live-status').textContent=soundtrack.enabled?'声音已恢复':'已静音';
}
soundButton.addEventListener('click',toggleMute);
document.querySelector('#device-mute').addEventListener('click',toggleMute);
volumeToggle.addEventListener('click',()=>{volumeOpen(volumePanel.hidden);if(!volumePanel.hidden)volume.focus();});
volume.addEventListener('input',()=>{soundtrack.unlock();soundtrack.setLevel(Number(volume.value));renderAudio();});
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.audio-tools'))volumeOpen(false);});
renderAudio();
document.querySelectorAll('[data-readopt]').forEach(b=>b.addEventListener('click',()=>{
 if(g.meet||g.paused)return;
 cancelHold();g.powered=true;go(g,g.save.poisoned?'poisoned':'home',1);
 g.save.adopted=false;persist();soundtrack.unlock();adoption.begin(true);render();
}));
document.addEventListener('pointerdown',()=>soundtrack.unlock(),{once:true});document.addEventListener('keydown',()=>soundtrack.unlock(),{once:true});
document.querySelector('#power').addEventListener('click',()=>press('power'));
for(const b of document.querySelectorAll('[data-scene]'))b.addEventListener('click',()=>{setScene(g,b.dataset.scene);persist();render();});
for(const button of document.querySelectorAll('[data-rest]'))button.addEventListener('click',()=>{
 if(g.mode==='sleep')press('b');else{requestSleep(g);persist();render();}
});
function capture(){
 if(!g.powered||g.paused||g.boot||g.meet)return;
 if(g.mode==='camera'){camera.shoot();return;}
 say(g,'');render();camera.shoot(canvas);
}
function openCamera(){
 if(!g.powered||g.paused||g.boot||g.meet)return;
 if(g.mode==='camera'){camera.shoot();return;}
 go(g,'camera');render();
}
function photoSource(image){return image.src||image.toDataURL('image/png');}
function showPhoto(src){document.querySelector('#photo-preview').src=src;document.querySelector('#download-photo').href=src;dialog('#photo-dialog');}
document.querySelector('#capture').addEventListener('click',openCamera);document.querySelector('#snapshot').addEventListener('click',capture);document.querySelector('#screen-photo').addEventListener('click',capture);
function handleGamePoint(x,y){
 if(!g.powered||g.paused)return;
 if(g.boot){adoption.key('b');render();return;}
 if(g.mode==='meeting'){meet.tap(x,y);render();return;}
 if(g.mode==='camera'&&y<438){
  if(x<=95&&y>=45&&y<=87)camera.pick();return;
 }
 if(g.mode==='menu'&&y<438){
  const key=menuPoint(x,y);if(key)press(key);return;
 }
 if(g.mode==='poisoned'&&y<438){
  const card=antidoteCard;
  if(g.antidotePhase==='ready'&&x>=card.x&&x<=card.x+card.w&&y>=card.y&&y<=card.y+card.h)press('b');
  return;
 }
 if(y>=438){const index=Math.min(2,Math.floor(x/160));if(g.mode==='home'){g.cursor=index;press('b');}else press(['a','b','c'][index]);}
 else if(['shop','wardrobe','collection','warehouse'].includes(g.mode)){
  const hit=shopPoint(g,x,y);
  if(!hit)return;
  if(Number.isInteger(hit.cursor))g.cursor=hit.cursor;
  if(hit.key)press(hit.key);else render();
 }
 else if(g.mode==='feed'&&g.feedPhase==='idle'){
  const hit=feedControlAt(g,x,y);
  if(!hit)return;
  if(hit.type==='select'){g.cursor=hit.index;if(hit.serve)press('b');else render();}
  if(hit.type==='serve'){beginFeeding(g,hit.point);persist();render();}
 }
 else if(g.mode==='pantry'&&x>=22&&x<=458&&y>=102&&y<348){
  const i=Math.floor((y-102)/82);if((y-102)%82<70){g.cursor=i;press('b');}
 }
 else if(g.mode==='result'&&y>=327&&y<=390&&x>=24&&x<=456){press(x<240?'a':'b');}
 else if(g.mode==='orders'&&x>=23&&x<=457&&y>=120&&y<342){
  const row=Math.floor((y-120)/77);if(row<3&&(y-120)%77<=67){g.cursor=row;press('b');}
 }
 else if(g.mode==='ingredients'&&x>=21&&x<466&&y>=193&&y<338){
  const col=Math.floor((x-21)/153),row=Math.floor((y-193)/79);
  if(col<3&&(x-21)%153<139&&(y-193)%79<67){g.cursor=row*3+col;press('b');}
 }
 else if(g.mode==='recipeFailed'&&x>=120&&x<=360&&y>=331&&y<=398)press('b');
 else if(g.mode==='map'){const points=[[107,196],[369,187],[358,345],[110,380]];const closest=points.map(([a,b],i)=>({i,d:Math.hypot(x-a,y-b)})).sort((a,b)=>a.d-b.d)[0];if(closest.d<95){g.cursor=closest.i;press('b');}}
 else if(g.mode==='album'&&g.album.length)showPhoto(photoSource(g.album[g.cursor%g.album.length]));
 else if(g.mode==='shake'||g.mode==='park')press('b');
 else if(g.mode==='sleep'&&x>=94&&x<=386&&y>=340&&y<=418)press('b');
 else if(roomPose(g)==='hungry'&&x>=128&&x<=345&&y>=122&&y<=310){go(g,'feed');render();}
 else if(roomPose(g)==='drowsy'&&x>=48&&x<=194&&y>=260&&y<=405){requestSleep(g);render();}
 else if(roomPose(g)==='book'){g.petTime=2;g.save.happy=Math.min(100,g.save.happy+1);persist();render();}
}
function canvasPoint(e){
 const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)/r.width*W,(e.clientY-r.top)/r.height*H];
}
bindCardSwipe(canvas,{game:g,point:canvasPoint,choose:press});
let canvasJump=false;
canvas.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 canvasJump=jumpPoint(...canvasPoint(e))&&startHold(canvas);
 if(canvasJump)canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('contextmenu',e=>{if(inPond())e.preventDefault();});
canvas.addEventListener('pointerup',e=>{if(e.isPrimary&&canvasJump)endHold(canvas);});
canvas.addEventListener('pointercancel',()=>{endHold(canvas,true);});
canvas.addEventListener('click',e=>{
 if(e.detail!==0&&canvasJump){canvasJump=false;return;}
 handleGamePoint(...canvasPoint(e));
});
let expanded=false;
function setExpanded(value){
 expanded=value;document.body.classList.toggle('full-window',value);
 const button=document.querySelector('#fullscreen');button.textContent=value?'退出全屏':'全屏';
 button.setAttribute('aria-label',value?'退出全屏游戏':'全屏游戏');
}
function toggleScreen(){
 if(expanded){setExpanded(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});return;}
 setView('game');setExpanded(true);
 document.documentElement.requestFullscreen?.().catch(()=>{});
}
document.querySelector('#fullscreen').addEventListener('click',toggleScreen);
document.addEventListener('fullscreenchange',()=>setExpanded(Boolean(document.fullscreenElement)));
const keyMap={KeyA:'a',ArrowLeft:'a',KeyS:'b',Space:'b',Enter:'b',KeyD:'c',ArrowRight:'c',Escape:'c'};
window.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(!volumePanel.hidden&&e.code==='Escape'){e.preventDefault();volumeOpen(false);volumeToggle.focus();return;}
 if(e.target===volume||e.target.closest?.('select'))return;
 const control=e.target.closest?.('button,a,input,textarea,select');
 const pondConfirm=inPond()&&keyMap[e.code]==='b'&&(!control||e.code==='KeyS'||control.matches('#key-b,[data-model-key="b"]'));
 if(pondConfirm){e.preventDefault();if(!e.repeat)startHold(e.code);return;}
 if(control&&['Enter','Space'].includes(e.code))return;
 if(e.code==='Escape'&&expanded){toggleScreen();return;}
 if(g.mode==='menu'&&['ArrowLeft','ArrowRight'].includes(e.code)){
  e.preventDefault();if(!e.repeat)press(e.code==='ArrowLeft'?'previous':'a');return;
 }
 if(keyMap[e.code]){e.preventDefault();if(!e.repeat)press(keyMap[e.code]);}
 if(e.code==='KeyP')capture();if(e.code==='KeyF')toggleScreen();
});
window.addEventListener('keyup',e=>{if(jumpSource===e.code){e.preventDefault();endHold(e.code);}});
window.addEventListener('blur',cancelHold);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&camera.active)camera.leave();last=performance.now();adoption.sync();soundtrack.setActive(g.powered&&!g.paused&&!document.hidden);if(document.hidden){cancelHold();persist();}});
window.addEventListener('pagehide',persist);
function stepGame(dt){
 const {poisoned,pondProgress,restPhase}=g.save;
 const fed=g.feedRewarded;
 if(g.boot){adoption.step(dt);return;}
 if(g.meet){meet.step(dt);return;}
 tick(g,dt);syncHold();syncPondSound();meet.step(dt);
 if(g.dirty&&(restPhase!==g.save.restPhase||poisoned!==g.save.poisoned||pondProgress!==g.save.pondProgress||(!fed&&g.feedRewarded)))persist();
}
function frame(now){const elapsed=(now-last)/1000;const dt=g.meet||g.boot||g.mode==='waking'?elapsed:Math.min(.1,elapsed);last=now;if(!document.hidden)stepGame(dt);if(g.dirty&&now-lastSaved>1000){persist();lastSaved=now;}render();requestAnimationFrame(frame);}
window.render_game_to_text=()=>JSON.stringify({mode:g.mode,powered:g.powered,paused:g.paused,cursor:g.cursor,cardPosition:g.mode==='menu'?g.menuAt:null,restPhase:g.save.restPhase,dawn:g.mode==='waking'?g.modeTime:null,scene:g.save.scene,coins:g.save.coins,shopLevel:shopLevel(g.save),taskPoints:g.save.taskPoints,collected:g.save.collected,showcase:g.save.showcase,inventory:g.save.inventory,wardrobe:g.save.wardrobe,owned:g.save.owned,shopReceipt:g.shopReceipt?.id??null,prizeGrade:g.shopReceipt?.grade??null,feedMenu:getFeedMenu(g.save).map(item=>item.id),unlocked:g.save.unlocked,completed:g.save.completed,outfit:g.save.outfit,order:g.order,selected:g.selected,shakes:g.shakes,stars:g.stars,reward:g.reward,energy:Math.round(g.save.energy),hunger:Math.round(g.save.hunger),happy:Math.round(g.save.happy),photos:g.album.length,photoFrame:camera.frame,feedPhase:g.feedPhase,feedTime:g.feedTime,feedFood:g.feedFood,volume:soundtrack.level,adoption:g.boot?{phase:g.boot.phase,kind:g.boot.kind,time:g.boot.video.currentTime,sourceAudio:!g.boot.video.muted,fallback:g.boot.fallback}:null,adopted:g.save.adopted,meeting:g.meet?{phase:g.meet.phase,side:g.meet.side,seconds:g.meet.time}:null,musicEnabled:soundtrack.enabled,musicPlaying:soundtrack.playing,screenSquare:true,roomPose:roomPose(g),poisoned:g.save.poisoned,antidotePhase:g.mode==='poisoned'?g.antidotePhase:null,walk:['travel','map'].includes(g.mode)?walkPosition(g):null,feedFrom:g.feedFrom,foodPoint:g.mode==='feed'&&g.feedPhase!=='idle'?feedingMotion(g):null,view:wantedView,clock:g.clock,jumps:g.jumps,pondProgress:g.save.pondProgress,pond:g.pond?{phase:g.pond.phase,steps:g.pond.steps,charge:g.pond.charge,range:jumpRange(g.pond)}:null,preview:preview?.getState()??{active:false,webgl:false},toast:g.toastTime>0?g.toast:'',coordinates:'canvas 480x480; origin top left, x right, y down. Menus use cyclic A selection, B confirm, C back.'});
window.advanceTime=ms=>{for(let t=0;t<ms;t+=1000/60)stepGame(Math.min(1000/60,ms-t)/1000);render();};
render();requestAnimationFrame(frame);

function setView(view){
 if(view!==wantedView)cancelHold();
 wantedView=view;
 const active=view==='3d'&&Boolean(preview);
 if(view!=='game'&&expanded){setExpanded(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});}
 document.body.classList.toggle('preview-mode',view==='3d');
 document.body.classList.toggle('preview-loading',view==='3d'&&!active);
 document.body.classList.toggle('screen-mode',view==='game');
 preview?.setActive(active);
 const toggle=document.querySelector('#preview-toggle');
 toggle.textContent=active?'放大游戏':'3D 整机';
 toggle.setAttribute('aria-pressed',String(active));
 toggle.setAttribute('aria-label',active?'放大游戏画面':'查看可旋转的三维整机');
}
setView(wantedView);
document.querySelector('#preview-toggle').addEventListener('click',()=>setView(document.body.classList.contains('preview-mode')?'game':'3d'));
document.querySelector('#model-compare').addEventListener('click',()=>setView('flat'));
for(const button of document.querySelectorAll('[data-model-key]')){const key=button.dataset.modelKey;if(['a','b','c'].includes(key))bindPhysicalButton(button,key);else button.addEventListener('click',()=>press(key));}
document.querySelector('#model-photo').addEventListener('click',openCamera);
document.querySelector('#model-front').addEventListener('click',()=>{preview?.turnOver();document.querySelector('#model-auto').setAttribute('aria-pressed','false');});
document.querySelector('#model-auto').addEventListener('click',()=>{document.querySelector('#model-auto').setAttribute('aria-pressed',String(preview?.auto()??false));});
const modelShape=document.querySelector('#model-shape'),foldButton=document.querySelector('#model-fold');
function chooseShell(id){
 if(!preview?.chooseModel(id))return;
 modelShape.value=id;foldButton.hidden=id!=='flip';
 foldButton.textContent=preview.getState().lidOpen?'合盖':'开盖';
 foldButton.setAttribute('aria-expanded',String(preview.getState().lidOpen===true));
}
modelShape.addEventListener('change',()=>{
 cancelHold();chooseShell(modelShape.value);
 try{localStorage.setItem('jiwa-hardware',modelShape.value);}catch{}
 modelShape.blur();
});
foldButton.addEventListener('click',()=>{
 const open=preview.fold();foldButton.textContent=open?'合盖':'开盖';
 foldButton.setAttribute('aria-expanded',String(open));
});
function previewUnavailable(){
 setView(wantedView==='game'?'game':'flat');
 const toggle=document.querySelector('#preview-toggle');toggle.disabled=true;toggle.textContent='3D 暂不可用';
}
document.addEventListener('jiwa-3d-unavailable',previewUnavailable);
Promise.all([import('./device-preview.js'),loadArt('/assets/shell.png')]).then(([{createDevicePreview},artwork])=>{
 preview=createDevicePreview({container:document.querySelector('#model-viewport'),artwork,gameCanvas:canvas,onKey:key=>{soundtrack.unlock();press(key);},onHold:(hit,id)=>((hit?.action==='b'||(hit?.action==='screen'&&jumpPoint(hit.uv.x*480,(1-hit.uv.y)*480)))&&startHold(id)),onRelease:endHold,onScreen:handleGamePoint,onPhoto:openCamera,muted:()=>!soundtrack.enabled,onViewSide:rear=>{document.querySelector('#model-front').textContent=rear?'回到正面':'查看背面';},powered:()=>g.powered,paused:()=>g.paused,bindScreen:(el,point)=>bindCardSwipe(el,{game:g,point,choose:press})});
 let preferred='egg';
 try{preferred=localStorage.getItem('jiwa-hardware')||preferred;}catch{}
 chooseShell([...modelShape.options].some(opt=>opt.value===preferred)?preferred:'egg');
 modelShape.disabled=false;document.querySelector('#preview-toggle').disabled=false;setView(wantedView);
}).catch(error=>{console.warn('3D preview unavailable',error);previewUnavailable();});

bindCompanion({preview:()=>preview,available:()=>g.powered&&!g.paused&&!g.boot&&wantedView==='3d',contact:()=>meet.previewContact(),draw:(canvas,t)=>{
 if(g.meet){canvas.getContext('2d').setTransform(1,0,0,1,0,0);canvas.getContext('2d').drawImage(document.querySelector('#game'),0,0,canvas.width,canvas.height);}
 else drawGuest(canvas,t);
}});
meet.resume();
