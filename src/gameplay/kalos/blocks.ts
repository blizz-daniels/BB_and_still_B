import * as campus from './campus';
import {grounds} from './roads';
import { capitalTypes } from './capital-types.ts';
import { links, networks, distance, westShore, oldBoundary, type XY } from './roads.ts';
import { segments, sample, marks, inOld, inWater, total } from './trip.ts';

// Index the actual edges of the pavement. A clearance query checks only
// nearby spans, including both arms of a T and the inside of tight bends.
type Span={a:XY;dx:number;dz:number;len2:number;half:number;side:boolean};
const bins=new Map<number,Span[]>();
function index(a:XY,b:XY,width:number,side:boolean){
  const dx=b[0]-a[0], dz=b[1]-a[1],len2=dx*dx+dz*dz;
  if(!len2)return;
  const edge={a,dx,dz,len2,half:width/2,side};
  for(let x=Math.floor((Math.min(a[0],b[0])-48)/64);x<=Math.floor((Math.max(a[0],b[0])+48)/64);x++)
    for(let z=Math.floor((Math.min(a[1],b[1])-48)/64);z<=Math.floor((Math.max(a[1],b[1])+48)/64);z++){
      const key=x*1024+z;
      if(!bins.has(key))bins.set(key,[]);
      bins.get(key)!.push(edge);
    }
}
for(const {a,b,width} of segments)index([a.x,a.z],[b.x,b.z],width,false);
for(const {a,b,width} of campus.segments)index([a.x,a.z],[b.x,b.z],width,false);
for(const {v,w} of [...networks.filter(r=>!r.campusRoute),...links])for(let j=1;j<v.length;j++)index(v[j-1]!,v[j]!,w,true);
export function blocksRoad(x:number,z:number,r:number,sideOnly=false){
  const edges=bins.get(Math.floor(x/64)*1024+Math.floor(z/64));
  return !!edges?.some(({a,dx,dz,len2,half,side})=>{
    if(sideOnly&&!side)return false;
    const u=x-a[0],v=z-a[1],t=Math.min(1,Math.max(0,(u*dx+v*dz)/len2));
    return (u-t*dx)**2+(v-t*dz)**2<(half+r)**2;
  });
}
export function offset(s:number,lateral:number,upper=false):XY{
  const {x,z,part}=(upper?campus.sample:sample)(s);
  return [x+lateral*Math.cos(part.yaw),z-lateral*Math.sin(part.yaw)];
}
function inside(x:number,z:number,poly:XY[]){
  let yes=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [a,b]=poly[i]!,[c,d]=poly[j]!;
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;
  }
  return yes;
}
export type Lot={upper:boolean;campus:boolean;x:number;z:number;w:number;l:number;h:number;r:number;paint:string;trim:string;id:number;at:number};
export const lots:Lot[]=[];
const occupied=[[928,4088,34],[880,3368,27],[7920,3944,37],[7744,3944,26]] as [number,number,number][];
let seed=58;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const campusStart=campus.marks[10]!;
export const inReserve=(x:number,z:number,r=0)=>
  (Math.abs(x-2850)<148+r&&Math.abs(z-1510)<110+r)||
  (Math.abs(x-3755)<78+r&&Math.abs(z-1840)<92+r);
export function studentArea(s:number){return s>=campus.marks[12]!&&s<campus.marks[18]!}
function lot(x:number,z:number,r:number,id:number,at=-1,upper=false){
  const k=capitalTypes[id]!,campus=at<0?x>1800&&z<2900:upper&&at>=campusStart;
  const old=at===-1?x>1900&&!campus:upper?!campus:inOld(at);
  if(campus&&inReserve(x,z,21))return;
  const w=campus?23+id%10:old?10+id%7:k.width,l=campus?14+id%6:old?9+id%5:k.depth;
  const radius=Math.hypot(w,l)/2;
  if(blocksRoad(x,z,radius+1.2)||occupied.some(([a,b,f])=>(a-x)**2+(b-z)**2<(f+radius+.6)**2))return;
  if(at<0){
    const edge=campus?grounds:old?oldBoundary:westShore;
    if(!inside(x,z,edge)||!inside(x-radius,z,edge)||!inside(x+radius,z,edge)||!inside(x,z-radius,edge)||!inside(x,z+radius,edge))return;
  }
  const trim=campus?['#0d5754','#934531','#1f4947','#965534'][id%4]!:old?['#91472c','#7d3631','#54767a','#bb6541','#945641'][id%5]!:k.trim;
  const paint=campus?['#e6c69d','#ebe0bc','#b56340','#ddaa75','#ecdabb'][id%5]!:old?['#e3af74','#c48559','#e2d3ac','#bf9271','#d8af90','#a2b2a0'][id%6]!:k.paint;
  const h=campus?(3+id%3)*3.45:old?(1+(id%3))*k.rise:k.floors*k.rise;
  lots.push({upper,campus,x,z,w,l,h,r,paint,trim,id,at});
  occupied.push([x,z,radius]);
}
const west=[0,1,3,4,5,11,6,10],town=[0,11,4,9,5,9,4,11];
function pick(families:number[]){return families[Math.floor(random()*families.length)]!*25+Math.floor(random()*25)}
// Front doors follow the local direction of the street. Reserve space for
// pavements, vendors, door swings and the hotel forecourt first.
for(let s=48;s<total-48;s+=inOld(s)?20:33){
  if(inWater(s)||Math.abs(s-marks[2]!)<22||Math.abs(s-marks[4]!)<24)continue;
  const old=inOld(s),p=sample(s);
  for(const side of [-1,1]){
    const id=pick(old?town:s<marks[2]!?west:s<6700?[8,7,1,6]:[1,2,2,3,10]);
    const d=p.part.width/2+(old?9+(9+id%5)/2:10+capitalTypes[id]!.depth/2);
    lot(...offset(s,side*d),p.part.yaw-side*Math.PI/2,id,s);
  }
}
for(let s=39;s<campus.end-55;s+=campus.inOld(s)?20:43){
  if(Math.abs(s-campus.gate)<53||Math.abs(s-campus.stadium)<176||s>campus.end-100)continue;
  const old=campus.inOld(s),p=campus.sample(s);
  for(const side of [-1,1]){
    const id=pick(old?town:studentArea(s)?[4,4,4,7,5,6]:[7,7,7,8,1,10]);
    const d=p.part.width/2+(old?9+(9+id%5)/2:21+random()*4);
    lot(...offset(s,side*d,true),p.part.yaw-side*Math.PI/2,id,s,true);
  }
}
for(const {district,v,w,campusRoute} of networks){
  if(campusRoute)continue;
  const old=district==='old';
  let remaining=15;
  for(let i=1;i<v.length;i++){
    const p=v[i-1]!,q=v[i]!;
    remaining-=distance(p,q);
    if(remaining>0)continue;
    remaining+=old?19+random()*7:38+random()*12;
    const angle=Math.atan2(q[0]-p[0],q[1]-p[1]);
    for(const side of [-1,1]){
      const d=side*(w/2+(old?14:23)+random()*3);
      lot(p[0]+Math.cos(angle)*d,p[1]-Math.sin(angle)*d,angle-side*Math.PI/2,pick(old?town:district==="hill"?[7,4,7,8]:west));
    }
  }
}
export const stalls:{s:number;side:number;x:number;z:number}[]=[];
for(let s=40;s<marks[10]!;s+=inOld(s)?22:64){
  if(inWater(s))continue;
  for(const side of [-1,1]){
    const at=s+side*8,[x,z]=offset(at,side*(sample(at).part.width/2+5));
    if(!inWater(at)&&!blocksRoad(x,z,3))stalls.push({s:at,side,x,z});
  }
}

export const hillStalls:{s:number;side:number;x:number;z:number}[]=[];
for(let s=40;s<campus.marks[18]!;s+=campus.inOld(s)?34:43){
  if(!campus.inOld(s)&&!studentArea(s))continue;

  for(const side of [-1,1]){
    const at=s+side*8,[x,z]=offset(at,side*(campus.sample(at).part.width/2+5),true);
    if(!blocksRoad(x,z,3))hillStalls.push({s:at,side,x,z});
  }
}

// Sample both pavements from the width and tangent of the mapped carriageway.
export function kerbs(x: number, z: number) {
  const edges = bins.get(Math.floor(x / 64) * 1024 + Math.floor(z / 64));
  let distance = Infinity;
  let best: Span | undefined;
  let cx = x, cz = z;
  for (const edge of edges ?? []) {
    const { a, dx, dz, len2 } = edge;
    const t = Math.max(0, Math.min(1, ((x-a[0])*dx+(z-a[1])*dz)/len2));
    const u = a[0]+t*dx, v = a[1]+t*dz;
    const d = (x-u)**2 + (z-v)**2;
    if (d < distance) {
      best = edge;
      distance = d;
      cx = u;
      cz = v;
    }
  }
  if (!best || distance > (best.half + .5)**2) return [];
  const w = (best.half + 1.04) / Math.sqrt(best.len2);
  return [-1,1].map(sign => ({
    x: cx - sign*w*best.dz,
    z: cz + sign*w*best.dx,
  }));
}
