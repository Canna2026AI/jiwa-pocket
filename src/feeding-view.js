import {drawCharacter} from './character.js';
import {feedingMotion,mealOrigin,MOUTH,PREP_END,REACH_FOOD,PULL_START,REACH_MOUTH,SWALLOW,clampUnit} from './movement.js';
import {getFeedMenu,MEALS} from './shop-catalog.js';
import {drawShopItem} from './shop-art.js';
import {drawCounter,drawStation} from './feeding-stations.js';

const directions={
  'stored-tea':['成品仓库','取出一杯奶茶','从仓库取出奶茶'],
  'stored-cake':['成品仓库','取出一块小蛋糕','从仓库取出小蛋糕'],
  'stored-cookie':['成品仓库','取出一块饼干','从仓库取出饼干'],
  bake:['小厨房','烤一盘草莓饼干','饼干烤好啦，拉出烤盘'],
  pick:['草莓园','摘一颗熟草莓','轻轻摘下红草莓'],
  brew:['茶水间','泡一杯清香茶','倒入热水，茶香出来了'],
  dig:['小菜园','拔一朵蘑菇','松松泥土，拔出蘑菇'],
  toast:['小厨房','做蜂蜜吐司','吐司烤好了，淋上蜂蜜'],
  blend:['小厨房','打草莓牛乳','草莓和鲜奶一起搅匀'],
  simmer:['小厨房','煮南瓜浓汤','南瓜煮软了，搅一搅'],
};
const heads=[[35,67,132,49,21],[33,66,132,48,19],[36,67,131,50,22],[34,65,132,50,22]];
const perPage=4;
function strip(menu,cursor){
  const pages=Math.ceil(menu.length/perPage),page=Math.floor(cursor/perPage);
  const inset=pages>1?35:9;
  return {page,pages,inset,width:(480-inset*2)/perPage,start:page*perPage};
}
export function feedControlAt(g,x,y){
  if(g.mode!=='feed'||g.feedPhase!=='idle'||!g.powered||g.paused)return null;
  const menu=getFeedMenu(g.save),{page,pages,inset,width,start}=strip(menu,g.cursor);
  if(y>=341&&y<=425){
    if(pages>1&&(x<inset||x>480-inset)){
      const next=(page+(x<inset?-1:1)+pages)%pages;
      return {type:'select',index:next*perPage,serve:false};
    }
    const i=Math.floor((x-inset)/width),index=start+i;
    if(i>=0&&i<perPage&&index<menu.length)return {type:'select',index,serve:true};
  }
  if(x>=10&&x<=470&&y>=83&&y<338)return {type:'serve',point:[x,y]};
  return null;
}
function paintFood(c,assets,food,item,x,y,size,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);
  if(Number.isInteger(item.dish)){
    const im=assets.orders,sw=im.width/3;
    c.drawImage(im,sw*item.dish,0,sw,im.height,-size/2,-size/2,size,size);
  }else if(item.stocked)drawShopItem(c,item.id,-size/2,-size/2,size,false);
  else if(item.poisonous)c.drawImage(assets.mushroom,-size/2,-size/2,size,size);
  else food(item.tile,-size/2,-size/2,size);
  c.restore();
}
function drawTongue(c,motion){
  const {tipX,tipY,reach}=motion;
  const [mx,my]=MOUTH,dx=tipX-mx,dy=tipY-my,length=Math.hypot(dx,dy);
  if(length<1)return;
  c.save();c.translate(mx,my);c.rotate(Math.atan2(dy,dx));
  // Draw one continuous ribbon from the open mouth to the sticky tip.
  const width=Math.min(1,length/17),bend=-11*reach;
  c.scale(1,width);
  c.beginPath();c.moveTo(0,-5);
  c.bezierCurveTo(length*.27,bend-9,length*.66,bend+1,length-4,-5.2);
  c.quadraticCurveTo(length+4,-7,length+4,0);
  c.quadraticCurveTo(length+3,7,length-5,5);
  c.bezierCurveTo(length*.66,bend+7,length*.27,bend+2,0,5);
  c.quadraticCurveTo(-4,1,0,-5);c.closePath();
  c.fillStyle='#ee527b';c.fill();c.strokeStyle='#683549';c.lineWidth=1.8;c.stroke();
  c.beginPath();c.moveTo(length*.14,bend*.5-2);
  c.quadraticCurveTo(length*.48,bend-1,length*.78,bend*.55);
  c.strokeStyle='#ff99aa';c.lineWidth=1.8;c.lineCap='round';c.stroke();
  c.restore();
}
const sipColors={brew:'#c38e4e',blend:'#ec9cae',simmer:'#efa949','stored-tea':'#bf895c'};
function serve(c,g,item,meal){
  if(g.feedTime<PREP_END)return;
  const motion=feedingMotion(g),{x,y,size,caught,reach,pull,liquid}=motion;
  if(liquid&&item.source!=='simmer')meal(...g.feedFrom,item.source==='stored-tea'?60:49);
  drawTongue(c,motion);
  if(!liquid){
    if(size<=.1)return;
    meal(x,y,size,-.16*Math.sin(Math.PI*pull));
    if(caught){
      // Curl the end over the near edge so the grip is visible on top of the food.
      const grip=clampUnit((g.feedTime-REACH_FOOD)/(PULL_START-REACH_FOOD));
      c.save();c.translate(x,y);c.rotate(-.16*Math.sin(Math.PI*pull));c.scale(size,size);
      c.beginPath();c.moveTo(.31,.03);c.quadraticCurveTo(.28,.24,.26-.35*grip,.21-.02*grip);
      c.lineCap='round';c.strokeStyle='#71344b';c.lineWidth=.095*grip;
      if(grip>0){c.stroke();c.strokeStyle='#f16a89';c.lineWidth=.059*grip;c.stroke();}
      c.restore();
    }
    return;
  }
  // A sip clings to the tip while the vessel stays at its own station.
  if(caught&&reach>.01){
    c.save();c.translate(x,y);c.scale(reach,reach);
    c.beginPath();c.moveTo(1,-7);c.quadraticCurveTo(8,-1,6,3);
    c.bezierCurveTo(2,10,-8,6,-6,0);c.quadraticCurveTo(-5,-3,1,-7);
    c.fillStyle=sipColors[item.source];c.fill();c.lineWidth=1.3;c.strokeStyle='#865b49';c.stroke();
    c.restore();
  }
}
export function drawFeeding(g,view){
  const {c,assets,box,text,food,pose,environment,status,footer}=view;
  const menu=getFeedMenu(g.save),running=g.feedPhase!=='idle';
  const chosen=running?MEALS[g.feedFood]:menu[g.cursor]??menu[0];
  const {source}=chosen, [location,action,preparation]=directions[source],garden=source==='pick'||source==='dig';
  const t=running?g.feedTime:0,p=clampUnit(t/PREP_END);
  const from=running?g.feedFrom:mealOrigin(source);
  if(garden)c.drawImage(assets.garden,0,0,480,480);
  else environment(assets.world,2);
  drawCounter(c,garden);
  const meal=(x,y,size,angle)=>paintFood(c,assets,food,chosen,x,y,size,angle);
  drawStation(c,source,p,running?t:g.clock,running,from,meal);
  let frame=12;
  if(t>=PREP_END-.12&&t<REACH_MOUTH)frame=13;
  else if(t>=REACH_MOUTH&&t<SWALLOW)frame=Math.floor((t-REACH_MOUTH)*5)%2?12:14;
  else if(t>=SWALLOW)frame=15;
  const bob=t>=REACH_MOUTH&&t<SWALLOW?Math.sin((t-REACH_MOUTH)*15)*1.8:0;
  drawCharacter(c,(x,y,w)=>pose(frame,x,y,w),g,235,80+bob,158,heads[frame-12],1,'feed');
  if(running)serve(c,g,chosen,meal);
  status(g,'喂吉蛙 · '+location);
  box(17,46,274,33,16,'#fffcedec','#b5b793');
  text('饱腹 '+Math.round(g.save.hunger)+'%   ·   快乐 '+Math.round(g.save.happy)+'%',154,64,16,'#435540','center',650);
  const sipping=source==='stored-tea'||source==='brew'||source==='blend'||source==='simmer';
  const verb=!running?'轻点'+(source==='pick'?'草莓株':source==='dig'?'泥土':'料理台')+' · '+action:
    t<PREP_END?preparation:t<REACH_FOOD?'咻，伸舌头！':t<PULL_START?(sipping?'尝一口！':'黏住啦！'):t<REACH_MOUTH?'收回来…':t<SWALLOW?(sipping?'咕嘟，咕嘟…':'啊呜，嚼一嚼…'):'吃好啦，谢谢你！';
  box(73,278,334,55,15,'#fffbe8f2','#b7b394');text(verb,240,295,17,'#465538','center',650);
  text(chosen.poisonous?'误食会中毒':chosen.name+'  ·  饱腹 +'+chosen.hunger+'%   快乐 +'+chosen.happy+'%',240,318,14,'#526640','center',600);
  const selected=menu.findIndex(m=>m.id===chosen.id);
  const {page,pages,inset,width,start}=strip(menu,selected<0?Math.min(g.cursor,menu.length-1):selected);
  box(0,338,480,100,0,'#f1f3dff8');
  if(pages>1){
    for(const [at,txt] of [[17,'‹'],[463,'›']]){
      box(at-13,359,26,46,12,'#dce8c1','#b4c39b');text(txt,at,380,27,'#516944','center',650);
    }
  }
  menu.slice(start,start+perPage).forEach((item,i)=>{
    const x=inset+i*width+3,w=width-6,center=x+w/2,active=item.id===chosen.id;
    box(x,345,w,77,12,active?'#e5f1bf':'#fffdf2',active?'#70944e':'#d2d7bf');
    paintFood(c,assets,food,item,center,365,39);
    text(item.name,center,392,15,'#33452f','center',active?700:550);
    text(item.poisonous?'会中毒':'饱 +'+item.hunger+'  乐 +'+item.happy,center,411,12,'#58694d','center',550);
    if(item.stocked)text('×'+(g.save.inventory[item.id]||0),x+w-5,357,13,'#497042','right',700);
  });
  footer(['选食物',running?(t<PREP_END?'准备中…':t<SWALLOW?'进食中…':'吃好啦'):'喂一口','回家']);
}
