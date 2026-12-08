import {ASCENT_SECONDS} from './pond.js';
const unit=n=>Math.max(0,Math.min(1,n));
function spectator(c,x,y,scale,lean,time){
 c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(lean+.025*Math.sin(time*4+x));
 c.fillStyle='#818a82';c.strokeStyle='#535f59';c.lineWidth=3;c.lineJoin='round';
 const body=new Path2D('M-47 56 Q-50 10 -34 -8 C-48 -40 -30 -70 -8 -66 Q6 -83 21 -63 C48 -58 48 -24 31 -6 Q43 4 62 -16 L76 -34 Q83 -39 83 -31 Q82 -22 86 -24 L92 -30 Q103 -32 91 -14 Q82 -1 68 13 L42 38 L46 68 Z');
 c.fill(body);c.stroke(body);c.restore();
}
export function drawAscent(c,p,hero,text){
 const t=p.elapsed,strong=p.steps===21;
 const fade=unit(t/.22)*unit((ASCENT_SECONDS-t)/.38);
 c.save();c.beginPath();c.rect(0,34,480,404);c.clip();c.globalAlpha=fade;
 const sun=c.createRadialGradient(240,181,22,240,192,325);
 sun.addColorStop(0,'#fffdf1');sun.addColorStop(.50,'#fff0a5');sun.addColorStop(1,strong?'#f1c466':'#c3e6db');c.fillStyle=sun;c.fillRect(0,34,480,404);
 c.save();c.translate(240,183);c.rotate(.08*Math.sin(t*.8));
 for(let i=0;i<15;i++){c.rotate(Math.PI*2/15);c.fillStyle=i%2?'#fffadabf':'#fffde9db';c.beginPath();c.moveTo(0,0);c.lineTo(480,-38);c.lineTo(480,53);c.fill();}
 c.restore();
 const lift=unit(t/.77),size=175+45*Math.sin(lift*Math.PI/2)+(strong?12:0);
 const y=126-46*lift+5*Math.sin(t*3.1);
 c.drawImage(hero,240-size/2,y,size,size);
 for(let i=0;i<12;i++){
  const a=i*2.40+t*.22,r=89+(i%4)*26,x=240+Math.cos(a)*r,y=186+Math.sin(a)*r*.72,s=2+3*(.5+.5*Math.cos(t*4+i));
  c.fillStyle='#fffdf4';c.strokeStyle='#d7bc61';c.lineWidth=.8;
  const star=new Path2D();star.moveTo(x,y-s*1.7);star.quadraticCurveTo(x+1,y-1,x+s,y);star.quadraticCurveTo(x+1,y+1,x,y+s*1.7);star.quadraticCurveTo(x-1,y+1,x-s,y);star.quadraticCurveTo(x-1,y-1,x,y-s*1.7);c.fill(star);c.stroke(star);
 }
 spectator(c,60,422,.85,-.20,t);spectator(c,165,468,.85,-.06,t);
 c.save();c.translate(480,0);c.scale(-1,1);spectator(c,56,426,.93,-.12,t);spectator(c,159,473,.82,.1,t);c.restore();
 text(strong?'蛙神再临':'吉蛙出神',240,331,31,'#57522d','center',800);
 text('连跳 '+p.steps+' 片',240,365,17,'#726744','center',650);c.restore();
}
