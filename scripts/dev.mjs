import http from 'node:http';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {meetingService,memoryRooms} from '../server/meetings.js';
const meet=meetingService(memoryRooms());
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.m4a':'audio/mp4','.mp4':'video/mp4'};
const port=Number(process.env.PORT)||5176;
http.createServer(async(req,res)=>{
 const p=new URL(req.url,'http://localhost').pathname;
 if(p==='/api/meet'){
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST'){res.writeHead(405);res.end('{}');return;}
  try{
   let body='';for await(const chunk of req){body+=chunk;if(body.length>1024)throw Error();}
   res.end(JSON.stringify(await meet(JSON.parse(body),req.socket.remoteAddress)));
  }catch(e){res.writeHead(e.status??400);res.end(JSON.stringify({error:e.message}));}
  return;
 }
 try{
  const file=p==='/'?'index.html':p==='/index.html'?'index.html':p.startsWith('/src/')?'.'+p:
   p.startsWith('/assets/')||p.startsWith('/martube/')||p.startsWith('/vendor/')||p==='/favicon.svg'?'public'+p:null;
  if(!file)throw Error();
  const data=await readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(data);
 }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'0.0.0.0',()=>console.log('Local: http://localhost:'+port));
