import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {meetingService,memoryRooms} from '../server/meetings.js';
import {createGame,go,input,tick,rewardMeeting,serialize,MAKE_PRESSES} from '../src/model.js';

test('only distinct devices with recent impacts on the same network pair; retries reuse the reward',async()=>{
 let now=20000;const api=meetingService(memoryRooms(),()=>now);
 const a=randomUUID(),b=randomUUID(),strikeA=randomUUID(),strikeB=randomUUID();
 const send=(action,device,strike,network='demo')=>api({action,device,strike},network);
 assert.equal((await send('impact',a,strikeA)).waiting,true);
 assert.equal((await send('impact',a,randomUUID())).id,undefined);
 assert.equal((await send('impact',randomUUID(),randomUUID(),'other network')).id,undefined);
 const pair=await send('impact',b,strikeB);assert.ok(pair.id);
 assert.equal((await send('status',a,strikeA)).id,pair.id);
 assert.equal((await send('impact',b,strikeB)).id,pair.id);
 assert.equal((await send('status',b,randomUUID())).id,undefined);
 const game=createGame();assert.equal(rewardMeeting(game,pair.id),true);
 const restored=createGame(serialize(game));assert.equal(rewardMeeting(restored,pair.id),false);
 assert.equal(restored.save.coins,130);
 now+=9000;await send('impact',a,randomUUID());now+=4000;
 assert.equal((await send('impact',b,randomUUID())).id,undefined);
});

test('simultaneous strikes resolve to one shared pair and refuse manual invitations',async()=>{
 const api=meetingService(memoryRooms()),requests=[0,1].map(()=>({action:'impact',device:randomUUID(),strike:randomUUID()}));
 await Promise.all(requests.map(r=>api(r,'network')));
 const results=await Promise.all(requests.map(r=>api({...r,action:'status'},'network')));
 assert.ok(results[0].id);assert.equal(results[0].id,results[1].id);
 assert.notEqual(results[0].side,results[1].side);
 await assert.rejects(api({...requests[0],action:'join'},'network'),e=>e.status===400);
});

test('full energy at night wakes into persisted daytime; early waking keeps its hour',()=>{
 const g=createGame(JSON.stringify({scene:'night',energy:96}));go(g,'sleep');tick(g,.7);
 assert.equal(g.mode,'sleep');input(g,'c');assert.equal(g.save.scene,'night');
 go(g,'sleep');tick(g,.4);assert.equal(g.mode,'home');assert.equal(g.save.energy,100);
 assert.equal(createGame(serialize(g)).save.scene,'day');
});

test('all three recipes need six presses and wait indefinitely after five',()=>{
 for(const [order,items] of [[0,[0,1,2]],[1,[1,3,5]],[2,[1,4,5]]]){
  const g=createGame();g.order=order;go(g,'ingredients');for(const i of items){g.cursor=i;input(g,'b');}
  tick(g,60);assert.equal(g.shakes,0);input(g,'c');input(g,'b');
  for(let i=0;i<MAKE_PRESSES-1;i++)input(g,'b');
  tick(g,60);assert.equal(g.mode,'shake');input(g,'b');
  assert.equal(g.mode,'result');assert.equal(g.stars,3);
 }
});
