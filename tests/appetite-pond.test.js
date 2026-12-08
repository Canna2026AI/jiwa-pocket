import test from 'node:test';
import assert from 'node:assert/strict';
import {createGame,input,go,roomPose,requestSleep,beginFeeding,setScene,serialize,tick,HUNGER_INTERVAL} from '../src/model.js';
import {jumpRange} from '../src/pond.js';
import {MEALS} from '../src/shop-catalog.js';

test('absence and time at home use the same hunger clock; old saves retain their food and coins',()=>{
 const now=Date.now(),g=createGame(JSON.stringify({scene:'monday',coins:125,hunger:16}),{now});
 assert.equal(g.save.scene,'day');setScene(g,'monday');assert.equal(g.save.scene,'day');
 assert.equal(g.save.hunger,16);assert.equal(g.save.coins,125);
 requestSleep(g);tick(g,.1,now+HUNGER_INTERVAL*3+42);
 assert.equal(roomPose(g),'hungry');assert.equal(g.save.hunger,10);
 const restored=createGame(serialize(g),{now:now+HUNGER_INTERVAL*4+1});
 assert.equal(restored.save.hunger,8);assert.equal(roomPose(restored),'hungry');
 requestSleep(restored);assert.equal(restored.mode,'feed');
 tick(restored,.5,now+HUNGER_INTERVAL*4+500);assert.equal(restored.save.hunger,8);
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
  if(special){const coins=g.save.coins;input(g,'jumpDown');tick(g,3);assert.equal(g.pond.phase,'ready');assert.equal(g.save.coins,coins);}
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
