import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {meetingService,memoryRooms} from '../server/meetings.js';
import {createGame,go,input,tick,rewardMeeting,serialize,SHAKE_SECONDS} from '../src/model.js';

test('two different devices join; one bump starts both sides exactly once',async()=>{
 let now=20000;const api=meetingService(memoryRooms(),()=>now);
 const a=randomUUID(),b=randomUUID(),third=randomUUID();
 const room=await api({action:'create',device:a});
 const send=(action,device)=>api({action,code:room.code,device});
 assert.equal(room.side,0);assert.equal((await send('join',a)).paired,false);
 await assert.rejects(send('bump',a),e=>e.status===409);
 assert.equal((await send('join',b)).side,1);await assert.rejects(send('join',third));
 const [first,second]=await Promise.all([send('bump',a),send('bump',b)]);
 assert.equal(first.start,now+1500);assert.equal(first.start,second.start);now+=6000;
 assert.equal((await send('poll',b)).start,first.start);
 const game=createGame();assert.equal(rewardMeeting(game,room.id),true);
 const restored=createGame(serialize(game));assert.equal(rewardMeeting(restored,room.id),false);
 assert.equal(restored.save.coins,130);assert.equal(restored.save.taskPoints,0);
});

test('withdrawn or expired invitations cannot start, competing guests cannot take the same seat',async()=>{
 let now=1000;const api=meetingService(memoryRooms(),()=>now),a=randomUUID();
 const room=await api({action:'create',device:a});
 const joined=await Promise.allSettled([randomUUID(),randomUUID()].map(device=>api({action:'join',device,code:room.code})));
 assert.equal(joined.filter(r=>r.status==='fulfilled').length,1);
 await api({action:'leave',device:a,code:room.code});await assert.rejects(api({action:'bump',device:a,code:room.code}));
 const next=await api({action:'create',device:a});now+=600001;
 await assert.rejects(api({action:'join',device:randomUUID(),code:next.code}),e=>e.status===410);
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
