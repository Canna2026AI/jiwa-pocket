import * as THREE from 'three';

const V = (x,y,z=0) => new THREE.Vector3(x,y,z);
function plastic(color,roughness=.42,metalness=0) {
 return new THREE.MeshPhysicalMaterial({color,roughness,metalness,clearcoat:.26,clearcoatRoughness:.32});
}
const lime=plastic('#b0da0b'), apple=plastic('#add51e'), leaf=plastic('#4e9c24'), deep=plastic('#285021'), moss=plastic('#69951a');
const clearShell=new THREE.MeshPhysicalMaterial({color:'#d6f077',roughness:.16,metalness:.08,transparent:true,opacity:.65,clearcoat:1,clearcoatRoughness:.12,depthWrite:false});
const ivory=plastic('#fff6cf'), yellow=plastic('#ffce16'), rose=plastic('#ff6c7c'), sky=plastic('#54d3e7');
const steel=plastic('#d5d1c7',.2,.9), black=plastic('#172018',.37), lensBlue=plastic('#1a2c3b',.13,.52);
const rim=plastic('#c9e763',.20,.26), pale=plastic('#d5e77d'), white=plastic('#fffef5');
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
}
function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
function outline(w,h,radii){
 const [bl,br,tr,tl]=Array.isArray(radii)?radii:Array(4).fill(radii);
 const l=-w/2,r=w/2,b=-h/2,t=h/2,s=new THREE.Shape();
 s.moveTo(l+bl,b);s.lineTo(r-br,b);s.quadraticCurveTo(r,b,r,b+br);s.lineTo(r,t-tr);s.quadraticCurveTo(r,t,r-tr,t);
 s.lineTo(l+tl,t);s.quadraticCurveTo(l,t,l,t-tl);s.lineTo(l,b+bl);s.quadraticCurveTo(l,b,l+bl,b);return s;
}
function extrusion(shape,depth,bevel){
 const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:5,curveSegments:16});
 return g.translate(0,0,-depth/2);
}
function panel(p,w,h,r,depth,bevel,mat,x=0,y=0,z=0){
 return mesh(p,extrusion(outline(w,h,r),depth,bevel),mat,x,y,z);
}
const sphere=new THREE.SphereGeometry(1,32,20);
function ball(p,x,y,z,rx,ry,rz,mat){
 const m=mesh(p,sphere,mat,x,y,z);m.scale.set(rx,ry,rz);return m;
}
function disc(p,x,y,z,r,d,mat){
 const m=mesh(p,new THREE.CylinderGeometry(r,r,d,48),mat,x,y,z);m.rotation.x=Math.PI/2;return m;
}
function torus(p,x,y,z,r,t,mat){
 return mesh(p,new THREE.TorusGeometry(r,t,12,60),mat,x,y,z);
}
function stroke(p,points,r,mat,closed=false){
 const curve=new THREE.CatmullRomCurve3(points.map(v=>V(...v)),closed);
 return mesh(p,new THREE.TubeGeometry(curve,Math.max(20,points.length*7),r,8,closed),mat);
}
function decals(p,x,y,z,w,h,draw,radius=0){
 const canvas=document.createElement('canvas');canvas.width=640;canvas.height=Math.round(640*h/w);
 const c=canvas.getContext('2d');c.scale(canvas.width/100,canvas.height/100);draw(c);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const geom=radius?new THREE.ShapeGeometry(outline(w,h,radius)):new THREE.PlaneGeometry(w,h);
 if(radius){const pos=geom.attributes.position,uv=geom.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/w+.5,pos.getY(i)/h+.5);}
 const m=mesh(p,geom,new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2}),x,y,z);
 m.renderOrder=2;return m;
}
function letter(p,s,x,y,z,w,h,color='#233616'){
 return decals(p,x,y,z,w,h,c=>{c.fillStyle=color;c.font='bold 78px "PingFang SC","Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,50,53,98);});
}
function keys(parent,y,z,gap,r,labelY=y-r*1.8){
 return [rose,yellow,sky].map((mat,i)=>{
  const x=(i-1)*gap,action='abc'[i],button=group(parent,x,y,z);
  const socket=disc(parent,x,y,z-.012,r*1.1,.027,black);socket.userData.action=action;
  disc(button,0,0,.015,r,.055,mat);ball(button,0,0,.038,r,r,.052,mat);
  button.userData={action,restZ:z};letter(parent,['选择','确认','返回'][i],x,labelY,z+.013,r*2.16,r*.91);return button;
 });
}
function display(parent,x,y,z,w,screenMat){
 panel(parent,w+.058,w+.058,.055,.037,.012,black,x,y,z-.032);
 const shape=outline(w,w,.037),geom=new THREE.ShapeGeometry(shape),pos=geom.attributes.position,uv=geom.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/w+.5,pos.getY(i)/w+.5);
 const s=mesh(parent,geom,screenMat,x,y,z);s.userData={action:'screen',width:w};return s;
}
function optic(p,x,y,z){
 const body=group(p,x,y,z);disc(body,0,0,0,.17,.043,black);torus(body,0,0,.024,.136,.017,plastic('#343a30',.3,.46));
 disc(body,0,0,.032,.091,.018,lensBlue);ball(body,0,0,.049,.064,.064,.02,lensBlue);ball(body,-.018,.024,.070,.012,.009,.003,ivory);return body;
}
function sideKey(p,x,y,z,action,mat,lightInk=false){
 const g=group(p,x,y,z);g.rotation.y=Math.PI/2;g.userData.action=action;
 panel(g,.185,.30,.086,.035,.018,deep);panel(g,.175,.29,.082,.055,.022,mat,0,0,.031);
 const glyph=decals(g,0,0,.084,.146,.146,c=>{
  c.strokeStyle=c.fillStyle=lightInk?'#ffffdf':'#253819';c.lineWidth=8;c.lineCap='round';c.lineJoin='round';
  c.beginPath();
  if(action==='power'){c.arc(50,52,32,-Math.PI*.33,Math.PI*1.33);c.stroke();c.beginPath();c.moveTo(50,10);c.lineTo(50,51);c.stroke();}
  else{c.moveTo(16,37);c.lineTo(35,37);c.lineTo(55,20);c.lineTo(55,80);c.lineTo(35,63);c.lineTo(16,63);c.closePath();c.fill();c.beginPath();c.moveTo(67,36);c.lineTo(86,65);c.moveTo(86,36);c.lineTo(67,65);c.stroke();}
 });return glyph;
}
function screw(p,x,y,z){
 disc(p,x,y,z,.052,.013,steel);
 for(const angle of [0,Math.PI/2])panel(p,.059,.012,.005,.006,.002,black,x,y,z+.011).rotation.z=angle+.3;
}
function chain(p,points,count){
 const curve=new THREE.CatmullRomCurve3(points.map(pt=>V(...pt)),true);
 mesh(p,new THREE.TubeGeometry(curve,count*3,.013,7,true),steel);
 const beads=new THREE.InstancedMesh(sphere,steel,count),transform=new THREE.Object3D();
 for(let i=0;i<count;i++){transform.position.copy(curve.getPointAt(i/count));transform.scale.setScalar(.047);transform.updateMatrix();beads.setMatrixAt(i,transform.matrix);}
 p.add(beads);const clasp=curve.getPointAt(.45);const closure=ball(p,clasp.x,clasp.y,clasp.z,.059,.059,.115,steel);
 closure.quaternion.setFromUnitVectors(V(0,0,1),curve.getTangentAt(.45).normalize());
}
function leafRelief(p,x,y,z,angle){
 const s=new THREE.Shape();s.moveTo(0,-.105);s.bezierCurveTo(-.074,-.025,-.08,.06,0,.11);s.bezierCurveTo(.082,.039,.06,-.04,0,-.105);
 mesh(p,extrusion(s,.014,.012),deep,x,y,z).rotation.z=angle;
}
function star(p,x,y,z){
 const s=new THREE.Shape();
 for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.070:.13;const pt=[Math.cos(a)*r,Math.sin(a)*r];if(i)s.lineTo(...pt);else s.moveTo(...pt);}
 s.closePath();mesh(p,extrusion(s,.032,.013),ivory,x,y,z);
}
function flower(p,x,y,z){
 for(let i=0;i<5;i++){const a=i*2*Math.PI/5;ball(p,x+.089*Math.sin(a),y+.089*Math.cos(a),z,.083,.083,.046,yellow);}
 ball(p,x,y,z+.043,.049,.049,.024,ivory);
}
// A continuous egg surface. The split line is tessellated into both moulded halves.
function eggSkin(parent){
 const around=160,rows=38,cy=-.36,height=1.60;
 function surface(phi,t){
  const y=-Math.cos(t*Math.PI),radius=Math.sin(t*Math.PI)*(1-.18*y);
  const c=Math.cos(phi),s=Math.sin(phi);
  return [1.34*radius*Math.sign(c)*Math.pow(Math.abs(c),.84),cy+height*y,.49*radius*Math.sign(s)*Math.pow(Math.abs(s),.62)];
 }
 for(const cap of [false,true]){
  const positions=[],indices=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=around;i++){
   const phi=i/around*Math.PI*2;
   const x=surface(phi,.70)[0],saw=1-2*Math.abs(((x+.55)/.45-Math.floor((x+.55)/.45))-.5);
   const split=(Math.acos(-(.93+.112*saw)/height))/Math.PI;
   const t=cap?split+(1-split)*j/rows:split*j/rows;
   positions.push(...surface(phi,t));
  }
  for(let j=0;j<rows;j++)for(let i=0;i<around;i++){const a=j*(around+1)+i,b=a+around+1;indices.push(a,b,a+1,a+1,b,b+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();mesh(parent,g,cap?leaf:lime);
 }
}
function egg(material){
 const root=new THREE.Group();eggSkin(root);
 torus(root,0,1.26,0,.12,.059,leaf);
 chain(root,[[-.065,1.26,.055],[-.17,1.70,.024],[.13,2.14,-.051],[.49,2.21,-.065],[.68,1.94,-.045],[.55,1.66,.013],[.23,1.46,.071]],28);
 for(const x of [-.46,.46]){
  ball(root,x,1.045,.143,.258,.26,.226,leaf);
  ball(root,x,1.061,.317,.178,.165,.091,white);
  stroke(root,[[x-.096,1.094,.388],[x-.049,1.052,.404],[x+.033,1.048,.407],[x+.088,1.089,.39]],.022,deep);
 }
 stroke(root,[[-.23,.868,.337],[-.12,.824,.369],[0,.813,.380],[.13,.825,.369],[.23,.868,.337]],.024,deep);
 panel(root,1.488,1.488,.075,.027,.031,apple,0,-.328,.481);
 const screen=display(root,0,-.328,.537,1.40,material);
 for(const side of [-1,1]){
  const decorations=group(root,side*1.02,-.36,.396);decorations.rotation.y=side*.39;
  flower(decorations,0,.43,0);star(decorations,.04*side,-.033,.033);
  leafRelief(decorations,-.063,-.50,.001,.55);leafRelief(decorations,.061,-.50,.001,-.55);
 }
 const buttons=keys(root,-1.337,.437,.519,.141,-1.585);
 const back=group(root);back.rotation.y=Math.PI;
 const lens=optic(back,0,.374,.466);
 const pack=group(back,0,-.395,.506);
 torus(pack,0,.415,.035,.127,.038,leaf);
 panel(pack,.637,.701,.111,.081,.075,leaf);
 panel(pack,.640,.326,.10,.059,.029,moss,0,.141,.117);
 for(const x of [-.177,.177])panel(pack,.088,.156,.029,.035,.023,apple,x,-.007,.164);
 const power=sideKey(root,1.235,.043,0,'power',apple);
 const mute=sideKey(root,1.306,-.528,0,'mute',apple);
 return {root,screen,buttons,lens,power,mute};
}
function retro(material){
 const root=new THREE.Group(),radii=[.09,.54,.09,.09];
 panel(root,2.14,3.39,radii,.394,.067,lime);
 panel(root,2.153,3.40,radii,.011,.044,moss,0,0,-.027);
 panel(root,2.135,.183,.065,.36,.052,apple,0,1.69,.005);
 torus(root,.02,1.855,-.02,.112,.052,apple);
 chain(root,[[.0,1.876,.028],[.30,2.019,.072],[.71,1.881,.10],[1.064,1.647,.01],[1.214,1.117,-.025],[1.247,.671,-.042],[1.096,.584,-.119],[.789,1.278,-.162],[.293,1.696,-.087]],32);
 panel(root,1.939,1.801,[.096,.277,.086,.086],.050,.032,deep,0,.54,.275);
 const screen=display(root,.005,.537,.344,1.39,material);
 ball(root,-.858,.692,.327,.043,.043,.024,plastic('#baff39'));
 const buttons=keys(root,-.752,.286,.61,.169,-1.064);
 for(let i=0;i<6;i++){panel(root,.028,.257,.014,.012,.008,deep,.257+i*.113,-1.469+i*.043,.27).rotation.z=.418;}
 const back=group(root);back.rotation.y=Math.PI;
 const lens=optic(back,0,1.043,.274);
 panel(back,1.69,1.47,.076,.015,.022,moss,0,-.811,.268);
 panel(back,1.665,1.442,.072,.018,.018,apple,0,-.811,.288);
 for(let i=0;i<3;i++)panel(back,.40-i*.025,.022,.01,.009,.008,lime,0,-.296-.076*i,.318);
 for(const x of [-.81,.81])screw(back,x,1.46,.275);
 for(const x of [-.725,.725])screw(back,x,-1.42,.32);
 const power=sideKey(root,1.107,.76,.01,'power',deep,true);
 const mute=sideKey(root,1.107,.16,.01,'mute',deep,true);
 return {root,screen,buttons,lens,power,mute};
}
function frogPrint(c,charm=false){
 // Artwork occupies the bottom edge of the lid; the optical opening stays clear.
 const ellipse=(x,y,rx,ry,color)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();};
 const line='#426221';
 if(!charm){
  for(const [x,y] of [[18,29],[86,41]]){ellipse(x,y,6,2,'#d8eb75');ellipse(x-2,y-1.5,3.2,3.0,'#d8eb75');ellipse(x+2,y-.8,2.6,2.4,'#d8eb75');}
  pixelHeart(c,75,30,1.6,'#60862f',true);pixelHeart(c,11,49,.91,'#699338',true);
  for(const [x,y,r] of [[3,92,19],[92,94,19],[80,98,18],[22,102,20]])ellipse(x,y,r,r,'#69972b');
 }
 c.save();
 if(charm){c.translate(-5,-50);c.scale(1.10,1.51);}
 const face=new Path2D('M 15,87 C 13,79 16,70 21,67 C 22,49 40,48 43,62 C 48,60 53,60 58,62 C 65,48 79,52 80,68 C 85,73 87,81 85,88 C 81,97 61,99 49,99 C 32,99 19,96 15,87 Z');
 c.fillStyle='#aecf40';c.strokeStyle=line;c.lineWidth=2.4;c.fill(face);c.stroke(face);
 for(const [x,y] of [[32,62],[69.5,62.8]]){ellipse(x,y,6.1,7.9,'#f8f1c3');ellipse(x+1,y-.9,3.9,5.7,line);}
 ellipse(26,79,4.8,3.7,'#f69d89');ellipse(73.2,79,4.8,3.7,'#f69d89');
 c.strokeStyle=line;c.lineWidth=1.85;c.lineCap='round';c.beginPath();c.moveTo(41,77);c.bezierCurveTo(45,84,55,84,59.2,77);c.stroke();c.restore();
 if(!charm){for(const [x,y,r] of [[6,105,16],[22,106,12],[41,108,15],[63,108,13],[85,107,17],[99,105,17]])ellipse(x,y,r,r,'#497b2b');}
}
function pixelHeart(c,x,y,unit,color,hollow){
 const rows=hollow?['0110110','1001001','1000001','0100010','0010100','0001000']:['0110110','1111111','1111111','0111110','0011100','0001000'];
 c.fillStyle=color;rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')c.fillRect(x+i*unit,y+j*unit,unit+.05,unit+.05);}));
}
function clearFrame(p,w,h,mid){
 const s=outline(w,h,.275),hole=outline(w-.151,h-.151,.226);
 s.holes.push(new THREE.Path(hole.getPoints(48)));
 mesh(p,extrusion(s,.141,.035),clearShell,0,mid,-.12);
}
function toggleBar(p,x,w,mat){
 const m=mesh(p,new THREE.CylinderGeometry(.12,.12,w,40),mat,x,.02,-.013);m.rotation.z=Math.PI/2;
}
function frogCharm(p){
 const rise=group(p);rise.rotation.z=-.21;
 stroke(rise,[[0,.03,0],[-.15,.15,.05],[-.31,.19,.04],[-.355,.083,.012],[-.318,-.038,0],[-.19,-.16,-.015],[-.105,-.114,-.016],[0,.03,0]].slice(0,-1),.026,steel,true);
 stroke(rise,[[-.34,.102,.055],[-.304,.034,.058],[-.211,-.09,.044]],.019,steel);
 torus(rise,-.218,-.215,.015,.074,.022,steel).rotation.y=.38;
 const tag=group(rise,-.23,-.53,.02);tag.rotation.z=.17;
 const shape=new THREE.Shape();shape.moveTo(-.255,-.132);shape.bezierCurveTo(-.315,-.07,-.27,.052,-.23,.091);
 shape.bezierCurveTo(-.25,.225,-.091,.253,-.031,.171);shape.quadraticCurveTo(0,.185,.075,.162);
 shape.bezierCurveTo(.18,.26,.281,.174,.252,.077);shape.bezierCurveTo(.335,-.09,.27,-.191,.067,-.203);shape.bezierCurveTo(-.085,-.224,-.197,-.205,-.255,-.132);
 mesh(tag,extrusion(shape,.042,.016),rim);
 const art=decals(tag,0,0,.044,.65,.51,c=>frogPrint(c,true));art.rotation.z=.035;
 const reverse=decals(tag,0,0,-.044,.65,.51,c=>frogPrint(c,true));reverse.rotation.y=Math.PI;
}
function clamshell(material){
 const root=new THREE.Group(),hinge=group(root),lid=group(hinge),deck=group(hinge);
 const width=2.17,height=2.12,cy=1.16;
 // Clear polished bumper surrounds an opaque green insert on both halves.
 for(const [p,mid,inner] of [[lid,cy,lime],[deck,-cy,pale]]){
  clearFrame(p,width+.07,height+.07,mid);
  panel(p,width-.077,height-.078,.244,.151,.051,apple,0,mid,-.166);
  panel(p,width-.082,height-.079,.242,.030,.035,inner,0,mid,-.066);
 }
 const screen=display(lid,0,cy-.047,.049,1.80,material);
 ball(lid,0,2.108,.007,.040,.037,.009,moss);
 for(const [x,w,p] of [[-.77,.46,lid],[0,1.03,deck],[.77,.46,lid]])toggleBar(p,x,w,lime);
 const buttons=keys(deck,-1.12,.014,.622,.188,-1.52);
 for(const x of [-.155,-.051,.052,.154])for(const y of [-.37,-.48,-.59])disc(deck,x,y,.008,.019,.009,deep);
 for(const [x,outline] of [[-.64,false],[.66,true]])decals(deck,x,-.495,.013,.27,.24,c=>pixelHeart(c,4,7,13,'#83a83c',outline));
 panel(deck,.35,.041,.019,.08,.018,rim,0,-2.232,-.102);
 const outer=group(lid,0,cy,-.305);outer.rotation.x=Math.PI;
 decals(outer,0,0,.008,2.04,2.00,c=>frogPrint(c),.245);
 const lens=optic(outer,0,.62,.012);
 const power=sideKey(deck,1.132,-.80,-.128,'power',apple);
 const mute=sideKey(deck,1.132,-1.33,-.128,'mute',apple);
 // The lanyard shuttle follows the clear channel along the lid's left edge.
 panel(lid,.043,1.97,.021,.04,.016,rim,-1.075,1.15,-.138);
 const anchor=group(lid,-1.066,2.12,-.14);torus(anchor,0,0,0,.085,.034,apple);
 const charm=group(root);frogCharm(charm);
 const world=new THREE.Vector3();
 function pose(amount){
  const t=amount*amount*(3-2*amount);
  hinge.position.y=THREE.MathUtils.lerp(.94,-.3,t);
  lid.rotation.x=(1-t)*Math.PI;
  deck.rotation.x=-.93*t;
  lid.position.z=.08*(1-t);
  // The clasp hangs vertically as the attachment point travels with the lid.
  anchor.position.y=THREE.MathUtils.lerp(.18,2.12,t);
  anchor.getWorldPosition(world);root.worldToLocal(world);charm.position.copy(world);charm.position.z+=.048;
 }
 pose(1);
 function foot(){return hinge.position.y-2.29*Math.cos(deck.rotation.x)-.25*Math.abs(Math.sin(deck.rotation.x));}
 return {root,screen,buttons,lens,power,mute,pose,foot};
}
export function buildHandheld(id,material){
 const build={egg,flip:clamshell,retro}[id];
 if(!build)throw new Error('Unknown handheld '+id);
 const model=build(material);
 model.root.traverse(m=>{
  if(m.isMesh&&m.material.isMeshStandardMaterial&&!m.material.transparent){
   m.castShadow=true;m.receiveShadow=true;
  }
 });
 return model;
}
export function installStudioLight(scene,renderer){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,256);
 [[0,'#edeee7'],[.39,'#f1f4ee'],[.48,'#68705e'],[.62,'#262c24'],[1,'#9eaa94']].forEach(([n,color])=>g.addColorStop(n,color));
 c.fillStyle=g;c.fillRect(0,0,512,256);
 for(const [x,y,w,h] of [[30,15,72,117],[205,16,105,72],[388,27,27,122]]){c.fillStyle='#ffffff';c.fillRect(x,y,w,h);}
 const tex=new THREE.CanvasTexture(canvas);tex.mapping=THREE.EquirectangularReflectionMapping;tex.colorSpace=THREE.SRGBColorSpace;
 const gen=new THREE.PMREMGenerator(renderer),env=gen.fromEquirectangular(tex);scene.environment=env.texture;scene.environmentIntensity=.48;
 tex.dispose();gen.dispose();
}
