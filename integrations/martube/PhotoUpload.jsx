import React,{useEffect,useRef,useState} from 'react';
import {Header,Icon} from './ui';
import {useDemo} from './store';
import {listPhotos,importShots,getFrame,setFrame,putAppPhoto,photoSlot} from './jiwa/photo-library';
import {FRAMES,framePhoto,makeCanvas,jpeg,blobImage} from './jiwa/photo-frames';
import {connectCamera} from './jiwa/jiwa-bluetooth';
import './jiwa-photo.css';

const media=import.meta.env.BASE_URL+'jiwa-photo/';
const loadImage=src=>new Promise((ok,fail)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src=src;});
let artwork;
function art(){return artwork??=(Promise.all([loadImage(media+'frogs.webp'),loadImage(media+'room.webp')]).catch(e=>{artwork=null;throw e;}));}
function Tile({photo}){
 const [url,set]=useState('');
 useEffect(()=>{if(!photo.blob){set('');return;}const u=URL.createObjectURL(photo.blob);set(u);return()=>URL.revokeObjectURL(u);},[photo.blob]);
 return url?<img src={url} alt="吉蛙 IP 合照"/>:<Icon name="image" size={28}/>;
}
function Preview({photo,frame}){
 const ref=useRef();
 useEffect(()=>{let alive=true;
  (async()=>{const [frogs,room]=await art();const image=photo?await blobImage(photo.raw||photo.blob):room;
   try{if(alive)framePhoto(ref.current.getContext('2d'),image,frogs,frame);}finally{if(photo)URL.revokeObjectURL(image.src);}
  })().catch(()=>{});return()=>{alive=false;};
 },[photo,frame]);
 return <canvas className="jp-frame-preview" width="320" height="320" ref={ref} aria-label="当前 IP 边框预览"/>;
}
export default function PhotoUpload(){
 const {back}=useDemo(),[link,setLink]=useState(''),[shots,setShots]=useState([]),[saved,setSaved]=useState([]),[selected,setSelected]=useState([]),[frame,setChoice]=useState('pond'),[edit,setEdit]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[tab,setTab]=useState('import');
 const ble=useRef(null),lock=useRef(false),version=useRef(0);
 async function refresh(){
  const rev=++version.current;
  const [device,album,chosen]=await Promise.all([listPhotos('device'),listPhotos('app'),getFrame()]);
  if(version.current!==rev)return;
  if(!ble.current)setShots(device);
  setSaved(album);setChoice(chosen);
 }
 useEffect(()=>{const update=()=>refresh().catch(()=>setMessage('照片存储暂时不可用'));update();window.addEventListener('jiwa-photo-change',update);return()=>{version.current++;window.removeEventListener('jiwa-photo-change',update);ble.current?.close();ble.current=null;};},[]);
 useEffect(()=>{
  function showImport(event){
   if(window.parent!==window&&event.source===window.parent&&event.origin===location.origin&&event.data?.type==='jiwa-open-upload'){
    setTab('import');setEdit(null);setMessage('');
   }
  }
  window.addEventListener('message',showImport);return()=>window.removeEventListener('message',showImport);
 },[]);
 async function action(fn){
  if(lock.current)return;lock.current=true;setBusy(true);setMessage('');
  try{await fn();}catch(e){setMessage(e.name==='NotFoundError'?'未选择设备':e.message||'操作未完成，请重试');}finally{lock.current=false;setBusy(false);}
 }
 function disconnect(){ble.current?.close();ble.current=null;setLink('');setSelected([]);setShots([]);}
 async function connect(real){
  disconnect();
  if(real){
   const remote=await connectCamera(()=>{ble.current=null;setLink('');setSelected([]);setMessage('设备已断开');});ble.current=remote;
   try{const list=await remote.list();setShots(list);setSelected(list.map(p=>p.id));setLink('ble');}
   catch(e){disconnect();throw e;}
  }else{
   if(import.meta.env.BASE_URL==='/'&&location.hostname==='martube-app-demo.vercel.app'){
    const url=new URL('https://jiwa-pocket-20261118.vercel.app/martube/index.html');url.searchParams.set('jiwa','upload');url.searchParams.set('slot',photoSlot);location.assign(url);return;
   }
   const local=await listPhotos('device');setShots(local);setSelected(local.map(p=>p.id));setLink('web');}
 }
 async function upload(){
  let count=0;
  if(link==='web')count=await importShots(selected);
  else if(ble.current){
   const remote=ble.current;
   for(const id of selected){
    const key='ble:'+photoSlot+':'+remote.id+':'+id,exists=(await listPhotos('app')).some(p=>p.id===key);
    if(!exists){
     const item=shots.find(photo=>photo.id===id);
     const capturedFrame=FRAMES.some(f=>f.id===item?.frame)?item.frame:frame;
     const blob=await remote.read(id),im=await blobImage(blob),out=makeCanvas();
     try{framePhoto(out.getContext('2d'),im,(await art())[0],capturedFrame);}finally{URL.revokeObjectURL(im.src);}
     await putAppPhoto({id:key,raw:blob,blob:await jpeg(out),frame:capturedFrame,time:Number.isFinite(item?.time)?item.time:Date.now()});
    }
    await remote.acknowledge(id);count++;setShots(items=>items.filter(p=>p.id!==id));setSelected(items=>items.filter(v=>v!==id));
   }
  }
  setSelected([]);await refresh();setMessage('已导入 '+count+' 张合照');setTab('album');
 }
 async function selectFrame(id){
  if(edit){
   const im=await blobImage(edit.raw||edit.blob),out=makeCanvas();
   try{framePhoto(out.getContext('2d'),im,(await art())[0],id);const photo={...edit,frame:id,blob:await jpeg(out)};await putAppPhoto(photo);setEdit(photo);}
   finally{URL.revokeObjectURL(im.src);}
   setMessage('这张合照的边框已更新');return;
  }
  if(ble.current)await ble.current.frame(id);
  await setFrame(id);setChoice(id);setMessage('已设为相机边框');
 }
 const toggle=id=>setSelected(list=>list.includes(id)?list.filter(x=>x!==id):[...list,id]);
 return <div className="screen jp-screen"><Header title="图片上传" onBack={back}/>
 <div className="page-pad"><nav className="jp-tabs">{[['import','导入'],['album','App 相册'],['frame','IP 边框']].map(([id,name])=><button key={id} className={tab===id?'on':''} onClick={()=>{setTab(id);setEdit(null);setMessage('');}}>{name}</button>)}</nav>
 {tab==='import'&&<>
 <section className="jp-connect"><div className="jp-camera"><Icon name="camera" size={30}/></div><div><strong>吉蛙游戏机</strong><small>{link==='ble'?'蓝牙已连接':link==='web'?'网页样机已连接':'连接后导入 IP 合照'}</small></div>{link&&<button disabled={busy} onClick={disconnect}>断开</button>}</section>
 {!link?<div className="jp-options"><button disabled={busy} onClick={()=>action(()=>connect(false))}><Icon name="smartphone"/>连接网页样机</button><button disabled={busy} onClick={()=>action(()=>connect(true))}><Icon name="bluetooth"/>连接蓝牙设备</button></div>:<>
 <div className="jp-heading"><h2>机身相册</h2><span>{shots.length} / 20</span></div>
 {shots.length?<><div className="jp-grid">{shots.map((p,i)=><button key={p.id} disabled={busy} aria-pressed={selected.includes(p.id)} aria-label={'选择合照 '+(i+1)} onClick={()=>toggle(p.id)}><Tile photo={p}/><i>{selected.includes(p.id)?'✓':''}</i></button>)}</div><button className="jp-primary" disabled={busy||!selected.length} onClick={()=>action(upload)}>{busy?'正在导入…':'导入所选 · '+selected.length+' 张'}</button><p>存入 App 后，机身会腾出对应空间。</p></>:<p>还没有合照。去吉蛙的「互动 → 拍照」拍一张吧。</p>}</>}
 </>}
 {tab==='album'&&<><div className="jp-heading"><h2>我的 IP 合照</h2><span>{saved.length} 张</span></div>{saved.length?<div className="jp-grid">{saved.map((p,i)=><button key={p.id} aria-label={'为合照 '+(i+1)+' 换框'} onClick={()=>{setEdit(p);setTab('frame');setMessage('');}}><Tile photo={p}/></button>)}</div>:<p>从游戏机导入的照片会出现在这里。</p>}</>}
 {tab==='frame'&&<><div className="jp-heading"><h2>{edit?'为合照换框':'相机默认边框'}</h2></div><Preview frame={edit?.frame||frame} photo={edit}/><div className="jp-choices">{FRAMES.map(f=><button key={f.id} disabled={busy} aria-pressed={(edit?.frame||frame)===f.id} onClick={()=>action(()=>selectFrame(f.id))}><i style={{background:f.accent}}/>{f.name}</button>)}</div></>}
 <div aria-live="polite" className="jp-message">{message}</div></div>
 </div>;
}
