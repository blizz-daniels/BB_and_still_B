import {coast, streets} from './portside/route';
import {pavePort} from './portside/junctions';
import * as T from 'three';
import { corners } from './junctions';
import city from './city.json';
import {elevation,links,networks,westShore,type XY} from './roads';
import {points,segments} from './trip';
import * as campus from './campus';

function sheet(root:T.Group,color:string,surface: "grass" | "asphalt" | "pavement" = "asphalt"){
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
    // Spatial batches allow the camera to cull off-screen city geometry.
    const tiles=new Map();
    for(let j=0;j<faces.length;j+=6){
      const start=faces[j]!*3;
      const key=Math.floor(xyz[start]!/336)*256+Math.floor(xyz[start+2]!/336);
      if(!tiles.has(key))tiles.set(key,{vertices:[],indices:[],ids:new Map()});
      const t=tiles.get(key);
      for(let k=j;k<j+6;k++){
        const id=faces[k]!;
        if(!t.ids.has(id)){
          t.ids.set(id,t.vertices.length/3);
          t.vertices.push(xyz[id*3],xyz[id*3+1],xyz[id*3+2]);
        }
        t.indices.push(t.ids.get(id));
      }
    }
    const material=new T.MeshLambertMaterial({color,side:T.DoubleSide});
    for(const {vertices,indices} of tiles.values()){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
      const m=new T.Mesh(geometry,material);m.userData.ground=true;m.userData.surface=surface;m.receiveShadow=true;root.add(m);
    }
  }
  return {row,finish};
}

// Sample both banks on each scanline. Extra columns are concentrated in
// the hilly area so the outer, flat parts of the capital stay inexpensive.
function land(root:T.Group,outline:XY[],mainland:boolean){
  const soil=sheet(root,mainland?'#899a59':'#879758','grass');
  const rows=new Set(outline.map(p=>p[1]));
  if(mainland)rows.add(6199.99);
  for(let z=370;z<5000;z+=11)rows.add(z);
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
  land(root,[...coast,[0,8192]],true);
  const lane=sheet(root,'#515054'),side=sheet(root,'#686564'),kerb=sheet(root,'#af9f85','pavement');
  // Share the same cross-section on adjoining spans, even on the inside
  // of a bend. Closed circuits use the same tangent on both sides of the seam.
  function ribbon(v:XY[],width:number,profile?:typeof segments){
    const main=!!profile;
    const last=v.length-1,loop=v[0]![0]===v[last]![0]&&v[0]![1]===v[last]![1];
    for(let i=0;i<=last;i++){
      const [x,z]=v[i]!;
      const a=v[i-1]??v[loop?last-1:0]!,b=v[i+1]??v[loop?1:last]!;
      const yaw=Math.atan2(b[0]-a[0],b[1]-a[1]),c=Math.cos(yaw),s=Math.sin(yaw);
      const w=profile?profile[Math.min(i,last-1)]!.width:width;
      const row=(size:number,n:number):XY[]=>Array.from({length:n+1},(_,j)=>{
        const offset=size*(j/n-.5);
        return [x+c*offset,z-s*offset];
      });
      (main?lane:side).row(row(w,main?6:4),main?.03:0,i===0);
      kerb.row(row(w+(main?6.4:3.4),4),main?-.04:-.07,i===0);
    }
  }
  for(const road of networks)if(!road.campusRoute)ribbon(road.v,road.w);
  for(const road of links)ribbon(road.v,road.w);
  for(const road of streets)ribbon(road.v,road.w);
  pavePort(root);
  ribbon(campus.points.map(({x,z})=>[x,z]),0,campus.segments);
  const fillets=sheet(root,'#686564');
  for(const [centre,...arc] of corners){
    for(let i=0;i<arc.length;i++)fillets.row([centre!,arc[i]!],-.013,i===0);
  }
  fillets.finish();
  for(const road of city.roads){
    if(road.v.every(([x])=>x!>3980))ribbon(road.v as XY[],road.w);
  }
  ribbon(points.map(({x,z})=>[x,z]),0,segments);
  lane.finish();side.finish();kerb.finish();
}
