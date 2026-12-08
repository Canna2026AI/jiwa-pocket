// Small appliances and garden props are drawn at the same coordinates as the carried food.
const TAU=Math.PI*2;
const ink='#695844';
function oval(c,x,y,rx,ry,fill,stroke,angle=0){
  c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}
}
function rect(c,x,y,w,h,r,fill,stroke){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}
}
function path(c,points,fill,stroke,width=2){
  c.beginPath();c.moveTo(...points[0]);
  for(const p of points.slice(1)){
    if(p.length===6)c.bezierCurveTo(...p);else if(p.length===4)c.quadraticCurveTo(...p);else c.lineTo(...p);
  }
  if(fill){c.closePath();c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
}
function shadow(c,x,y,w){oval(c,x,y,w,6,'#77543834');}
function steam(c,x,y,time,opacity=1){
  c.save();
  for(let i=0;i<3;i++){
    const rise=(time*.75+i/3)%1,xx=x+(i-1)*11,yy=y-rise*18;
    c.globalAlpha=opacity*Math.sin(Math.PI*rise)*.9;
    path(c,[[xx,yy],[xx-10,yy-7,xx+9,yy-12,xx+2,yy-20]],null,'#fff8dd',3);
  }
  c.restore();
}
function leaf(c,x,y,angle,s){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  path(c,[[0,0],[-9,-4,-18,-16,-13,-24],[-4,-24,8,-18,0,0]],'#72a04b','#486e3d');
  path(c,[[0,0],[-2,-10,-11,-21]],null,'#abc078',1.5);c.restore();
}
function flower(c,x,y){
  for(let i=0;i<5;i++)oval(c,x+3.8*Math.cos(i*TAU/5),y+3.8*Math.sin(i*TAU/5),3.5,3,'#fff3d7',null,i*TAU/5);
  oval(c,x,y,2.7,2.4,'#d9a635');
}
export function drawCounter(c,garden){
  if(garden){
    oval(c,314,224,56,10,'#79603d42');
    oval(c,314,221,52,9,'#a5a17f','#857d61');
    path(c,[[276,220],[295,215,317,216]],null,'#c2b993',2);
    return;
  }
  const wood=c.createLinearGradient(0,219,0,344);
  wood.addColorStop(0,'#f1d9a8');wood.addColorStop(.5,'#ecd3a6');wood.addColorStop(1,'#d9ac78');
  rect(c,-5,220,490,133,7,wood,'#b3936d');
  for(let i=0;i<3;i++){
    const y=235+i*37;
    path(c,[[0,y],[90,y-3,135,y+2,198,y],[285,y-3,385,y+4,480,y]],null,'#d6b88d',1.3);
  }
  // A folded gingham cloth keeps the cooking area legible over the painted café.
  c.save();c.translate(121,251);c.transform(1,0,-.30,.42,0,0);
  rect(c,-87,-54,174,101,9,'#edf0d9','#a5ad8a');
  c.beginPath();c.roundRect(-87,-54,174,101,9);c.clip();
  for(let x=-78;x<90;x+=22)rect(c,x,-55,6,104,0,'#a5c2ad77');
  for(let y=-42;y<50;y+=22)rect(c,-88,y,180,6,0,'#a5c2ad77');
  c.restore();
  shadow(c,313,225,49);
}
function berryBed(c,p,time,running,from,meal){
  shadow(c,115,257,78);
  path(c,[[40,241],[48,256,60,261],[169,261],[182,258,189,244],[174,237],[59,236]],'#b77a4c','#7d5c3c');
  oval(c,114,241,76,10,'#795638','#986941');
  for(let i=0;i<19;i++)oval(c,46+(i*29)%135,240+(i*13)%6,2,1,i%2?'#a88853':'#62442f');
  const sway=running?Math.sin(p*Math.PI*2)*Math.sin(p*Math.PI)*4:Math.sin(time*2)*.65;
  c.save();c.translate(sway,0);
  const stems=[[64,214],[83,187],[102,199],[124,183],[147,202],[165,214]];
  for(const [x,y] of stems){
    path(c,[[113,239],[110,y+8,x,y]],null,'#4e7342',3);
    leaf(c,x,y,.9,.83);leaf(c,x,y,-.7,.74);
  }
  path(c,[[114,234],[115,202,129,186,132,206]],null,'#577a43',2.5);
  flower(c,85,188);flower(c,159,210);flower(c,115,202);
  c.restore();
  if(!running || p<1){
    const lift=running?Math.max(0,(p-.6)/.4):0;
    meal(136+sway-4*lift,215+7*lift,47,-.09+.09*lift);
  }
}
function mushroomBed(c,p,time,running,from,meal){
  const [x,y]=from;
  oval(c,113,257,90,19,'#9f603a77');
  for(let i=0;i<20;i++)oval(c,41+(i*47)%151,250+(i*17)%14,2.3,.95,i%2?'#c7945e':'#785137');
  const rise=running?Math.min(1,p/.80):0;
  oval(c,x,y+15,19+5*rise,4+rise,'#775036');
  if(!running || p<1){
    c.save();c.beginPath();c.rect(0,0,480,y+16);c.clip();
    meal(x,y+20-20*rise,44+5*rise,Math.sin(p*Math.PI*3)*.09);c.restore();
  }
  for(let i=0;i<7&&running&&p<.93;i++){
    const k=Math.max(0,(p-.16)/.77),dir=(i%2?1:-1);
    oval(c,x+dir*(8+(8+i*2)*k),y+12-17*(1+i%3*.22)*Math.sin(k*Math.PI),2.1,1.3,'#885a38',null,i*.3);
  }
}
function oven(c,p,running,meal,time){
  shadow(c,122,253,73);
  rect(c,54,171,132,79,13,'#9db4a3','#607e70');
  rect(c,60,177,120,65,9,'#e4ead9','#71897b');
  rect(c,66,183,80,53,6,'#5d4e41',ink);
  const glow=c.createLinearGradient(0,188,0,228);
  glow.addColorStop(0,'#9c6948');glow.addColorStop(1,'#f7b36c');
  rect(c,70,187,72,44,4,glow);
  for(const y of [192,224])path(c,[[75,y],[137,y]],null,'#ffc485',2);
  for(const y of [192,215]){
    oval(c,161,y,8,8,'#ede5c7','#718177');
    path(c,[[161,y],[164,y-5]],null,'#68756c',2);
  }
  oval(c,162,233,3,3,running&&p<1?'#f99d4f':'#d3bd87');
  const slide=running?Math.min(1,Math.max(0,(p-.46)/.54)):0;
  path(c,[[67,235],[145,235],[155+9*slide,240+10*slide],[72,240+10*slide]],'#a4b5a5','#6f8475');
  rect(c,76+21*slide,225+1*slide,55,5,2,'#bda78a','#73634d');
  if(!running || p<1)meal(105+24*slide,217+slide,36+13*slide);
  if(running)steam(c,125,203,time,Math.min(1,p*2));
}
function teapot(c,p,running,meal,time){
  shadow(c,113,249,65);
  const pour=running?Math.sin(Math.min(1,p/.83)*Math.PI):0;
  c.save();c.translate(85,220-18*pour);c.rotate(.34*pour);
  path(c,[[-25,-11],[-53,-32,-51,12,-23,4]],null,'#79674e',6);
  path(c,[[15,-7],[25,-8,28,-21,38,-19],[35,-7,28,3,17,6]],'#99ad87','#5e785e');
  oval(c,-2,0,28,19,'#b7c9a1','#607b63');
  path(c,[[-26,-3],[-6,6,11,5,24,1]],null,'#8ea680',2);
  oval(c,-3,-16,18,4,'#d0dcb7','#789070');oval(c,-3,-22,4.5,5,'#889b76','#627961');
  c.restore();
  if(pour>.1){
    path(c,[[126,198-11*pour],[137,195-4*pour,145,207,149,221]],null,'#ecb85d',3.3);
    steam(c,144,209,time,pour);
  }
  if(!running || p<.86){
    path(c,[[161,224],[178,218,171,241,161,234]],null,'#72927b',3);
    path(c,[[137,224],[139,241,144,244,153,244],[159,244,164,238,166,224]],'#c7dec7','#698775');
    oval(c,151,224,14,4.8,'#e9eddb','#708b79');
    if(running && p>.08){
      const filled=Math.min(1,(p-.08)/.65);
      oval(c,151,226-filled,8+4.3*filled,1.8+filled,'#bb8b50');
    }
  }else if(p<1)meal(151,229,49);
}
function toastStation(c,p,running,meal,time){
  shadow(c,111,252,70);
  oval(c,141,247,25,4.5,'#d2d7bc','#98a78d');
  rect(c,57,209,63,37,9,'#e7ac93','#91705c');
  oval(c,88,211,23,4.2,'#725b4b','#bb8c75');
  const pop=running?Math.min(1,Math.max(0,(p-.18)/.40)):0;
  const setDown=running?Math.min(1,Math.max(0,(p-.44)/.32)):0;
  const tx=88+53*setDown,ty=201-25*Math.sin(pop*Math.PI*.68)+28*setDown+21*Math.max(0,pop-.65)/.35;
  if(!running || p<1){
    if(setDown<1){
      c.save();c.beginPath();c.rect(0,0,220,212+44*setDown);c.clip();
      path(c,[[tx-13,ty-9],[tx-18,ty-13,tx-13,ty-17,tx-7,ty-18],[tx+7,ty-19,tx+19,ty-17,tx+15,ty-9],[tx+13,ty+11],[tx-12,ty+11]],'#eac492','#986945');
      for(const [dx,dy] of [[-6,-4],[4,1],[8,-7]])oval(c,tx+dx,ty+dy,1.5,1,'#c99c69');
      c.restore();
    }else meal(141,229,49);
  }
  path(c,[[63,220],[111,220]],null,'#f1c2ab',2);
  rect(c,114,222,12,4,2,'#967866','#806857');
  const tilt=running&&p<1?Math.sin(Math.max(0,(p-.55)/.45)*Math.PI):0;
  c.save();c.translate(174-7*tilt,225-27*tilt);c.rotate(-.63*tilt);
  rect(c,-12,-11,23,29,6,'#e6ae4c','#8e714d');rect(c,-13,-14,25,7,2,'#a58d68','#796951');
  rect(c,-10,-2,19,10,2,'#f7df9c');c.restore();
  if(tilt>.28){
    path(c,[[151,195],[140,208,146,218,139,225]],null,'#cf903c',2.5);
    steam(c,135,209,time,.45);
  }
}
function blender(c,p,running,meal,time,ingredient){
  shadow(c,108,249,64);
  rect(c,60,223,57,25,7,'#92b3aa','#63857d');
  oval(c,89,235,5,5,'#eef0da','#718a7b');
  const mix=running?Math.min(1,p/.57):0;
  const pour=running&&p>.54?Math.sin((p-.54)/.46*Math.PI):0;
  const buzz=running&&p>.16&&p<.55?Math.sin(time*48)*1.7:0;
  c.save();c.translate(90+buzz+13*pour,222-14*pour);c.rotate(.63*pour);
  path(c,[[-23,-39],[17,-39],[23,-43],[19,-32],[15,0],[-16,0]],'#d4e7dd','#718f83');
  path(c,[[-20,-20],[-8,-23,4,-16,17,-22],[13,-3],[-14,-3]],mix>.48?'#edb1af':'#f3e9d6');
  for(let i=0;i<4;i++)oval(c,-14+(i*9+mix*30)%24,-16+(i*7)%9,2.5,1.5,'#c86f72');
  path(c,[[-23,-32],[-37,-39,-37,-9,-18,-11]],null,'#819d8c',3);
  if(p>.14&&p<.54)rect(c,-25,-43,46,5,2,'#a2baa8','#748d7d');
  c.restore();
  if(running&&p<.24)ingredient(1,86,158+99*p,27);
  if(!running||p<.85){
    path(c,[[132,204],[158,204],[155,236],[136,236]],'#f1e5dfcc','#a58e82');
    if(running&&p>.57){
      const top=234-27*Math.min(1,(p-.57)/.26);
      path(c,[[135,top],[155,top],[153,234],[137,234]],'#e9aaa8');
    }
  }
  if(pour>.2)path(c,[[130+4*pour,185],[143,188,142,200,145,214]],null,'#ecaaa9',3);
  if(running&&p>=.85&&p<1)meal(145,218,49);
}
function soupPot(c,p,running,meal,time,ingredient){
  shadow(c,113,252,66);
  rect(c,60,234,102,15,6,'#a1afa1','#758575');
  for(const x of [70,144])oval(c,x,215,10,6,'#9e8f73','#796e59');
  path(c,[[70,211],[149,211],[145,239,139,240],[83,240],[73,238,70,211]],'#91b7ab','#67867c');
  oval(c,110,211,40,8,'#dde0b9','#748d7e');oval(c,110,211,34,5,'#e5a348');
  const angle=(running?Math.sin(p*Math.PI*3)*.15:0)-.18;
  c.save();c.translate(116,211);c.rotate(angle);rect(c,-1,-39,4,40,2,'#b48655','#846948');c.restore();
  if(running&&p<.4){
    const f=p/.4;
    for(let i=0;i<3;i++)rect(c,91+i*10,180+27*f+(i%2)*4,7,6,2,'#e4a14f','#bc8548');
  }
  if(running)steam(c,101,198,time,.8);
}
const stations={pick:berryBed,dig:mushroomBed,bake:oven,brew:teapot,toast:toastStation,blend:blender,simmer:soupPot};
export function drawStation(c,source,p,time,running,from,meal,ingredient){
  if(source.startsWith('stored-')){
    oval(c,from[0],from[1]+24,48,10,'#e8d5a6','#9a8458');
    if(!running||p<1)meal(from[0],from[1]-4*Math.sin(p*Math.PI),60,0);return;
  }
  if(source==='pick'||source==='dig')stations[source](c,p,time,running,from,meal);
  else stations[source](c,p,running,meal,time,ingredient);
}
export function drawLadle(c,x,y,amount){
  c.save();c.translate(x,y);c.rotate(-.10);
  path(c,[[-29,-5],[-12,-1,0,0]],null,'#927047',4);
  oval(c,0,0,10,4.6,'#c9a87d','#886a49');
  if(amount>0)oval(c,0,-1,8*amount,3*amount,'#edaa48');
  c.restore();
}
