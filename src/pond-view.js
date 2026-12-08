import {SPLASH_SECONDS} from './pond.js';
import {drawAscent} from './pond-ascent.js';

function ellipse(c,x,y,rx,ry,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill();
}
function lily(c,x,y,r,flower){
 c.save();c.translate(x,y);
 ellipse(c,1,5,r+2,r*.48,'#245d5a50');
 c.scale(1,.49);
 const leaf=c.createLinearGradient(-r,-r,r,r);
 leaf.addColorStop(0,'#e3ee94');leaf.addColorStop(.48,'#a4ce77');leaf.addColorStop(1,'#73a76a');
 c.beginPath();c.moveTo(3,3);c.arc(0,0,r,.72,.43+Math.PI*2);c.closePath();
 c.fillStyle=leaf;c.fill();c.lineWidth=2;c.strokeStyle='#507c57';c.stroke();
 c.strokeStyle='#789e5d';c.lineWidth=1.5;
 for(let a=1.2;a<6.3;a+=.93){
  c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(Math.cos(a+.16)*r*.45,Math.sin(a+.16)*r*.45,Math.cos(a)*r*.84,Math.sin(a)*r*.84);c.stroke();
 }
 c.restore();
 if(flower){
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ellipse(c,x-r*.62+Math.cos(a)*4,y-5+Math.sin(a)*3,4,2.5,'#ffe2de',a);}
  ellipse(c,x-r*.62,y-5,2.4,2,'#edba57');
 }
}
function landingCoin(c,text,p,x,y){
 const elapsed=p.introTime-p.lastLanding;
 if(!(elapsed>=0&&elapsed<1.1))return;
 const fly=Math.max(0,Math.min(1,(elapsed-.47)/.63)),ease=fly*fly;
 const cx=x+30+(309-x-30)*ease,cy=y-51+(66-y+51)*ease-22*Math.sin(Math.min(1,elapsed/.47)*Math.PI/2)*(1-ease);
 c.save();c.globalAlpha=Math.min(1,(1.1-elapsed)/.13);
 const rx=8+3*Math.abs(Math.cos(elapsed*10));
 ellipse(c,cx+1.6,cy+1.6,rx+1,12,'#885717');ellipse(c,cx,cy,rx,11.8,'#e7a62a');
 ellipse(c,cx,cy-1,rx*.78,8.9,'#ffdf62');
 c.strokeStyle='#b47819';c.lineWidth=2;c.beginPath();c.moveTo(cx,cy-5);c.lineTo(cx,cy+4);c.stroke();
 if(fly<.75){
  c.lineWidth=3.2;c.font='bold 19px sans-serif';c.strokeStyle='#fffbe6';c.textAlign='left';c.textBaseline='middle';c.strokeText('+1',cx+15,cy);
  text('+1',cx+15,cy,19,'#785119','left',750);
 }
 c.restore();
}
export function drawPond(g,{c,box,text,walkingFrog,hero}){
 const p=g.pond,screen=x=>101+x-p.camera;
 const water=c.createLinearGradient(0,30,90,440);
 water.addColorStop(0,'#e1ead2');water.addColorStop(.4,'#b9e0cc');water.addColorStop(1,'#78bdb0');
 c.fillStyle=water;c.fillRect(0,34,480,404);
 // Distant rushes hug the far bank, leaving the playable water clear.
 c.fillStyle='#c7dcb4';c.beginPath();c.moveTo(0,34);c.lineTo(480,34);
 for(let x=480;x>=0;x-=8)c.lineTo(x,88+8*Math.sin((x+p.camera*.15)/69)+3*Math.cos((x+p.camera*.15)/25));
 c.closePath();c.fill();
 for(let i=0;i<9;i++){
  const x=i*73-(p.camera*.15%73),y=86+7*Math.sin((x+p.camera*.15)/69);
  for(let n=0;n<4;n++)ellipse(c,x+5*n,y-6,2,8+(n%3)*3,'#9cba91',-.52+n*.34);
 }
 // Short strokes drift past at different depths as the camera follows the frog.
 for(let row=0;row<9;row++){
  const y=80+row*40,offset=p.camera*(.18+row*.037);
  for(let col=-1;col<6;col++){
   const x=col*111+(row%3)*32-(offset%111)+3*Math.sin(g.clock+row);
   c.strokeStyle=row%2?'#e7f7df99':'#84bcab75';c.lineWidth=2;c.lineCap='round';
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+9,y+3,x+21,y);c.stroke();
  }
 }
 for(let i=-1;i<7;i++){
  const x=i*98-(p.camera*.23%98),y=420+8*Math.sin(i);
  for(let n=0;n<3;n++)ellipse(c,x+n*8,y-1-(n%2)*5,3.2,12+n,'#669d83',-.64+n*.46);
 }
 for(const pad of [p.previous,p.current,p.next,p.beyond]){
  if(pad)lily(c,screen(pad.x),pad.y,pad.radius,pad===p.next);
 }
 const frogX=screen(p.x),frogY=p.y;
 if(p.phase==='splash'||p.phase==='failed'){
  const ripple=Math.min(1,p.elapsed/SPLASH_SECONDS);
  c.save();c.beginPath();c.rect(0,34,480,frogY-32);c.clip();
  const dip=Math.min(1,ripple/.34),peek=Math.max(0,(ripple-.53)/.47);
  walkingFrog(g,frogX,frogY+53*dip-26*peek+Math.sin(g.clock*3)*1.6,63,1,false);
  c.restore();
  c.strokeStyle='#eafaec';c.lineWidth=2.5;
  for(const r of [10,23]){c.beginPath();c.ellipse(frogX,frogY+1,r+22*ripple,3+8*ripple,0,0,2*Math.PI);c.stroke();}
  if(p.phase==='splash')for(let i=0;i<9;i++){
   const u=(i-4)/4, arc=Math.sin(Math.PI*Math.min(1,ripple*1.45));
   ellipse(c,frogX+u*(9+38*ripple),frogY-(1-.5*Math.abs(u))*54*arc,2.4,3.8,'#f1ffef',u);
  }
 }else{
  const lift=p.phase==='air'?Math.sin(Math.PI*p.elapsed/p.flight.duration)*(60+34*p.charge):0;
  ellipse(c,frogX,frogY,Math.max(6,17-lift*.10),5,'#345e4d42');
  c.save();c.translate(frogX,frogY-lift);
  if(p.phase==='charging'){c.scale(1+.12*p.charge,1-.22*p.charge);}
  walkingFrog(g,0,0,63,1,p.phase==='air');
  if(p.steps===0&&p.phase==='ready'){
   const beat=p.introTime%3,tongue=Math.sin(Math.PI*Math.min(1,Math.max(0,(beat-.12)/.55)));
   if(tongue>.02){
    c.strokeStyle='#753a4f';c.lineCap='round';c.lineWidth=4.4;
    c.beginPath();c.moveTo(9,-31);c.quadraticCurveTo(12+18*tongue,-30,12+36*tongue,-33-5*tongue);c.stroke();
    c.strokeStyle='#f4849c';c.lineWidth=2.8;c.stroke();
   }
   if(beat<.45||beat>1.15){const fx=44+Math.sin(beat*6)*5,fy=-42+Math.cos(beat*4)*3;
    ellipse(c,fx-2,fy-2,2.8,1.5,'#f2f6df',-.7);ellipse(c,fx+1,fy,2,1.5,'#506955');}
  }
  c.restore();

 }
 box(17,48,170,34,17,'#fcfaeae8','#aac69d');
 text('第 '+(1+Math.floor(p.steps/5))+' 关  ·  已跳 '+p.steps+' 片',102,66,16,'#365b4c','center',650);
 box(286,48,177,34,17,'#fcfaeae8','#aac69d');
 text('本局金币  '+p.steps,374,66,16,'#365b4c','center',650);
 if(p.phase==='failed'){
  box(96,114,288,84,20,'#fffbedf5','#91ad85');text('扑通，落水啦！',240,140,23,'#385840','center',700);
  text('本次 '+p.steps+' 片 · 点一下再闯一次',240,173,16,'#587151','center');return;
 }
 if(p.phase==='ascent')drawAscent(c,p,hero,text);
 landingCoin(c,text,p,screen(p.current.x),p.current.y);
 if(p.steps===0&&p.phase==='ready'){
  box(96,343,288,37,18,'#fffbeddf','#a7c1a0');
  text('按住蓄力，松开跳向下一片荷叶',240,362,16,'#385840','center',650);
 }
}
