export const PHOTO_LIMIT=20;
const database='jiwa-photo-library-v1';
let opening;
const request=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
function open(){
 if(!opening)opening=new Promise((resolve,reject)=>{
  const req=indexedDB.open(database,1);
  req.onupgradeneeded=()=>{for(const name of ['device','app']){
   req.result.createObjectStore(name,{keyPath:'id'}).createIndex('slot','slot');
  }req.result.createObjectStore('frames');};
  req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();opening=null;};resolve(db);};
  req.onerror=()=>{opening=null;reject(req.error);};
 });
 return opening;
}
async function transaction(names,mode,perform){
 const db=await open(),tx=db.transaction(names,mode);
 const finished=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('保存未完成'));});
 try{const value=await perform(tx);await finished;return value;}
 catch(error){try{tx.abort();}catch{}await finished.catch(()=>{});throw error;}
}
export const photoSlot=location.search.includes('play=growth')||new URLSearchParams(location.search).get('slot')==='growth'?'growth':'showcase';
const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel(database):null;
function changed(){window.dispatchEvent(new Event('jiwa-photo-change'));channel?.postMessage('change');}
if(channel)channel.onmessage=()=>window.dispatchEvent(new Event('jiwa-photo-change'));
export function listPhotos(where){
 return transaction([where],'readonly',async tx=>(await request(tx.objectStore(where).index('slot').getAll(photoSlot))).sort((a,b)=>b.time-a.time||a.id.localeCompare(b.id)));
}
export async function storeShot(photo){
 await transaction(['device'],'readwrite',async tx=>{
  const store=tx.objectStore('device');
  if(await request(store.index('slot').count(photoSlot))>=PHOTO_LIMIT)throw new Error('机身相册已满，请先导入 App');
  await request(store.add({...photo,id:crypto.randomUUID(),slot:photoSlot,time:Date.now()}));
 });changed();
}
export async function importShots(ids){
 const total=await transaction(['device','app'],'readwrite',async tx=>{
  const from=tx.objectStore('device'),to=tx.objectStore('app');let n=0;
  for(const id of new Set(ids)){
   const photo=await request(from.get(id));if(!photo||photo.slot!==photoSlot)continue;
   await request(to.put(photo));await request(from.delete(id));n++;
  }return n;
 });changed();return total;
}
export async function putAppPhoto(photo){
 await transaction(['app'],'readwrite',tx=>request(tx.objectStore('app').put({...photo,slot:photoSlot})));changed();
}
export async function getFrame(){return (await transaction(['frames'],'readonly',tx=>request(tx.objectStore('frames').get(photoSlot))))||'pond';}
export async function setFrame(id){await transaction(['frames'],'readwrite',tx=>request(tx.objectStore('frames').put(id,photoSlot)));changed();}
