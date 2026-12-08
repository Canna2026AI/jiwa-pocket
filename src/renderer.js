import {drawInteractionCarousel} from './interaction-carousel.js';
import {drawDrowsy} from './drowsy.js';
import {drawAdoption} from './adoption.js';
import {drawMeeting} from './meeting-view.js';
import {drawPond} from './pond-view.js';
import {createShopView} from './shop-view.js';
import {drawShopItem} from './shop-art.js';
import {shopLevel,CATALOG,PRODUCTS,ANTIDOTE_ID} from './shop-catalog.js';
import {drawCharacter,referencePose} from './character.js';
import {walkPosition} from './movement.js';
import {drawFeeding} from './feeding-view.js';
import {MAKE_PRESSES,RECIPES,INGREDIENTS,MEALS,roomPose,DAWN_SECONDS,ANTIDOTE_SECONDS} from './model.js';
export const W=480,H=480;
const C={ink:'#172218',muted:'#7b8a67',pale:'#eef3dc',green:'#d7eaa5',lime:'#a8d650',pink:'#f1a8bb',white:'#fbfcf4',line:'#b9caa0'};
const doorFrog={x:382,y:235,size:96};
export const antidoteCard={x:145,y:350,w:190,h:66};
const scenes={day:'周末白天',night:'周末凌晨'};
export function createRenderer(canvas,assets){
 const c=canvas.getContext('2d');
 const box=(x,y,w,h,r=12,fill=C.white,stroke=null)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}};
 const text=(s,x,y,size=18,color=C.ink,align='left',weight=500)=>{c.font=`${weight} ${size}px "PingFang SC", "Microsoft YaHei", sans-serif`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);};
 const sprite=(i,x,y,w,h=w)=>{const im=assets.sprites;const sw=im.width/4,sh=im.height/3;c.drawImage(im,(i%4)*sw,Math.floor(i/4)*sh,sw,sh,x,y,w,h);};
 const tile=(image,index,cols,rows,x,y,w,h=w)=>{const sw=image.width/cols,sh=image.height/rows;c.drawImage(image,(index%cols)*sw,Math.floor(index/cols)*sh,sw,sh,x,y,w,h);};
 const pose=(i,x,y,w,h=w)=>tile(assets.actions,i,4,4,x,y,w,h);
 const food=(i,x,y,w,h=w)=>tile(assets.food,i,4,3,x,y,w,h);
 const dish=(index,x,y,size)=>tile(assets.orders,index,3,1,x,y,size);
 function ingredient(i,x,y,size){
  if(i!==5){food([4,3,5,1,7][i],x,y,size);return;}
  c.save();c.translate(x,y);c.scale(size/48,size/48);
  const bag=new Path2D('M13 5 L34 5 L31 12 Q39 23 40 39 Q30 44 9 40 Q8 28 16 13 Z');
  c.fillStyle='#f3dec2';c.strokeStyle='#76644e';c.lineWidth=1.8;c.fill(bag);c.stroke(bag);
  c.stroke(new Path2D('M15 11 L32 11 M25 34 L25 19 M25 27 Q16 27 18 21 Q24 22 25 27 M25 24 Q26 18 32 17 Q32 23 25 24'));
  c.restore();
 }
 const environment=(image,i)=>tile(image,i,2,2,0,0,W,H);
 function walkingFrog(g,feetX,feetY,size,facing,moving){
  const step=moving?Math.floor(g.clock*6)%2:0;
  const draw=(x,y,w)=>food(10+step,x,y,w);
  drawCharacter(c,draw,g,feetX-size*.46,feetY-size*.935,size,[32,63,121,49,16],facing);
 }
 const line=(x1,y1,x2,y2,color=C.line)=>{c.beginPath();c.strokeStyle=color;c.lineWidth=1;c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();};
 const bar=(x,y,w,value,color=C.lime)=>{box(x,y,w,9,5,'#d9e2ca');box(x,y,w*Math.max(.01,value/100),9,5,color);};
 function status(g,title){box(0,0,W,34,0,C.green);text(title,15,18,17);line(0,34,480,34,'#8ca868');sprite(11,340,0,30,30);text(String(g.save.coins),373,18,16);box(443,11,23,12,3,null,C.ink);box(446,14,15,6,1,C.ink);}
 function footer(labels,active=-1){box(0,438,W,42,0,C.green);line(0,438,W,438,'#9cb37a');for(let i=0;i<3;i++){const x=i*160;if(i>0)line(x,438,x,480,'#a5b887');if(i===active)box(x+4,442,152,34,8,'#eaf5ce');text((i===active?'▸ ':'')+labels[i],x+80,459,18,C.ink,'center',i===active?650:500);}}
 const shopView=createShopView({c,box,text,food,status,footer,environment,assets});
 function heading(s,sub){text(s,240,65,27,C.ink,'center',650);if(sub)text(sub,240,97,15,C.muted,'center');}
 function room(g){
  const action=roomPose(g);
  const idx=action==='sleep'||g.save.scene==='night'?1:0;
  environment(assets.rooms,idx);
  if(action==='door'){
   // The door panel occupies the far-right wall. Both front paws overlap it.
   c.save();c.shadowColor='#32403660';c.shadowBlur=3;c.shadowOffsetX=3;
   referencePose(c,assets.motion,g,2,doorFrog.x,doorFrog.y,doorFrog.size);c.restore();
  }else if(action==='hungry'){
   const beat=g.clock%1.1,frame=beat<.55?0:1;
   const sob=Math.sin(g.clock*13);
   c.save();c.translate(259,267);c.scale(1+sob*.018,1-sob*.027);
   drawCharacter(c,(x,y,w)=>c.drawImage(assets.cry,frame*220,0,220,180,x,y,w,w*180/220),g,-66,-95,132,[76,35,147,26,10]);
   c.restore();
   for(let i=0;i<2;i++){
    const fall=(g.clock*1.45+i*.47)%1;
    c.save();c.globalAlpha=(1-fall)*.9;c.fillStyle='#74e4ed';c.strokeStyle='#27575a';c.lineWidth=1;
    c.beginPath();c.ellipse(242+i*61+fall*2,203+32*fall*fall,2.6,3.8,0,0,Math.PI*2);c.fill();c.stroke();c.restore();
   }
   box(137,125,202,37,16,'#fffbeaef','#a5b489');
   text('咕咕… 点我喂食',238,144,17,'#425733','center',650);
  }else if(action==='sleep'){
   referencePose(c,assets.motion,g,0,200,175,120);
  }else{
   // The empty seat has a printed book. Cover it with the seat cushion while the frog is reading.
   c.save();c.translate(121,378);c.rotate(-.24);
   const cushion=c.createRadialGradient(-4,-5,1,0,0,39);cushion.addColorStop(0,'#829647');cushion.addColorStop(1,'#657e36');
   c.fillStyle=cushion;c.beginPath();c.ellipse(0,0,34,19,0,0,Math.PI*2);c.fill();c.restore();
   if(action==='drowsy'){
    drawDrowsy(c,g);
    const drift=(g.clock%2.6)/2.6;
    c.save();c.globalAlpha=Math.sin(Math.PI*drift);
    text('困…',174+drift*8,303-drift*17,16,'#e5efd9','center',650);c.restore();
   }else referencePose(c,assets.motion,g,1,55,274,128);
  }
  if(g.petTime>0&&action==='book'){box(189,145,145,35,17,'#fffff1ed');text('呱，收到你的爱。',261,163,15,C.ink,'center');}

 }
 function location(g){
  if(g.mode==='park'){drawPond(g,{c,box,text,walkingFrog,hero:assets.hero});return;}
  environment(assets.world,0);
  if(g.mode==='travel'){
   const p=walkPosition(g);walkingFrog(g,p.x,p.y,34+p.y*.071,p.facing,true);
  }else{
   const names=['调饮小店','呱呱商店','荷塘挑战','回家发呆'];const points=[[107,196],[369,187],[358,345],[110,380]];
   points.forEach(([x,y],i)=>{box(x-63,y-18,126,36,18,i===g.cursor?'#e8f7bff2':'#ffffefdb',i===g.cursor?'#517831':'#dae1c7');text((i===g.cursor?'▸ ':'')+names[i],x,y+1,16,C.ink,'center',650);});
   const p=walkPosition(g);walkingFrog(g,p.x,p.y,34+p.y*.071,p.facing,false);
  }
 }
 function toast(g){if(g.toastTime<=0||!g.toast)return;box(23,392,434,36,12,'#304515ee');text(g.toast,240,411,15,'#f6f8e9','center');}
 function draw(g){
 c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,W,H);box(0,0,W,H,0,C.pale);
 if(!g.powered){box(0,0,W,H,0,'#111a11');sprite(2,170,118,140,120);text('晚安，呱。',240,270,24,'#8fa87d','center');text('按侧边电源键，叫醒吉蛙。',240,308,15,'#59744d','center');return;}
 if(g.boot){drawAdoption(g,{c,box,text,cover:assets.cover});return;}
 if(g.mode==='home'){
  room(g);status(g,scenes[g.save.scene]);text(`第 ${String(g.save.day).padStart(2,'0')} 天`,238,18,15,C.ink,'center');footer(['喂食','互动',roomPose(g)==='hungry'?'找吃的':'睡觉'],g.cursor);
 }else if(g.mode==='menu'){
  drawInteractionCarousel(g,{c,box,text,status,footer});
 }else if(g.mode==='meeting'){
  drawMeeting(g,{c,box,text,status,footer});
 }else if(['map','travel','park'].includes(g.mode)){
  location(g);status(g,g.mode==='park'?'荷塘挑战':g.mode==='travel'?'出发啦 · 一起走走':'呱呱小镇');
  footer(g.mode==='park'?['回小镇',g.pond.phase==='failed'?'再闯一次':g.pond.phase==='ascent'?'点按继续':'蓄力跳',['splash','failed'].includes(g.pond.phase)?'回广场':'回家']:g.mode==='travel'?['','走路中…','回家']:['选地点','去这里','回家']);
 }else if(g.mode==='orders'){
  environment(assets.world,2);box(10,43,460,377,20,'#f4f8e9ed');status(g,'调饮小店');heading('今日订单','依配方制作，三星解锁下一单。');
  RECIPES.forEach((r,i)=>{const y=120+i*77,locked=i>=g.save.unlocked;box(23,y,434,67,14,i===g.cursor?'#dfedbb':C.white,i===g.cursor?'#7b9b42':C.line);dish(i,35,y+4,60);text(`0${i+1}`,106,y+21,13,C.muted);text(r.name,106,y+44,21,locked?'#99a38b':C.ink);text(locked?'未解锁':`${r.reward} 金币`,431,y+35,17,locked?'#9da790':C.ink,'right');});footer(['选订单','接单','小镇']);
 }else if(g.mode==='ingredients'){
  environment(assets.world,2);box(10,43,460,377,20,'#f4f8e9ed');status(g,'调饮小店 · 选配料');text(RECIPES[g.order].name,240,59,22,C.ink,'center',650);text('配方：'+RECIPES[g.order].items.map(i=>INGREDIENTS[i]).join(' + '),240,88,16,C.muted,'center');
  for(let i=0;i<3;i++){const x=91+i*105;box(x,109,88,68,12,'#fffdf4','#b7c5a3');if(g.selected[i]!==undefined){ingredient(g.selected[i],x+23,110,42);text(INGREDIENTS[g.selected[i]],x+44,162,14,C.ink,'center',650);}else text('+',x+44,143,30,'#bec9aa','center');}
  INGREDIENTS.forEach((s,i)=>{const x=21+(i%3)*153,y=193+Math.floor(i/3)*79;const chosen=g.selected.includes(i);box(x,y,139,67,13,i===g.cursor?'#e2efbf':C.white,i===g.cursor?'#70962e':'#ced8bd');ingredient(i,x+9,y+7,50);text((chosen?'✓ ':'')+s,x+88,y+35,18,chosen?'#849a65':C.ink,'center',600);});footer(['选原料','加入','撤回']);
 }else if(g.mode==='shake'){
  const recipe=RECIPES[g.order];status(g,'调饮小店 · '+recipe.action);heading(recipe.name,'按黄键'+recipe.action+'，共 '+MAKE_PRESSES+' 次');
  c.save();c.translate(240,205);c.rotate(Math.sin(g.modeTime*18)*.10*(g.modeTime<.3?1:0));dish(g.order,-85,-85,170);c.restore();
  for(let i=0;i<MAKE_PRESSES;i++)box(85+i*53,300,46,14,7,i<g.shakes?'#79a448':'#d6e1c5');
  text(g.shakes+' / '+MAKE_PRESSES+' 次',240,345,22,C.ink,'center',700);
  footer([recipe.action,recipe.action,'重选']);
 }else if(g.mode==='recipeFailed'){
  const t=g.modeTime;status(g,'调饮小店 · 订单失败');heading('配料放错啦','这份'+RECIPES[g.order].name+'制作失败');
  c.save();c.translate(240+Math.sin(t*35)*9*Math.exp(-t*4),208);c.rotate(-.15);c.globalAlpha=.65;dish(g.order,-69,-69,138);c.restore();
  for(let i=0;i<5;i++){const f=(t*.72+i*.21)%1;c.save();c.globalAlpha=(1-f)*.5;c.fillStyle='#a49c95';c.beginPath();c.arc(210+i*14+8*Math.sin(f*5+i),171-38*f,5+8*f,0,7);c.fill();c.restore();}
  box(284,226,42,42,21,'#a95d5c');text('×',305,247,32,'#fffaf0','center',700);
  text('本单收益  0 金币',240,299,21,'#865749','center',650);
  box(120,332,240,59,16,'#e1edc0','#91aa68');text('重新配料',240,362,20,C.ink,'center',700);
  footer(['','重做这单','回订单']);
 }else if(g.mode==='result'){
  status(g,'调饮小店 · 成品');heading(RECIPES[g.order].name+'做好啦！');
  dish(g.order,158,105,164);text('★★★',240,284,33,'#bf8f21','center',700);
  box(24,327,208,63,16,'#e2edc5','#8fa669');box(248,327,208,63,16,'#fff6db','#c2b98e');
  text('卖出 · '+g.reward+' 金币',128,359,20,C.ink,'center',700);text('保留到仓库',352,359,20,C.ink,'center',650);
  footer(['卖出','保留','']);
 }else if(g.mode==='pantry'){
  status(g,'成品仓库');heading('做好的点心');
  PRODUCTS.forEach((product,i)=>{
   const y=102+i*82,n=g.save.inventory[product.id]??0;
   box(22,y,436,70,14,g.cursor===i?'#e1edc4':C.white,g.cursor===i?'#839e5f':C.line);dish(i,36,y+4,62);
   text(product.name,116,y+35,21,C.ink,'left',650);text('× '+n,430,y+35,20,n?'#49713b':C.muted,'right',650);
  });
  text('制作后选择「保留」，就会放在这里。',240,386,16,C.muted,'center');
  footer(['下一份','取出喂食','返回']);
 }else if(['shop','wardrobe','collection','warehouse'].includes(g.mode)){
  shopView.draw(g);
 }else if(g.mode==='feed'){
  drawFeeding(g,{c,assets,box,text,food,pose,environment,status,footer});
 }else if(g.mode==='sleep'){
  const full=g.save.energy===100;
  room(g);status(g,full?'睡饱啦':'休息中');
  box(94,340,292,78,18,'#f7f8e9f5','#a7bd8a');
  text(full?'睡饱啦，确认起床？':'精力 '+Math.floor(g.save.energy)+' / 100',240,361,19,C.ink,'center',650);
  if(full)text('按黄键起床',240,394,17,'#617448','center',600);
  else bar(119,389,242,g.save.energy);
  footer(['','确认起床','']);
 }else if(g.mode==='waking'){
  const t=Math.min(1,g.modeTime/DAWN_SECONDS);
  const smooth=v=>{const s=Math.max(0,Math.min(1,v));return s*s*(3-2*s);};
  const day=smooth((t-.06)/.88),rise=smooth((t-.16)/.29);
  environment(assets.rooms,1);
  c.save();c.globalAlpha=day;environment(assets.rooms,0);c.restore();
  const glow=c.createRadialGradient(374,213,0,374,213,95+day*360);
  glow.addColorStop(0,'#fff6b3');glow.addColorStop(.38,'#ffeaa785');glow.addColorStop(1,'#ffe8a100');
  c.save();c.globalAlpha=.37*Math.sin(Math.PI*t);c.fillStyle=glow;c.fillRect(0,34,480,404);c.restore();
  if(rise<1){
   c.save();c.globalAlpha=1-rise;referencePose(c,assets.motion,g,0,200,175,120);c.restore();
  }
  const hop=smooth((t-.48)/.48);
  if(rise>0){c.save();c.globalAlpha=rise;
   walkingFrog(g,256-136*hop,273+106*hop-69*Math.sin(Math.PI*hop),91+14*hop,-1,hop>0&&hop<1);c.restore();}
  status(g,'清晨');footer(['','起床中…','']);
 }else if(g.mode==='poisoned'){
  room(g);status(g,'毒蘑菇 · 吉蛙中毒了');
  const rare=g.save.inventory[ANTIDOTE_ID]>0;
  const bottle=(x,y,size)=>rare?drawShopItem(c,ANTIDOTE_ID,x,y,size):c.drawImage(assets.antidote,x,y,size,size);
  if(g.antidotePhase==='waiting'){
   footer(['','取解药','']);
  }else if(g.antidotePhase==='ready'){
   const {x,y,w,h}=antidoteCard;box(x,y,w,h,17,rare?'#f5eafa':'#f3ffdb',rare?'#976bad':'#71954e');
   bottle(x+15,y+6,54);text(rare?'月露解药':'喂解药',x+122,y+34,20,C.ink,'center',650);
   footer(['','确认解毒','']);
  }else{
   const t=Math.min(1,g.modeTime/ANTIDOTE_SECONDS),reach=Math.min(1,t/.48);
   const x=220+188*reach,y=373-106*reach-35*Math.sin(reach*Math.PI);
   c.save();c.globalAlpha=Math.min(1,(1-t)/.18);c.translate(x,y);c.rotate(reach*1.1);
   bottle(-22,-30,46);c.restore();
   if(t>.45&&t<.88){
    const drop=(t-.45)/.43;
    c.fillStyle='#8feabc';c.beginPath();c.arc(424+10*drop,260+26*drop,4*(1-.55*drop),0,Math.PI*2);c.fill();
   }
   footer(['','喝解药中…','']);
  }
 }else if(g.mode==='stats'){
  status(g,'蛙蛙档案');
  const level=shopLevel(g.save);
  box(24,49,432,112,17,'#f8f8e8','#c1ceac');
  drawCharacter(c,(x,y,w)=>food(10,x,y,w),g,43,61,98,[32,63,121,49,16]);
  text('吉蛙 · 发呆练习生',160,82,22,C.ink,'left',700);
  text('商店 Lv.'+level+(g.save.showcase?' · 满级展示':''),160,116,17,'#597247','left',650);
  [['精力',g.save.energy],['饱腹',g.save.hunger],['快乐',g.save.happy]].forEach(([s,v],i)=>{
    const y=192+i*31;text(s,49,y,17);bar(110,y-4,246,v,[C.lime,'#e3bd69',C.pink][i]);text(String(Math.round(v)),422,y,17,C.ink,'right');
  });
  box(24,279,432,145,15,'#e5edd3','#bdcba6');
  text('已获得图鉴',44,308,19,C.ink,'left',650);
  text(g.save.collected.length+' / '+CATALOG.length,433,308,25,'#48623b','right',750);
  text('在呱呱商店首次抽到一种物品，就收录一项。',44,350,16,'#637354');
  text('已卖出 '+g.save.completed+' 单 · 配方 '+g.save.unlocked+' / '+RECIPES.length,44,393,15,'#657954');
  footer(['','回家','返回']);
 }else if(g.mode==='camera'){
  g.camera?.draw(c,box,text,status,footer);
 }else if(g.mode==='album'){
  status(g,'机身相册 · '+g.album.length+' / 20');if(g.album.length){const im=g.album[g.cursor%g.album.length];c.drawImage(im,68,68,344,344);text(`${g.cursor+1} / ${g.album.length} · 点按查看大图`,240,425,15,C.muted,'center');}else{sprite(3,155,100,170,160);text('把喜欢的瞬间留下来。',240,285,22,C.ink,'center');text('从「互动 → 拍照」拍第一张合照',240,325,17,C.muted,'center');}footer(['下一张','查看照片','回家']);
 }
 toast(g);
 if(g.paused){box(0,0,W,H,0,'#24331cc0');text('暂停一下，呱。',240,200,26,'#f7f9ed','center');}
 }
 return {draw,sprite};
}
