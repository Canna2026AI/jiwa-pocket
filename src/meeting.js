import {rewardMeeting} from './model.js';

function uuid(){
 if(crypto.randomUUID)return crypto.randomUUID();
 const bytes=crypto.getRandomValues(new Uint8Array(16));
 bytes[6]=bytes[6]&15|64;bytes[8]=bytes[8]&63|128;
 return Array.from(bytes,(b,i)=>([4,6,8,10].includes(i)?'-':'')+b.toString(16).padStart(2,'0')).join('');
}
function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
function write(key,value){try{if(value)localStorage.setItem(key,JSON.stringify(value));else localStorage.removeItem(key);}catch{}}
export function createMeeting(g,{storageKey,persist,render,onPoster,onSound}){
 const deviceKey='jiwa-impact-device',device=read(deviceKey)||uuid();
 write(deviceKey,device);
 const pendingKey=storageKey+'-impact';
 let pending=null,checking=false,nextPoll=0,cooldown=0,priorMode=null;
 const eligible=()=>g.powered&&!document.hidden&&!g.paused&&!g.boot&&!g.meet;
 function award(m){
  const saved=read(storageKey);
  if(saved?.meetings?.[m.id]&&!g.save.meetings[m.id]){
   g.save.meetings[m.id]=saved.meetings[m.id];g.save.coins=saved.coins;
  }else if(rewardMeeting(g,m.id))persist();
 }
 function start(m){
  if(g.meet||!eligible())return;
  priorMode=g.mode;g.mode='meeting';
  g.meet={id:m.id,side:m.side,stamp:m.start,time:0,phase:'solo',image:null};
  if(pending?.poster){
   g.meet.phase='poster';g.meet.time=6.1;g.meet.image=onPoster(g.meet);
  }else onSound('connect');
  render();
 }
 async function check(){
  if(!pending||checking||!eligible())return;
  const event=pending;checking=true;
  try{
   const action=event.sent||Date.now()-event.at>3200?'status':'impact';
   const r=await fetch('/api/meet',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,device,strike:event.strike}),signal:AbortSignal.timeout(6500)});
   if(!r.ok)throw Error();
   const data=await r.json();
   if(pending!==event)return;
   event.sent=true;write(pendingKey,event);
   if(data.id){event.match=data;write(pendingKey,event);if(eligible())start(data);return;}
   if(!data.waiting&&action==='status'){pending=null;write(pendingKey,null);}
  }catch{
   if(Date.now()-event.at>86400000){pending=null;write(pendingKey,null);}
  }finally{checking=false;nextPoll=performance.now()+450;}
 }
 function impact(){
  if(!eligible()||pending||performance.now()<cooldown)return;
  cooldown=performance.now()+3600;
  pending={strike:uuid(),at:Date.now(),sent:false};write(pendingKey,pending);void check();
 }
 function previewContact(){
  if(!eligible()||pending||performance.now()<cooldown)return false;
  cooldown=performance.now()+1500;
  const match={id:uuid(),side:0,start:Date.now()};
  pending={at:Date.now(),match};write(pendingKey,pending);start(match);return true;
 }
 function leave(){
  if(g.meet?.phase!=='poster')return;
  g.mode=priorMode;priorMode=null;g.meet=null;pending=null;write(pendingKey,null);
  cooldown=performance.now()+1100;render();
 }
 function step(dt){
  if(!g.meet){
   if(pending?.match&&eligible())start(pending.match);
   else if(pending&&!checking&&performance.now()>=nextPoll)void check();
   return;
  }
  if(!g.powered||g.paused||document.hidden)return;
  const m=g.meet;if(m.phase==='poster')return;
  m.time+=dt;
  if(m.phase==='solo'&&m.time>=1.05){m.phase='heart';onSound('join');}
  if(m.phase==='heart'&&m.time>=4.25){m.phase='coins';award(m);onSound('coins');}
  if(m.phase==='coins'&&m.time>=6.1){m.phase='poster';m.image=onPoster(m);if(pending){pending.poster=true;write(pendingKey,pending);}render();}
 }
 const motion=window.DeviceMotionEvent;
 const permission=document.querySelector('#enable-motion');
 if(typeof motion?.requestPermission==='function'){
  permission.hidden=false;
  permission.onclick=async()=>{
   try{const allowed=await motion.requestPermission();permission.hidden=allowed==='granted';
    if(!permission.hidden)permission.textContent='请在浏览器允许体感';}catch{permission.textContent='请在浏览器允许体感';}
  };
 }
 let lastGravity=null;
 window.addEventListener('devicemotion',e=>{
  const a=e.acceleration;
  if(a&&[a.x,a.y,a.z].some(Number.isFinite)){
   if(Math.hypot(a.x||0,a.y||0,a.z||0)>12)impact();return;
  }
  const b=e.accelerationIncludingGravity;if(!b)return;
  const v=[b.x||0,b.y||0,b.z||0];
  if(lastGravity&&Math.hypot(...v.map((n,i)=>n-lastGravity[i]))>12)impact();
  lastGravity=v;
 });
 function key(k){
  if(g.meet?.phase!=='poster')return;
  if(k==='a')onPoster(g.meet,true);else leave();
 }
 return {step,previewContact,key,tap(x,y){if(y>=420&&x<180)key('a');else key('b');},
  resume(){pending=read(pendingKey);if(pending&&Date.now()-pending.at>86400000){pending=null;write(pendingKey,null);}}};
}
