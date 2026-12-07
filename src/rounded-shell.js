import * as THREE from 'three';
import {shellRadius} from './shell-profile.js';

const unit = 0.0058;
const pictureWidth = 640;
const pictureHeight = 800;
const segments = shellRadius.length;

// Expand the original rectangular glass to a square while preserving the positions of the eyes and keys.
function shellY(y) {
  const stops = [[0, 0], [170, 170], [214, 196], [553, 582], [603, 604], [800, 800]];
  for (let i = 1; i < stops.length; i++) {
    const [to, result] = stops[i], [from, start] = stops[i - 1];
    if (y <= to) return start + (result - start) * (y - from) / (to - from);
  }
  return y;
}

function radiusAt(x, y) {
  const angle = (Math.atan2(y-400, x-320) + 2*Math.PI) % (2*Math.PI);
  const index = angle / (2*Math.PI) * segments;
  const a = Math.floor(index) % segments, frac = index - Math.floor(index);
  return THREE.MathUtils.lerp(shellRadius[a], shellRadius[(a+1)%segments], frac);
}

function bump(x, y, cx, cy, w, h, depth) {
  const r = ((x-cx)/w)**2 + ((y-cy)/h)**2;
  return r < 1 ? depth * (1-r)**1.25 : 0;
}

export function frontDepth(x, y) {
  const r = Math.min(1, Math.hypot(x-320, y-400) / radiusAt(x,y));
  const base = .58 * Math.sqrt(Math.max(0, 1-r**6));
  let relief = bump(x,y,145,105,76,80,.23) + bump(x,y,492,105,76,80,.23);
  relief += bump(x,y,57,403,38,60,.16) + bump(x,y,583,403,38,60,.16);
  relief += bump(x,y,130,714,55,44,.11) + bump(x,y,516,714,55,44,.11);
  return base + relief * THREE.MathUtils.smoothstep(1-r,0,.10);
}
export function artworkPoint(x,y,z=frontDepth(x,y)) {
  return new THREE.Vector3((x-320)*unit,(400-shellY(y))*unit,z);
}
export const glass = {w:386*unit, center:artworkPoint(320,383.5,.607)};
const keyCenters = [203,319,435];

// Radial rings wrap continuously around the front, flanks and back. Denser rings at the equator
// keep the silhouette and its normal smooth even when the camera is directly side-on.
function surface(front) {
  const layers=72, positions=[], uvs=[], indices=[];
  for(let layer=0;layer<=layers;layer++){
    const r=Math.sin((Math.PI/2)*layer/layers);
    for(let i=0;i<segments;i++){
      const angle=2*Math.PI*i/segments;
      const x=320+Math.cos(angle)*r*shellRadius[i],y=400+Math.sin(angle)*r*shellRadius[i];
      const z=front?frontDepth(x,y):-.51*Math.sqrt(Math.max(0,1-r**4));
      const p=artworkPoint(x,y,z);
      positions.push(p.x,p.y,p.z);
      const inset=1-.006*THREE.MathUtils.smoothstep(r,.96,1);
      uvs.push((320+(x-320)*inset)/pictureWidth,1-(400+(y-400)*inset)/pictureHeight);
    }
  }
  for(let row=0;row<layers;row++)for(let i=0;i<segments;i++){
    const a=row*segments+i,b=row*segments+(i+1)%segments,c=a+segments,d=b+segments;
    if(front)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d);
  }
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));mesh.setIndex(indices);mesh.computeVertexNormals();
  return mesh;
}

export function buildShell(group, artwork, rearMaterial) {
  const texture = new THREE.Texture(artwork);
  texture.colorSpace=THREE.SRGBColorSpace;texture.needsUpdate=true;
  const frontMaterial=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
  const front=new THREE.Mesh(surface(true),frontMaterial);
  const back=new THREE.Mesh(surface(false),rearMaterial);
  front.castShadow=back.castShadow=true;group.add(back,front);
  // The printed legends and eye highlights stay aligned with the original front artwork.
  front.userData.action='face';
  const buttons=keyCenters.map((x,i)=>{
    const radius=35, rings=12, count=48;
    const pos=[],uv=[],ix=[];
    const anchor=artworkPoint(x,630);
    for(let j=0;j<=rings;j++)for(let k=0;k<count;k++){
      const a=k*2*Math.PI/count, r=j/rings;
      const px=x+radius*r*Math.cos(a),py=630+radius*r*Math.sin(a);
      const at=artworkPoint(px,py,frontDepth(px,py)+.002+.095*Math.sqrt(Math.max(0,1-r*r)));
      pos.push(at.x-anchor.x,at.y-anchor.y,at.z-anchor.z);uv.push(px/pictureWidth,1-py/pictureHeight);
      if(j<rings){const n=j*count+k,m=j*count+(k+1)%count;ix.push(n,m,n+count,m,m+count,n+count);}
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
    const key=new THREE.Mesh(geo,frontMaterial);key.position.copy(anchor);key.userData.restZ=anchor.z;
    key.userData.action=['a','b','c'][i];group.add(key);return key;
  });
  return buttons;
}

export function faceAction(uv) {
  if(!uv)return null;
  const x=uv.x*pictureWidth,y=(1-uv.y)*pictureHeight;
  if(x>229&&x<412&&y>118&&y<174)return 'capture';
  const key=keyCenters.findIndex(cx=>Math.hypot(x-cx,y-630)<=37);
  return key>=0?['a','b','c'][key]:null;
}
