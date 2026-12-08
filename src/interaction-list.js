import {MENU,isHungry} from './model.js';

const perPage=5,top=94,rowHeight=65;
export function menuPoint(g,x,y){
 const start=Math.floor(g.cursor/perPage)*perPage;
 if(x>=326&&x<=456&&y>=40&&y<=85)return {index:start===0?perPage:0,open:false};
 const row=Math.floor((y-top)/rowHeight);
 if(x<23||x>457||row<0||row>=perPage||(y-top)%rowHeight>57||start+row>=MENU.length)return null;
 return {index:start+row,open:true};
}
export function drawInteractionList(g,{box,text,status,footer}){
 status(g,'互动');
 const start=Math.floor(g.cursor/perPage)*perPage,pages=Math.ceil(MENU.length/perPage);
 text('想做什么？',28,64,25,'#30472d','left',700);
 box(335,47,116,32,16,'#e3edcd','#bdcfa6');
 text((start/perPage+1)+' / '+pages+'　换页',393,64,15,'#456139','center',600);
 MENU.slice(start,start+perPage).forEach((label,i)=>{
  const index=start+i,sel=index===g.cursor,y=top+i*rowHeight;
  box(23,y,434,57,13,sel?'#dcecb6':'#faf9eb',sel?'#74954d':'#cad4b1');
  if(sel)box(24,y+13,4,30,2,'#52713b');
  text(index===2&&isHungry(g.save)?'找点吃的':label,47,y+29,23,'#30472d','left',sel?700:500);
  if(sel)text('›',430,y+27,25,'#52713b','center',650);
 });
 footer(['选择','确认','返回']);
}
