import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {meetingService,memoryRooms} from '../server/meetings.js';
import {createGame,go,input,tick,rewardMeeting,serialize,SHAKE_SECONDS} from '../src/model.js';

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

test('the drink round expires at six seconds, including a re-selected recipe',()=>{
 const g=createGame();go(g,'ingredients');for(const i of [0,1,2]){g.cursor=i;input(g,'b');}
 assert.equal(g.remaining,SHAKE_SECONDS);tick(g,4);input(g,'c');input(g,'b');assert.equal(g.remaining,6);
 tick(g,5.75);assert.equal(g.mode,'shake');tick(g,.25);assert.equal(g.mode,'result');
});
