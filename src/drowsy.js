import {drawCharacter} from './character.js';

// A seated, sleepy frog keeps its eyes half open between nods.
export function drawDrowsy(c,g){
 const nod=(1-Math.cos(g.clock*1.9))/2;
 const eye=1-nod*.96,yawn=Math.pow(Math.max(0,Math.sin(g.clock*.78)),7);
 c.save();c.translate(119,375);c.rotate(-.06+nod*.13);
 const body=(x,y,w)=>{
  c.save();c.translate(x,y);c.scale(w/172,w/172);
  c.strokeStyle='#23301f';c.lineJoin='round';c.lineCap='round';c.lineWidth=3;
  const shape=(d,color)=>{const path=new Path2D(d);c.fillStyle=color;c.fill(path);c.stroke(path);};
  const green='#91ed51';
  shape('M40 116 Q28 113 22 128 Q18 135 9 136 Q7 141 17 141 L12 144 Q12 150 24 144 Q38 143 48 131 Z',green);
  shape('M29 99 Q21 81 26 62 Q25 39 33 32 Q40 24 52 29 Q77 20 104 27 Q123 17 134 31 Q143 43 135 58 Q143 78 135 99 Q147 115 137 131 Q126 143 95 144 Q71 148 49 140 Q32 133 29 117 Z',green);
  shape('M65 141 Q58 119 78 108 Q98 93 114 108 Q127 119 124 139 Q94 148 65 141 Z','#fff9df');
  shape('M114 131 Q129 120 139 124 Q154 126 148 138 L157 140 Q164 146 153 146 L147 145 Q144 151 138 147 Q130 141 114 141 Z',green);
  for(const [ex,ey,size] of [[41,46,10],[122,40,9]]){
   c.save();c.translate(ex,ey);c.scale(1,Math.max(.1,eye*.83));
   c.beginPath();c.ellipse(0,0,size,size*1.13,0,0,Math.PI*2);c.fillStyle='#fffbed';c.fill();c.stroke();
   c.fillStyle='#25341f';c.beginPath();c.ellipse(3,1,size*.49,size*.86,0,0,Math.PI*2);c.fill();c.restore();
  }
  if(yawn>.16){
   c.fillStyle='#d95b78';c.beginPath();c.ellipse(87,74,10,2+8*yawn,0,0,Math.PI*2);c.fill();c.stroke();
  }else{c.stroke(new Path2D('M61 74 Q82 79 109 71'));}
  c.stroke(new Path2D('M40 90 Q43 106 55 113 Q60 116 64 111 M122 84 Q118 99 106 107'));
  c.restore();
 };
 drawCharacter(c,body,g,-63,-105,126,[36,55,129,47,27],1,'walk');c.restore();
}
