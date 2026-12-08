// Each drawing occupies a 64 × 64 tile. Paths share the outline and colours
// of the handheld screen, including when the canvas is used as a 3D texture.
const ink='#40523b',leaf='#98bc6b',forest='#638e5b',cream='#fff2cf',rose='#e99786',gold='#e6b968';
const icons={
 map:[
  [gold,'M29 8 Q32 5 35 8 L36 56 Q32 59 28 56 Z'],
  [leaf,'M8 13 L44 13 L56 21 L45 29 L8 29 Q6 21 8 13 Z'],
  [cream,'M53 32 L20 32 L9 40 L20 47 L53 47 Z'],
  [null,'M15 21 H37 M25 39 H45'],
 ],
 feed:[
  [rose,'M7 28 C7 15 19 12 31 17 C44 10 56 16 56 28 C56 40 39 56 31 58 C23 57 7 41 7 28 Z'],
  [leaf,'M31 17 C28 11 30 5 36 5 L36 13 L48 11 L41 19 L47 23 L33 22 L26 28 L27 20 L15 22 L22 15 Z'],
  [null,'M17 30 l1 3 M26 35 l1 3 M38 30 l-1 3 M47 27 l-1 3 M20 40 l2 2 M34 45 l-1 3'],
 ],
 sleep:[
  [gold,'M44 9 C31 5 17 12 15 25 C12 39 22 49 36 49 C46 49 55 43 58 33 C49 40 37 36 34 26 C32 19 36 12 44 9 Z'],
  [cream,'M9 38 Q15 40 20 37 Q28 34 36 40 L40 38 Q44 38 41 44 L40 50 Q43 58 36 55 Q26 59 15 53 Q7 55 9 49 L10 45 Q6 38 9 38 Z'],
  [gold,'M53 10 l1.6 4.9 4.9 1.6 -4.9 1.6 -1.6 4.9 -1.6-4.9 -4.9-1.6 4.9-1.6 Z'],
 ],
 shop:[
  [cream,'M10 26 H54 V54 H10 Z'],
  [leaf,'M8 26 L14 12 H50 L56 26 Q55 34 48 30 Q44 35 39 30 Q34 35 29 30 Q24 35 19 30 Q13 35 8 29 Z'],
  [gold,'M15 37 H31 V46 H15 Z'],[forest,'M37 37 H48 V54 H37 Z'],
  [null,'M23 15 L20 25 M32 15 V25 M42 15 L44 25 M7 55 H57'],
 ],
 album:[
  [gold,'M8 15 L44 8 L52 48 L16 55 Z'],[cream,'M17 15 L55 17 L53 56 L15 54 Z'],
  [leaf,'M22 21 L49 22 L48 43 L21 42 Z'],
  [forest,'M22 36 L30 29 L35 34 L40 31 L48 39 L48 43 L21 42 Z'],
  [gold,'M42 24 a3 3 0 1 0 .1 0 Z'],[null,'M24 48 l13 1'],
 ],
 stats:[
  [leaf,'M14 10 H49 Q53 10 53 14 V54 H16 Q11 54 11 49 V16 Q11 10 14 10 Z'],
  [cream,'M17 11 H48 V48 H16 Q12 48 12 51 V16 Q12 12 17 11 Z'],
  [leaf,'M21 29 Q18 22 24 21 Q28 19 30 24 L34 24 Q37 18 42 21 Q46 23 43 29 Q47 38 33 39 Q18 39 21 29 Z'],
  [null,'M25 25 v.7 M39 25 v.7 M28 32 Q33 36 37 32 M17 52 H46'],
 ],
 park:[
  [leaf,'M27 45 L13 39 C2 43 5 54 21 55 C36 56 44 46 35 40 Q28 36 19 38 Z'],
  [forest,'M47 22 L36 17 C28 22 33 29 45 30 C58 31 63 24 57 18 Q52 15 44 16 Z'],
  [null,'M17 32 Q18 27 20 25 M24 19 Q27 16 30 15 M35 13 Q38 12 40 13'],
 ],
 wardrobe:[
  [gold,'M21 27 C21 23 28 21 32 20 V17 Q39 14 36 9 Q32 4 27 10 L24 9 Q27 1 35 4 Q45 10 37 18 L35 21 Q40 22 44 28 L54 35 Q58 40 52 41 H12 Q6 40 10 35 Z'],
  [leaf,'M22 24 L27 22 Q32 30 37 22 L42 24 L52 35 L45 41 L40 37 L41 54 Q32 57 23 54 L24 37 L19 41 L12 35 Z'],
  [null,'M26 49 Q32 51 38 49'],
 ],
 camera:[
  [leaf,'M6 23 Q6 19 11 19 H21 L25 13 H39 L43 19 H54 Q58 19 58 24 V48 Q58 53 53 53 H12 Q6 53 6 48 Z'],
  [cream,'M42 35 A10 10 0 1 1 22 35 A10 10 0 1 1 42 35 Z'],
  [forest,'M37 35 A5 5 0 1 1 27 35 A5 5 0 1 1 37 35 Z'],[null,'M47 25 H52'],
 ],
 warehouse:[
  [gold,'M8 28 L32 20 L56 28 L54 51 L32 58 L10 50 Z'],
  [cream,'M7 26 L31 18 L57 26 L32 35 Z'],
  [leaf,'M23 21 L33 18 L44 22 L35 25 Z M35 25 L44 22 L44 30 L36 33 Z'],
  [null,'M32 36 V56 M15 40 l10 3 M15 45 l8 2'],
 ],
};
const drawings=Object.fromEntries(Object.entries(icons).map(([name,layers])=>[
 name,layers.map(([fill,path])=>({fill,path:new Path2D(path)})),
]));
export function drawMenuIcon(c,mode){
 c.save();c.scale(1.88,1.88);c.translate(-32,-32);
 c.strokeStyle=ink;c.lineWidth=1.8;c.lineJoin='round';c.lineCap='round';
 for(const {fill,path} of drawings[mode]){
  if(fill){c.fillStyle=fill;c.fill(path);}
  c.stroke(path);
 }
 c.restore();
}
