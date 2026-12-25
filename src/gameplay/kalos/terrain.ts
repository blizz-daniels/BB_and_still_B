import * as T from 'three';
import { corners } from './junctions';
import city from './city.json';
import {elevation,links,networks,westShore,type XY} from './roads';
import {points,segments} from './trip';

function sheet(root:T.Group,color:string){
  const xyz:number[]=[],faces:number[]=[];
  function row(pts:XY[],offset:number,first:boolean){
    const start=xyz.length/3;
    for(let i=0;i<pts.length;i++){
      const [x,z]=pts[i]!;
      xyz.push(x,elevation(x,z)+offset,z);
      if(!first&&i){
        const n=start+i,p=n-pts.length;
        faces.push(p-1,n-1,n,p-1,n,p);
      }
    }
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    const m=new T.Mesh(geometry,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
    m.receiveShadow=true;
    root.add(m);
  }
  return {row,finish};
}

// Sample both banks on each scanline. Extra columns are concentrated in
// the hilly area so the outer, flat parts of the capital stay inexpensive.
function land(root:T.Group,outline:XY[],mainland:boolean){
  const soil=sheet(root,mainland?'#93945d':'#879758');
  const rows=new Set(outline.map(p=>p[1]));
  for(let z=2300;z<5100;z+=12)rows.add(z);
  let first=true;
  for(const z of [...rows].sort((a,b)=>a-b)){
    const xs:number[]=[];
    for(let i=1;i<outline.length;i++){
      const [x0,z0]=outline[i-1]!,[x1,z1]=outline[i]!;
      if(z0!==z1&&z>=Math.min(z0,z1)&&z<=Math.max(z0,z1))xs.push(x0+(x1-x0)*(z-z0)/(z1-z0));
    }
    if(!xs.length)continue;
    const left=Math.min(...xs),right=mainland?4700:Math.max(...xs);
    const row:XY[]=Array.from({length:mainland?211:126},(_,i)=>[left+(right-left)*i/(mainland?210:125),z]);
    if(mainland)row.push([12288,z]);
    soil.row(row,-.15,first);
    first=false;
  }
  soil.finish();
}
export function terrain(root:T.Group){
  land(root,westShore,false);
  land(root,[...city.coast as XY[],[0,8192]],true);
  const lane=sheet(root,'#515054'),side=sheet(root,'#686564'),kerb=sheet(root,'#af9f85');
  // Share the same cross-section on adjoining spans, even on the inside
  // of a bend. Closed circuits use the same tangent on both sides of the seam.
  function ribbon(v:XY[],width:number,main=false){
    const last=v.length-1,loop=v[0]![0]===v[last]![0]&&v[0]![1]===v[last]![1];
    for(let i=0;i<=last;i++){
      const [x,z]=v[i]!;
      const a=v[i-1]??v[loop?last-1:0]!,b=v[i+1]??v[loop?1:last]!;
      const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),c=Math.cos(yaw),s=Math.sin(yaw);
      const w=main?segments[Math.min(i,last-1)]!.width:width;
      const row=(size:number,n:number):XY[]=>Array.from({length:n+1},(_,j)=>{
        const offset=size*(j/n-.5);
        return [x+c*offset,z-s*offset];
      });
      (main?lane:side).row(row(w,main?6:4),main?.03:0,i===0);
      kerb.row(row(w+(main?6.4:3.4),4),main?-.04:-.07,i===0);
    }
  }
  for(const road of [...networks,...links])ribbon(road.v,road.w);
  const fillets=sheet(root,'#686564');
  for(const [centre,...arc] of corners){
    for(let i=0;i<arc.length;i++)fillets.row([centre!,arc[i]!],-.013,i===0);
  }
  fillets.finish();
  for(const road of city.roads){
    if(road.v.every(([x])=>x!>3980))ribbon(road.v as XY[],road.w);
  }
  ribbon(points.map(({x,z})=>[x,z]),0,true);
  lane.finish();side.finish();kerb.finish();
}
