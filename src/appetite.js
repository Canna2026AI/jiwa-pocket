// Choose the two daytime reminders once per local calendar day.
const HOUR=3600000;
export function appetiteDay(previous,now,random=Math.random){
 const local=new Date(now),at=hour=>new Date(local.getFullYear(),local.getMonth(),local.getDate(),hour).getTime();
 const day=at(0);
 if(previous?.day===day&&previous.end===at(24)&&Array.isArray(previous.times)&&previous.times.length===2&&previous.times.every(Number.isFinite)&&previous.until?.length===2)return previous;
 return {day,end:at(24),times:[8,14].map(hour=>at(hour)+random()*3*HOUR),until:[at(12),at(18)],used:0,asking:previous?.asking===true};
}
export const isHungry=save=>save.scene==='day'&&(save.hunger===0||save.appetite.asking);
export function checkAppetite(save,now){
 const prev=save.appetite;
 if(now<prev.day||now>=prev.end)save.appetite=appetiteDay(prev,now);
 const schedule=save.appetite;
 if(save.scene==='day'&&save.hunger<=30&&now-save.lastFedAt>=HOUR){
  const i=schedule.times.findIndex((time,index)=>!(schedule.used&(1<<index))&&now>=time&&now<schedule.until[index]);
  if(i>=0){schedule.used|=1<<i;schedule.asking=true;return true;}
 }
 return prev!==schedule;
}
