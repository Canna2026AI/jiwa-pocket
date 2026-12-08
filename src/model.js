import {appetiteDay,checkAppetite,isHungry} from './appetite.js';
export {isHungry};
import {newPond,startCharge,releaseJump,cancelCharge,stepPond} from './pond.js';
import {townRoute,routeLength,startMeal as beginFeeding,PREP_END,REACH_MOUTH,SWALLOW} from './movement.js';
export {beginFeeding};
import {CATALOG, DRAW_COST, S_CHANCE, ANTIDOTE_ID, MEALS, PRODUCTS, drawPool, getFeedMenu, itemById, shopLevel, wardrobeItems} from './shop-catalog.js';
export {MEALS, CATALOG as GOODS} from './shop-catalog.js';
export const MAKE_PRESSES=6;
export const DAWN_SECONDS=2.6;
export const RECIPES=[{name:'招牌珍珠奶茶',action:'摇匀',items:[0,1,2],reward:36},{name:'草莓小蛋糕',action:'打发',items:[1,3,5],reward:48},{name:'蜂蜜饼干',action:'揉面',items:[1,4,5],reward:60}];
export const INGREDIENTS=['茶叶','牛奶','珍珠','草莓','蜂蜜','面粉'];
export const MENU=['出门','喂食','睡觉','商店','相册','档案','跳一跳','衣柜','仓库','拍照'];
export const MENU_MODES=['map','feed','sleep','shop','album','stats','park','wardrobe','warehouse','camera'];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=(n,d,a,b)=>Number.isFinite(n)?clamp(n,a,b):d;
const count = (value, fallback=0) => Math.floor(num(value, fallback, 0, Number.MAX_SAFE_INTEGER));

function restoreWardrobe(v, owned) {
 const previous = v.wardrobe ?? {head:v.outfit};
 const slots = {head:null, body:null, face:null};
 for (const slot of Object.keys(slots)) {
  const id = previous[slot];
  if (owned.includes(id) && itemById(id)?.slot === slot) slots[slot]=id;
 }
 return slots;
}

export const HUNGER_INTERVAL=5*60*1000;
function decayAppetite(save,now){
 const periods=Math.floor((now-save.lastHungerAt)/HUNGER_INTERVAL);
 if(periods<1)return false;
 save.hunger=Math.max(0,save.hunger-periods*2);
 save.lastHungerAt+=periods*HUNGER_INTERVAL;
 return true;
}

export function createGame(raw, options={}) {
 let v={};
 try { v=JSON.parse(raw)||{}; } catch {}
 const owned=CATALOG.filter(item => item.kind==='wear' && Array.isArray(v.owned) && v.owned.includes(item.id)).map(item=>item.id);
 const wardrobe=restoreWardrobe(v,owned);
 const inventory={};
 for (const item of [...MEALS.filter(meal=>meal.stocked), itemById(ANTIDOTE_ID)]) {
  const qty=count(v.inventory?.[item.id]);
  if (qty>0) inventory[item.id]=qty;
 }
 const known=new Set([...(Array.isArray(v.collected)?v.collected:[]),...owned,...Object.keys(inventory)]);
 const collected=CATALOG.filter(item=>known.has(item.id)).map(item=>item.id);
 const now=options.now??Date.now();
 const completed=count(v.completed);
 const save={
  appetite:appetiteDay(v.appetite,now,options.random),lastFedAt:num(v.lastFedAt,0,0,now),
  restPhase:['sleep','waking'].includes(v.restPhase)?v.restPhase:null,
  pendingDish:Number.isInteger(v.pendingDish)&&PRODUCTS[v.pendingDish]?v.pendingDish:null,adopted:v.adopted===true||(v.adopted===undefined&&Number.isFinite(v.created)), poisoned:v.poisoned===true, coins:count(v.coins,80), energy:num(v.energy,78,0,100),
  hunger:num(v.hunger,72,0,100), happy:num(v.happy,86,0,100), unlocked:num(v.unlocked,1,1,3)|0,
  meetings:Object.fromEntries(Object.entries(v.meetings??{}).filter(([id,time])=>/^[a-f0-9-]{36}$/.test(id)&&Number.isFinite(time)&&time>now-3*86400000)),
  completed, taskPoints:count(v.taskPoints,completed), pondProgress:count(v.pondProgress)%4,
  showcase:options.growth===undefined?v.showcase!==false:!options.growth, inventory, owned, wardrobe, collected,
  outfit:wardrobe.head==='headphones'?'headphones':'none', day:num(v.day,1,1,9999)|0,
  created:num(v.created,now,0,now), lastHungerAt:num(v.lastHungerAt,now,0,now), scene:v.scene==='night'?'night':'day'
 };
 const aged=decayAppetite(save,now);
 const reminder=checkAppetite(save,now),pending=save.pendingDish!==null;
 return {save,shopReceipt:null,feedItemId:null,wardrobeFrom:'shop',menuAt:0,menuTarget:0,menuDragging:false,mode:save.poisoned?'poisoned':save.restPhase??(pending?'result':'home'),antidotePhase:'waiting',cursor:1,homeCursor:1,order:save.pendingDish??0,selected:[],shakes:0,stars:pending?3:0,reward:pending?RECIPES[save.pendingDish].reward:0,clock:0,modeTime:0,toast:'',toastTime:0,powered:true,paused:false,album:[],feedTime:0,feedPhase:'idle',feedFood:0,feedRewarded:false,townNode:'square',travelTo:'',travelPath:[],travelDuration:1,feedFrom:[66,294],pond:null,jumps:0,petTime:0,dirty:aged||reminder||v.appetite?.day!==save.appetite.day||v.lastHungerAt!==save.lastHungerAt};
}
export function serialize(g){return JSON.stringify(g.save);}
export function go(g,mode,cursor=0){
 if(mode==='wardrobe')g.wardrobeFrom=['menu','warehouse'].includes(g.mode)?g.mode:'shop';
 if(mode==='orders'&&g.save.pendingDish!==null){g.order=g.save.pendingDish;g.stars=3;g.reward=RECIPES[g.order].reward;mode='result';}
 if(g.mode==='feed'&&mode!=='feed'){g.feedPhase='idle';g.feedTime=0;g.feedItemId=null;}
 if(g.mode==='shop')g.shopReceipt=null;
 if(mode==='park')g.pond=newPond();else if(g.mode==='park')g.pond=null;
 if(mode==='sleep'&&isHungry(g.save))mode='feed';
 const restPhase=mode==='sleep'||mode==='waking'?mode:null;
 if(restPhase!==g.save.restPhase){g.save.restPhase=restPhase;g.dirty=true;}
 if(restPhase)g.save.scene='night';
 g.menuDragging=false;
 if(mode==='menu'){g.menuAt=cursor;g.menuTarget=cursor;}
 g.mode=mode;g.cursor=cursor;g.modeTime=0;g.petTime=0;g.toastTime=0;
}
export function say(g,msg){g.toast=msg;g.toastTime=2.8;}
export function setScene(g,scene){
 if(!g.powered||g.paused||g.save.restPhase||g.meet||!['day','night'].includes(scene))return;
 g.save.scene=scene;g.dirty=true;
 if(g.mode!=='poisoned'){go(g,'home',1);g.toastTime=0;}
}
export function requestSleep(g){
 if(!g.powered||g.paused||g.mode==='poisoned'||g.save.restPhase)return;
 go(g,'sleep');g.toastTime=0;
}
export function roomPose(g){
 if(g.mode==='poisoned')return 'door';
 if(g.mode==='sleep'||g.mode==='waking')return g.mode;
 if(g.mode==='home')return isHungry(g.save)?'hungry':g.save.scene==='night'?'drowsy':'book';
 return null;
}
function prepareOrder(g){
 g.selected=[];g.shakes=0;g.stars=0;g.reward=0;
 go(g,'ingredients');
}
function finish(g){
 const recipe=RECIPES[g.order];
 if(!recipe.items.every(item=>g.selected.includes(item))){
  g.stars=0;g.reward=0;go(g,'recipeFailed');return;
 }
 g.stars=3;g.reward=recipe.reward;g.save.pendingDish=g.order;g.dirty=true;go(g,'result');
}
export function drawCard(g, random=Math.random) {
 if (!g.powered || g.paused || g.mode!=='shop') return;
 if (g.save.coins<DRAW_COST) { say(g,'金币不足，卖出订单或跳上荷叶可赚金币。'); return; }
 const rare=random()>=1-S_CHANCE;
 const pool=drawPool(g.save).filter(item=>(item.grade==='S')===rare);
 const item=pool[Math.floor(random()*pool.length)];
 g.save.coins-=DRAW_COST;
 if (item.kind!=='wear') g.save.inventory[item.id]=(g.save.inventory[item.id]??0)+1;
 else g.save.owned.push(item.id);
 if(!g.save.collected.includes(item.id))g.save.collected.push(item.id);
 g.shopReceipt=item;
 g.modeTime=0;
 g.toastTime=0;
 g.dirty=true;
 return item;
}

function toggleWear(g) {
 const item=wardrobeItems(g.save)[g.cursor];
 if (!item) { go(g,g.wardrobeFrom,g.wardrobeFrom==='menu'?7:1); return; }
 const slots=g.save.wardrobe;
 slots[item.slot]=slots[item.slot]===item.id?null:item.id;
 g.save.outfit=slots.head==='headphones'?'headphones':'none';
 g.toastTime=0;
 g.dirty=true;
}

function openReward(g) {
 const item=g.shopReceipt;
 if(item.kind==='medicine'){go(g,'warehouse',CATALOG.indexOf(item));return;}
 const food=item.kind==='food';
 const list=food?getFeedMenu(g.save):wardrobeItems(g.save);
 go(g,food?'feed':'wardrobe',list.findIndex(entry=>entry.id===item.id));
}

function awardTask(g, coins, title) {
 const previous=shopLevel(g.save);
 g.save.taskPoints++;
 g.save.coins+=coins;
 g.dirty=true;
 const level=shopLevel(g.save);
 say(g,title+(coins?' +'+coins+' 金币':'')+(level>previous?' · 商店升到 Lv.'+level:''));
}

export const ANTIDOTE_SECONDS=1.6;
export function input(g,key){
 if(key==='power'){cancelCharge(g.pond);g.powered=!g.powered;return;}
 if(key==='pause'){cancelCharge(g.pond);g.paused=!g.paused;return;}
 if(!g.powered||g.paused)return;
 if(key==='capture'){say(g,'这一刻，收进周末相册。');return;}
 if(g.mode==='poisoned'){
  if(key!=='b')return;
  if(g.antidotePhase==='waiting'){
   g.antidotePhase='ready';
  }else if(g.antidotePhase==='ready'){
   g.antidotePhase='drinking';g.modeTime=0;
  }
  return;
 }
 if(g.mode==='waking')return;
 if(g.mode==='sleep'){if(key==='b')wakeUp(g);return;}
 if(g.mode==='shop'&&g.shopReceipt){
  if(key==='b')drawCard(g);
  else if(key==='a')openReward(g);
  else if(key==='c')g.shopReceipt=null;
  return;
 }
 if(key==='c'){
  if(g.mode==='park'&&['splash','failed'].includes(g.pond.phase)){
   g.townNode='square';go(g,'map');return;
  }
  if(g.mode==='wardrobe'){
   const item=wardrobeItems(g.save)[g.cursor];
   const back=g.wardrobeFrom==='warehouse'?CATALOG.indexOf(item):g.wardrobeFrom==='menu'?7:1;
   go(g,g.wardrobeFrom,back);return;
  }
  if(g.mode==='pantry'){go(g,'warehouse',CATALOG.length);return;}
  if(g.mode==='warehouse'){go(g,'menu',8);return;}
  if(g.mode==='collection'){go(g,'shop',2);return;}
  if(g.mode==='home'){say(g,'已经到家啦，呱。');return;}
  if(g.mode==='ingredients'&&g.selected.length){g.selected.pop();return;}
  if(['ingredients','orders','shop'].includes(g.mode)){go(g,'map');return;}
  if(g.mode==='shake'){const last=g.selected.pop();go(g,'ingredients',last??0);g.shakes=0;return;}
  if(g.mode==='recipeFailed'){go(g,'orders',g.order);return;}
  if(g.mode==='result'){say(g,'按粉键卖出，或按黄键保留。');return;}
  go(g,'home',1);return;
 }
 if(g.mode==='home'){
  if(key==='a')g.cursor=(g.cursor+1)%3;
  if(key==='b'){if(g.cursor===0)go(g,'feed');else if(g.cursor===2)requestSleep(g);else go(g,'menu');}return;
 }
 if(g.mode==='menu'){
  if(key==='a'||key==='previous'){
   g.menuTarget+=key==='a'?1:-1;g.cursor=(g.menuTarget%MENU.length+MENU.length)%MENU.length;
  }
  if(key==='b'){const mode=MENU_MODES[g.cursor];go(g,mode,mode==='warehouse'?CATALOG.length:0);}return;
 }
 if(g.mode==='map'){
  if(key==='a')g.cursor=(g.cursor+1)%4;
  if(key==='b'){g.travelTo=['orders','shop','park','home'][g.cursor];g.travelPath=townRoute(g.townNode,g.travelTo);g.travelDuration=Math.max(.85,routeLength(g.travelPath)/150);go(g,'travel');}return;
 }
 if(g.mode==='travel')return;
 if(g.mode==='park'){
  if(key==='a'){go(g,'map',2);return;}
  if(key==='jumpCancel')cancelCharge(g.pond);
  else if(key==='jumpUp'||(key==='b'&&g.pond.phase==='charging'))releaseJump(g.pond);
  else if(key==='jumpDown'||key==='b')startCharge(g.pond);
  return;
 }
 if(g.mode==='orders'){
  if(key==='a')g.cursor=(g.cursor+1)%3;
  if(key==='b'){if(g.cursor>=g.save.unlocked){say(g,'上一单获得三星后解锁。');return;}g.order=g.cursor;prepareOrder(g);}return;
 }
 if(g.mode==='recipeFailed'){if(key==='b')prepareOrder(g);return;}
 if(g.mode==='ingredients'){
  if(key==='a')g.cursor=(g.cursor+1)%6;
  if(key==='b'){if(g.selected.includes(g.cursor)){say(g,'这份已经放过啦。');return;}g.selected.push(g.cursor);
   if(g.selected.length===3){go(g,'shake');g.shakes=0;}}return;
 }
 if(g.mode==='shake'){
  if(key==='b'||key==='a'){g.shakes++;g.modeTime=0;if(g.shakes>=MAKE_PRESSES)finish(g);}return;
 }
 if(g.mode==='result'&&(key==='a'||key==='b')){
  if(g.save.pendingDish===null)return;
  const kept=key==='b',product=PRODUCTS[g.order];
  g.save.pendingDish=null;
  if(kept)g.save.inventory[product.id]=(g.save.inventory[product.id]??0)+1;
  g.save.completed++;g.save.unlocked=Math.min(3,Math.max(g.save.unlocked,g.order+2));
  g.save.energy=clamp(g.save.energy-6,0,100);g.save.happy=clamp(g.save.happy+5,0,100);
  go(g,'orders',Math.min(g.order+1,g.save.unlocked-1));
  awardTask(g,kept?0:g.reward,kept?product.name+'已入仓':'卖出啦！');return;
 }
 if(g.mode==='warehouse'){
  if(key==='a')g.cursor=(g.cursor+1)%(CATALOG.length+1);
  if(key==='b'){
   const item=CATALOG[g.cursor];
   if(!item){go(g,'pantry');return;}
   if(!g.save.collected.includes(item.id)){say(g,'在 Lv.'+item.level+' 周末福袋中抽取');return;}
   if(item.kind==='wear'){
    go(g,'wardrobe',wardrobeItems(g.save).findIndex(entry=>entry.id===item.id));
   }else if(item.kind==='medicine'){say(g,item.desc);}
   else{
    const i=getFeedMenu(g.save).findIndex(entry=>entry.id===item.id);
    if(i<0)say(g,'已收集，库存用完啦。');
    else{go(g,'feed',i);beginFeeding(g);}
   }
  }
  return;
 }
 if(g.mode==='pantry'){
  if(key==='a')g.cursor=(g.cursor+1)%PRODUCTS.length;
  if(key==='b'){
   const product=PRODUCTS[g.cursor],i=getFeedMenu(g.save).findIndex(m=>m.id===product.id);
   if(i<0){say(g,'仓库里还没有'+product.name+'。');return;}
   go(g,'feed',i);beginFeeding(g);
  }return;
 }
 if(g.mode==='shop'){
  if(key==='a')g.cursor=(g.cursor+1)%3;
  if(key==='b'){
   if(g.cursor===0)drawCard(g);
   else go(g,g.cursor===1?'wardrobe':'collection');
  }
  return;
 }
 if(g.mode==='wardrobe'){
  if(key==='a')g.cursor=(g.cursor+1)%Math.max(1,wardrobeItems(g.save).length);
  if(key==='b')toggleWear(g);
  return;
 }
 if(g.mode==='collection'){
  if(key==='a')g.cursor=(g.cursor+1)%CATALOG.length;
  if(key==='b')go(g,'shop',2);
  return;
 }
 if(g.mode==='feed'){
  if(g.feedPhase!=='idle')return;
  if(key==='a')g.cursor=(g.cursor+1)%getFeedMenu(g.save).length;
  if(key==='b')beginFeeding(g);
  return;
 }
 if(g.mode==='stats'&&key==='b'){go(g,'home',1);return;}
 if(g.mode==='album'){if(key==='a')g.cursor=(g.cursor+1)%Math.max(1,g.album.length);return;}
}
export function rewardMeeting(g,id,now=Date.now()){
 if(!id||Object.hasOwn(g.save.meetings,id))return false;
 g.save.meetings[id]=now;g.save.coins+=50;g.dirty=true;return true;
}
export function wakeUp(g){
 if(!g.powered||g.paused||g.mode!=='sleep')return;
 go(g,'waking');
}
export function tick(g,dt,now=Date.now()){
 const decayed=decayAppetite(g.save,now);
 if(checkAppetite(g.save,now)||decayed){
  g.dirty=true;
 }
 if(!g.powered||g.paused)return;dt=Math.max(0,Math.min(dt,60));g.clock+=dt;g.modeTime+=dt;g.toastTime=Math.max(0,g.toastTime-dt);g.petTime=Math.max(0,g.petTime-dt);
 if(g.mode==='menu'&&!g.menuDragging){
  g.menuAt+=(g.menuTarget-g.menuAt)*(1-Math.exp(-14*dt));
  if(Math.abs(g.menuTarget-g.menuAt)<.0007)g.menuAt=g.menuTarget;
 }
 if(g.mode==='travel'&&g.modeTime>=g.travelDuration){g.townNode=g.travelTo;go(g,g.travelTo,g.travelTo==='home'?1:0);}
 if(g.mode==='park'&&stepPond(g.pond,dt)){
  g.jumps++;g.save.pondProgress=(g.save.pondProgress+1)%4;
  g.save.happy=clamp(g.save.happy+4,0,100);g.dirty=true;
  g.save.coins++;
  if(g.save.pondProgress===0)g.save.taskPoints++;
 }
 if(g.mode==='poisoned'&&g.antidotePhase==='drinking'&&g.modeTime>=ANTIDOTE_SECONDS){
  if(g.save.inventory[ANTIDOTE_ID]>0){
   g.save.inventory[ANTIDOTE_ID]--;
   if(!g.save.inventory[ANTIDOTE_ID])delete g.save.inventory[ANTIDOTE_ID];
   g.save.happy=clamp(g.save.happy+itemById(ANTIDOTE_ID).happy,0,100);
  }
  g.save.poisoned=false;g.dirty=true;g.antidotePhase='waiting';
  go(g,'home',1);say(g,isHungry(g.save)?'好多了，肚子也饿啦。':g.save.scene==='night'?'好多了，有点困了。':'好多了，接着看书。');
 }
 if(g.mode==='feed'&&g.feedPhase!=='idle'){
  g.feedTime+=dt;g.feedPhase=g.feedTime<PREP_END?'approach':g.feedTime<REACH_MOUTH?'bite':g.feedTime<SWALLOW?'chew':'finish';
  if(g.feedTime>=SWALLOW&&!g.feedRewarded){
   g.feedRewarded=true;
   const meal=MEALS[g.feedFood];
   if(meal.poisonous){
    g.save.poisoned=true;g.dirty=true;g.antidotePhase='waiting';
    go(g,'poisoned');g.toastTime=0;
   }
   else{
    if(meal.stocked){
     const left=g.save.inventory[meal.id]??0;
     if(left===0){g.feedPhase='idle';return;}
     if(left===1)delete g.save.inventory[meal.id];
     else g.save.inventory[meal.id]=left-1;
     g.cursor=Math.min(g.cursor,getFeedMenu(g.save).length-1);
    }
    const hungry=isHungry(g.save);
    g.save.hunger=clamp(g.save.hunger+meal.hunger,0,100);
    g.save.appetite.asking=false;g.save.lastFedAt=now;
    g.save.happy=clamp(g.save.happy+meal.happy,0,100);
    if(hungry)say(g,'有力气啦！呱。');
    g.dirty=true;
   }
  }
  if(g.feedTime>=4.6)g.feedPhase='idle';
 }
 if(g.mode==='sleep'&&g.save.energy<100){
  g.save.energy=clamp(g.save.energy+dt*4,0,100);g.dirty=true;
 }
 if(g.mode==='waking'&&g.modeTime>=DAWN_SECONDS){
  g.save.scene='day';go(g,'home',1);g.dirty=true;
 }
 g.save.day=Math.max(1,Math.floor((now-g.save.created)/86400000)+1);
}
