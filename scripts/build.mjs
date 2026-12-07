import {cpSync,mkdirSync,rmSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
rmSync('dist',{recursive:true,force:true});mkdirSync('dist');
for(const path of ['index.html','src'])cpSync(path,'dist/'+path,{recursive:true});
cpSync('public','dist',{recursive:true});
// A previously opened game may still have its script graph in the browser cache.
const modules=readdirSync('src').filter(file=>file.endsWith('.js')).sort();
const hash=createHash('sha256');
for(const file of [...modules,'styles.css'])hash.update(readFileSync('src/'+file));
const revision=hash.digest('hex').slice(0,12);
for(const file of modules){
 const path='dist/src/'+file;
 const js=readFileSync(path,'utf8').replace(/(['"])(\.\/[\w-]+\.js)\1/g,(_all,quote,url)=>quote+url+'?v='+revision+quote);
 writeFileSync(path,js);
}
const html=readFileSync('index.html','utf8').replace(/(\/src\/(?:main\.js|styles\.css))"/g,'$1?v='+revision+'"');
writeFileSync('dist/index.html',html);
console.log('Built playable game and 3D preview',revision);
