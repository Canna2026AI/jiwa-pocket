import test from 'node:test';
import assert from 'node:assert/strict';
import {connectCamera,SERVICE} from '../integrations/martube/jiwa-bluetooth.js';

function notification(kind,value,payload=[]){
 const bytes=new Uint8Array(value===undefined?1:5+payload.length);
 bytes[0]=kind;
 if(value!==undefined){
  new DataView(bytes.buffer).setUint32(1,value,true);
  bytes.set(payload,5);
 }
 return new DataView(bytes.buffer);
}

function peripheral(t,malformed=false){
 const images=new Map([[72,Uint8Array.of(255,216,38,255,217)]]);
 const device=new EventTarget(),data=new EventTarget(),commands=[];
 data.startNotifications=async()=>{};
 function dispatch(value){data.value=value;data.dispatchEvent(new Event('characteristicvaluechanged'));}
 const control={async writeValueWithResponse(bytes){
  const command=new TextDecoder().decode(bytes);commands.push(command);
  const [verb,id]=command.split(' ');let reply=new Uint8Array();
  if(verb==='LIST')reply=new TextEncoder().encode(JSON.stringify([...images.keys()].map(id=>({id,frame:'moon'}))));
  if(verb==='GET')reply=images.get(Number(id));
  if(verb==='ACK')images.delete(Number(id));
  dispatch(notification(1,reply.length));
  for(let i=0;i<reply.length;i+=2){
   dispatch(notification(2,malformed&&verb==='GET'?i+1:i,reply.slice(i,i+2)));
  }
  dispatch(notification(3));
 }};
 let connected=true;
 device.id='test-camera';device.gatt={
  async connect(){return this;},
  async getPrimaryService(id){assert.equal(id,SERVICE);return {getCharacteristic:async id=>id.startsWith('f3702301')?control:data};},
  disconnect(){if(connected){connected=false;device.dispatchEvent(new Event('gattserverdisconnected'));}},
 };
 const prior=Object.getOwnPropertyDescriptor(navigator,'bluetooth');
 Object.defineProperty(navigator,'bluetooth',{configurable:true,value:{async requestDevice(options){
  assert.deepEqual(options.filters,[{services:[SERVICE]}]);return device;
 }}});
 t.after(()=>{if(prior)Object.defineProperty(navigator,'bluetooth',prior);else delete navigator.bluetooth;});
 return {commands,images};
}
test('a framed capture transfers in ordered chunks and stays on the device until acknowledged',async t=>{
 const {commands,images}=peripheral(t);
 const peer=await connectCamera(()=>{});
 assert.deepEqual(await peer.list(),[{id:72,frame:'moon'}]);
 const picture=await peer.read(72);
 assert.deepEqual(new Uint8Array(await picture.arrayBuffer()),images.get(72));
 assert.equal(images.size,1);
 await peer.acknowledge(72);await peer.frame('berry');
 assert.equal(images.size,0);
 assert.deepEqual(commands,['LIST','GET 72','ACK 72','FRAME berry']);
 peer.close();
});
test('a lost fragment disconnects and preserves the photo for retry',async t=>{
 const {commands,images}=peripheral(t,true);
 let disconnected=false;
 const peer=await connectCamera(()=>{disconnected=true;});
 await assert.rejects(peer.read(72),/分片缺失/);
 assert.ok(disconnected);assert.equal(images.size,1);assert.deepEqual(commands,['GET 72']);
 await assert.rejects(peer.list(),/未就绪/);
});
