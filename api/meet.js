import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
import {meetingService,MeetingError} from '../server/meetings.js';
const path=code=>'meetings/'+code+'.json';
const handle=meetingService({
 async read(code){
  const b=await get(path(code),{access:'private',useCache:false});
  return b?{etag:b.blob.etag,room:await new Response(b.stream).json()}:null;
 },
 async write(code,room,etag){
  try{
   await put(path(code),JSON.stringify(room),{access:'private',addRandomSuffix:false,allowOverwrite:!!etag,
    ...(etag?{ifMatch:etag}:{}),contentType:'application/json',ttlDays:1});
   return true;
  }catch(err){
   if(err instanceof BlobPreconditionFailedError||/already exists/i.test(err.message))return false;
   throw err;
  }
 }
});
export default async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='POST')return res.status(405).json({error:'请从游戏内进入'});
 if(!req.headers['content-type']?.startsWith('application/json'))return res.status(415).json({error:'请求格式无效'});
 try{return res.status(200).json(await handle(req.body,String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket.remoteAddress||'').split(',')[0].trim()));}
 catch(e){
  if(!(e instanceof MeetingError))console.error('Meeting storage error',e.name);
  return res.status(e.status??503).json({error:e instanceof MeetingError?e.message:'联机暂时未连上，请重试'});
 }
}
