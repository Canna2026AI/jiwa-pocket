import test from 'node:test';
import assert from 'node:assert/strict';
import {beginFeeding, createGame, drawCard, go, input, serialize, tick} from '../src/model.js';
import {CATALOG, drawPool, getFeedMenu, shopLevel, wardrobeItems} from '../src/shop-catalog.js';

import {jumpRange} from '../src/pond.js';
function land(g){
 const {min,max}=jumpRange(g.pond);
 input(g,'jumpDown');tick(g,(min+max)/2*1.15);input(g,'jumpUp');tick(g,1);
 if(g.pond.phase==='ascent')input(g,'b');
 assert.equal(g.pond.phase,'ready');
}

function drawItem(g,id) {
 const rare=CATALOG.find(item=>item.id===id).grade==='S';
 const pool=drawPool(g.save).filter(item=>(item.grade==='S')===rare);
 const index=pool.findIndex(item=>item.id===id);
 assert.notEqual(index,-1,'requested test item should be drawable');
 const rolls=[rare ? .95 : .3, (index+.5)/pool.length];
 return drawCard(g,()=>rolls.shift());
}

test('showcase gives access to all levels while growth starts with just the first pool',()=>{
 const showcase=createGame().save;
 const gameplay=createGame(null,{growth:true});
 assert.equal(shopLevel(showcase),3);
 assert.equal(drawPool(showcase).length,CATALOG.length);
 assert.equal(shopLevel(gameplay.save),1);
 assert.deepEqual(drawPool(gameplay.save).map(item=>item.level),[1,1,1,1]);
 assert.equal(shopLevel(createGame(serialize(gameplay)).save),1);
 assert.equal(gameplay.save.unlocked,1);
});

test('each landing pays once; four count toward the growth track even across reloads',()=>{
 let g=createGame(null,{growth:true});
 const start=g.save.coins;
 go(g,'park');
 input(g,'b');input(g,'b');
 tick(g,.6);input(g,'a');tick(g,2);
 assert.equal(g.save.pondProgress,0);
 go(g,'park');
 for(let i=0;i<3;i++){land(g);}
 assert.equal(g.save.pondProgress,3);
 assert.equal(g.save.coins,start+3);
 g=createGame(serialize(g));go(g,'park');land(g);
 assert.equal(g.save.coins,start+4);
 assert.equal(g.save.taskPoints,1);
 assert.equal(g.save.pondProgress,0);
 tick(g,20);assert.equal(g.save.coins,start+4);
 for(let task=2;task<=5;task++){
  for(let i=0;i<4;i++){land(g);}
  assert.equal(shopLevel(g.save),task<5?2:3);
  assert.equal(g.save.taskPoints,task);
  assert.equal(g.save.coins,start+task*4);
  assert.ok(drawPool(g.save).every(item=>item.level<=shopLevel(g.save)));
 }
});

test('receipt award is immediate, insufficient balance and repeated attempts never lose coins or duplicate wearables',()=>{
 const g=createGame(JSON.stringify({coins:6}));
 go(g,'shop');drawItem(g,'leaf-hat');
 assert.equal(g.save.coins,1);
 assert.deepEqual(g.save.owned,['leaf-hat']);
 assert.ok(!drawPool(g.save).some(item=>item.id==='leaf-hat'));
 drawCard(g);assert.equal(g.save.coins,1);
 const restored=createGame(serialize(g));
 assert.ok(restored.save.owned.includes('leaf-hat'));
 input(g,'a');input(g,'b');
 assert.equal(g.shopReceipt,null);
 assert.equal(g.save.coins,1);
});

test('wearing a coat and hat together survives reload; unequipping one leaves the other on',()=>{
 const g=createGame(JSON.stringify({coins:35,owned:['headphones'],outfit:'headphones'}));
 assert.deepEqual(g.save.wardrobe,{head:'headphones',body:null,face:null});
 for(const id of ['raincoat','leaf-hat']){
  go(g,'shop');drawItem(g,id);input(g,'a');
  assert.equal(wardrobeItems(g.save)[g.cursor].id,id);
  input(g,'b');
 }
 const restored=createGame(serialize(g));
 assert.deepEqual(restored.save.wardrobe,{head:'leaf-hat',body:'raincoat',face:null});
 const index=wardrobeItems(restored.save).findIndex(item=>item.id==='raincoat');
 go(restored,'wardrobe',index);input(restored,'b');
 assert.deepEqual(restored.save.wardrobe,{head:'leaf-hat',body:null,face:null});
 assert.ok(restored.save.owned.includes('raincoat'));
 assert.ok(restored.save.owned.includes('headphones'));
 assert.equal(restored.save.coins,25);
});

test('stackable meal cards are spent exactly once on swallowing, including sparse meal menus',()=>{
 const g=createGame(JSON.stringify({hunger:10}));
 go(g,'shop');drawItem(g,'pumpkin-soup');input(g,'c');
 drawItem(g,'pumpkin-soup');input(g,'a');
 assert.equal(g.cursor,4);
 assert.equal(g.save.inventory['pumpkin-soup'],2);
 beginFeeding(g);assert.equal(g.feedFood,6);
 tick(g,3.3);input(g,'c');
 assert.equal(g.save.hunger,10);
 assert.equal(g.save.inventory['pumpkin-soup'],2);
 go(g,'feed',4);beginFeeding(g);
 tick(g,3.4);assert.equal(g.save.inventory['pumpkin-soup'],1);
 assert.equal(g.save.hunger,40);
 input(g,'b');tick(g,2);
 assert.equal(g.save.inventory['pumpkin-soup'],1);
 assert.equal(createGame(serialize(g)).save.inventory['pumpkin-soup'],1);
 input(g,'b');tick(g,5);
 assert.equal(g.save.hunger,70);
 assert.deepEqual(g.save.inventory,{});
 assert.equal(getFeedMenu(g.save).length,4);
 assert.ok(g.cursor<4);
});

test('old save migration keeps the player economy, equipped headphones and recipe progress',()=>{
 const old={coins:43,completed:4,unlocked:2,owned:['headphones','headphones','typo'],outfit:'headphones'};
 const {save}=createGame(JSON.stringify(old));
 assert.equal(save.coins,43);
 assert.equal(save.unlocked,2);
 assert.equal(save.taskPoints,4);
 assert.deepEqual(save.owned,['headphones']);
 assert.deepEqual(save.wardrobe,{head:'headphones',body:null,face:null});
 assert.equal(save.outfit,'headphones');
 assert.deepEqual(save.inventory,{});
});

test('selling an order and finishing the pond challenge share the same growth track',()=>{
 const g=createGame(null,{growth:true});
 for(const k of ['b','b','b'])input(g,k);
 tick(g,2);input(g,'b');
 for(const k of ['b','a','b','a','b'])input(g,k);
 for(let i=0;i<6;i++)input(g,'b');
 assert.equal(g.mode,'result');
 assert.equal(g.save.taskPoints,0);
 input(g,'a');assert.equal(g.save.taskPoints,1);
 assert.equal(g.save.coins,116);
 input(g,'b');assert.equal(g.save.taskPoints,1);
 go(g,'park');
 for(let jump=0;jump<4;jump++){land(g);}
 assert.equal(shopLevel(g.save),2);
 assert.ok(drawPool(g.save).some(item=>item.id==='berry-milk'));
 assert.ok(!drawPool(g.save).some(item=>item.id==='raincoat'));
 assert.equal(g.save.coins,120);
 const restored=createGame(serialize(g));
 assert.equal(shopLevel(restored.save),2);
 assert.equal(restored.save.coins,120);
});

test('catalog counts distinct prizes, remembers eaten food, and migrates wearable and food inventory',()=>{
 const g=createGame(JSON.stringify({owned:['headphones'],inventory:{'berry-milk':1}}));
 assert.deepEqual(g.save.collected,['headphones','berry-milk']);
 go(g,'shop');drawItem(g,'honey-toast');input(g,'c');drawItem(g,'honey-toast');
 assert.equal(g.save.collected.length,3);
 for(let i=0;i<2;i++){go(g,'feed',4);beginFeeding(g);tick(g,5);}
 assert.equal(g.save.inventory['honey-toast'],undefined);
 assert.deepEqual(createGame(serialize(g)).save.collected.sort(),['berry-milk','headphones','honey-toast']);
});

test('retain a finished order once, reload the warehouse and feed it without changing the collection',()=>{
 const g=createGame();g.order=1;go(g,'ingredients');
 for(const i of [1,3,5]){g.cursor=i;input(g,'b');}
 for(let i=0;i<6;i++)input(g,'b');
 const done=createGame(serialize(g));assert.equal(done.mode,'result');input(done,'b');
 assert.equal(done.save.coins,80);assert.equal(done.save.taskPoints,1);
 assert.equal(done.save.inventory['made-cake'],1);
 const stored=createGame(serialize(done));go(stored,'menu',8);input(stored,'b');input(stored,'b');
 assert.equal(stored.mode,'pantry');input(stored,'a');input(stored,'b');
 assert.equal(stored.feedItemId,'made-cake');tick(stored,4.7);
 assert.equal(stored.save.inventory['made-cake'],undefined);
 assert.deepEqual(stored.save.collected,[]);
});

test('the confirm key draws one new card per press, including during the flip',()=>{
 const g=createGame(JSON.stringify({coins:15}));go(g,'shop');
 for(const coins of [10,5,0]){input(g,'b');assert.equal(g.save.coins,coins);assert.ok(g.shopReceipt);}
 const save=serialize(g);input(g,'b');assert.equal(serialize(g),save);
});

test('interactive wardrobe returns to the same list row and keeps mask and headphones equipped',()=>{
 const g=createGame(JSON.stringify({owned:['sheet-mask','headphones']}));
 go(g,'menu',7);input(g,'b');assert.equal(g.mode,'wardrobe');
 input(g,'b');input(g,'a');input(g,'b');input(g,'c');
 assert.equal(g.mode,'menu');assert.equal(g.cursor,7);
 assert.deepEqual(createGame(serialize(g)).save.wardrobe,{head:'headphones',body:null,face:'sheet-mask'});
});

test('one tenth of the roll range selects S prizes regardless of pool size',()=>{
 for(const growth of [false,true]){
  const g=createGame(JSON.stringify({coins:550}),{growth});go(g,'shop');
  let rare=0;
  for(let i=0;i<100;i++){
   const rolls=[(i+.5)/100,.99],item=drawCard(g,()=>rolls.shift());
   assert.ok(item.level<=shopLevel(g.save));
   if(item.grade==='S')rare++;
  }
  assert.equal(rare,10);assert.equal(g.save.coins,50);
  assert.equal(new Set(g.save.owned).size,g.save.owned.length);
  assert.ok(g.save.inventory['moon-antidote']>0);
 }
});

test('S antidotes stack, survive reload and are spent once after recovery',()=>{
 const g=createGame(JSON.stringify({happy:40}));go(g,'shop');
 drawItem(g,'moon-antidote');drawItem(g,'moon-antidote');input(g,'a');
 assert.equal(g.mode,'warehouse');assert.equal(CATALOG[g.cursor].id,'moon-antidote');
 let cured=createGame(serialize(g));assert.equal(cured.save.inventory['moon-antidote'],2);
 for(const left of [1,0]){
  cured.save.poisoned=true;go(cured,'poisoned');input(cured,'b');input(cured,'b');tick(cured,.6);
  assert.equal(cured.save.inventory['moon-antidote'],left+1);
  cured=createGame(serialize(cured));input(cured,'b');input(cured,'b');tick(cured,3);tick(cured,2);
  assert.equal(cured.mode,'home');assert.equal(cured.save.inventory['moon-antidote']??0,left);
 }
 assert.equal(cured.save.happy,64);assert.ok(createGame(serialize(cured)).save.collected.includes('moon-antidote'));
 cured.save.poisoned=true;go(cured,'poisoned');input(cured,'b');input(cured,'b');tick(cured,3);
 assert.equal(cured.save.happy,64);assert.equal(cured.save.poisoned,false);
});

test('locked prizes cannot grant stock and rare accessories can be worn from the warehouse',()=>{
 const g=createGame(JSON.stringify({coins:30}));
 go(g,'warehouse',0);input(g,'b');assert.equal(g.mode,'warehouse');assert.deepEqual(g.save.inventory,{});
 for(const id of ['violet-bow','moon-crown']){
  go(g,'shop');drawItem(g,id);go(g,'warehouse',CATALOG.findIndex(item=>item.id===id));input(g,'b');
  assert.equal(g.mode,'wardrobe');input(g,'b');input(g,'c');
  assert.equal(g.mode,'warehouse');assert.equal(CATALOG[g.cursor].id,id);assert.equal(g.save.wardrobe.head,id);
 }
 const restored=createGame(serialize(g));
 assert.deepEqual(restored.save.owned.sort(),['moon-crown','violet-bow']);assert.equal(restored.save.wardrobe.head,'moon-crown');
});
test('established saves skip adoption while new and unfinished adoptions retain it',()=>{
 assert.equal(createGame().save.adopted,false);
 for(const adopted of [true,false])assert.equal(createGame(JSON.stringify({created:1,adopted})).save.adopted,adopted);
 assert.equal(createGame(JSON.stringify({created:1,coins:90})).save.adopted,true);
});
