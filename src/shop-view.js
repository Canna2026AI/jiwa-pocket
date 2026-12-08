import {CATALOG,DRAW_COST,S_CHANCE,shopLevel,wardrobeItems} from './shop-catalog.js';
import {drawShopItem,drawLockedShopItem} from './shop-art.js';
import {drawCharacter} from './character.js';

const ink='#31432f',muted='#58694c',line='#b2bc92',cream='#fffbed',mint='#e0e9c6';
const violet={light:'#edddf8',deep:'#74518a'};
const shelfButton={x:324,y:47,w:139,h:41};
const tiers=[null,{light:'#e6eed0',deep:'#5a7652'},{light:'#f5dcce',deep:'#976657'},{light:'#e7def0',deep:'#81688d'}];
const shopTiles=[{x:20,y:70,w:440,h:236},{x:20,y:320,w:214,h:70},{x:246,y:320,w:214,h:70}];
function garmentCells(items){
  const gap=6,w=Math.min(78,Math.floor((450+gap)/Math.max(1,items.length))-gap),left=(480-(w+gap)*items.length+gap)/2;
  return items.map((item,i)=>({item,i,x:left+i*(w+gap),y:273,w,h:75}));
}
const collectionCells=CATALOG.map((item,i)=>({
  item,i,x:16+(i%4)*114,y:104+Math.floor(i/4)*91,w:106,h:85,
}));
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
  if(g.mode==='collection'||g.mode==='warehouse'){
    if(g.mode==='warehouse'&&inside(x,y,shelfButton))return {cursor:CATALOG.length,key:'b'};
    const found=collectionCells.find(cell=>inside(x,y,cell));
    if(found)return {cursor:found.i,key:g.mode==='warehouse'&&g.cursor===found.i?'b':null};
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
function drawPack(c,image,x,y,w,tilt=0){
  c.save();c.translate(x,y);c.rotate(tilt);
  const h=w*image.height/image.width;
  c.shadowColor='#39472e42';c.shadowBlur=5;c.shadowOffsetY=3;
  c.drawImage(image,-w/2,-h/2,w,h);c.restore();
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
    drawPack(c,assets.pack,112,185+shift,117,-.16);drawPack(c,assets.pack,138,180+shift,124,.10);
    c.restore();
    box(242,97,71,24,12,tiers[lvl].light);center('商店 Lv.'+lvl,277.5,110,13,tiers[lvl].deep,700);
    left('周末福袋',242,153,31,ink,750);
    left('食物、装饰与解药',244,188,16,muted);
    left('S 级概率 '+Math.round(S_CHANCE*100)+'%',244,213,17,violet.deep,700);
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
    const item=g.shopReceipt,t=Math.min(1,g.modeTime/.72),tint=item.grade==='S'?violet:tiers[item.level];
    const rare=item.grade==='S',medicine=item.kind==='medicine',food=item.kind==='food';
    const sx=Math.max(.035,Math.abs(Math.cos(t*Math.PI)));
    if(t>.5){
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,tick=Math.min(1,(t-.5)*2);
        const x=240+Math.cos(a)*(119+tick*23),y=198+Math.sin(a)*(91+tick*29);
        if(i%2)icon(c,'star',x-4,y-4,10,rare?'#a371c4':i%3?'#bd8f59':'#8aab86');
        else ellipse(c,x,y,2.5,2.5,tint.deep);
      }
    }
    c.save();c.translate(240,190+16*(1-t));c.rotate((1-t)*-.12);c.scale(sx,1);
    if(t<.5)drawPack(c,assets.pack,0,0,167);
    else{
      box(-102,-116,204,239,17,rare?'#bc9bce':'#c8c7a9');
      box(-104,-120,208,239,17,rare?'#f9f1ff':cream,rare?'#966ab0':'#7a8969');
      box(-96,-112,192,223,13,null,rare?'#cfa9e0':'#d3d2b0');
      if(rare){
        box(-84,-105,51,25,12,'#80549b');center('S 级',-58,-92,15,'#fff7ff',750);
      }else left('Lv.'+item.level,-81,-93,14,tint.deep,700);
      text(medicine?'道具卡':food?'食物卡':'装饰卡',80,-93,13,muted,'right',600);
      ellipse(c,0,-17,64,57,tint.light);
      drawShopItem(c,item.id,-65,-79,130);
      center(item.name,0,68,25,ink,700);
      center(medicine?'已放入仓库 · 中毒时取用':food?'已放入厨房食材架':'已收进吉蛙的衣柜',0,94,13,muted);
    }
    c.restore();
    buttonLabel('继续抽卡 · '+DRAW_COST+' 金币',141,347,198,true);
    center(medicine?'去仓库查看':food?'去喂吉蛙':'去衣柜试穿',240,409,15,muted);
    footer([medicine?'去仓库':food?'去喂食':'去试穿','继续抽卡','回商店']);
  }
  function wardrobe(g){
    awning(g,'吉蛙的衣柜');
    const back=g.wardrobeFrom==='menu'?'回互动':g.wardrobeFrom==='warehouse'?'回仓库':'回商店';
    const items=wardrobeItems(g.save),selected=items[g.cursor]??items[0];
    const wearing=selected&&g.save.wardrobe[selected.slot]===selected.id;
    const preview=selected?{...g,save:{...g.save,wardrobe:{...g.save.wardrobe,[selected.slot]:selected.id}}}:g;
    box(39,65,402,193,21,'#f7f1dc','#bcc6a1');
    ellipse(c,140,221,63,9,'#d7d5b8');ellipse(c,139,158,75,73,'#e2e7c5');
    drawCharacter(c,(x,y,w)=>food(10,x,y,w),preview,64,89,147,[32,63,121,49,16]);
    left(selected?'穿搭预览':'吉蛙的衣柜',238,110,23,ink,700);
    left(selected?selected.name:'衣架还空着',239,149,19,ink,650);
    left(selected?(selected.slot==='face'?'面饰':selected.slot==='head'?'头饰':'衣服')+' · '+(wearing?'正穿着':'试穿中'):'抽到装饰后就能换装。',239,181,14,muted);
    for(const cell of garmentCells(items)){
      const {item,x,y,w,h}=cell,sel=selected===item;
      box(x,y,w,h,11,sel?'#e2edc6':cream,sel?'#69884f':'#c7cba8');
      drawShopItem(c,item.id,x+(w-47)/2,y+3,47);center(item.name,x+w/2,y+59,12,ink,sel?700:550);
      if(g.save.wardrobe[item.slot]===item.id){
        ellipse(c,x+w-11,y+11,7,7,'#537457');icon(c,'tick',x+w-17,y+5,12,'#fffae9');
      }
    }
    if(!items.length)center('周末福袋里藏着帽子、耳机和新衣服。',240,308,16,muted);
    buttonLabel(selected?(wearing?'脱下这件':'穿上这件'):back,149,369,182,true);
    footer(['下一件',selected?(wearing?'脱下':'穿戴'):back,back]);
  }
  function collection(g){
    const warehouse=g.mode==='warehouse',current=CATALOG[g.cursor],save=g.save;
    const missing=CATALOG.length-save.collected.length;
    status(g,warehouse?'吉蛙仓库':'呱呱商店 · 奖池图鉴');
    left('福袋奖品',18,62,24,ink,750);
    left('已收集 '+save.collected.length+' / '+CATALOG.length+'　·　待解锁 '+missing,19,88,15,muted);
    if(warehouse){
      buttonLabel('自制点心架 ›',shelfButton.x,shelfButton.y,shelfButton.w,!current);
    }else text('商店 Lv.'+shopLevel(save),460,66,17,muted,'right',650);
    for(const {item,x,y,w,h} of collectionCells){
      const found=save.collected.includes(item.id),rare=item.grade==='S',selected=item===current;
      const border=selected?'#57733f':found?(rare?'#c1a3d2':'#bac7a2'):'#c9cebd';
      box(x,y,w,h,12,found?(rare?'#f4e9fa':cream):'#e9ebe3',border);
      if(selected)box(x+2,y+2,w-4,h-4,10,null,border);
      (found?drawShopItem:drawLockedShopItem)(c,item.id,x+(w-57)/2,y-3,57);
      if(rare){
        box(x+5,y+5,18,18,7,found?'#89629f':'#d1d3cd');
        center('S',x+14,y+14,12,found?'#fff6ff':'#5b6058',750);
      }
      center(item.name,x+w/2,y+54,15,found?ink:'#53594e',650);
      const quantity=save.inventory[item.id]??0;
      const state=!found?'待解锁':item.kind==='wear'?(save.wardrobe[item.slot]===item.id?'穿戴中':'已拥有'):'库存 ×'+quantity;
      center(state,x+w/2,y+73,13,found?(rare?violet.deep:muted):'#676d63');
    }
    const found=current&&save.collected.includes(current.id);
    const detail=!current?'保留的饮料和点心都在这里。':found?current.desc:'Lv.'+current.level+' 周末福袋可抽取';
    if(current?.grade==='S'){
      box(23,389,64,29,12,'#e9dbf1');center('S 级',55,404,16,violet.deep,750);
      left(detail,101,404,16,muted);
    }else left(detail,22,404,16,muted);
    let action='回商店';
    if(warehouse){
      if(!current)action='打开点心架';
      else if(!found)action='看来源';
      else if(current.kind==='wear')action='去试穿';
      else if(current.kind==='food'&&save.inventory[current.id])action='取出喂食';
      else action='查看';
    }
    footer(['下一件',action,warehouse?'回互动':'回商店']);
  }
  return {draw(g){if(g.mode==='shop')shop(g);else if(g.mode==='wardrobe')wardrobe(g);else collection(g);}};
}
