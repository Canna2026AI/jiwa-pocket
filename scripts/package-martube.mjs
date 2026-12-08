// Build from the public MarTUBE storefront. Include only assets referenced by its bundle.
import {mkdtempSync,readdirSync,readFileSync,writeFileSync,mkdirSync,cpSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
const app=path.resolve(process.argv[2]);
const mediaSource=path.resolve(process.argv[3]||path.join(app,'public'));
const out=mkdtempSync(path.join(tmpdir(),'jiwa-martube-'));
const dest='public/martube';
const brand='https://martube-app-demo.vercel.app';
try{
 execFileSync(process.execPath,[path.join(app,'node_modules/vite/bin/vite.js'),'build','--base','/martube/','--outDir',out,'--emptyOutDir'],{cwd:app,stdio:'inherit'});
 const html=readFileSync(path.join(out,'index.html'),'utf8');
 const entries=Array.from(html.matchAll(/(?:src|href)="\/martube\/assets\/([^"]+\.(?:js|css))"/g),m=>m[1]);
 const seen=new Set(),copied=new Set();
 mkdirSync(path.join(dest,'assets'),{recursive:true});
 while(entries.length){
  const name=entries.pop();
  if(seen.has(name))continue;
  seen.add(name);
  let data=readFileSync(path.join(out,'assets',name),'utf8');
  for(const match of data.matchAll(/["']\.\/([\w-]+\.js)["']/g))entries.push(match[1]);
  data=data.replace(/(["'`(])\/(?:martube\/)?((?:assets|glass-entry)\/[\w./-]+\.(?:webp|png|jpg|jpeg|svg|mp4|webm))/g,(_,prefix,file)=>{
   if(file.includes('..'))throw new Error('Invalid media path');
   if(/\.(?:mp4|webm)$/.test(file)||!existsSync(path.join(mediaSource,file)))return prefix+brand+'/'+file;
   const target=path.join(dest,'media',file);
   if(!copied.has(file)){mkdirSync(path.dirname(target),{recursive:true});cpSync(path.join(mediaSource,file),target);copied.add(file);}
   return prefix+'/martube/media/'+file;
  });
  writeFileSync(path.join(dest,'assets',name),data);
 }
 for(const file of readdirSync(path.join(dest,'assets')))if(!seen.has(file))rmSync(path.join(dest,'assets',file));
 cpSync(path.join(out,'jiwa-photo'),path.join(dest,'jiwa-photo'),{recursive:true});
 writeFileSync(path.join(dest,'index.html'),html);
}finally{rmSync(out,{recursive:true,force:true});}
