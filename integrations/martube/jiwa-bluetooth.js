// Jiwa Photo v1 uses a write characteristic for commands and notifications for replies.
export const SERVICE='f3702300-ea85-4b86-b2b1-516957410001';
const CONTROL='f3702301-ea85-4b86-b2b1-516957410001',DATA='f3702302-ea85-4b86-b2b1-516957410001';
const encoder=new TextEncoder(),decoder=new TextDecoder();
export async function connectCamera(onDisconnect){
 if(!navigator.bluetooth)throw new Error('当前浏览器无法连接蓝牙。可使用网页样机，或在支持 Web Bluetooth 的浏览器中打开。');
 const device=await navigator.bluetooth.requestDevice({filters:[{services:[SERVICE]}]});
 let pending=null,closed=false;
 const rejectPending=error=>pending?.fail(error);
 function disconnected(){closed=true;rejectPending(new Error('蓝牙已断开，已导入的照片仍保存在 App。'));onDisconnect();}
 device.addEventListener('gattserverdisconnected',disconnected);
 try{
  const server=await device.gatt.connect(),service=await server.getPrimaryService(SERVICE);
  const control=await service.getCharacteristic(CONTROL),data=await service.getCharacteristic(DATA);
  await data.startNotifications();
  function packet(event){
   const p=pending;if(!p)return;
   try{
    const v=event.target.value,kind=v.getUint8(0);p.refresh();
    if(kind===1){
     const n=v.getUint32(1,true);if(p.bytes||n>p.limit)throw Error('蓝牙数据长度无效');
     p.bytes=new Uint8Array(n);return;
    }
    if(kind===2){
     const offset=v.getUint32(1,true);if(!p.bytes||offset!==p.offset)throw Error('蓝牙照片分片缺失，请重试');
     const chunk=new Uint8Array(v.buffer,v.byteOffset+5,v.byteLength-5);
     p.bytes.set(chunk,offset);p.offset+=chunk.length;return;
    }
    if(kind===3&&p.bytes&&p.offset===p.bytes.length){p.done(p.bytes);return;}
    throw Error('设备未完成传输，请重试');
   }catch(error){p.fail(error);}
  }
  data.addEventListener('characteristicvaluechanged',packet);
  function exchange(command,limit){
   if(closed||pending)return Promise.reject(new Error('设备未就绪'));
   return new Promise((ok,fail)=>{
    let timer;const finish=(fn,x)=>{clearTimeout(timer);pending=null;fn(x);};
    const p={limit,bytes:null,offset:0,refresh(){clearTimeout(timer);timer=setTimeout(()=>p.fail(new Error('蓝牙传输超时，请重新连接')),12000);},
     done:x=>finish(ok,x),fail:e=>{if(pending!==p)return;finish(fail,e);server.disconnect();}};
    pending=p;p.refresh();control.writeValueWithResponse(encoder.encode(command)).catch(p.fail);
   });
  }
  return {name:device.name||'吉蛙相机',id:device.id,
   async list(){const list=JSON.parse(decoder.decode(await exchange('LIST',16384)));
    if(!Array.isArray(list)||list.length>20||list.some(p=>!p||!Number.isSafeInteger(p.id)||p.id<0)||new Set(list.map(p=>p.id)).size!==list.length)throw Error('设备相册格式错误');
    return list;},
   async read(id){const data=await exchange('GET '+id,8*1024*1024);return new Blob([data],{type:'image/jpeg'});},
   async acknowledge(id){await exchange('ACK '+id,16);},
   async frame(id){await exchange('FRAME '+id,16);},
   close(){data.removeEventListener('characteristicvaluechanged',packet);device.removeEventListener('gattserverdisconnected',disconnected);closed=true;rejectPending(Error('已断开'));server.disconnect();},
  };
 }catch(error){device.removeEventListener('gattserverdisconnected',disconnected);device.gatt.disconnect();throw error;}
}
