import {campusLine as line,elevation} from './roads';
export const knots=line.indices;
export const points=line.v.map(([x,z])=>({x,z,y:elevation(x,z)}));
const stations=[0];
let beat=0;
export const segments=points.slice(1).map((b,i)=>{
  if(i===knots[beat+1])beat++;
  const a=points[i]!,length=Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y),start=stations[i]!;
  stations.push(start+length);
  const yaw=Math.atan2(b.x-a.x,b.z-a.z);
  const leg=[7,11,17,20,24,30,33].findIndex(k=>beat<k);
  const width=[12,15,12,11.6,14,12,15][leg]!;
  return {a,b,start,length,yaw,leg,width,speed:[9.2,11.3,7.8,7.1,9.2,8.6,6.2][leg]!,exit:0};
});
export const marks=knots.map(i=>stations[i]!);
export const total=marks.at(-1)!;
export const inWater=(_s:number)=>false;
export const inOld=(s:number)=>s<marks[10]!;
export const market=(s:number)=>s>marks[13]!-40&&s<marks[16]!+30;
export const crossings=[124,marks[3]!+60,marks[7]!-62,marks[10]!+26,marks[14]!+48,marks[16]!+27,marks[20]!+36,marks[23]!+42,marks[28]!+42,marks[31]!+62];
export const end=marks[32]!;
export const gate=marks[11]!+50;
export const stadium=marks[22]!;
export const halls=marks[14]!;
export const summit=marks[27]!;
// Interpolate each taper over 48 m, and propagate corner and market braking
// upstream by distance, independent of render frame rate or spline resolution.
for(let i=segments.length-1;i>=0;i--){
  const part=segments[i]!, next=segments[i+1];
  for(const k of [7,11,17,20,24,30]){
    const delta=part.start-marks[k]!;
    if(Math.abs(delta)<24){
      const widths=[12,15,12,11.6,14,12,15],j=segments[knots[k]!]!.leg;
      part.width=widths[j-1]!+(widths[j]!-widths[j-1]!)*(delta/48+.5);
    }
  }
  if(market(part.start)||Math.abs(part.start-gate)<48)part.speed=5.8;
  if(next){
    const turn=Math.acos(Math.cos(next.yaw-part.yaw));
    part.speed=Math.min(part.speed,Math.sqrt(2.05*part.length/Math.max(.00001,turn)));
    part.exit=Math.min(next.speed,Math.sqrt(next.exit**2+3.6*next.length));
  }
}
export function sample(s:number){
  let lo=0,hi=segments.length;
  while(lo+1<hi){
    const i=(lo+hi)>>1;
    if(segments[i]!.start>s)hi=i;else lo=i;
  }
  const part=segments[lo]!,t=(s-part.start)/part.length;
  return {x:part.a.x+(part.b.x-part.a.x)*t,z:part.a.z+(part.b.z-part.a.z)*t,part};
}
export function pose(s:number){
  const a=sample(s-3),b=sample(s+3),mid=sample(s);
  const yaw=Math.atan2(b.x-a.x,b.z-a.z);
  return {x:mid.x-Math.cos(yaw)*1.8,z:mid.z+Math.sin(yaw)*1.8,yaw};
}
export class Trip {
  s=0;
  speed=0;
  elapsed=0;
  advance(dt:number){
    if(this.s>=total)return;
    const {part}=sample(this.s);
    const left=part.start+part.length-this.s;
    const crossing=crossings.find(at=>at+3>this.s);
    const approach=crossing===undefined?Infinity:Math.sqrt(3.6**2+3.6*Math.max(0,crossing-3-this.s));
    const target=Math.min(this.s<12?3.6:part.speed,approach,Math.sqrt(part.exit**2+3.6*left));
    const old=this.speed;
    this.speed+=Math.max(-2.6*dt,Math.min(1.85*dt,target-old));
    this.s=Math.min(total,this.s+dt*(old+this.speed)/2);
    if(this.s>=total)this.speed=0;
    this.elapsed+=dt;
  }
}

// A controlled crossing at the change of lectures. Replay the same manoeuvre
// after a seek, including the seconds where the wheels are stationary.
export const walkAt=marks[16]!+27, halt=walkAt-8, pauseFor=10.6;
export function timeline(){
 const ride=new Trip();ride.speed=3.6;
 const d=[0],v=[ride.speed];
 let arrival=-1;
 const append=(distance:number,speed:number)=>{d.push(distance);v.push(speed)};
 function stopAt(target:number){
   const start=ride.s,initial=ride.speed;
   const duration=2*(target-start)/initial,rate=initial/duration;
   for(let j=1;j<Math.ceil(duration*60);j++){
     const t=j/60;append(start+initial*t-.5*rate*t*t,initial-rate*t);
   }
   append(target,0);ride.s=target;ride.speed=0;
 }
 while(ride.s<end&&d.length<56000){
   const next=arrival<0?halt:end;
   if(ride.speed>0&&next-ride.s<=ride.speed*ride.speed/3.6+.17){
     stopAt(next);
     if(next===end)break;
     arrival=d.length/60;
     for(let j=0;j<60*pauseFor;j++)append(halt,0);
   }else{
     ride.advance(1/60);append(ride.s,ride.speed);
   }
 }
 return {d,v,arrival,duration:(d.length-1)/60};
}
export const run=timeline();
export function crossers(s:number,t:number){
 const progress=t-run.arrival;
 if(Math.abs(s-halt)>105)return [];
 return Array.from({length:6},(_,i)=>{
   const dir=i<3?1:-1;
   const f=Math.min(1,Math.max(0,(progress-.22-.36*(i%3))/9.15));
   const at=walkAt+dir*.88+(i%3-1)*.65;
   return {at,lat:dir*(f*2-1)*7.6,dir,walking:f>0&&f<1};
 });
}

// Braking wave before the crossing, followed by a smooth three-second launch.
// The map and the 3D scene use the same traffic and drop-off bays.
export function traffic(i:number,s:number,t:number){
 const raw=t-run.arrival;
 const wait=raw<0?raw:raw<=pauseFor?0:raw-pauseFor;
 const phase=Math.sign(wait)*(Math.abs(wait)>3?Math.abs(wait)-1.5:wait*wait/6);
 if(i<9){
   const at=s-42+((halt+57+i*29-phase*8.4-s)%261+261)%261;
   const limit=end+30-Math.max(0,t-586)*8.4;
   return {at,lane:1.8,reverse:true,visible:at>0&&at<limit};
 }
 const headway=40-18*Math.max(0,1-Math.abs(s-halt)/270);
 const target=end+12+6.6*(i-9);
 let at=s+20+headway*(i-9)+3*Math.sin(s*.043+i);
 const pull=Math.min(1,Math.max(0,(at-target+43)/34));
 if(at>target-20)at=target-20*Math.exp(-(at-target+20)/20);
 return {at,lane:-1.8-3.33*pull*pull*(3-2*pull),reverse:false,visible:true};
}
