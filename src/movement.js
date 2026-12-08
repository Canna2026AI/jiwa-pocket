import {getFeedMenu} from './shop-catalog.js';

// Foot positions on the paved town paths in the 480 × 480 map illustration.
const junctions = {
  square:[204,312], bend:[239,285], fork:[271,252],
  cafePath:[201,285], cafeStep:[175,269], orders:[158,256],
  shopPath:[307,245], crossing:[333,248], shopStep:[373,258], shop:[435,253],
  lowBend:[167,345], waterside:[175,366], park:[202,379],
  homePath:[144,379], lane:[148,408], home:[168,432]
};
const streets=[
  ['orders','cafeStep','cafePath','square','bend','fork','shopPath','crossing','shopStep','shop'],
  ['square','lowBend','homePath','lane','home'],['lowBend','waterside','park']
];
export function townRoute(from,to) {
  const queue=[[from]],seen=new Set([from]);
  for(const path of queue){
    const last=path[path.length-1];
    if(last===to)return path.map(node=>junctions[node]);
    for(const street of streets){
      const i=street.indexOf(last);if(i<0)continue;
      for(const next of [street[i-1],street[i+1]]){
        if(next&&!seen.has(next)){seen.add(next);queue.push([...path,next]);}
      }
    }
  }
  return [junctions.square];
}
export function routeLength(path){
  let length=0;
  for(let i=1;i<path.length;i++)length+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
  return length;
}
export function walkPosition(g){
  const path=g.mode==='travel'?g.travelPath:[junctions[g.townNode]];
  let remaining=Math.min(1,g.modeTime/g.travelDuration)*routeLength(path);
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],dx=path[i][0]-x,dy=path[i][1]-y,len=Math.hypot(dx,dy);
    if(remaining<=len||i===path.length-1)return {x:x+dx*remaining/len,y:y+dy*remaining/len,facing:Math.sign(dx)||1};
    remaining-=len;
  }
  return {x:path[0][0],y:path[0][1],facing:1};
}

// Origins coincide with the ingredient or appliance on the work surface.
const stations = {
  bake:[129,218], pick:[132,222], brew:[151,229], dig:[106,259],
  'stored-tea':[138,215],'stored-cake':[128,211],'stored-cookie':[130,225],toast:[141,229], blend:[145,218], simmer:[127,207],
};
export const MOUTH = [319,153];
export const PREP_END = 1.12;
export const REACH_MOUTH = 1.88;
export const clampUnit = n => Math.max(0, Math.min(1,n));
const ease = n => n*n*(3-2*n);

export function mealOrigin(source,point) {
  if(source==='dig' && point && point[0]>=42 && point[0]<=196 && point[1]>=218 && point[1]<=264) return [...point];
  return [...stations[source]];
}

export function startMeal(g,spot) {
  if(g.mode!=='feed' || g.feedPhase!=='idle' || !g.powered || g.paused) return false;
  const item=getFeedMenu(g.save)[g.cursor];
  if(!item)return false;
  g.feedFrom=mealOrigin(item.source,spot);
  g.feedFood=item.index;
  g.feedItemId=item.id;
  g.feedPhase='approach';
  g.feedTime=0;
  g.feedRewarded=false;
  g.toastTime=0;
  return true;
}

export function foodFlight(g) {
  const [sx,sy]=g.feedFrom;
  const t=ease(clampUnit((g.feedTime-PREP_END)/(REACH_MOUTH-PREP_END)));
  const bite=clampUnit((g.feedTime-REACH_MOUTH)/.26);
  return {
    x:sx+(MOUTH[0]-sx)*t,
    y:sy+(MOUTH[1]-sy)*t-18*Math.sin(Math.PI*t),
    spin:-.08*Math.sin(Math.PI*t),
    size:49-15*t,
    bite,
  };
}
