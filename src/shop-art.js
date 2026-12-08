// All keepsakes share the same little ink-and-gouache illustration in the album,
// reveal card and kitchen. Coordinates are in a 100-unit square.
const ink='#39472f';
function paint(c,shape,fill,stroke=ink,width=2.7){
  const p=new Path2D(shape);
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p);}
}
function oval(c,x,y,rx,ry,fill,stroke=null,width=2.5,turn=0){
  c.beginPath();c.ellipse(x,y,rx,ry,turn,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function sprout(c,x,y){
  c.save();c.translate(x,y);
  paint(c,'M0 5Q-12 5 -13 -4Q-4 -6 0 2Q1 -7 10 -10Q12 0 1 5Z','#69874b');
  c.restore();
}
function berry(c,x,y,size){
  c.save();c.translate(x,y);c.scale(size,size);
  paint(c,'M-9 -2C-10 -12 8 -12 10 -4Q11 4 1 11Q-6 9 -9 -2Z','#eb8376','#865344',1.8);
  paint(c,'M-8 -7Q-3 -10 -1 -6Q1 -15 4 -12L3 -7L9 -8Q7 -3 1 -5Q-5 -2 -8 -7Z','#759958','#536f42',1.5);
  for(const [px,py] of [[-5,-2],[4,-1],[0,4]])oval(c,px,py,1,1.5,'#fce2a6');
  c.restore();
}
function drawToast(c,plated=true){
  if(plated)paint(c,'M12 71Q21 61 45 62L85 65Q94 68 86 76Q65 88 26 82Q13 79 12 71Z','#d8e4d4','#7e9580');
  paint(c,'M25 52L29 71Q30 76 39 75L75 67Q81 65 78 60L72 39Q77 32 72 26Q65 14 43 19Q17 25 19 38Q19 46 25 46Z','#d59355');
  paint(c,'M27 45Q20 45 23 36Q23 25 46 22Q65 18 70 29Q72 33 68 39L74 60Q76 64 69 65L37 71Q32 71 32 65Z','#f4cc8e','#98673d',2);
  paint(c,'M32 43Q35 34 45 35Q55 28 62 36Q68 39 64 44Q68 50 60 52Q54 52 54 60Q53 65 49 61L48 54Q46 50 40 54Q32 56 35 49Q29 47 32 43Z','#e3a035','#be8135',1.7);
  paint(c,'M40 39L49 34L58 37L48 44Z','#fff2ae','#b6894d',1.4);
  paint(c,'M40 39L48 44L47 48L40 44ZM48 44L58 37L57 42L47 48Z','#f8d578','#b6894d',1.2);
  for(const [x,y] of [[41,64],[62,57],[29,35]])oval(c,x,y,1.3,.8,'#bf884d');
}
function drawMilk(c){
  paint(c,'M58 28L67 9Q69 5 73 8L75 10L65 29Z','#c7decd');
  paint(c,'M66 17L71 20M69 12L74 15',null,'#73ac94',2.6);
  paint(c,'M22 32Q49 43 78 31L72 77Q71 84 52 85Q33 85 29 78Z','#f9cfcd');
  paint(c,'M26 44Q34 41 42 45T57 44T75 42L71 75Q68 80 52 81Q34 81 32 76Z','#eca7a5',null);
  oval(c,50,32,28,8,'#fff0dc',ink);
  paint(c,'M32 31Q47 26 64 31',null,'#ecc9b5',2);
  paint(c,'M35 49L38 70',null,'#ffe4db',2.8);
  berry(c,53,60,.85);berry(c,63,24,.78);
}
function drawSoup(c){
  paint(c,'M39 27Q33 21 39 16Q44 12 40 8M55 28Q49 22 55 17',null,'#a7ad90',2);
  paint(c,'M13 53Q2 50 9 43Q16 38 24 45M76 44Q88 37 93 42Q99 50 84 55',null,'#6d7965',4.5);
  paint(c,'M17 48Q16 66 33 77Q51 88 70 76Q84 67 84 48Z','#adc4af');
  paint(c,'M23 60Q24 68 35 73',null,'#e5ead5',3);
  oval(c,50,47,34,13,'#f3ddaf');
  oval(c,50,47,28.5,9.2,'#e7a94e','#b67f42',1.5);
  paint(c,'M34 47Q43 41 55 44Q68 48 55 49Q47 50 44 48',null,'#fff0c1',2.7);
  sprout(c,55,43);
}
function drawHeadphones(c){
  paint(c,'M18 54C12 4 83 -1 82 51L75 52C74 15 25 15 25 55Z','#292e30');
  paint(c,'M23 36Q32 14 54 16',null,'#858c8a',3);
  c.save();c.translate(24,60);c.rotate(-.20);oval(c,0,0,11,17,'#23272b',ink,3);oval(c,2,0,5.5,12,'#52595c',ink,2);c.restore();
  c.save();c.translate(77,57);c.rotate(.16);oval(c,0,0,11,17,'#373c3f',ink,3);oval(c,-2,0,5.5,12,'#73797a',ink,2);c.restore();
}
function drawLeafHat(c){
  paint(c,'M7 63Q13 53 24 48Q24 27 43 24Q74 14 78 47Q84 49 92 57Q88 66 68 66L57 60L60 68Q23 76 7 63Z','#94ae66');
  paint(c,'M24 49Q40 55 58 48Q65 47 77 44',null,'#5f7d48',2.7);
  paint(c,'M16 63Q37 63 56 54M61 52Q74 52 83 58M32 43Q36 32 43 29',null,'#c0cc85',2.4);
  sprout(c,51,24);
}
function drawBeret(c){
  paint(c,'M16 56Q9 44 20 33Q37 11 63 19Q82 24 87 41Q91 54 76 61L69 68Q44 76 25 69Z','#d98887');
  paint(c,'M19 57Q43 65 77 53L74 65Q42 78 23 68Z','#aa6469');
  paint(c,'M22 42Q28 28 43 25',null,'#ecaaa0',3.5);
  sprout(c,49,20);
  for(const [x,y] of [[32,42],[48,32],[59,46],[70,32],[42,52]]){c.save();c.translate(x,y);c.rotate(.4);oval(c,0,0,1.4,2.5,'#f6d7a1');c.restore();}
}
function drawApron(c){
  paint(c,'M40 33Q37 10 50 11Q64 10 62 31',null,ink,5.4);
  paint(c,'M40 33Q37 10 50 11Q64 10 62 31',null,'#dec47d',2.7);
  paint(c,'M35 29Q49 33 65 27Q63 44 77 48L82 77Q58 88 21 82L27 50Q39 45 35 29Z','#eddb9b');
  paint(c,'M27 50Q15 46 10 53M75 47Q84 41 91 47',null,'#8c7752',3);
  paint(c,'M35 59Q49 62 64 57L64 67Q53 79 38 70Z','#f0bd8d','#987c5d',2);
  sprout(c,51,61);
}
function drawRaincoat(c){
  paint(c,'M31 39Q28 24 50 13Q64 15 70 34L87 49L79 61L70 56L76 79Q46 88 23 77L29 56L21 61L12 50Z','#deae57');
  paint(c,'M30 38Q38 38 47 45Q58 36 68 34Q55 24 49 22Q38 28 30 38Z','#f2cc76');
  paint(c,'M47 45L49 79M29 58L26 71M69 57L73 70',null,'#a28048',2);
  for(let i=0;i<3;i++)oval(c,52,51+i*9,1.6,1.6,'#79664d');
  paint(c,'M56 64L67 62L66 70L58 72Z','#efd086','#a7864f',1.6);
}
function drawMask(c){
  paint(c,'M13 28 Q16 12 44 12 Q78 8 88 23 Q96 41 86 68 Q78 88 52 91 Q25 89 15 72 Q6 52 13 28Z','#faf8ec','#494c40',2.8);
  oval(c,26,39,7,11,'#a4cf77',ink,2);oval(c,77,36,7,11,'#a4cf77',ink,2);
  oval(c,51,55,7,4,'#a4cf77',ink,1.8);oval(c,51,71,16,4,'#a4cf77',ink,1.8);
}
function drawAntidote(c){
  const edge='#564263';
  paint(c,'M39 18 L61 18 L60 37 C64 43 84 51 82 69 C81 86 66 91 50 91 C32 91 18 84 18 67 C18 51 36 44 40 36 Z','#eee6f7',edge,3);
  paint(c,'M24 63 Q34 56 49 62 T76 61 Q84 86 51 86 Q21 86 24 63Z','#ae87cf',edge,2);
  paint(c,'M38 19 L36 9 Q49 5 64 10 L62 19 Z','#c8a174',edge);
  paint(c,'M37 21 Q47 18 63 21 L63 26 Q49 30 37 26Z','#c0abd3',edge);
  paint(c,'M48 49 Q51 60 61 62 Q51 65 48 75 Q46 65 36 62 Q46 59 48 49Z','#ffebad','#795678',1.6);
  paint(c,'M30 56 Q33 49 40 46',null,'#fffaf8',3.5);
}
function drawBow(c){
  const edge='#594566';
  paint(c,'M16 68 L74 42 Q83 40 83 44 L25 76 Q16 79 16 68Z','#d8b574',edge);
  paint(c,'M47 46 Q28 21 15 23 Q6 39 17 58 Q27 66 46 52 Q54 70 66 62 L62 49 Q78 57 88 49 Q97 33 86 16 Q70 12 52 39Z','#b996d5',edge,3);
  paint(c,'M16 32 Q33 35 44 45 M59 43 Q74 35 83 34',null,'#8a69a8',2.5);
  paint(c,'M44 40 Q50 34 57 39 L60 48 Q55 55 48 54Z','#f2cd85',edge,2);
}
function drawCrown(c){
  const edge='#644c70';
  paint(c,'M15 36 L36 50 L48 26 L64 48 L85 30 L76 72 Q51 86 23 75 Z','#bd9fdb',edge,3);
  paint(c,'M21 66 Q50 74 79 62 L76 73 Q48 85 24 75 Z','#f3d58d',edge);
  paint(c,'M56 14 C44 12 38 25 46 32 Q55 38 64 27 Q51 31 51 22 Q50 17 56 14Z','#f6d989',edge,1.8);
  for(const [x,y,s] of [[15,35,5],[84,29,5],[50,55,7]]){
   c.save();c.translate(x,y);c.scale(s,s);paint(c,'M0 -1.1 L.3 -.3 L1 .05 L.29 .35 L0 1.08 L-.31 .34 L-1 0 L-.3 -.32Z','#ffeda6',edge,.26);c.restore();
  }
}
const icons={'moon-antidote':drawAntidote,'violet-bow':drawBow,'moon-crown':drawCrown,'sheet-mask':drawMask,'honey-toast':drawToast,'berry-milk':drawMilk,'pumpkin-soup':drawSoup,headphones:drawHeadphones,'leaf-hat':drawLeafHat,'berry-beret':drawBeret,apron:drawApron,raincoat:drawRaincoat};
export function drawShopItem(c,id,x,y,size,plated=true){
  const icon=icons[id];if(!icon)return;
  c.save();c.translate(x,y);c.scale(size/100,size/100);c.lineJoin='round';c.lineCap='round';icon(c,plated);c.restore();
}

const lockedIcons=new Map();
export function drawLockedShopItem(c,id,x,y,size){
  if(!lockedIcons.has(id)){
    const tile=document.createElement('canvas');tile.width=128;tile.height=128;
    const ctx=tile.getContext('2d');drawShopItem(ctx,id,0,0,128);
    const pixels=ctx.getImageData(0,0,128,128),rgba=pixels.data;
    for(let i=0;i<rgba.length;i+=4){
      const grey=55+.72*(.2126*rgba[i]+.7152*rgba[i+1]+.0722*rgba[i+2]);
      rgba[i]=grey;rgba[i+1]=grey;rgba[i+2]=grey;
    }
    ctx.putImageData(pixels,0,0);lockedIcons.set(id,tile);
  }
  c.drawImage(lockedIcons.get(id),x,y,size,size);
}
