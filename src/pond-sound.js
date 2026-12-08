import {CHARGE_SECONDS} from './pond.js';

// Short, original synthesized cues share the game's master gain.
export function pondInstruments(context,bus){
 let charging=null;
 function note(from,to,duration,volume,delay=0,type='sine'){
  const t=context.currentTime+delay,osc=context.createOscillator(),gain=context.createGain();
  osc.type=type;osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+duration);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+duration+.02);
 }
 function stop(){
  if(!charging)return;
  const {osc,gain}=charging,t=context.currentTime;charging=null;
  gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(.0001,t,.012);osc.stop(t+.055);
 }
 return {stop,play(kind,value=0){
  stop();
  switch(kind){
   case 'charging':{
    const t=context.currentTime,osc=context.createOscillator(),gain=context.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(170,t);osc.frequency.exponentialRampToValueAtTime(590,t+CHARGE_SECONDS);
    gain.gain.value=.0001;gain.gain.setTargetAtTime(.056,t,.055);
    osc.connect(gain);gain.connect(bus);osc.start(t);charging={osc,gain};break;
   }
   case 'air':note(300+180*value,880,.16,.13,0,'triangle');break;
   case 'land':note(660,720,.10,.13);note(1010,1120,.16,.12,.065);break;
   case 'splash':note(205,52,.28,.21);note(500,120,.13,.10,.08);note(760,230,.12,.065,.16);break;
   case 'ascent':[392,494,587,784,988].forEach((f,i)=>note(f,f*1.002,.69,.095,i*.105));break;
  }
 }};
}
