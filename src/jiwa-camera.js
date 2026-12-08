import {PHOTO_LIMIT,storeShot,listPhotos,getFrame} from './photo-library.js';
import {framePhoto,squareCrop,makeCanvas,jpeg,blobImage} from './photo-frames.js';

export function createCamera({g,assets,render,notify,openApp,showPhoto}){
 const video=document.createElement('video');video.autoplay=true;video.muted=true;video.playsInline=true;
 const room=makeCanvas();room.getContext('2d').drawImage(assets.rooms,0,0,assets.rooms.width/2,assets.rooms.height/2,0,0,720,720);
 const framed=makeCanvas(),picker=document.querySelector('#camera-file');
 let source=room,frame='pond',stream,epoch=0,refresh=0,facing='environment',mirror=false,label='小屋取景',busy=false,animation=null,active=false;
 let photos=new Map();
 async function reload(){
  const revision=++refresh;
  try{
   const [list,chosen]=await Promise.all([listPhotos('device'),getFrame()]);
   const entries=await Promise.all(list.map(async photo=>[photo.id,photos.get(photo.id)||await blobImage(photo.blob)]));
   if(revision!==refresh){for(const [id,im] of entries)if(photos.get(id)!==im)URL.revokeObjectURL(im.src);return;}
   const next=new Map(entries);for(const [id,im] of photos)if(!next.has(id))URL.revokeObjectURL(im.src);
   photos=next;g.album=Array.from(next.values());frame=chosen;
   if(g.mode==='album')g.cursor=Math.min(g.cursor,Math.max(0,g.album.length-1));
  }catch{notify('相册读取失败，请检查浏览器存储');}
 }
 function stopStream(){epoch++;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;}
 function clearSource(){if(source!==video&&source!==room&&source.src)URL.revokeObjectURL(source.src);source=room;}
 async function lens(flip=false){
  if(flip&&stream)facing=facing==='user'?'environment':'user';
  stopStream();clearSource();const token=epoch;label='正在开启镜头';
  try{
   if(!navigator.mediaDevices?.getUserMedia)throw Error();
   const result=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:960},height:{ideal:960}},audio:false});
   if(token!==epoch||!active){result.getTracks().forEach(t=>t.stop());return;}
   stream=result;video.srcObject=result;await video.play();
   if(token!==epoch)return;
   const actual=result.getVideoTracks()[0]?.getSettings?.().facingMode;
   mirror=(actual||facing)==='user';
   source=video;label=actual==='environment'?'后置镜头':actual==='user'?'前置镜头':'实景合照';
  }catch{if(token===epoch){stopStream();source=room;label='小屋取景';notify('镜头未开启，可选照片或拍小屋合影');}}
 }
 function leave(){active=false;stopStream();clearSource();animation=null;label='小屋取景';}
 function enter(){active=true;animation=null;facing='environment';lens();}
 function pick(){if(!busy){picker.value='';picker.click();}}
 picker.addEventListener('change',async()=>{
  const file=picker.files?.[0];if(!file||!active)return;
  stopStream();const token=epoch;
  try{const im=await blobImage(file);if(token!==epoch||!active){URL.revokeObjectURL(im.src);return;}clearSource();source=im;label='照片取景';}
  catch{notify('这张照片无法打开');}
 });
 function startAlbum(){reload();window.addEventListener('jiwa-photo-change',reload);window.addEventListener('focus',reload);}
 async function shoot(screen=null){
  if(busy||!g.powered||g.paused||g.boot||g.meet)return;
  if(g.album.length>=PHOTO_LIMIT){notify('20 张已存满，去 App 导入');openApp();return;}
  if(!screen&&label==='正在开启镜头'){notify('正在等候镜头，也可以选照片');return;}
  const original=makeCanvas(),output=makeCanvas(),theme=frame;
  squareCrop(original.getContext('2d'),screen||source,0,0,original.width,!screen&&source===video&&mirror);
  framePhoto(output.getContext('2d'),original,assets.actions,theme);
  busy=true;if(!screen)animation={base:original,frame:theme,start:g.clock};
  try{
   const [raw,blob]=await Promise.all([jpeg(original),jpeg(output)]);
   await storeShot({raw,blob,frame:theme});await reload();
   notify('已存入相册 · '+g.album.length+' / 20');if(screen)showPhoto(output.toDataURL('image/jpeg',.88));
  }catch(error){notify(error.message.includes('已满')?error.message:'照片保存失败，请检查存储空间');}
  finally{busy=false;}
 }
 function draw(c,box,text,status,footer){
  const elapsed=animation?g.clock-animation.start:0;
  if(animation&&elapsed>1.25)animation=null;
  const image=animation?.base||source,theme=animation?.frame||frame;
  framePhoto(framed.getContext('2d'),image,assets.actions,theme,animation?Math.min(1,elapsed/.65):1,animation?0:g.clock,source===video&&!animation&&mirror);
  c.drawImage(framed,45,45,390,390);status(g,'IP 合照 · '+label);
  if(animation&&elapsed<.12){c.save();c.globalAlpha=1-elapsed/.12;c.fillStyle='white';c.fillRect(45,45,390,390);c.restore();}
  box(14,49,77,29,13,'#fcf9eb');text('选照片',52,64,14,'#36533a','center',650);
  box(385,49,80,29,13,'#fcf9eb');text(g.album.length+' / 20',425,64,14,'#36533a','center',650);
  footer(['切镜头',g.album.length>=20?'去导入':'确认拍照','返回']);
 }
 return {enter,leave,draw,pick,shoot,lens,startAlbum,get active(){return active;},get frame(){return frame;}};
}
