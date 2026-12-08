import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,input,go,roomPose,requestSleep,beginFeeding,setScene,serialize,tick,HUNGER_INTERVAL} from '../src/model.js';
import {jumpRange} from '../src/pond.js';
import {MEALS} from '../src/shop-catalog.js';

test('absence and time at home use the same hunger clock; old saves retain their food and coins',()=>{
 const now=new Date(2026,11,8,6).getTime(),g=createGame(JSON.stringify({scene:'monday',coins:125,hunger:6}),{now});
 assert.equal(g.save.scene,'day');setScene(g,'monday');assert.equal(g.save.scene,'day');
 assert.equal(g.save.hunger,6);assert.equal(g.save.coins,125);
 tick(g,.1,now+HUNGER_INTERVAL*3+42);
 assert.equal(roomPose(g),'hungry');assert.equal(g.save.hunger,0);
 const restored=createGame(serialize(g),{now:now+HUNGER_INTERVAL*4+1});
 assert.equal(restored.save.hunger,0);assert.equal(roomPose(restored),'hungry');
 requestSleep(restored);assert.equal(restored.mode,'feed');
 tick(restored,.5,now+HUNGER_INTERVAL*4+500);assert.equal(restored.save.hunger,0);
});

test('each ordinary meal restores its own stats on swallowing; consecutive meals stack and cap at 100',()=>{
 const normal=MEALS.filter(m=>!m.poisonous);
 assert.equal(new Set(normal.map(m=>m.happy)).size,normal.length);
 for(const meal of normal){
  const g=createGame(JSON.stringify({hunger:0,happy:0,inventory:{[meal.id]:1}}));
  go(g,'feed',meal.stocked?4:meal.index);beginFeeding(g);tick(g,3.3);
  assert.equal(g.save.hunger,0);tick(g,.2);
  assert.equal(g.save.hunger,meal.hunger);assert.equal(g.save.happy,meal.happy);
  input(g,'c');assert.equal(roomPose(g),'book');
 }
 const g=createGame(JSON.stringify({hunger:0,happy:74}));
 for(const i of [0,1,0]){
  go(g,'feed',i);beginFeeding(g);tick(g,5);
 }
 assert.equal(g.save.hunger,100);assert.equal(g.save.happy,100);
 assert.equal(roomPose(createGame(JSON.stringify({poisoned:true,hunger:0}))),'door');
});

test('short and overlong jumps fall in; restarts reset distance but keep all prior landings and currency',()=>{
 const g=createGame();go(g,'park');
 function takeoff(charge){
  input(g,'jumpDown');tick(g,charge*1.15);input(g,'jumpUp');tick(g,1);
 }
 function land(){
  const r=jumpRange(g.pond);takeoff((r.min+r.max)/2);
  const special=[11,21].includes(g.pond.steps);
  assert.equal(g.pond.phase,special?'ascent':'ready');
  if(special){
   const coins=g.save.coins;tick(g,60);input(g,'jumpUp');assert.equal(g.pond.phase,'ascent');
   input(g,'jumpDown');input(g,'jumpUp');assert.equal(g.pond.phase,'ready');assert.equal(g.save.coins,coins);
  }
 }
 for(let i=1;i<=23;i++){land();assert.equal(g.pond.steps,i);assert.equal(g.save.coins,80+i);}
 assert.equal(g.save.coins,103);assert.equal(g.save.pondProgress,3);
 for(const power of [0,1]){
  takeoff(power);assert.equal(g.pond.phase,'splash');tick(g,1.2);
  assert.equal(g.pond.phase,'failed');assert.equal(g.save.pondProgress,3);
  input(g,'jumpDown');assert.equal(g.pond.steps,0);input(g,'jumpCancel');
  assert.equal(g.pond.phase,'ready');assert.equal(g.save.coins,103);
 }
 land();assert.equal(g.save.coins,104);assert.equal(g.save.taskPoints,6);
});

test('blue returns to the central square during the splash and after a failed jump',()=>{
 for(const wait of [0,2]){
  const g=createGame();g.townNode='park';go(g,'park');
  input(g,'jumpDown');input(g,'jumpUp');tick(g,1);tick(g,wait);
  assert.equal(g.pond.phase,wait?'failed':'splash');
  input(g,'c');assert.equal(g.mode,'map');assert.equal(g.townNode,'square');assert.equal(g.pond,null);
 }
});

test('two daytime reminders survive reload and feeding; zero at night waits for daytime',()=>{
 const now=new Date(2026,11,8,8).getTime(),hours=3600000;
 let g=createGame(JSON.stringify({hunger:24,lastHungerAt:now}),{now,random:()=>.5});
 const [morning,afternoon]=g.save.appetite.times;
 assert.equal(morning,now+1.5*hours);assert.equal(afternoon,now+7.5*hours);
 function visit(time){
  g.save.hunger=24;g.save.lastHungerAt=time;
  tick(g,.01,time);
 }
 function feed(time){
  go(g,'feed',1);beginFeeding(g);tick(g,4.7,time);input(g,'c');
  assert.equal(roomPose(g),'book');
 }
 visit(morning);assert.equal(roomPose(g),'hungry');feed(morning);
 g=createGame(serialize(g),{now:morning+hours});visit(morning+hours);
 assert.equal(roomPose(g),'book');visit(afternoon);assert.equal(roomPose(g),'hungry');
 feed(afternoon);visit(afternoon+hours);assert.equal(roomPose(g),'book');assert.equal(g.save.appetite.used,3);
 setScene(g,'night');g.save.hunger=0;assert.equal(roomPose(g),'drowsy');setScene(g,'day');assert.equal(roomPose(g),'hungry');
});
