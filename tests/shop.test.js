import test from 'node:test';
import assert from 'node:assert/strict';
import {beginFeeding, createGame, drawCard, go, input, serialize, tick} from '../src/model.js';
import {CATALOG, drawPool, getFeedMenu, shopLevel, wardrobeItems} from '../src/shop-catalog.js';

import {jumpRange} from '../src/pond.js';
function land(g){
 const {min,max}=jumpRange(g.pond);
 input(g,'jumpDown');tick(g,(min+max)/2*1.15);input(g,'jumpUp');tick(g,1);
 if(g.pond.phase==='ascent')tick(g,3);
 assert.equal(g.pond.phase,'ready');
}

function drawItem(g,id) {
 const pool=drawPool(g.save);
 const index=pool.findIndex(item=>item.id===id);
 assert.notEqual(index,-1,'requested test item should be drawable');
 return drawCard(g,()=>(index+.5)/pool.length);
}

test('showcase gives access to all levels while growth starts with just the first pool',()=>{
 const showcase=createGame().save;
 const gameplay=createGame(null,{growth:true});
 assert.equal(shopLevel(showcase),3);
 assert.equal(drawPool(showcase).length,CATALOG.length);
 assert.equal(shopLevel(gameplay.save),1);
 assert.deepEqual(drawPool(gameplay.save).map(item=>item.level),[1,1,1]);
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
 assert.deepEqual(g.save.wardrobe,{head:'headphones',body:null});
 for(const id of ['raincoat','leaf-hat']){
  go(g,'shop');drawItem(g,id);input(g,'b');
  assert.equal(wardrobeItems(g.save)[g.cursor].id,id);
  input(g,'b');
 }
 const restored=createGame(serialize(g));
 assert.deepEqual(restored.save.wardrobe,{head:'leaf-hat',body:'raincoat'});
 const index=wardrobeItems(restored.save).findIndex(item=>item.id==='raincoat');
 go(restored,'wardrobe',index);input(restored,'b');
 assert.deepEqual(restored.save.wardrobe,{head:'leaf-hat',body:null});
 assert.ok(restored.save.owned.includes('raincoat'));
 assert.ok(restored.save.owned.includes('headphones'));
 assert.equal(restored.save.coins,25);
});

test('stackable meal cards are spent exactly once on swallowing, including sparse meal menus',()=>{
 const g=createGame(JSON.stringify({hunger:10}));
 go(g,'shop');drawItem(g,'pumpkin-soup');input(g,'c');
 drawItem(g,'pumpkin-soup');input(g,'b');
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
 assert.deepEqual(save.wardrobe,{head:'headphones',body:null});
 assert.equal(save.outfit,'headphones');
 assert.deepEqual(save.inventory,{});
});

test('selling an order and finishing the pond challenge share the same growth track',()=>{
 const g=createGame(null,{growth:true});
 for(const k of ['b','b','b'])input(g,k);
 tick(g,2);input(g,'b');
 for(const k of ['b','a','b','a','b'])input(g,k);
 for(let i=0;i<12;i++)input(g,'b');
 assert.equal(g.mode,'result');
 assert.equal(g.save.taskPoints,0);
 input(g,'b');assert.equal(g.save.taskPoints,1);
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
