import {go,rewardMeeting} from './model.js';
const readyKey='jiwa-meet-device';
const payoutAt=4.6;
const newState=()=>({code:'',id:'',side:0,paired:false,start:0,time:0,phase:'lobby',cursor:0,error:'',busy:false,demo:false});
const item=(key)=>{try{return localStorage.getItem(key);}catch{return null;}};
const keep=(key,value)=>{try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);}catch{}};
function deviceId(){
 let id=item(readyKey);
 if(!id){
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
  const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  id=[hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');keep(readyKey,id);
 }
 return id;
}
export function createMeeting(g,{storageKey,persist,openJoin,render}){
 const device=deviceId(),roomKey=storageKey+'-meeting';
 let state=g.meet=newState(),nextPoll=0,polling=false,startClock=0,version=0,lastMotion=0,motionActive=false;
 function reset(){state=g.meet=newState();nextPoll=0;startClock=0;polling=false;version++;keep(roomKey,null);}
 function award(id){
  // A second tab of the same device may already have saved this receipt.
  let saved;try{saved=JSON.parse(item(storageKey)||'null');}catch{}
  if(saved?.meetings?.[id]&&!g.save.meetings[id]){
   g.save.meetings[id]=saved.meetings[id];g.save.coins=saved.coins;
  }else if(rewardMeeting(g,id))persist();
 }
 function apply(r){
  if(state.id&&state.id!==r.id)throw new Error('碰面码已过期');
  Object.assign(state,{id:r.id,code:r.code,side:r.side,paired:r.paired,error:''});
  keep(roomKey,JSON.stringify({id:r.id,code:r.code}));
  if(r.start){
   if(!state.start){
    state.start=r.start;
    startClock=performance.now()+(r.start-r.now);
   }
   state.time=Math.max(0,(performance.now()-startClock)/1000);
   state.phase=state.time>=payoutAt?'done':'animation';
   if(state.phase==='done')award(state.id);
  }else state.phase=r.paired?'paired':'waiting';
 }
 async function post(action,code){
  const res=await fetch('/api/meet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,code,device}),signal:AbortSignal.timeout(10000)});
  const data=await res.json();if(!res.ok){const err=new Error(data.error||'联机暂时未连上');err.status=res.status;throw err;}return data;
 }
 async function request(action,code=state.code){
  if(state.busy)return;
  const attempt=++version;state.busy=true;state.error='';
  try{
   const r=await post(action,code);
   if(attempt===version)apply(r);
  }catch(e){if(attempt===version){
   if([403,404,410].includes(e.status))reset();
   state.error=e.status?e.message:'连接中断，请重试';
  }}finally{if(attempt===version){state.busy=false;nextPoll=performance.now()+800;}render();}
 }
 async function poll(){
  const attempt=version;polling=true;
  try{const r=await post('poll',state.code);if(attempt===version)apply(r);}
  catch(e){if(attempt===version){
   if([403,404,410].includes(e.status)){reset();state.error=e.message;}
   else state.error='网络暂时断开，正在重连';
  }}finally{polling=false;nextPoll=performance.now()+1000;}
 }
 function step(dt){
  if(g.mode!=='meeting'||!g.powered||g.paused)return;
  if(state.phase==='animation'){
   state.time=state.demo?state.time+dt:Math.max(0,(performance.now()-startClock)/1000);
   if(state.time>=payoutAt){state.phase='done';if(!state.demo)award(state.id);}
  }else if(state.code&&!state.busy&&!polling&&state.phase!=='done'&&performance.now()>=nextPoll)void poll();
 }
 function demo(){if(state.busy)return;state.demo=true;state.time=0;state.phase='animation';state.error='';}
 function motionPermission(){
  const event=window.DeviceMotionEvent;
  if(typeof event?.requestPermission==='function')event.requestPermission().then(v=>{motionActive=v==='granted';}).catch(()=>{});
  else motionActive=!!event;
 }
 window.addEventListener('devicemotion',e=>{
  if(!motionActive||document.hidden||g.mode!=='meeting'||!g.powered||g.paused||state.phase!=='paired'||state.busy)return;
  const linear=e.acceleration&&[e.acceleration.x,e.acceleration.y,e.acceleration.z].some(Number.isFinite);
  const a=linear?e.acceleration:e.accelerationIncludingGravity;
  if(a&&Math.hypot(a.x||0,a.y||0,a.z||0)>(linear?13:21)&&performance.now()-lastMotion>850){
   lastMotion=performance.now();void request('bump');
  }
 });
 function join(code){motionPermission();void request('join',code.trim());}
 async function copy(){
  const url=new URL(location.href);url.searchParams.set('meet',state.code);url.searchParams.delete('shop');
  try{await navigator.clipboard.writeText(url.href);state.error='已复制邀请链接';}
  catch{state.error='把屏幕上的 6 位碰面码告诉朋友';}
 }
 function leave(){
  if(state.start&&!state.demo)award(state.id);
  else if(state.code){const id=state.id;void post('leave',state.code).then(r=>{if(r.id===id&&r.start)award(id);}).catch(()=>{});}
  reset();const url=new URL(location.href);if(url.searchParams.has('meet')){url.searchParams.delete('meet');history.replaceState(null,'',url);}
  go(g,'home',1);render();
 }
 function key(k){
  if(k==='c'){leave();return;}
  if(state.busy)return;
  if(state.phase==='lobby'){
   if(k==='a')state.cursor=(state.cursor+1)%3;
   if(k==='b'){if(state.cursor===0){motionPermission();void request('create');}else if(state.cursor===1)openJoin();else demo();}
  }else if(state.phase==='done'){if(k==='b')leave();}
  else if(k==='b'&&state.phase==='paired'){motionPermission();void request('bump');}
  else if((k==='b'||k==='a')&&state.code&&!state.start)void copy();
 }
 function tap(x,y){
  if(y>=438){key(['a','b','c'][Math.min(2,Math.floor(x/160))]);return;}
  if(state.phase==='lobby'&&y>=325&&y<=425){
   state.cursor=y>=391?2:x<240?0:1;key('b');
  }else if(['paired','waiting','done'].includes(state.phase)&&y>=150&&y<=424)key('b');
 }
 function enter(){if(!g.powered||g.paused||g.save.poisoned)return;go(g,'meeting');render();}
 function resume(invite){
  let old;try{old=JSON.parse(item(roomKey));}catch{}
  if(g.save.poisoned)return;
  if(invite&&/^\d{6}$/.test(invite)&&old?.code!==invite){enter();openJoin(invite);return;}
  if(old?.code){enter();state.id=old.id;state.code=old.code;state.phase='waiting';void request('poll');}
 }
 return {step,key,tap,join,enter,resume,leave};
}
