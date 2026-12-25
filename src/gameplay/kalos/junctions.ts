import { networks, type XY } from './roads.ts';
import { points, segments } from './trip.ts';

type Arm={angle:number;half:number};
const nodes=new Map<string,{p:XY;arms:Arm[]}>();
function collect(v:XY[],width:number){
  for(const [i,p] of v.entries()){
    const key=p.join(',');
    if(!nodes.has(key))nodes.set(key,{p,arms:[]});
    const half=(width||segments[Math.min(i,segments.length-1)]!.width)/2;
    for(const q of [v[i-1],v[i+1]]){
      if(!q)continue;
      const angle=Math.atan2(q[1]-p[1],q[0]-p[0]);
      nodes.get(key)!.arms.push({angle,half});
    }
  }
}
for(const {v,w} of networks)collect(v,w);
collect(points.map(({x,z})=>[x,z]),0);

// Intersect the two offset edges for each corner, then ease the curb
// through that point. Workshop alleys keep a much smaller turning radius.
export const corners:XY[][]=[];
for(const {p,arms} of nodes.values()){
  if(arms.length<3)continue;
  arms.sort((a,b)=>a.angle-b.angle);
  for(let i=0;i<arms.length;i++){
    const a=arms[i]!,b=arms[(i+1)%arms.length]!;
    const theta=(b.angle-a.angle+2*Math.PI)%(2*Math.PI);
    if(theta<.48||theta>2.81)continue;
    const d=(b.half+a.half*Math.cos(theta))/Math.sin(theta);
    const ox=p[0]+d*Math.cos(a.angle)-a.half*Math.sin(a.angle);
    const oz=p[1]+d*Math.sin(a.angle)+a.half*Math.cos(a.angle);
    const reach=Math.min(a.half,b.half)*(p[0]<1700?1.5:.85);
    const arc:XY[]=[p];
    for(let j=0;j<=8;j++){
      const t=j/8,s=1-t;
      const dx=reach*(s*s*Math.cos(a.angle)+t*t*Math.cos(b.angle));
      const dz=reach*(s*s*Math.sin(a.angle)+t*t*Math.sin(b.angle));
      arc.push([ox+dx,oz+dz]);
    }
    corners.push(arc);
  }
}
nodes.clear();
