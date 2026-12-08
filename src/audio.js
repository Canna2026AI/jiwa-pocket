import {pondInstruments} from './pond-sound.js';
export function createSoundtrack(){
 const track=new Audio('/assets/weekend-loop.m4a');
 track.id='bgm';track.loop=true;track.preload='auto';document.body.append(track);
 let instruments=null,previousPond=null,previousPhase='',previousSteps=0;
 let muted=false,level=60,remembered=60,unlocked=false,cinematic=false,active=true,wanted=false,context,bus,media;
 try{
  const prefs=JSON.parse(localStorage.getItem('jiwa-sound-v3')||'null');
  muted=prefs?prefs.muted===true:localStorage.getItem('jiwa-music-v2')==='off';
  if(Number.isInteger(prefs?.level))level=Math.max(0,Math.min(100,prefs.level));
  if(prefs?.remembered>0&&prefs.remembered<=100)remembered=prefs.remembered;
 }catch{}
 function save(){try{localStorage.setItem('jiwa-sound-v3',JSON.stringify({muted,level,remembered}));}catch{}}
 function sync(){
  const on=!muted&&level>0&&active;
  if(bus)bus.gain.value=on?level/100:0;
  if(!on)instruments?.stop();
  track.muted=!on;track.volume=media?1:level/100*.44;
  const play=on&&unlocked&&!cinematic;
  if(play===wanted)return;
  wanted=play;if(play)track.play().catch(()=>{wanted=false;});else track.pause();
 }
 function unlock(){
  unlocked=true;
  if(!context)try{
   context=new (window.AudioContext||window.webkitAudioContext)();
   bus=context.createGain();bus.connect(context.destination);instruments=pondInstruments(context,bus);
   const music=context.createGain();music.gain.value=.44;music.connect(bus);
   media=context.createMediaElementSource(track);media.connect(music);
  }catch{}
  if(context?.state==='suspended')context.resume().catch(()=>{});
  sync();
 }
 sync();
 return {get enabled(){return !muted&&level>0;},get level(){return level;},get playing(){return !track.paused;},
  unlock,setCinematic(v){if(cinematic!==v){cinematic=v;sync();}},
  chime(event){
   if(!bus||!this.enabled||!unlocked||!active)return;
   const notes={connect:[523,784],join:[659,784,988],coins:[784,988,1175,1568]}[event];
   notes?.forEach((hz,i)=>{
    const t=context.currentTime+i*.095,osc=context.createOscillator(),gain=context.createGain();
    osc.type='sine';osc.frequency.value=hz;gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(.085,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.28);
    osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+.29);
   });
  },setActive(v){if(active!==v){active=v;sync();}},
  toggle(){if(level===0){level=remembered;muted=false;}else muted=!muted;sync();save();},
  setLevel(v){if(!Number.isFinite(v))return;level=Math.max(0,Math.min(100,Math.round(v)));muted=level===0;if(level>0)remembered=level;sync();save();},
  pond(p){
   if(!p){if(previousPond)instruments?.stop();previousPond=null;previousPhase='';previousSteps=0;return;}
   if(previousPond!==p){previousPhase='';previousSteps=0;}
   if(instruments&&this.enabled&&active&&unlocked){
    if(p.steps>previousSteps)instruments.play('land');
    if(p.phase!==previousPhase){
     if(['charging','air','splash','ascent'].includes(p.phase))instruments.play(p.phase,p.charge);
     else if(previousPhase==='charging')instruments.stop();
    }
   }
   previousPond=p;previousPhase=p.phase;previousSteps=p.steps;
  },
  beep(key){
   if(!bus||!this.enabled||!active||!unlocked)return;
   const tone=context.createOscillator(),gain=context.createGain();tone.type='sine';
   tone.frequency.value={a:580,b:760,c:430}[key]||620;
   gain.gain.setValueAtTime(.032,context.currentTime);gain.gain.exponentialRampToValueAtTime(.0004,context.currentTime+.075);
   tone.connect(gain);gain.connect(bus);tone.start();tone.stop(context.currentTime+.075);
  }
 };
}
