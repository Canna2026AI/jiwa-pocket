import * as THREE from 'three';
import {artworkPoint, buildShell, faceAction, glass} from './rounded-shell.js';
import {buildHandheld, installStudioLight} from './handheld-models.js';
import {OrbitControls} from '/vendor/OrbitControls.js';

function roundedShape(w,h,r){
 const s=new THREE.Shape(),x=-w/2,y=-h/2;
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function solid(shape,depth,bevel=.06){const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:6,curveSegments:28,steps:1});g.translate(0,0,-depth/2);g.computeVertexNormals();return g;}
function label(text,w,h,color='#304719',size=48){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle=color;x.font=`600 ${size}px "PingFang SC",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(text,512,128);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));return m;
}
export function createDevicePreview({container,gameCanvas,artwork,onKey,onHold,onRelease,onScreen,onPhoto,muted,onViewSide,powered,paused,bindScreen}){
 const scene=new THREE.Scene();scene.background=new THREE.Color('#f4f3ee');
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 renderer.domElement.setAttribute('aria-label','可旋转的吉蛙三维模型，拖动旋转，滚轮或双指缩放');renderer.domElement.setAttribute('role','img');container.append(renderer.domElement);
 const camera=new THREE.PerspectiveCamera(34,1,.1,100);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.09;controls.enablePan=false;controls.minPolarAngle=.22;controls.maxPolarAngle=Math.PI-.22;controls.autoRotateSpeed=1.1;controls.target.set(0,.03,0);
 scene.add(new THREE.HemisphereLight(0xfafff1,0x73805e,1.75));
 const key=new THREE.DirectionalLight(0xffffff,2.15);key.position.set(4,7,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-5;key.shadow.camera.right=5;key.shadow.camera.top=5;key.shadow.camera.bottom=-5;key.shadow.normalBias=.015;key.shadow.radius=4;scene.add(key);
 const fill=new THREE.DirectionalLight(0xe4f2ff,.85);fill.position.set(-5,2,-4);scene.add(fill);
 const rim=new THREE.DirectionalLight(0xfaffef,1.05);rim.position.set(0,4,-5);scene.add(rim);
 const toy=new THREE.Group();scene.add(toy);
 const green=new THREE.MeshPhysicalMaterial({color:0x9ac639,roughness:.55,metalness:0,clearcoat:.18,clearcoatRoughness:.5});
 const darkGreen=new THREE.MeshStandardMaterial({color:0x78a135,roughness:.76});
 const black=new THREE.MeshStandardMaterial({color:0x19201a,roughness:.47});
 function mesh(geometry,material,parent=toy){const m=new THREE.Mesh(geometry,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 const buttons=buildShell(toy,artwork,green);
 const battery=mesh(solid(roundedShape(2.08,1.95,.18),.025,.012),new THREE.MeshStandardMaterial({color:0x92c84a,roughness:.75}));battery.position.set(0,-.32,-.514);
 const seam=mesh(solid(roundedShape(2.13,2,.2),.015,.006),new THREE.MeshStandardMaterial({color:0x618e2d,roughness:.7}));seam.position.set(0,-.32,-.502);
 for(let i=0;i<5;i++){const vent=mesh(solid(roundedShape(.72,.035,.017),.012,.005),new THREE.MeshStandardMaterial({color:0x547c2a,roughness:1}));vent.position.set(0,.58+i*.1,-.51);}
 const screwMat=new THREE.MeshStandardMaterial({color:0x527d27,roughness:.55});
 for(const x of [-.89,.89])for(const y of [-1.18,.52]){const screw=mesh(new THREE.CylinderGeometry(.037,.037,.018,16),screwMat);screw.rotation.x=Math.PI/2;screw.position.set(x,y,-.54);}
 const backBrand=label('JIWA POCKET',1.7,.33,'#456c24',62);backBrand.rotation.y=Math.PI;backBrand.position.set(0,-.02,-.547);toy.add(backBrand);
 const backNote=label('呱，慢慢来。',1.24,.31,'#456c24',55);backNote.rotation.y=Math.PI;backNote.position.set(0,-.43,-.547);toy.add(backNote);
 // Mount the optic above the speaker grille. Its local +Z points out of the back.
 const optic=new THREE.Group();optic.position.set(0,1.29,-.462);optic.rotation.y=Math.PI;toy.add(optic);
 function lensRing(radius,thickness,height,material){
  const part=mesh(new THREE.CylinderGeometry(radius,radius,thickness,56),material,optic);
  part.rotation.x=Math.PI/2;part.position.z=height;return part;
 }
 lensRing(.215,.095,0,darkGreen);
 const collar=new THREE.MeshStandardMaterial({color:0x343b33,metalness:.45,roughness:.32});
 lensRing(.181,.044,.051,collar);
 lensRing(.147,.018,.079,black);
 const lensGlass=new THREE.MeshPhysicalMaterial({color:0x172b3f,roughness:.14,metalness:.32,clearcoat:1});
 const lens=mesh(new THREE.SphereGeometry(.119,40,18),lensGlass,optic);lens.scale.z=.25;lens.position.z=.086;
 const glint=mesh(new THREE.SphereGeometry(.018,16,10),new THREE.MeshBasicMaterial({color:0x9fcbdf}),optic);
 glint.scale.set(1,.55,.23);glint.position.set(-.043,.047,.112);
 const loop=mesh(new THREE.TorusGeometry(.105,.036,12,32),darkGreen);loop.position.set(.05,1.83,-.19);
 const glassWidth=glass.w;
 const bezel=mesh(solid(roundedShape(glassWidth+.15,glassWidth+.15,.145),.042,.02),black);
 bezel.position.copy(glass.center);bezel.position.z-=.035;
 const screenGeometry=new THREE.ShapeGeometry(roundedShape(glassWidth,glassWidth,.105));
 const pos=screenGeometry.attributes.position,uv=screenGeometry.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/glassWidth+.5,pos.getY(i)/glassWidth+.5);
 const texture=new THREE.CanvasTexture(gameCanvas);texture.colorSpace=THREE.SRGBColorSpace;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.generateMipmaps=false;
 const screen=mesh(screenGeometry,new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));screen.position.copy(glass.center);screen.position.z+=.020;screen.userData.action='screen';screen.castShadow=false;
 const powerGroup=new THREE.Group();powerGroup.position.copy(artworkPoint(622,400,.02));powerGroup.rotation.y=Math.PI/2;powerGroup.userData.action='power';toy.add(powerGroup);
 const powerBase=mesh(solid(roundedShape(.29,.55,.08),.04,.015),darkGreen,powerGroup);
 const powerSwitch=mesh(solid(roundedShape(.18,.24,.05),.04,.012),green,powerGroup);powerSwitch.position.set(0,.07,.045);
 const pLabel=label('⏻',.23,.23,'#2b4415',100);pLabel.position.set(0,.065,.083);powerGroup.add(pLabel);
 // A separate pushbutton below the power switch on the right flank.
 const muteGroup=new THREE.Group();muteGroup.position.copy(artworkPoint(622,487,.015));muteGroup.rotation.y=Math.PI/2;
 muteGroup.userData.action='mute';toy.add(muteGroup);
 mesh(solid(roundedShape(.36,.39,.12),.055,.012),darkGreen,muteGroup);
 const muteKey=mesh(solid(roundedShape(.285,.32,.09),.052,.016),new THREE.MeshStandardMaterial({color:0xc5d875,roughness:.48}),muteGroup);
 const ink=new THREE.MeshBasicMaterial({color:0x324922});
 const speaker=new THREE.Shape();speaker.moveTo(-.094,-.031);speaker.lineTo(-.055,-.031);speaker.lineTo(-.006,-.072);
 speaker.lineTo(-.006,.072);speaker.lineTo(-.055,.031);speaker.lineTo(-.094,.031);speaker.closePath();
 const glyph=mesh(new THREE.ShapeGeometry(speaker),ink,muteKey);glyph.position.z=.045;
 const arc=mesh(new THREE.TorusGeometry(.058,.009,8,24,Math.PI*.76),ink,glyph);
 arc.position.x=.003;arc.rotation.z=-Math.PI*.38;
 const slash=mesh(new THREE.BoxGeometry(.013,.114,.008),ink,glyph);slash.position.x=.053;slash.rotation.z=-.55;
 const original={root:toy,screen,buttons,lens,power:pLabel,mute:glyph};
 screen.userData.width=glassWidth;
 const variants=new Map([['original',original]]);
 let model=original,modelId='original',lidOpen=true,opening=1,studioEnvironment=null;
 function chooseModel(id){
  if(!['original','egg','flip','retro'].includes(id))return false;
  if(!studioEnvironment&&id!=='original'){installStudioLight(scene,renderer);studioEnvironment=scene.environment;}
  scene.environment=id==='original'?null:studioEnvironment;
  renderer.toneMapping=id==='original'?THREE.ACESFilmicToneMapping:THREE.NeutralToneMapping;
  floor.material.opacity=id==='original'?.1:.027;
  contact.visible=id!=='original';
  if(!variants.has(id)){
   const next=buildHandheld(id,screen.material);
   variants.set(id,next);scene.add(next.root);
  }
  for(const [key,item] of variants)item.root.visible=key===id;
  model=variants.get(id);modelId=id;
  if(id==='flip')model.pose(opening);
  placeGround();
  model.root.updateMatrixWorld(true);dirty=true;renderer.shadowMap.needsUpdate=true;
  return true;
 }
 function fold(){if(!model.pose)return false;lidOpen=!lidOpen;dirty=true;return lidOpen;}
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),new THREE.ShadowMaterial({color:0x394b26,opacity:.1}));floor.rotation.x=-Math.PI/2;floor.position.y=-2.07;floor.receiveShadow=true;scene.add(floor);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;
 const shadowPen=shadowCanvas.getContext('2d'),fade=shadowPen.createRadialGradient(64,64,1,64,64,63);
 fade.addColorStop(0,'rgba(50,57,28,.23)');fade.addColorStop(.52,'rgba(60,64,36,.09)');fade.addColorStop(1,'rgba(80,81,53,0)');
 shadowPen.fillStyle=fade;shadowPen.fillRect(0,0,128,128);
 const contact=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,toneMapped:false}));
 contact.rotation.x=-Math.PI/2;contact.visible=false;scene.add(contact);
 function placeGround(){
  const y=model.foot?model.foot():modelId==='egg'?-1.96:modelId==='retro'?-1.77:-2.07;
  floor.position.y=y-.025;contact.position.set(0,y-.016,model.foot?opening*.96:0);
  contact.scale.set(modelId==='egg'?2.7:3.1,model.foot?1.85:1.45,1);
 }
 let active=false,baseDistance=9,last=performance.now(),hadSize=false,dirty=true,lastTexture=0,lastPowered=null,lastPaused=null;let targetDirection=new THREE.Vector3(.22,.085,1).normalize();
 function resize(){const w=container.clientWidth,h=container.clientHeight;if(w<2||h<2)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();baseDistance=Math.max(4.7/(2*Math.tan(THREE.MathUtils.degToRad(17))),3.9/(2*Math.tan(THREE.MathUtils.degToRad(17))*camera.aspect))*1.1;controls.minDistance=baseDistance*.65;controls.maxDistance=baseDistance*1.8;if(!hadSize){camera.position.copy(targetDirection).multiplyScalar(baseDistance).add(controls.target);hadSize=true;}else{const dir=camera.position.clone().sub(controls.target).normalize();camera.position.copy(dir.multiplyScalar(Math.max(controls.minDistance,Math.min(baseDistance,controls.maxDistance)))).add(controls.target);}controls.update();}
 let rearView=false;
 controls.addEventListener('change',()=>{
  dirty=true;const rear=Math.cos(controls.getAzimuthalAngle())<0;
  if(rear!==rearView){rearView=rear;onViewSide(rear);}
 });
 const observer=new ResizeObserver(()=>{resize();dirty=true;});observer.observe(container);
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),starts=new Map();let multi=false;
 function setRay(x,y){const r=renderer.domElement.getBoundingClientRect();pointer.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);camera.updateMatrixWorld();raycaster.setFromCamera(pointer,camera);}
 function hitAt(x,y){setRay(x,y);const hit=raycaster.intersectObject(model.root,true)[0];if(!hit)return null;let object=hit.object;while(object&&!object.userData.action)object=object.parent;const action=object?.userData.action;return {action:action==='face'?faceAction(hit.uv):action,uv:hit.uv};}
 const screenPlane=new THREE.Plane(),normal=new THREE.Vector3(),origin=new THREE.Vector3(),intersection=new THREE.Vector3();
 bindScreen(renderer.domElement,(e,strict)=>{
  if(strict){const hit=hitAt(e.clientX,e.clientY);
   return hit?.action==='screen'?[hit.uv.x*480,(1-hit.uv.y)*480]:null;}
  setRay(e.clientX,e.clientY);
  const surface=model.screen,w=surface.userData.width;
  screenPlane.setFromNormalAndCoplanarPoint(surface.getWorldDirection(normal),surface.getWorldPosition(origin));
  if(!raycaster.ray.intersectPlane(screenPlane,intersection))return null;
  surface.worldToLocal(intersection);
  return [(intersection.x/w+.5)*480,(.5-intersection.y/w)*480];
 });
 renderer.domElement.addEventListener('pointerdown',e=>{
  const hit=hitAt(e.clientX,e.clientY);
  const start={x:e.clientX,y:e.clientY,dragged:false,held:false,timer:null,action:hit?.action,jump:false};starts.set(e.pointerId,start);
  if(starts.size>1){multi=true;for(const [id,value] of starts){clearTimeout(value.timer);if(value.jump)onRelease(id,true);}}
  if(!multi&&e.button===0)start.jump=onHold(hit,e.pointerId);
  if(!multi&&!start.jump&&start.action==='b'&&e.button===0)start.timer=setTimeout(()=>{if(!start.dragged&&starts.has(e.pointerId)){start.held=true;onKey('power');dirty=true;}},850);
 });
 renderer.domElement.addEventListener('contextmenu',e=>{if([...starts.values()].some(start=>start.jump))e.preventDefault();});
 renderer.domElement.addEventListener('pointermove',e=>{const start=starts.get(e.pointerId);if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>5){start.dragged=true;clearTimeout(start.timer);if(start.jump)onRelease(e.pointerId,true);}});
 renderer.domElement.addEventListener('pointerup',e=>{
  const start=starts.get(e.pointerId);if(start)clearTimeout(start.timer);starts.delete(e.pointerId);const wasMulti=multi;if(!starts.size)multi=false;
  if(start?.jump){onRelease(e.pointerId,wasMulti||start.dragged||Math.hypot(start.x-e.clientX,start.y-e.clientY)>5);return;}
  if(!start||wasMulti||start.held||start.dragged||Math.hypot(start.x-e.clientX,start.y-e.clientY)>5||e.button>0)return;
  const hit=hitAt(e.clientX,e.clientY);if(!hit||hit.action!==start.action)return;
  if(hit.action==='screen'&&hit.uv)onScreen(hit.uv.x*480,(1-hit.uv.y)*480);else if(hit.action==='capture')onPhoto();else if(hit.action)onKey(hit.action);dirty=true;
 });
 renderer.domElement.addEventListener('pointercancel',e=>{onRelease(e.pointerId,true);clearTimeout(starts.get(e.pointerId)?.timer);starts.delete(e.pointerId);if(!starts.size)multi=false;});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();document.dispatchEvent(new CustomEvent('jiwa-3d-unavailable'));});
 function frame(now){
  const dt=Math.min(.2,(now-last)/1000);last=now;
  if(active&&!document.hidden){
   const changed=controls.update(dt),on=powered(),pause=paused();
   const needsTexture=on!==lastPowered||pause!==lastPaused||(on&&!pause&&now-lastTexture>1000/30);
   if(needsTexture){texture.needsUpdate=true;lastTexture=now;lastPowered=on;lastPaused=pause;}
   if(model.pose&&opening!==Number(lidOpen)){
    const target=Number(lidOpen),increment=Math.min(Math.abs(target-opening),dt*1.6);
    opening=THREE.MathUtils.clamp(opening+Math.sign(target-opening)*increment,0,1);
    if(Math.abs(opening-target)<.0001)opening=target;
    model.pose(opening);placeGround();dirty=true;renderer.shadowMap.needsUpdate=true;
   }
   model.buttons.forEach((button,i)=>{const z=button.userData.restZ-(document.querySelector('#key-'+['a','b','c'][i]).classList.contains('pressed') ? .042 : 0);if(button.position.z!==z){button.position.z=z;dirty=true;renderer.shadowMap.needsUpdate=true;}});
   const quiet=muted(),depth=quiet ? .042 : .069;
   if(muteKey.position.z!==depth){
    muteKey.position.z=depth;arc.visible=!quiet;slash.visible=quiet;dirty=true;
   }
   const powerY=on ? .07 : -.07;if(powerSwitch.position.y!==powerY){powerSwitch.position.y=powerY;dirty=true;renderer.shadowMap.needsUpdate=true;}
   if(changed||needsTexture||dirty){renderer.render(scene,camera);dirty=false;}
  }
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
 function projected(object){
  const point=object.getWorldPosition(new THREE.Vector3()).project(camera);
  const bounds=renderer.domElement.getBoundingClientRect();
  return {x:Number((bounds.left+(point.x+1)*bounds.width/2).toFixed(2)),
   y:Number((bounds.top+(1-point.y)*bounds.height/2).toFixed(2))};
 }
 return {chooseModel,fold,touchesToy(x,y){return active&&Boolean(hitAt(x,y));},setActive(v){active=v;controls.enabled=v;if(v){resize();dirty=true;lastPowered=null;renderer.render(scene,camera);}},turnOver(){const towardRear=!rearView;controls.autoRotate=false;const damp=controls.enableDamping;controls.enableDamping=false;controls.update();camera.position.set(towardRear ? .48 : 0,towardRear ? .10 : 0,towardRear ? -1 : 1).normalize().multiplyScalar(baseDistance).add(controls.target);controls.target.set(0,.03,0);controls.update();controls.enableDamping=damp;camera.updateMatrixWorld();if(active)renderer.render(scene,camera);},auto(){controls.autoRotate=!controls.autoRotate;return controls.autoRotate;},getState(){camera.updateMatrixWorld();return {active,autoRotate:controls.autoRotate,azimuth:Number(controls.getAzimuthalAngle().toFixed(3)),polar:Number(controls.getPolarAngle().toFixed(3)),distance:Number(camera.position.distanceTo(controls.target).toFixed(3)),webgl:true,rearView,model:modelId,lidOpen:model.pose?lidOpen:null,opening:model.pose?opening:null,screen:projected(model.screen),hardware:{rearLens:projected(model.lens),muteButton:projected(model.mute),powerButton:projected(model.power)},buttons:model.buttons.map(button=>{const point=button.getWorldPosition(new THREE.Vector3()).project(camera),bounds=renderer.domElement.getBoundingClientRect();return {key:button.userData.action,x:Number((bounds.left+(point.x+1)*bounds.width/2).toFixed(2)),y:Number((bounds.top+(1-point.y)*bounds.height/2).toFixed(2))};})};}};
}
