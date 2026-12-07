export function createSoundtrack(){
 const track=new Audio('/assets/weekend-loop.m4a');track.id='bgm';track.loop=true;track.volume=.26;track.preload='auto';document.body.append(track);
 let enabled=true;try{enabled=localStorage.getItem('jiwa-music-v2')!=='off';}catch{}
 let unlocked=false,active=true,desired=false,context=null;
 function sync(){const wanted=enabled&&unlocked&&active;if(wanted===desired)return;desired=wanted;if(wanted)track.play().catch(()=>{desired=false;});else track.pause();}
 return {get enabled(){return enabled;},get playing(){return !track.paused;},unlock(){unlocked=true;sync();},setActive(v){active=v;sync();},toggle(){enabled=!enabled;try{localStorage.setItem('jiwa-music-v2',enabled?'on':'off');}catch{}sync();return enabled;},beep(key){if(!enabled||!unlocked||!active)return;try{context??=new AudioContext();context.resume();const o=context.createOscillator(),gain=context.createGain();o.type='sine';o.frequency.value={a:580,b:760,c:430}[key]||620;gain.gain.setValueAtTime(.018,context.currentTime);gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.07);o.connect(gain);gain.connect(context.destination);o.start();o.stop(context.currentTime+.07);}catch{}}};
}
