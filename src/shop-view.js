import {CATALOG,DRAW_COST,LEVEL_POINTS,shopLevel,wardrobeItems} from './shop-catalog.js';
import {drawShopItem} from './shop-art.js';
import {drawCharacter} from './character.js';

const ink='#31432f',muted='#58694c',line='#b2bc92',cream='#fffbed',mint='#e0e9c6';
const tiers=[null,{light:'#e6eed0',deep:'#5a7652'},{light:'#f5dcce',deep:'#976657'},{light:'#e7def0',deep:'#81688d'}];
const shopTiles=[{x:20,y:70,w:440,h:236},{x:20,y:320,w:214,h:70},{x:246,y:320,w:214,h:70}];
function garmentCells(items){
  const w=78,gap=7,left=(480-(w+gap)*items.length+gap)/2;
  return items.map((item,i)=>({item,i,x:left+i*(w+gap),y:273,w,h:75}));
}
function collectionCells(){
  return CATALOG.map((item,i)=>{
    const same=CATALOG.filter(card=>card.level===item.level);
    return {item,i,x:103+116*same.indexOf(item),y:77+(item.level-1)*88,w:110,h:76};
  });
}
const inside=(x,y,b)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
export function shopPoint(g,x,y){
  if(y<35||y>=438)return null;
  if(g.mode==='shop'){
    if(g.shopReceipt){
      if(inside(x,y,{x:141,y:344,w:198,h:42}))return {key:'b'};
      if(inside(x,y,{x:155,y:393,w:170,h:35}))return {key:'a'};
      return null;
    }
    const cursor=shopTiles.findIndex(box=>inside(x,y,box));
    return cursor<0?null:{cursor,key:'b'};
  }
  if(g.mode==='wardrobe'){
    const found=garmentCells(wardrobeItems(g.save)).find(cell=>inside(x,y,cell));
    if(found)return {cursor:found.i,key:null};
    if(inside(x,y,{x:149,y:367,w:182,h:45}))return {key:'b'};
  }
  if(g.mode==='collection'){
    const found=collectionCells().find(cell=>inside(x,y,cell));
    if(found)return {cursor:found.i,key:null};
  }
  return null;
}
function ellipse(c,x,y,rx,ry,fill,stroke=null,width=1.6){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function icon(c,id,x,y,size,color=ink){
  c.save();c.translate(x,y);c.scale(size/32,size/32);c.strokeStyle=color;c.lineWidth=2;c.lineCap='round';c.lineJoin='round';
  const paths={
    hanger:'M12 9Q12 4 16 4Q21 4 20 8Q20 10 16 12V14L3 22Q1 24 4 25H28Q31 24 29 22L16 14',
    cards:'M5 7L20 4Q22 4 23 6L25 10M9 12Q9 10 11 10H26Q28 10 28 12V26Q28 28 26 28H11Q9 28 9 26ZM3 10L5 25',
    lock:'M10 14V11Q10 4 16 4Q22 4 22 11V14M8 14H24Q25 14 25 16V25Q25 27 23 27H9Q7 27 7 25V16Q7 14 8 14ZM16 19V22',
    star:'M16 2Q17.5 13 28 15Q18 17 16 29Q14 18 4 16Q14 14 16 2Z',
    chevron:'M12 9L19 16L12 23',tick:'M6 17L12 23L26 8'
  };
  c.stroke(new Path2D(paths[id]));c.restore();
}
function drawPack(c,box,text,x,y,w,tilt=0){
  c.save();c.translate(x,y);c.rotate(tilt);const f=w/140;c.scale(f,f);
  box(-70,-86,140,172,15,'#385343',ink);
  box(-64,-80,128,160,12,null,'#a8bd90');
  c.save();c.beginPath();c.roundRect(-61,-77,122,154,9);c.clip();
  for(let row=0;row<6;row++)for(let col=0;col<5;col++){
    const px=col*31-62+(row%2)*15,py=row*31-77;
    if((row+col)%2)ellipse(c,px,py,1.5,1.5,'#91a682');
    else icon(c,'star',px-3,py-3,6,'#92aa84');
  }
  c.restore();
  text('呱呱商店',0,-57,13,'#f3e6b5','center',650);
  ellipse(c,0,0,45,42,'#c4ce97','#e4deb0',2);
  ellipse(c,0,1,39,36,'#e7e8c8','#8c9e75',1);
  // A woodcut-like frog seal repeats on every unopened packet.
  const face=new Path2D('M-27 4Q-30 -3 -24 -10Q-23 -23 -13 -23Q-6 -22 -3 -17Q4 -19 10 -17Q17 -23 24 -16Q30 -12 27 -4Q33 14 19 18Q-1 25 -21 18Q-28 14 -27 4Z');
  c.fillStyle='#91b478';c.strokeStyle=ink;c.lineWidth=2.8;c.lineJoin='round';c.fill(face);c.stroke(face);
  ellipse(c,-14,-13,4.1,5.8,'#fffae4',ink);ellipse(c,17,-9,4.1,5.4,'#fffae4',ink);
  ellipse(c,-12.6,-12.5,1.7,3,ink);ellipse(c,18,-8.5,1.7,3,ink);
  c.strokeStyle=ink;c.lineWidth=2.2;c.lineCap='round';c.stroke(new Path2D('M-10 8Q1 14 12 6'));
  text('✦   ✦   ✦',0,57,12,'#e2d392','center',550);c.restore();
}

export function createShopView({c,box,text,food,status,footer,environment,assets}){
  const center=(s,x,y,size=16,color=ink,wt=550)=>text(s,x,y,size,color,'center',wt);
  const left=(s,x,y,size=16,color=ink,wt=550)=>text(s,x,y,size,color,'left',wt);
  function awning(g,title){
    environment(assets.world,3);box(0,35,480,404,0,'#f7f1daeF');
    for(let i=0;i<14;i++){
      const shade=i%2?'#e4cc83':'#f8ecc5';
      box(i*36-10,35,36,22,[0,0,11,11],shade);
    }
    status(g,title);
  }
  function buttonLabel(label,x,y,w,selected=false){
    box(x,y,w,38,18,selected?'#385b47':cream,selected?'#385b47':line);
    center(label,x+w/2,y+20,16,selected?'#fff9db':ink,650);
  }
  function shop(g){
    awning(g,'呱呱商店');
    if(g.shopReceipt){receipt(g);return;}
    const lvl=shopLevel(g.save);
    box(20,73,440,237,24,'#c4c7a7');
    box(20,70,440,236,24,'#f9f5df',g.cursor===0?'#527146':'#b5bc94');
    box(32,83,193,208,19,'#e7e3c5');
    c.save();c.beginPath();c.roundRect(32,83,193,208,19);c.clip();
    for(let i=0;i<14;i++){
      c.strokeStyle='#d7d5b3';c.lineWidth=1;c.beginPath();c.moveTo(-38+i*28,291);c.lineTo(62+i*28,83);c.stroke();
    }
    ellipse(c,123,269,63,8,'#bfbf9d');
    const shift=Math.sin(g.clock*1.6)*2;
    drawPack(c,box,text,112,185+shift,117,-.16);drawPack(c,box,text,138,180+shift,124,.10);
    c.restore();
    box(242,97,71,24,12,tiers[lvl].light);center('商店 Lv.'+lvl,277.5,110,13,tiers[lvl].deep,700);
    left('周末福袋',242,153,31,ink,750);
    left('每张卡藏着一份',244,188,16,muted);
    left('食物或穿戴物。',244,211,16,muted);
    buttonLabel('抽一张 · '+DRAW_COST+' 金币',241,243,185,g.cursor===0);
    for(const [i,id,label,detail] of [[1,'hanger','衣柜','换上新装'],[2,'cards','奖池图鉴','查看解锁物品']]){
      const b=shopTiles[i],sel=g.cursor===i;
      box(b.x,b.y,b.w,b.h,15,sel?'#e8edcf':'#fffae9',sel?'#537249':'#c6c8a3');
      ellipse(c,b.x+34,b.y+35,21,21,i===1?'#eed9c7':'#dce4cb');
      icon(c,id,b.x+20,b.y+21,28);
      left(label,b.x+66,b.y+24,19,ink,700);left(detail,b.x+66,b.y+47,13,muted);
      icon(c,'chevron',b.x+181,b.y+25,19,sel?'#486841':'#a0a88c');
    }
    center('做任务赚金币，再来抽下一张。',240,412,14,muted);
    footer(['挑选',g.cursor===0?'抽一张':'进入','回小镇']);
  }
  function receipt(g){
    const item=g.shopReceipt,t=Math.min(1,g.modeTime/.72),tint=tiers[item.level];
    const sx=Math.max(.035,Math.abs(Math.cos(t*Math.PI)));
    if(t>.5){
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,tick=Math.min(1,(t-.5)*2);
        const x=240+Math.cos(a)*(119+tick*23),y=198+Math.sin(a)*(91+tick*29);
        if(i%2)icon(c,'star',x-4,y-4,10,i%3?'#bd8f59':'#8aab86');
        else ellipse(c,x,y,2.5,2.5,tint.deep);
      }
    }
    c.save();c.translate(240,190+16*(1-t));c.rotate((1-t)*-.12);c.scale(sx,1);
    if(t<.5)drawPack(c,box,text,0,0,167);
    else{
      box(-102,-116,204,239,17,'#c8c7a9');
      box(-104,-120,208,239,17,cream,'#7a8969');
      box(-96,-112,192,223,13,null,'#d3d2b0');
      left('Lv.'+item.level,-81,-93,14,tint.deep,700);
      text(item.kind==='food'?'食物卡':'装饰卡',80,-93,13,muted,'right',600);
      ellipse(c,0,-17,64,57,tint.light);
      drawShopItem(c,item.id,-65,-79,130);
      center(item.name,0,68,25,ink,700);
      center(item.kind==='food'?'已放入厨房食材架':'已收进吉蛙的衣柜',0,94,13,muted);
    }
    c.restore();
    buttonLabel(item.kind==='food'?'去喂吉蛙':'去衣柜试穿',141,347,198,true);
    center('收好，继续逛',240,409,14,muted);
    footer(['收好',item.kind==='food'?'去喂食':'去试穿','回商店']);
  }
  function wardrobe(g){
    awning(g,'呱呱商店 · 衣柜');
    const items=wardrobeItems(g.save),selected=items[g.cursor]??items[0];
    const wearing=selected&&g.save.wardrobe[selected.slot]===selected.id;
    const preview=selected?{...g,save:{...g.save,wardrobe:{...g.save.wardrobe,[selected.slot]:selected.id}}}:g;
    box(39,65,402,193,21,'#f7f1dc','#bcc6a1');
    ellipse(c,140,221,63,9,'#d7d5b8');ellipse(c,139,158,75,73,'#e2e7c5');
    drawCharacter(c,(x,y,w)=>food(10,x,y,w),preview,64,89,147,[32,63,121,49,16]);
    left(selected?'穿搭预览':'吉蛙的衣柜',238,110,23,ink,700);
    left(selected?selected.name:'衣架还空着',239,149,19,ink,650);
    left(selected?(selected.slot==='head'?'头饰':'衣服')+' · '+(wearing?'正穿着':'试穿中'):'抽到装饰后就能换装。',239,181,14,muted);
    for(const cell of garmentCells(items)){
      const {item,x,y,w,h}=cell,sel=selected===item;
      box(x,y,w,h,11,sel?'#e2edc6':cream,sel?'#69884f':'#c7cba8');
      drawShopItem(c,item.id,x+(w-47)/2,y+3,47);center(item.name,x+w/2,y+59,12,ink,sel?700:550);
      if(g.save.wardrobe[item.slot]===item.id){
        ellipse(c,x+w-11,y+11,7,7,'#537457');icon(c,'tick',x+w-17,y+5,12,'#fffae9');
      }
    }
    if(!items.length)center('周末福袋里藏着帽子、耳机和新衣服。',240,308,16,muted);
    buttonLabel(selected?(wearing?'脱下这件':'穿上这件'):'回商店',149,369,182,true);
    footer(['下一件',selected?(wearing?'脱下':'穿戴'):'回商店','回商店']);
  }
  function collection(g){
    awning(g,'呱呱商店 · 奖池图鉴');
    const lvl=shopLevel(g.save),cells=collectionCells(),current=CATALOG[g.cursor]??CATALOG[0];
    for(let tier=1;tier<=3;tier++){
      const y=77+(tier-1)*88,open=lvl>=tier,tint=tiers[tier];
      box(19,y,76,76,13,open?tint.light:'#e3e2d4',open?null:'#c4c4b2');
      center('Lv.'+tier,57,y+27,19,open?tint.deep:muted,750);center(open?'已开放':'未解锁',57,y+52,13,muted);
    }
    for(const {item,x,y,w,h} of cells){
      const open=g.save.collected.includes(item.id),sel=current===item;
      box(x,y,w,h,11,sel?'#ecf3d3':cream,sel?'#628547':'#d1d0b3');
      if(open)drawShopItem(c,item.id,x+(w-57)/2,y-2,57);
      else icon(c,'lock',x+(w-25)/2,y+12,25,muted);
      center(open?item.name:'未收录',x+w/2,y+61,13,open?ink:muted,sel?700:550);
    }
    box(19,347,442,75,13,'#eef0dc','#c4caaa');
    const owned=current.kind==='food'?(g.save.inventory[current.id]??0):g.save.owned.includes(current.id);
    const found=g.save.collected.includes(current.id);
    left(found?current.name:'未收录图鉴',34,369,18,ink,700);
    text(lvl<current.level?'累计 '+LEVEL_POINTS[current.level-1]+' 个任务解锁':!found?'抽到后收录':current.kind==='food'?'已收录 · 库存 ×'+owned:'已收录',445,369,14,tiers[current.level].deep,'right',650);
    left(found?current.desc:'从这一等级的福袋中抽到它，即可打开图鉴。',34,399,14,muted);
    footer(['下一张','回商店','回商店']);
  }
  return {draw(g){if(g.mode==='shop')shop(g);else if(g.mode==='wardrobe')wardrobe(g);else collection(g);}};
}
