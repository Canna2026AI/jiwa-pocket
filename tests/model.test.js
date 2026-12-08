import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, input, tick, serialize } from '../src/model.js';
const press=(g,...buttons)=>buttons.forEach(b=>input(g,b));
function cafe(g){press(g,'b','b','b');tick(g,1.3);input(g,'b');}
function mix(g){cafe(g);press(g,'b','a','b','a','b');for(let i=0;i<6;i++){input(g,'b');tick(g,.12);}}
test('three buttons navigate home menu map and drinks',()=>{const g=createGame();cafe(g);assert.equal(g.mode,'ingredients');assert.equal(g.selected.length,0);});
test('a correct drink is scored, unlocks next order and pays once',()=>{const g=createGame();mix(g);assert.equal(g.mode,'result');assert.equal(g.stars,3);const coins=g.save.coins;input(g,'a');assert.equal(g.save.coins,coins+36);assert.equal(g.save.unlocked,2);input(g,'b');assert.equal(g.save.coins,coins+36);});
test('a wrong recipe only fails on the sixth press and can be retried without earnings',()=>{
 const g=createGame();cafe(g);press(g,'a','a','a','b');
 assert.equal(g.mode,'ingredients');assert.deepEqual(g.selected,[3]);assert.equal(g.toastTime,0);
 press(g,'a','b','a','b');assert.equal(g.mode,'shake');assert.deepEqual(g.selected,[3,4,5]);
 for(let i=0;i<5;i++)input(g,'b');
 tick(g,60);assert.equal(g.mode,'shake');assert.equal(g.shakes,5);
 input(g,'b');assert.equal(g.mode,'recipeFailed');assert.equal(g.reward,0);assert.equal(g.stars,0);
 assert.equal(g.save.coins,80);assert.equal(g.save.completed,0);assert.equal(g.save.taskPoints,0);
 assert.equal(g.save.pendingDish,null);assert.equal(g.save.unlocked,1);
 input(g,'b');assert.equal(g.mode,'ingredients');assert.deepEqual(g.selected,[]);assert.equal(g.shakes,0);
 press(g,'b','a','b','a','b');for(let i=0;i<6;i++)input(g,'b');
 assert.equal(g.mode,'result');assert.equal(g.reward,36);
});
test('ingredients cannot repeat and back removes last ingredient',()=>{const g=createGame();cafe(g);press(g,'b','b');assert.equal(g.selected.length,1);input(g,'c');assert.equal(g.selected.length,0);});
test('orders wait for button presses while powered off or idle',()=>{const g=createGame();cafe(g);press(g,'b','a','b','a','b');input(g,'power');tick(g,50);assert.equal(g.mode,'shake');assert.equal(g.shakes,0);input(g,'power');tick(g,13);assert.equal(g.mode,'shake');press(g,'b','b','b','b','b','b');assert.equal(g.mode,'result');});
test('shop draw costs five and its receipt cannot charge a second time',()=>{
 const g=createGame();
 press(g,'b','a','a','a','b');
 assert.equal(g.mode,'shop');
 input(g,'b');
 assert.ok(g.shopReceipt);
 assert.equal(g.save.coins,75);
 input(g,'c');
 assert.equal(g.mode,'shop');
 assert.equal(g.shopReceipt,null);
 assert.equal(g.save.coins,75);
});
test('persisted saves validate input and reload ownership and progress',()=>{const g=createGame();mix(g);input(g,'a');const restored=createGame(serialize(g));assert.equal(restored.save.coins,116);assert.equal(restored.save.unlocked,2);for(const data of ['bad',null,'{"coins":-90,"unlocked":999,"energy":"nan","owned":["evil"]}']){const s=createGame(data).save;assert.ok(Number.isFinite(s.energy));assert.ok(s.coins>=0);assert.ok(s.unlocked<=3);assert.ok(!s.owned.includes('evil'));}});
test('returning from shake allows replacing one ingredient and retrying',()=>{const g=createGame();cafe(g);press(g,'b','a','b','a','b');assert.equal(g.mode,'shake');press(g,'c','b');assert.equal(g.mode,'shake');assert.equal(g.selected.length,3);});
test('opening a food card takes the player to that stocked meal',async()=>{
 const {drawCard}=await import('../src/model.js');
 const {getFeedMenu}=await import('../src/shop-catalog.js');
 const g=createGame();press(g,'b','a','a','a','b');
 drawCard(g,()=>0);
 input(g,'a');
 assert.equal(g.mode,'feed');
 assert.equal(getFeedMenu(g.save)[g.cursor].id,'honey-toast');
 assert.equal(g.save.inventory['honey-toast'],1);
 assert.equal(g.save.coins,75);
});
test('feeding animates before applying nutrition and cannot stack rewards',()=>{const g=createGame();g.save.hunger=30;press(g,'a','a','b','b');assert.equal(g.mode,'feed');assert.equal(g.feedPhase,'approach');assert.equal(g.save.hunger,30);input(g,'b');tick(g,1);assert.equal(g.save.hunger,30);tick(g,3);assert.equal(g.save.hunger,70);tick(g,3);assert.equal(g.save.hunger,70);});
test('outdoor travel has a walking transition and a real pond destination',()=>{const g=createGame();press(g,'b','b');assert.equal(g.mode,'map');press(g,'a','a','b');assert.equal(g.mode,'travel');tick(g,1.5);assert.equal(g.mode,'park');input(g,'jumpDown');tick(g,.3);assert.equal(g.pond.phase,'charging');input(g,'jumpUp');assert.equal(g.pond.phase,'air');});
test('power off freezes both feeding and travel',()=>{const g=createGame();g.save.hunger=30;press(g,'a','a','b','b','power');tick(g,9);assert.equal(g.save.hunger,30);assert.equal(g.feedTime,0);input(g,'power');tick(g,4);assert.equal(g.save.hunger,70);});
test('leaving a meal cancels it without an unsolicited later reward',()=>{const g=createGame();g.save.hunger=30;press(g,'a','a','b','a','b');tick(g,1);input(g,'c');assert.equal(g.feedPhase,'idle');press(g,'a','a','b');tick(g,5);assert.equal(g.save.hunger,30);});

test('each destination has a connected route and starts from the last place visited', async()=>{
 const {walkPosition}=await import('../src/movement.js');
 const g=createGame();press(g,'b','b');
 const start=walkPosition(g);
 const endpoints=[];
 for(let i=0;i<4;i++){
  g.cursor=i;input(g,'b');
  assert.deepEqual([walkPosition(g).x,walkPosition(g).y],endpoints.at(-1)??[start.x,start.y]);
  assert.ok(g.travelPath.length>1);
  const end=g.travelPath.at(-1);endpoints.push(end);
  tick(g,g.travelDuration+.01);
  if(i<3){if(g.mode==='park')input(g,'a');else input(g,'c');}
 }
 assert.equal(new Set(endpoints.map(JSON.stringify)).size,4);
});
test('each portion stays at its station until touched, then follows the tongue to the mouth',async()=>{
 const {beginFeeding}=await import('../src/model.js');
 const {MEALS}=await import('../src/shop-catalog.js');
 const {feedingMotion,mealOrigin,MOUTH,PREP_END,REACH_FOOD,PULL_START,REACH_MOUTH}=await import('../src/movement.js');
 const tapped=[83,260],origins=[];
 for(const item of MEALS){
  const g=createGame();press(g,'a','a','b');g.cursor=item.index;
  for(const meal of MEALS.filter(m=>m.stocked))g.save.inventory[meal.id]=1;
  beginFeeding(g,tapped);
  assert.equal(g.feedItemId,item.id);
  assert.deepEqual(g.feedFrom,item.source==='dig'?tapped:mealOrigin(item.source));
  origins.push(String(g.feedFrom));
  const at=time=>{tick(g,time-g.feedTime);return feedingMotion(g);};
  const origin=at(PREP_END),target=[origin.x,origin.y];
  assert.deepEqual([origin.tipX,origin.tipY],MOUTH);
  if(!origin.liquid)assert.deepEqual(target,g.feedFrom);
  const reach=at((PREP_END+REACH_FOOD)/2);
  assert.deepEqual([reach.x,reach.y],target);
  assert.ok(reach.tipX>origin.x&&reach.tipX<MOUTH[0]);assert.equal(reach.caught,false);
  for(const time of [REACH_FOOD,PULL_START]){
   const touch=at(time);assert.equal(touch.caught,true);
   assert.deepEqual([touch.tipX,touch.tipY],target);assert.deepEqual([touch.x,touch.y],target);
  }
  const pull=at((PULL_START+REACH_MOUTH)/2);
  assert.deepEqual([pull.x,pull.y],[pull.tipX,pull.tipY]);assert.ok(pull.x>origin.x&&pull.x<MOUTH[0]);
  const mouth=at(REACH_MOUTH);assert.deepEqual([mouth.x,mouth.y],MOUTH);assert.equal(mouth.size,0);
  assert.equal(g.feedRewarded,false);
 }
 assert.equal(new Set(origins).size,MEALS.length);
});
test('home is the sofa in every time of day, including after activities and a long idle',async()=>{
 const {roomPose,setScene}=await import('../src/model.js');
 for(const scene of ['day','night']){
  const expected=scene==='night'?'drowsy':'book';
  const g=createGame(JSON.stringify({scene,coins:116}));
  assert.equal(roomPose(g),expected);tick(g,18);assert.equal(roomPose(g),expected);
  setScene(g,scene);press(g,'b','b','a','a','a','b');tick(g,5);
  assert.equal(g.mode,'home');assert.equal(roomPose(g),expected);
  press(g,'a','a','b','b');tick(g,5);input(g,'c');assert.equal(roomPose(g),expected);
 }
});
test('only an explicit sleep action puts the frog to bed and waking returns it to its book',async()=>{
 const {roomPose,wakeUp,requestSleep}=await import('../src/model.js');
 const g=createGame();wakeUp(g);assert.equal(roomPose(g),'book');
 press(g,'a','b');assert.equal(roomPose(g),'sleep');tick(g,1);assert.equal(roomPose(g),'sleep');
 wakeUp(g);assert.equal(roomPose(g),'waking');tick(g,3);assert.equal(roomPose(g),'book');
 requestSleep(g);input(g,'c');assert.equal(roomPose(g),'sleep');input(g,'b');tick(g,3);assert.equal(roomPose(g),'book');
 press(g,'b','a','a','b');assert.equal(roomPose(g),'sleep');input(g,'b');tick(g,3);assert.equal(roomPose(g),'book');
});
test('only a completed mushroom meal triggers the reaction at the door',async()=>{
 const {roomPose,setScene,requestSleep,MEALS}=await import('../src/model.js');
 for(let i=0;i<MEALS.length;i++){
  const inventory=Object.fromEntries(MEALS.filter(meal=>meal.stocked).map(meal=>[meal.id,1]));
  const g=createGame(JSON.stringify({inventory}));press(g,'a','a','b');
  for(let n=0;n<i;n++)input(g,'a');
  input(g,'b');tick(g,3.3);assert.equal(g.mode,'feed');
  input(g,'power');tick(g,30);assert.equal(g.mode,'feed');
  input(g,'power');tick(g,.2);
  if(MEALS[i].poisonous){
   assert.equal(roomPose(g),'door');assert.equal(g.save.hunger,72);assert.equal(g.feedPhase,'idle');
   setScene(g,'night');requestSleep(g);assert.equal(roomPose(g),'door');
   tick(g,60);press(g,'a','c');assert.equal(roomPose(g),'door');assert.equal(g.antidotePhase,'waiting');
  }else{assert.equal(g.save.hunger,Math.min(100,72+(MEALS[i].hunger??18)));input(g,'c');assert.equal(roomPose(g),'book');}
 }
});
test('canceling a mushroom meal before swallowing leaves the frog healthy',async()=>{
 const {roomPose}=await import('../src/model.js');const g=createGame();
 press(g,'a','a','b','a','a','a','b');tick(g,2.3);input(g,'c');tick(g,60);
 assert.equal(roomPose(g),'book');assert.equal(g.save.hunger,72);
});

test('the frog needs separate confirmations to reveal and administer the antidote, including across reloads',async()=>{
 const {roomPose}=await import('../src/model.js');
 const g=createGame();press(g,'a','a','b','a','a','a','b');tick(g,4);
 const restored=createGame(serialize(g));assert.equal(roomPose(restored),'door');
 press(restored,'a','c');tick(restored,60);assert.equal(restored.antidotePhase,'waiting');
 input(restored,'b');tick(restored,60);assert.equal(restored.antidotePhase,'ready');assert.equal(restored.save.poisoned,true);
 input(restored,'c');assert.equal(roomPose(restored),'door');input(restored,'b');tick(restored,.8);input(restored,'b');
 input(restored,'power');tick(restored,60);assert.equal(restored.antidotePhase,'drinking');
 assert.equal(createGame(serialize(restored)).save.poisoned,true);
 input(restored,'power');tick(restored,.9);assert.equal(roomPose(restored),'book');
 assert.equal(createGame(serialize(restored)).save.poisoned,false);
});

test('the interaction deck wraps smoothly, accepts quick presses and opens the selected card',async()=>{
 const {MENU}=await import('../src/model.js');
 const g=createGame();input(g,'b');input(g,'previous');
 assert.equal(g.cursor,MENU.length-1);tick(g,.03);assert.ok(g.menuAt<0&&g.menuAt>-1);
 input(g,'a');input(g,'a');assert.equal(g.cursor,1);
 tick(g,1);assert.equal(g.menuAt,1);input(g,'b');assert.equal(g.mode,'feed');
});
