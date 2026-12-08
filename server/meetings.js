import {createHash,randomInt,randomUUID} from 'node:crypto';

export class MeetingError extends Error {
 constructor(status,message){super(message);this.status=status;}
}
const fail=(status,message)=>{throw new MeetingError(status,message);};
const lifetime=10*60*1000;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function meetingService(store,now=Date.now){
 const view=(room,player)=>({id:room.id,code:room.code,side:room.players.indexOf(player),
  paired:room.players.length===2,start:room.start,expires:room.expires,now:now()});
 return async({action,code,device}={})=>{
  if(!uuid.test(device)||!['create','join','poll','bump','leave'].includes(action))fail(400,'碰面请求无效');
  const player=createHash('sha256').update(device).digest('hex');
  if(action==='create'){
   for(let attempt=0;attempt<5;attempt++){
    code=String(randomInt(100000,1000000));
    const room={id:randomUUID(),code,players:[player],start:0,closed:false,expires:now()+lifetime};
    if(await store.write(code,room,null))return view(room,player);
   }
   fail(503,'稍后再试一次');
  }
  if(typeof code!=='string'||!/^\d{6}$/.test(code))fail(400,'请输入 6 位碰面码');
  for(let attempt=0;attempt<5;attempt++){
   const record=await store.read(code);
   if(!record)fail(404,'碰面码不存在，请检查号码');
   const room=record.room;
   if(room.closed||(!room.start&&room.expires<=now()))fail(410,'这次碰面已结束');
   let changed=false;
   if(!room.players.includes(player)){
    if(action!=='join')fail(403,'请先加入碰面');
    if(room.players.length===2)fail(409,'两只吉蛙已经到齐了');
    room.players.push(player);changed=true;
   }
   if(action==='bump'&&!room.start){
    if(room.players.length!==2)fail(409,'再等另一只吉蛙加入');
    room.start=now()+1500;changed=true;
   }
   if(action==='leave'&&!room.start){room.closed=true;changed=true;}
   if(!changed||await store.write(code,room,record.etag))return view(room,player);
  }
  fail(503,'正在同步，再试一下');
 };
}

// The local development server keeps rooms until it restarts.
export function memoryRooms(){
 const rooms=new Map();
 return {async read(code){return structuredClone(rooms.get(code));},async write(code,room,version){
  const old=rooms.get(code);if((old?.etag??null)!==version)return false;
  rooms.set(code,{etag:(version??0)+1,room:structuredClone(room)});return true;
 }};
}
