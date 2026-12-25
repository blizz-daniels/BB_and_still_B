import route from "./route.json" with { type: "json" };
import { elevation, spline, type XY } from "./roads.ts";

// The survey fixes the story beats. The intermediate stakes set the curve
// between them, including the T-junctions that must match the local streets.
const stakes:Record<number,XY[]>={
  0:[[1010,4142],[1090,4080],[1160,4048],[1234,4070]],
  1:[[1410,4182],[1480,4170],[1596,4095]],
  4:[[2350,4050],[2397,3984],[2440,3900]],
  5:[[2620,3864],[2700,3900]],
  6:[[2870,3890]],
  7:[[3120,3990],[3260,3940]],
  8:[[3400,3750],[3434,3620],[3510,3435],[3490,3280]],
  9:[[3660,3046]]
};
const guide:XY[]=[],original:number[]=[];
for(const [i,p] of route.waypoints.entries()){
  original.push(guide.length);
  guide.push(p as XY,...(stakes[i]??[]));
}
const line=spline(guide,3,false,.91);
export const knots=original.map(i=>line.indices[i]!);
export const points=line.v.map(([x,z])=>({x,z,y:elevation(x,z)}));
const stations=[0];
let beat=0;
export const segments=points.slice(1).map((b,i)=>{
  if(i===knots[beat+1])beat++;
  const a=points[i]!,length=Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y),start=stations[i]!;
  stations.push(start+length);
  const yaw=Math.atan2(b.x-a.x,b.z-a.z);
  const leg=[2,4,10,20,24,26].findIndex(k=>beat<k);
  const width=[14,19,10.8,21,18,12][leg]!;
  return {a,b,start,length,yaw,leg,width,speed:[6.6,11.8,11.2,12.85,12,8][leg]!,exit:0};
});
export const marks=knots.map(i=>stations[i]!);
export const total=marks.at(-1)!;
export const inWater=(s:number)=>s>=marks[2]!&&s<marks[4]!;
export const inOld=(s:number)=>s>=marks[4]!&&s<marks[10]!;
export const market=(s:number)=>Math.abs(s-marks[7]!)<125;
export function district(s:number){
  return s<marks[2]!? "West Island":inWater(s)?"Lagoon Bridge":inOld(s)?"Old Town":
    s<marks[20]!?"Civic Heights":s<total-460?"Financial District":"Mega Park";
}
export const crossings=[64,212,355,509,688,marks[7]!-62,marks[7]!+71];
// Interpolate each taper over 48 m, and propagate corner and market braking
// upstream by distance, independent of render frame rate or spline resolution.
for(let i=segments.length-1;i>=0;i--){
  const part=segments[i]!, next=segments[i+1];
  for(const k of [2,4,10,20,24]){
    const delta=part.start-marks[k]!;
    if(Math.abs(delta)<24){
      const widths=[14,19,10.8,21,18,12],j=segments[knots[k]!]!.leg;
      part.width=widths[j-1]!+(widths[j]!-widths[j-1]!)*(delta/48+.5);
    }
  }
  if(market(part.start))part.speed=5.8;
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
    const target=Math.min(part.speed,approach,Math.sqrt(part.exit**2+3.6*left));
    const old=this.speed;
    this.speed+=Math.max(-2.6*dt,Math.min(1.85*dt,target-old));
    this.s=Math.min(total,this.s+dt*(old+this.speed)/2);
    if(this.s>=total)this.speed=0;
    this.elapsed+=dt;
  }
}
