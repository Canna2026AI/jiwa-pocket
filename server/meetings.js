import {createHash,randomUUID} from 'node:crypto';

export class MeetingError extends Error {
 constructor(status,message){super(message);this.status=status;}
}
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const windowMs=3200,receiptMs=24*60*60*1000;
const digest=value=>createHash('sha256').update(value).digest('hex');

// A Wi-Fi router can give each phone its own IPv6 address within one /64.
function localNetwork(value){
 const addr=value.split('%')[0].toLowerCase();
 if(addr.startsWith('::ffff:')&&addr.includes('.'))return addr.slice(7);
 if(!addr.includes(':'))return addr;
 const [left,right='']=addr.split('::');
 const head=left?left.split(':'):[],tail=right?right.split(':'):[];
 return [...head,...Array(Math.max(0,8-head.length-tail.length)).fill('0'),...tail]
  .slice(0,4).map(part=>Number.parseInt(part,16).toString(16)).join(':');
}

export function meetingService(store,now=Date.now){
 return async({action,device,strike}={},network)=>{
  if(!network||!uuid.test(device)||!uuid.test(strike)||!['impact','status'].includes(action))
   throw new MeetingError(400,'无效的触碰事件');
  const player=digest(device),bucket='contacts-'+digest(localNetwork(network));
  for(let attempt=0;attempt<7;attempt++){
   const record=await store.read(bucket),time=now();
   const room=record?.room??{waiting:[],matches:[]};
   room.matches=room.matches.filter(m=>time-m.start<receiptMs);
   room.waiting=room.waiting.filter(p=>time-p.at<windowMs);
   const view=m=>({id:m.id,start:m.start,side:m.players.findIndex(p=>p.player===player),now:time});
   const match=room.matches.find(m=>m.players.some(p=>p.player===player&&p.strike===strike));
   if(match)return view(match);
   const pending=room.waiting.find(p=>p.player===player);
   if(action==='status'||pending||room.matches.some(m=>time-m.start<8000&&m.players.some(p=>p.player===player)))
    return {waiting:pending?.strike===strike,now:time};
   const contact={player,strike,at:time};
   const other=room.waiting.shift();
   let pair;
   if(other){
    pair={id:randomUUID(),start:time,players:[other,contact]};
    room.matches.push(pair);
   }else room.waiting.push(contact);
   if(await store.write(bucket,room,record?.etag??null))return pair?view(pair):{waiting:true,now:time};
  }
  throw new MeetingError(503,'连接繁忙');
 };
}
export function memoryRooms(){
 const rooms=new Map();
 return {async read(key){return structuredClone(rooms.get(key));},async write(key,room,version){
  const old=rooms.get(key);if((old?.etag??null)!==version)return false;
  rooms.set(key,{etag:(version??0)+1,room:structuredClone(room)});return true;
 }};
}
