export const FRAMES=[
 {id:'pond',name:'荷塘散步',paper:'#f1f2d6',ink:'#5f8254',accent:'#bad89a',stamp:'LILY POND'},
 {id:'berry',name:'草莓野餐',paper:'#fff0e7',ink:'#ad5e68',accent:'#efadac',stamp:'BERRY PICNIC'},
 {id:'moon',name:'星月晚安',paper:'#eae6f9',ink:'#71608c',accent:'#c7addf',stamp:'MOON WALK'},
];
export function squareCrop(c,source,x,y,size,mirror=false){
 const w=source.videoWidth||source.naturalWidth||source.width,h=source.videoHeight||source.naturalHeight||source.height;
 if(!w||!h)return;
 const side=Math.min(w,h);c.save();if(mirror){c.translate(2*x+size,0);c.scale(-1,1);}
 c.drawImage(source,(w-side)/2,(h-side)/2,side,side,x,y,size,size);c.restore();
}
export function framePhoto(c,source,frogs,id,progress=1,time=0,mirror=false){
 const theme=FRAMES.find(f=>f.id===id)||FRAMES[0],s=c.canvas.width/480;
 c.save();c.setTransform(s,0,0,s,0,0);
 c.fillStyle=theme.paper;c.fillRect(0,0,480,480);
 c.save();c.beginPath();c.roundRect(16,15,448,425,19);c.clip();
 c.fillStyle='#e0e6cb';c.fillRect(16,15,448,425);if(source)squareCrop(c,source,16,4,448,mirror);
 c.restore();c.strokeStyle=theme.ink;c.lineWidth=2;c.stroke(new Path2D('M80 451 H151 M329 451 H400'));
 c.fillStyle=theme.ink;c.font='bold 12px sans-serif';c.textAlign='center';c.fillText('JIWA  /  '+theme.stamp,240,457);
 const corners=[[40,39,-.29,1],[441,53,.24,-1],[47,426,-.13,-1],[432,422,.19,1]];
 const p=Math.min(1,Math.max(0,progress)),land=1-Math.pow(1-p,3);
 for(let i=0;i<4;i++){
  const [tx,ty,tilt,flip]=corners[i];
  const x=240+(tx-240)*land,y=240+(ty-240)*land-38*Math.sin(Math.PI*p)+Math.sin(time*2+i)*2;
  c.save();c.translate(x,y);c.rotate(tilt+Math.sin(time*2.2+i)*.045+(1-land)*(i%2?1:-1));c.scale(flip,1);
  const cell=[12,13,14,15][i],w=frogs.width/4,h=frogs.height/4;
  c.drawImage(frogs,(cell%4)*w,Math.floor(cell/4)*h,w,h,-42,-42,84,84);c.restore();
 }
 for(let i=0;i<8;i++){
  const x=i<4?7:473,y=106+(i%4)*80;c.fillStyle=theme.accent;c.beginPath();
  if(id==='moon'){c.moveTo(x,y-5);c.lineTo(x+3,y);c.lineTo(x,y+5);c.lineTo(x-3,y);}
  else c.ellipse(x,y,id==='berry'?3:4,id==='berry'?4:2,-.6,0,Math.PI*2);
  c.fill();
 }
 c.restore();
}
export function makeCanvas(size=720){const c=document.createElement('canvas');c.width=c.height=size;return c;}
export function jpeg(canvas){return new Promise((ok,fail)=>canvas.toBlob(blob=>blob?ok(blob):fail(new Error('照片生成失败')),'image/jpeg',.88));}
export async function blobImage(blob){
 const url=URL.createObjectURL(blob);try{const image=new Image();image.src=url;await image.decode();return image;}catch(e){URL.revokeObjectURL(url);throw e;}
}
