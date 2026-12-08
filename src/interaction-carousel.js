import {MENU,isHungry} from './model.js';

const width=328,step=350,top=98,height=238;
const descriptions=[
 '去小镇看看店铺和荷塘','挑一样好吃的喂给吉蛙','躺在枕头上恢复精力',
 '抽一份周末福袋','翻看这次拍下的照片','看看吉蛙的状态和图鉴',
 '跳上荷叶赚金币','给吉蛙换一套装扮','取出做好的饮料和点心',
];
const indexOf=n=>(n%MENU.length+MENU.length)%MENU.length;
export function menuPoint(x,y){
 if(y<top||y>top+height)return null;
 if(x<240-width/2)return 'previous';
 if(x>240+width/2)return 'a';
 return 'b';
}
export function drawInteractionCarousel(g,{c,box,text,status,footer}){
 status(g,'互动');
 const nearest=Math.round(g.menuAt);
 c.save();c.beginPath();c.rect(0,42,480,350);c.clip();
 for(let slot=nearest-1;slot<=nearest+1;slot++){
  const index=indexOf(slot),distance=slot-g.menuAt,x=240+distance*step;
  const prominence=1-Math.min(1,Math.abs(distance)),scale=.9+.1*prominence;
  const hungry=index===2&&isHungry(g.save);
  c.save();c.translate(x,top+height/2);c.scale(scale,scale);
  box(-width/2,5-height/2,width,height,24,'#d5dec1');
  box(-width/2,-height/2,width,height,24,'#fcfbea','#a7bc89');
  box(-width/2+8,8-height/2,width-16,height-16,18,null,'#e1e7cf');
  text(hungry?'找点吃的':MENU[index],0,-12,42,'#354a2c','center',750);
  text(hungry?'吉蛙饿了，去喂它吧':descriptions[index],0,38,17,'#667651','center',500);
  c.restore();
 }
 c.restore();
 // The narrow edges remain touch targets at either end of the cyclic deck.
 text('‹',23,top+height/2,30,'#73855e','center',600);
 text('›',457,top+height/2,30,'#73855e','center',600);
 MENU.forEach((_,i)=>{
  const selected=i===g.cursor,x=240+16*(i-(MENU.length-1)/2);
  box(x-(selected?6:3),367,selected?12:6,6,3,selected?'#647d43':'#c4d2b2');
 });
 footer(['下一项','确认','返回']);
}

// Both screen views use LCD coordinates. Bind in capture phase so a card swipe
// owns its pointer instead of rotating the 3D shell or producing a second click.
export function bindCardSwipe(element,{game,point,choose}){
 let drag=null,swallowClick=false;
 const active=()=>game.mode==='menu'&&game.powered&&!game.paused&&!game.boot;
 const stop=e=>{e.preventDefault();e.stopImmediatePropagation();};
 function cancel(){drag=null;game.menuDragging=false;}
 element.addEventListener('pointerdown',e=>{
  if(drag){if(e.pointerId!==drag.id)drag.cancelled=true;stop(e);return;}
  swallowClick=false;
  if(!e.isPrimary||e.button!==0||!active())return;
  const pos=point(e,true);if(!pos||!menuPoint(...pos))return;
  stop(e);element.setPointerCapture(e.pointerId);swallowClick=true;
  drag={id:e.pointerId,start:pos,from:game.menuAt};game.menuDragging=true;
 },true);
 element.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return;
  stop(e);if(!active()||drag.cancelled)return;
  const pos=point(e);if(!pos)return;
  const dx=pos[0]-drag.start[0],dy=pos[1]-drag.start[1];
  if(Math.abs(dy)>24&&Math.abs(dy)>Math.abs(dx)*1.4){drag.cancelled=true;return;}
  game.menuAt=drag.from-Math.max(-1,Math.min(1,dx/step));
 },true);
 element.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return;
  stop(e);const {start,cancelled}=drag;cancel();
  const pos=point(e);if(!active()||cancelled||!pos)return;
  const dx=pos[0]-start[0],dy=pos[1]-start[1];
  if(Math.abs(dx)>=32&&Math.abs(dx)>Math.abs(dy)*1.15)choose(dx<0?'a':'previous');
  else if(Math.hypot(dx,dy)<10)choose(menuPoint(...start));
 },true);
 for(const event of ['lostpointercapture','pointercancel']){
  element.addEventListener(event,e=>{if(e.pointerId===drag?.id)cancel();},true);
 }
 element.addEventListener('click',e=>{if(swallowClick&&e.detail){stop(e);swallowClick=false;}},true);
 window.addEventListener('blur',cancel);
}
