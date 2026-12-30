// Local review of the fitted takes, separate from live gameplay assignments.
import {Quaternion,Vector3} from 'three';
export function unpack(meta,buffer){
 if(buffer.byteLength!==meta.frames*188)throw Error('Wrong frame count for '+meta.id);
 const view=new DataView(buffer);
 const samples=Array.from({length:meta.frames},(_,frame)=>{
  const start=frame*188;
  const pos=new Vector3(...[0,4,8].map(x=>view.getFloat32(start+x,true)));
  const rot=Array.from({length:22},(_,j)=>{
   const a=start+12+j*8;
   return new Quaternion(...[0,2,4,6].map(k=>view.getInt16(a+k,true)/30000)).normalize();
  });
  return {pos,rot};
 });
 return {...meta,samples};
}
export const overlap=(a,b)=>b?Math.min(.32,a.length*.42,b.length*.42):0;
export const duration=(a,b)=>a.length+(b?b.length-overlap(a,b):0);
function keys(a,t){
 const f=Math.max(0,Math.min(t/a.length,1))*(a.frames-1);
 return [a.samples[Math.floor(f)],a.samples[Math.ceil(f)],f-Math.floor(f)];
}
export function player(root,names){
 const joints=names.map(n=>root.getObjectByName(n));
 const sway=root.getObjectByName('sway');
 const v=new Vector3(),q=new Quaternion();
 return (a,b,t)=>{
  const [s,e,u]=keys(a,t);
  const fade=overlap(a,b);
  const t2=t-a.length+fade;
  const h=fade?Math.min(1,Math.max(0,t2/fade)):0;
  const w=h*h*(3-2*h);
  const [from,to,p]=w?keys(b,t2):[s,e,u];
  sway.position.copy(s.pos).lerp(e.pos,u);
  if(w){
    const end=a.samples.at(-1).pos;
    v.copy(from.pos).lerp(to.pos,p);
    // Align horizontal origins over the overlap, retaining the source height.
    const f=(a.frames-1)*(1-fade/a.length);
    const origin=a.samples[Math.round(f)].pos;
    v.x+=(origin.x+end.x-b.samples[Math.round(fade/b.length*(b.frames-1))].pos.x)/2;
    v.z+=(origin.z+end.z-b.samples[Math.round(fade/b.length*(b.frames-1))].pos.z)/2;
    sway.position.lerp(v,w);
  }
  for(let j=0;j<joints.length;j++){
    const bone=joints[j];
    bone.quaternion.slerpQuaternions(s.rot[j],e.rot[j],u);
    if(w)bone.quaternion.slerp(q.slerpQuaternions(from.rot[j],to.rot[j],p),w);
  }
  return sway.position;
 };
}
