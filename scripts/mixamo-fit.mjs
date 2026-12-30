// Offline FBX -> KOK 22-joint pose cache. Run from the game root.
// Inputs and output live in a private working directory, never under public/.
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { Vector3 as V, Quaternion as Q, MathUtils as M } from "three";
import Kala from "../src/gameplay/kalagun/cast/creator.js";
import { sourceJoints } from "../src/gameplay/kalagun/cast/motion-pack.ts";
const folder=process.argv[2];
if(!folder) throw Error("Specify the private working directory");
const sha = data => createHash("sha256").update(data).digest("hex");
const model=Kala.build(Kala.leads.Charles).joints.slice(0,22);
if(model.map(j=>j.name).join()!==sourceJoints.join()) throw Error("KOK skeleton changed");
const target=model.map(j=>new V(...j.pos).multiply(new V(-1,1,-1)));
const turn=new Q(0,1,0,0);
const dir=(a,b)=>b.clone().sub(a).normalize();
const local=target.map((v,i)=>i?v.clone().sub(target[model[i].parent]):v);
const digest=rows=>sha(JSON.stringify(Array.from({length:31},(_,i)=>{
  const row=rows[Math.round(i*(rows.length-1)/30)];
  return row.rot.map(q=>q.toArray().map(v=>Math.round((q.w<0?-1:1)*v*500)));
})));
function fit(data){
  // Some FBX 7700 exports have one extra alignment byte after the last
  // node. Follow top-level offsets to the null record so the 3D loader
  // cannot mistake the footer for a property. Never change the source.
  let end=27;
  const wide=data.readUInt32LE(23)>=7500;
  while(true){
    const next=wide?Number(data.readBigUInt64LE(end)):data.readUInt32LE(end);
    if(next===0)break;
    if(next<=end||next>=data.length)throw Error("Invalid FBX node");
    end=next;
  }
  if(data.length-end<160 || data.length-end>212)throw Error("Invalid FBX trailer");
  const src=new FBXLoader().parse(data.buffer.slice(data.byteOffset,data.byteOffset+end+176),"");
  src.updateMatrixWorld(true);
  const anim=src.animations[0];
  if(src.animations.length!==1||!anim.duration||anim.duration>600) throw Error("Expected one nonempty take");
  const bones=sourceJoints.map(name=>src.getObjectByName("mixamorig"+name));
  if(!bones.every(Boolean))throw Error("Missing required Mixamo channels");
  const rest=bones.map(b=>b.getWorldPosition(new V()).applyQuaternion(turn));
  const scale=target[0].y/rest[0].y;
  // KOK's bind rotations are identity. Align the target A-pose to the
  // source T-pose in world space before converting back to local axes.
  const correction=bones.map((b,i)=>{
    const start=[13,21].includes(i)?i-1:i;
    const adjust=[6,7,10,11,12,13,14,15,18,19,20,21].includes(i)
      ?new Q().setFromUnitVectors(dir(target[start],target[start+1]),dir(rest[start],rest[start+1])):new Q();
    return b.getWorldQuaternion(new Q()).invert().multiply(turn.clone().invert()).multiply(adjust);
  });
  const tracks=bones.map(b=>{
    const t=anim.tracks.find(t=>t.name===b.name+".quaternion");
    if(!t)throw Error("No rotation for "+b.name);
    return t.createInterpolant();
  });
  const hips=anim.tracks.find(t=>t.name===bones[0].name+".position").createInterpolant();
  const frames=Math.round(anim.duration*30);
  if(frames<2)throw Error("No timing");
  const rows=[];
  for(let n=0;n<=frames;n++){
    const t=n*anim.duration/frames;
    bones.forEach((b,i)=>b.quaternion.fromArray(tracks[i].evaluate(t)).normalize());
    src.updateMatrixWorld(true);
    const world=bones.map((b,i)=>turn.clone().multiply(b.getWorldQuaternion(new Q())).multiply(correction[i]).normalize());
    const rot=world.map((q,i)=>i?world[model[i].parent].clone().invert().multiply(q).normalize():q);
    const pos=[];
    for(let i=0;i<22;i++){
      const parent=model[i].parent;
      pos.push(i?local[i].clone().applyQuaternion(world[parent]).add(pos[parent]):target[0].clone());
    }
    const root=new V().fromArray(hips.evaluate(t)).applyQuaternion(turn).multiplyScalar(scale);
    const soles=[16,8].map(i=>{
      const p=pos[i];
      const floor=Math.min(...[.026,-.143].map(z=>new V(0,-.091,z).applyQuaternion(world[i]).y+p.y));
      return [p.x,floor,p.z];
    });
    const row={root:root.toArray(),rot,soles};
    if(![...row.root,...soles.flat(),...rot.flatMap(q=>q.toArray())].every(Number.isFinite))throw Error("Non-finite data");
    rows.push(row);
  }
  const delta=rows.at(-1).root.map((v,i)=>v-rows[0].root[i]);
  const speed=Math.hypot(delta[0],delta[2])/anim.duration;
  const peaks=[0,1].map(side=>{
    const z=rows.slice(0,-1).map(row=>row.soles[side][2]);
    const min=Math.min(...z);
    const contacts=[];
    for(let i=0;i<frames;i++){
      if(z[i]<=z[(i+frames-1)%frames]&&z[i]<z[(i+1)%frames]&&z[i]<min+.10)contacts.push(i);
    }
    return contacts;
  });
  const meta={frames,length:anim.duration,delta,speed,peaks,fingerprint:digest(rows),
    seam:Math.max(...rows[0].rot.map((q,j)=>q.angleTo(rows.at(-1).rot[j])))};
  return {meta,rows:rows.map(({rot,root,soles})=>({rot:rot.map(q=>q.toArray()),root,soles}))};
}
const manifest=JSON.parse(fs.readFileSync(path.join(folder,"sources.json")));
const out=path.join(folder,"fitted");
fs.mkdirSync(out,{recursive:true});
const stats=[];
const known=new Map();
for(const row of manifest){
  try{
    if(!/^[a-f0-9]{64}$/.test(row.sha256))throw Error("Source hash missing");
    const file=path.join(out,row.sha256+".json");
    const input=fs.readFileSync(path.join(folder,"takes",row.sha256+".fbx"));
    if(sha(input)!==row.sha256)throw Error("Checksum failed");
    const data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):fit(input);
    if(!fs.existsSync(file))fs.writeFileSync(file,JSON.stringify(data));
    const duplicate=known.get(data.meta.fingerprint);
    if(!duplicate)known.set(data.meta.fingerprint,row.key);
    stats.push({...row,...data.meta,duplicate});
  }catch(error){stats.push({...row,error:error.message});console.warn(row.key,error.message)}
}
fs.writeFileSync(path.join(folder,"fits.json"),JSON.stringify(stats,null,1));
console.log({files:stats.length,distinct:known.size,failed:stats.filter(x=>x.error).length});
