import {roomAnchors} from './pose-anchors.js';
import {drawShopItem} from './shop-art.js';

// Each attachment is located in sprite space. Mirror, perspective scale and body movement
// are applied to the whole character including both earcups.
function headphones(ctx,anchors,size,drawBody){
  const scale=size/172;
  const [lx,ly,rx,ry,top]=anchors.map(v=>v*scale);
  const cx=(lx+rx)/2,span=rx-lx;
  const crownY=top-4*scale;
  const cup=(x,y,angle,near)=>{
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    ctx.fillStyle=near?'#353a3c':'#23282b';ctx.strokeStyle='#171a1c';ctx.lineWidth=2.7*scale;
    ctx.beginPath();ctx.ellipse(0,0,span*.083,span*.137,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.ellipse(1*scale,0,span*.045,span*.094,0,0,Math.PI*2);
    ctx.fillStyle='#6a7171';ctx.fill();ctx.restore();
  };
  const band=()=>{
    ctx.beginPath();ctx.moveTo(lx,ly);
    ctx.bezierCurveTo(lx-2*scale,crownY+2*scale,cx-span*.16,crownY-5*scale,cx,crownY);
    ctx.bezierCurveTo(cx+span*.20,crownY-4*scale,rx,crownY+7*scale,rx,ry);
  };
  ctx.lineCap='round';ctx.strokeStyle='#171a1c';ctx.lineWidth=9*scale;band();ctx.stroke();
  ctx.strokeStyle='#51585a';ctx.lineWidth=4.7*scale;band();ctx.stroke();
  cup(rx,ry,.10,false);drawBody();cup(lx+3*scale,ly,-.12,true);
}

const garmentShapes={
  walk:{
    apron:'M56 80Q64 87 72 88L90 86Q94 80 98 77L99 85Q95 92 91 94Q95 108 103 119Q85 134 55 130L60 110L70 105L65 92L56 86Z',
    coat:'M36 76Q48 84 61 84L72 80Q89 83 103 72L108 81L103 89Q101 107 105 120Q77 138 44 129L47 115Q56 119 65 110Q69 101 62 99Q52 103 42 96Z',pocket:[81,111]},
  feed:{
    apron:'M58 95Q61 90 67 85L73 83L69 99Q78 113 91 110L99 92L106 89L102 105Q97 111 98 116L113 135Q94 148 57 142L67 116Z',
    coat:'M41 87Q46 99 54 99Q61 93 68 90L67 100Q78 108 89 105Q98 101 104 93Q112 106 124 103L130 124L122 138Q86 150 45 141L37 133Z',pocket:[84,124]},
  book:{
    apron:'M34 92L42 96L45 111L57 132L67 138L69 144L49 140L37 131L34 118Z',
    coat:'M25 89Q33 94 43 91L45 97L37 102Q52 104 55 117L60 130L68 141Q46 144 33 135L23 117Z',pocket:null},
  sleep:{
    apron:'M22 96L31 101L43 105L58 114L65 124L54 130L32 122L21 111Z',
    coat:'M16 86Q25 95 34 95L50 110Q59 118 72 126L58 133Q33 127 20 115Z',pocket:[38,116]},
  door:{
    apron:'M66 104L76 95L82 96L73 111L99 122L91 136L70 144L48 141L54 124Z',
    coat:'M50 86L64 82Q70 96 89 109L112 119L99 136L75 147L46 143L40 128Z',pocket:[69,128]}
};
function garment(c,id,kind,size){
  if(id!=='apron'&&id!=='raincoat')return;
  const shape=garmentShapes[kind],apron=id==='apron';
  c.save();c.scale(size/172,size/172);c.lineJoin='round';c.lineCap='round';
  const path=new Path2D(apron?shape.apron:shape.coat);
  c.fillStyle=apron?'#ecd698':'#e9b85b';c.strokeStyle='#4e5433';c.lineWidth=2.5;c.fill(path);c.stroke(path);
  if(shape.pocket){
    c.save();c.clip(path);c.translate(...shape.pocket);
    if(apron){
      const pocket=new Path2D('M-10 -3Q-2 -1 8 -5L8 3Q2 10 -8 5Z');
      c.fillStyle='#efbb90';c.fill(pocket);c.lineWidth=1.6;c.stroke(pocket);
      c.fillStyle='#749351';c.beginPath();c.ellipse(0,0,3,1.7,-.6,0,Math.PI*2);c.fill();
    }else{
      c.strokeStyle='#aa854a';c.lineWidth=1.7;c.beginPath();c.moveTo(-4,-26);c.lineTo(-1,13);c.stroke();
      for(const y of [-13,-3,7]){c.fillStyle='#866b44';c.beginPath();c.arc(2,y,1.7,0,Math.PI*2);c.fill();}
    }
    c.restore();
  }
  c.restore();
}
function hat(c,id,anchors,size){
  if(!['leaf-hat','berry-beret','violet-bow','moon-crown'].includes(id))return;
  const [left,,right,,crown]=anchors,span=(right-left)*.98*size/172;
  const x=(left+(right-left)*.51)*size/172,y=crown*size/172;
  c.save();c.translate(x,y);c.rotate(-.085);
  if(id==='violet-bow')drawShopItem(c,id,-span*.58,-span*.17,span*.54);
  else if(id==='moon-crown')drawShopItem(c,id,-span*.39,-span*.54,span*.76);
  else drawShopItem(c,id,-span*.52,-span*.52,span);
  c.restore();
}

function sheetMask(c,anchors,size){
  const [left,ly,right,ry,top]=anchors.map(n=>n*size/172);
  const span=right-left;
  c.save();c.translate((left+right)/2,(ly+ry)/2);
  c.rotate(Math.atan2(ry-ly,span));c.scale(span,span);
  const cap=Math.max(-.42,Math.min(-.2,(top-(ly+ry)/2)/span+.09));
  const sheet=new Path2D();
  sheet.moveTo(-.50,-.04);sheet.quadraticCurveTo(-.51,cap,-.25,cap);
  sheet.bezierCurveTo(.06,cap-.04,.51,cap-.03,.52,-.02);
  sheet.bezierCurveTo(.57,.40,.34,.59,.04,.59);
  sheet.bezierCurveTo(-.31,.61,-.54,.39,-.50,-.04);sheet.closePath();
  for(const [x,y,rx,ry] of [[-.34,0,.105,.15],[.36,0,.105,.15],[.04,.25,.075,.047],[.045,.42,.205,.056]]){
    sheet.moveTo(x+rx,y);sheet.ellipse(x,y,rx,ry,0,0,Math.PI*2);sheet.closePath();
  }
  c.fillStyle='#fbfaf0';c.fill(sheet,'evenodd');c.lineWidth=.018;c.strokeStyle='#404737';c.stroke(sheet);c.restore();
}

export function drawCharacter(ctx,drawBody,g,x,y,size,anchors,facing=1,kind='walk'){
  ctx.save();ctx.translate(x,y);
  if(facing<0){ctx.translate(size,0);ctx.scale(-1,1);}
  const {head,body,face}=g.save.wardrobe??{head:g.save.outfit,body:null};
  const paint=()=>{drawBody(0,0,size);garment(ctx,body,kind,size);if(face==='sheet-mask')sheetMask(ctx,anchors,size);};
  if(head==='headphones')headphones(ctx,anchors,size,paint);
  else{paint();hat(ctx,head,anchors,size);}
  ctx.restore();
}

export function referencePose(ctx,image,g,kind,x,y,size){
  const frame=Math.floor(g.clock*10)%30,cell=kind*30+frame;
  const paint=(dx,dy,w)=>ctx.drawImage(image,(cell%10)*172,Math.floor(cell/10)*172,172,172,dx,dy,w,w);
  drawCharacter(ctx,paint,g,x,y,size,roomAnchors[kind][frame],1,['sleep','book','door'][kind]);
}
