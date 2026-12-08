const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
function shape(c,data,fill,stroke='#293a28',width=3.1){
 const p=new Path2D(data);c.fillStyle=fill;c.fill(p);
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p);}
}
function heart(c,x,y,size,color){
 c.save();c.translate(x,y);c.scale(size/20,size/20);
 shape(c,'M0 7 C-4 3 -12 -2 -10 -7 C-8 -13 -2 -10 0 -6 C4 -13 12 -12 12 -5 C12 0 5 6 0 10 Z',color,'#763c4a',1.8);c.restore();
}
function frog(c,x,y,direction,stretch,clock){
 c.save();c.translate(x,y);c.scale(direction,1);
 c.scale(1+.014*Math.sin(clock*4),1-.014*Math.sin(clock*4));
 const green='#95e957';
 shape(c,'M-43 33 Q-55 48 -51 56 Q-62 58 -61 64 Q-56 68 -47 61 Q-40 59 -32 44 Z',green);
 shape(c,'M13 42 Q22 53 15 64 Q10 69 16 70 Q26 69 27 55 L29 41 Z',green);
 shape(c,'M-49 37 Q-54 18 -51 -6 Q-52 -29 -47 -39 Q-43 -51 -29 -50 Q-4 -57 17 -52 Q38 -56 48 -45 Q53 -36 47 -22 Q52 -7 49 9 Q47 31 36 45 Q26 53 13 49 Q-5 43 -21 50 Q-40 57 -49 37 Z',green);
 shape(c,'M-18 48 Q-6 21 11 21 Q25 24 29 47 Q19 51 7 47 Q-7 44 -18 48 Z','#fffbe7','#324431',2.1);
 shape(c,'M-48 3 Q-55 11 -57 18 Q-58 25 -52 23 L-46 16 Q-48 24 -44 24 L-38 14',green);
 shape(c,'M-35 -43 C-44 -42 -45 -25 -37 -20 C-26 -16 -20 -28 -23 -37 Q-26 -45 -35 -43 Z','#fffef1');
 shape(c,'M37 -48 C29 -46 29 -34 34 -30 C43 -25 48 -35 46 -42 Q44 -49 37 -48 Z','#fffef1');
 for(const [ex,ey,r] of [[-28,-31,5.8],[41,-39,4.8]]){c.fillStyle='#20301e';c.beginPath();c.ellipse(ex,ey,r,r*1.4,-.1,0,Math.PI*2);c.fill();}
 const open=stretch>.03;
 shape(c,open?'M-10 -8 Q14 -3 39 -12 Q41 -2 34 7 Q11 16 -10 -8 Z':'M-10 -7 Q14 -1 38 -10 Q14 2 -10 -5 Z',open?'#dc4671':'#30492e');
 if(open){
  c.save();c.translate(25,0);c.scale(stretch,.63+stretch*.37);
  shape(c,'M-21 -5 Q2 -1 19 -3 Q29 -5 36 -14 C48 -30 67 -25 76 -11 Q79 -4 72 -6 C60 -12 52 -8 52 0 Q51 8 62 18 L76 31 Q82 41 73 39 Q56 28 43 22 Q35 18 21 17 Q-6 13 -21 -5 Z','#ef5174','#482e3b',3.8);
  c.restore();
 }
 c.restore();
}
function caption(c,label,x,y,size,color,weight=600){
 c.font=weight+' '+size+'px "PingFang SC","Microsoft YaHei",sans-serif';
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(label,x,y);
}
function meadow(c){
 const sky=c.createLinearGradient(0,0,0,480);sky.addColorStop(0,'#fff6e4');sky.addColorStop(1,'#efedcb');
 c.fillStyle=sky;c.fillRect(0,0,480,480);
 c.fillStyle='#d9e4b6';c.beginPath();c.ellipse(240,468,390,142,0,0,Math.PI*2);c.fill();
 for(let i=0;i<32;i++){const x=(i*83)%480,y=345+(i*31)%134;c.fillStyle=i%3?'#b5c992':'#fff4cd';c.fillRect(x,y,6,2);}
}
function paintPair(c,t,side){
 const entry=smooth((t-1.05)/1.24),tongue=smooth((t-2.45)/.85),sign=side===1?1:-1;
 const pose=(s,other)=>{
  if(other&&entry===0)return;
  const x=other?240+s*(355-253*entry):240+s*102*entry;
  const y=247-(other?Math.sin(entry*Math.PI)*35:Math.abs(Math.sin(t*5))*(1-entry)*21);
  c.fillStyle='#82986648';c.beginPath();c.ellipse(x,311,45,8,0,0,Math.PI*2);c.fill();
  frog(c,x,y,-s,tongue,t+(other?.5:0));
  if(tongue>.5)heart(c,x,y-82+2*Math.sin(t*3),18*tongue,'#ec7593');
 };
 pose(sign,false);pose(-sign,true);
}
function posterCanvas(stamp){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=960;
 const c=sheet.getContext('2d');c.scale(2,2);meadow(c);
 c.strokeStyle='#617e56';c.lineWidth=1.4;c.strokeRect(14,14,452,452);
 c.setLineDash([2,5]);c.strokeRect(20,20,440,440);c.setLineDash([]);
 caption(c,'吉 蛙 口 袋   /   碰 面 纪 念',240,59,14,'#537355');
 caption(c,'今天，碰到你了',240,107,34,'#2f4433',750);
 paintPair(c,3.7,0);
 const d=new Date(stamp);
 const date=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
 c.fillStyle='#fff9e8';c.beginPath();c.roundRect(140,371,200,44,22);c.fill();
 caption(c,date,240,393,18,'#4c6446',650);
 return sheet;
}
export function drawGuest(canvas,t){
 const c=canvas.getContext('2d');c.setTransform(canvas.width/480,0,0,canvas.height/480,0,0);
 meadow(c);c.save();c.translate(240,240);c.scale(2,2);frog(c,0,-Math.abs(Math.sin(t*3))*12,1,0,t);c.restore();
}
export function drawMeeting(g,{c,box,text,status,footer}){
 const m=g.meet,t=m.time;
 if(m.phase==='poster'){
  m.image??=posterCanvas(m.stamp);
  c.fillStyle='#f1f0da';c.fillRect(0,0,480,480);status(g,'碰一碰 · 合照');
  c.drawImage(m.image,40,38,400,400);footer(['','完成','返回']);return;
 }
 meadow(c);status(g,'碰一碰');
 text(t<1.05?'咦，碰到谁了？':t<2.45?'朋友来啦':t<4.25?'一起比个心':'比心成功',240,96,29,'#344d32','center',700);
 paintPair(c,t,m.side);
 if(t<1.7){
  for(let i=0;i<2;i++){
   const wave=(t*.9+i*.5)%1;c.save();c.globalAlpha=.45*(1-wave);c.strokeStyle='#91ad6b';c.lineWidth=2;
   c.beginPath();c.ellipse(240,319,53+70*wave,10+10*wave,0,0,Math.PI*2);c.stroke();c.restore();
  }
 }
 if(m.phase==='coins'){
  const p=t-4.25;
  for(let i=0;i<10;i++){
   const f=(p-i*.065)/.85;if(f<0||f>1)continue;
   const x=190+(i%5)*24+(376-190-i%5*24)*f,y=327-310*f-60*Math.sin(Math.PI*f);
   c.fillStyle='#f9ca52';c.strokeStyle='#a77823';c.lineWidth=1.6;c.beginPath();c.ellipse(x,y,6,9,.2,0,Math.PI*2);c.fill();c.stroke();
  }
  box(151,346,178,50,24,'#fff3bb','#cdb26b');text('+50 金币',240,371,24,'#80551b','center',750);
 }
}
