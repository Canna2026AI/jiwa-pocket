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
export function drawMeeting(g,{c,box,text,status,footer}){
 const m=g.meet;const t=m.time,anim=['animation','done'].includes(m.phase),guest=m.side===1;
 const sky=c.createLinearGradient(0,34,0,438);sky.addColorStop(0,'#fff5e3');sky.addColorStop(1,'#f4edcf');c.fillStyle=sky;c.fillRect(0,34,480,404);
 c.fillStyle='#d9e4b6';c.beginPath();c.ellipse(240,410,340,116,0,0,Math.PI*2);c.fill();
 for(let i=0;i<16;i++){const x=(71*i+13)%480,y=312+(i*13)%69;c.fillStyle=i%3?'#b7c994':'#fff5ce';c.fillRect(x,y,5,2);}
 status(g,'碰一碰');
 const title=m.phase==='done'?'比心成功！':anim?'和你碰个面':m.phase==='paired'?'朋友来啦':m.phase==='waiting'?'等另一只吉蛙':'找朋友碰一碰';
 text(title,240,75,29,'#344d32','center',700);
 const sub=m.phase==='done'?(m.demo?'动画预览':'双方各获 50 金币'):anim?'':m.phase==='paired'?'轻碰两台设备，或点屏幕「碰一下」':m.phase==='waiting'?'让朋友在另一台设备输入碰面码':'创建碰面码，或加入朋友的游戏机';
 if(sub)text(sub,240,110,16,'#677455','center');
 const entry=anim?smooth((t-.85)/1.05):0,tongue=anim?smooth((t-2.2)/.82):0;
 const solo=guest?1:-1;
 function paint(side,other){
  if(other&&entry<=0)return;
  const pos=other?340-201*entry:85+17*entry;
  const x=240+side*pos+(other?-side*37*entry:0),y=245-(other?Math.sin(entry*Math.PI)*35:0);
  c.save();c.fillStyle='#889d6650';c.beginPath();c.ellipse(x,306,49,9,0,0,Math.PI*2);c.fill();c.restore();
  frog(c,x,y,-side,tongue,g.clock+(other ? .7 : 0));
  if(tongue>.55)heart(c,x+(side*5),y-82+3*Math.sin(g.clock*3),17*tongue,'#f17b96');
 }
 paint(solo,false);paint(-solo,true);
 if(m.phase==='lobby'){
  for(const [i,label] of ['创建碰面码','输入碰面码'].entries()){
   const x=26+i*217;box(x,331,208,52,17,m.cursor===i?'#e8f2c6':'#fffbed',m.cursor===i?'#719151':'#bfca9d');
   text(label,x+104,357,19,'#385235','center',650);
  }
  text((m.cursor===2?'▸ ':'')+'单机看动画',240,406,16,'#5f7151','center',600);
 }else if(m.phase==='waiting'||m.phase==='paired'){
  box(51,330,378,66,19,'#fffbee','#b7c693');
  text(m.phase==='waiting'?'碰面码  '+m.code:'碰一下',240,353,24,'#365339','center',700);
  text(m.phase==='waiting'?'轻点复制邀请链接':'碰面码  '+m.code,240,380,14,'#708159','center');
 }else if(m.phase==='done'){
  box(111,337,258,50,22,'#fff1b8','#c5ab65');text(m.demo?'双机碰面可得 50 金币':'✦   +50 金币',240,363,22,'#80551b','center',700);
 }else if(t>3){
  for(let i=0;i<6;i++){const n=(t-3-i*.12)/1.0;if(n>0&&n<1)heart(c,181+i*24,222-n*69,10*(1-n),'#fa9bb0');}
 }
 if(m.error||m.busy) {box(50,398,380,30,12,'#fffbeded');text(m.busy?'正在连接…':m.error,240,414,15,'#745646','center');}
 footer(m.phase==='lobby'?['下一项','确定','回家']:m.phase==='done'?['','回家','返回']:m.phase==='animation'?['','比心中','回家']:['复制邀请',m.phase==='paired'?'碰一下':m.phase==='waiting'?'邀请朋友':'比心中','回家']);
}
