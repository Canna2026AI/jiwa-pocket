import {readdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
export async function getDeploymentFiles(directory){
 const root=directory instanceof URL?fileURLToPath(directory):directory;
 async function walk(dir,prefix=''){
  const result=[];
  for(const item of await readdir(dir,{withFileTypes:true})){
   const full=path.join(dir,item.name),name=prefix+item.name;
   if(item.isDirectory())result.push(...await walk(full,name+'/'));
   else result.push({file:name,data:(await readFile(full)).toString('base64'),encoding:'base64'});
  }
  return result;
 }
 const files=await walk(root);
 if(!files.some(f=>f.file==='index.html'&&f.data.length>100)||!files.some(f=>f.file==='assets/shell.png'))throw new Error('Incomplete deployment: entrypoint or artwork missing.');
 return files;
}
