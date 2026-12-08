export const CHARGE_SECONDS=1.15;
export const ASCENT_SECONDS=2.9, SPLASH_SECONDS=1.15;
const MIN_DISTANCE=38, EXTRA_DISTANCE=208;

function padAfter(previous, index, seed) {
 const noise=n=>{const v=Math.sin(n*127.1+seed*311.7)*43758.5453;return v-Math.floor(v);};
 const stage=Math.floor((index-1)/5);
 return {x:previous.x+104+noise(index)*63+Math.min(stage*5,28),
  y:221+noise(index+1001)*60, radius:Math.max(27,44-stage*2)-noise(index+2003)*3};
}

export function newPond(seed=Math.random()){
 const current={x:0,y:265,radius:48};
 const next=padAfter(current,1,seed);
 return {seed,steps:0,phase:'ready',introTime:0,charge:0,elapsed:0,current,next,
  beyond:padAfter(next,2,seed),x:current.x,y:current.y,camera:current.x,previous:null,flight:null};
}

export function startCharge(p){
 if(p.phase==='ascent'){p.phase='ready';p.elapsed=0;return;}
 if(p.phase==='failed'){Object.assign(p,newPond());return;}
 if(p.phase!=='ready')return;
 p.phase='charging';p.charge=0;
}
export function cancelCharge(p){
 if(p?.phase==='charging'){p.phase='ready';p.charge=0;}
}
export function jumpRange(p){
 const dx=p.next.x-p.x,dy=p.next.y-p.y,length=Math.hypot(dx,dy);
 const rx=p.next.radius*.93,ry=rx*.49;
 const tolerance=length/Math.hypot(dx/rx,dy/ry);
 return {min:(length-tolerance-MIN_DISTANCE)/EXTRA_DISTANCE,max:(length+tolerance-MIN_DISTANCE)/EXTRA_DISTANCE};
}
export function releaseJump(p){
 if(p.phase!=='charging')return;
 const dx=p.next.x-p.x,dy=p.next.y-p.y,length=Math.hypot(dx,dy);
 const distance=MIN_DISTANCE+EXTRA_DISTANCE*p.charge;
 p.flight={fromX:p.x,fromY:p.y,toX:p.x+dx/length*distance,toY:p.y+dy/length*distance,duration:.43+.3*p.charge};
 p.phase='air';p.elapsed=0;
}
export function stepPond(p,dt){
 p.introTime+=dt;
 if(p.phase==='ascent'){
  p.elapsed=Math.min(ASCENT_SECONDS,p.elapsed+dt);return false;
 }
 if(p.phase==='charging')p.charge=Math.min(1,p.charge+dt/CHARGE_SECONDS);
 p.camera+=(p.current.x-p.camera)*(1-Math.exp(-7*dt));
 if(p.phase==='splash'){
  p.elapsed+=dt;
  if(p.elapsed>=SPLASH_SECONDS)p.phase='failed';
 }
 if(p.phase!=='air')return false;
 const f=p.flight;
 p.elapsed+=dt;
 const t=Math.min(1,p.elapsed/f.duration);
 p.x=f.fromX+(f.toX-f.fromX)*t;p.y=f.fromY+(f.toY-f.fromY)*t;
 if(t<1)return false;
 p.elapsed=0;p.charge=0;
 if(Math.hypot((p.x-p.next.x)/(p.next.radius*.93),(p.y-p.next.y)/(p.next.radius*.93*.49))>1){
  p.phase='splash';return false;
 }
 p.steps++;p.lastLanding=p.introTime;p.previous=p.current;p.current=p.next;p.next=p.beyond;
 p.beyond=padAfter(p.next,p.steps+2,p.seed);p.phase=(p.steps===11||p.steps===21)?'ascent':'ready';
 return true;
}
