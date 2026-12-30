// Layer the private motion selection onto an intact version 2 build. No
// source FBXs or unselected takes are bundled. IDs 1..330 stay reserved.
import {readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {deflateSync} from "node:zlib";
import {createHash} from "node:crypto";
import {MathUtils as M,Quaternion as Q} from "three";
const base = process.argv[2];
if(!base) throw Error("Pass the private motion directory");
const settings = JSON.parse(readFileSync(process.argv[3] || "motion/mixamo.json"));
const fits=JSON.parse(readFileSync(join(base,"fits.json")));
const takes={}, used=new Set(), roll=[];
for (const [role,[id,key,start,period]] of Object.entries(settings)){
  if(!Number.isInteger(id)||id<331||used.has(id)) throw Error("ID collision");
  used.add(id);
  const src=fits.find(f=>f.key===key||f.key.split("/")[0]===key);
  if(!src||src.error||!/^[0-9a-f]{64}$/.test(src.sha256))throw Error("Missing take "+key);
  const {rows,meta}=JSON.parse(readFileSync(join(base,"fitted",src.sha256+".json")));
  const looping=period!==0, n=period||src.frames;
  if(!Number.isInteger(start)||!Number.isInteger(n)||n>src.frames||start<0||start>=src.frames
    ||(!looping&&start)||meta.fingerprint!==src.fingerprint)throw Error("Bad interval "+key);
  const aligned=[];
  for(let i=0;i<=n;i++){
    const j=looping?(i+start)%src.frames:i;
    const r=rows[j];
    const xz=k=>r.root[k]-M.lerp(rows[0].root[k],rows.at(-1).root[k],j/src.frames);
    const floor=-Math.min(...r.soles.map(f=>f[1]));
    // Low traversal takes keep their captured hip drop. The lowest shoe
    // is airborne through a shoulder roll and cannot define its floor.
    const low = ["FeetFirst","ForwardRoll","RollToRun"].includes(role);
    if (id >= 354 && id <= 359 && src.delta[2] >= -1)
      throw Error("Expected forward travel along local -Z for "+key);
    const height=id>=365 ? floor : low ? r.root[1]-.89 : role==="Idle"?floor:Math.max(floor,r.root[1]-.89);
    const rot=r.rot.map(q=>new Q().fromArray(q));
    // The capture turns through half a turn before sitting. Work in the chair frame.
    if (role==="DineSeated") rot[0].premultiply(new Q(0,1,0,0));
    const p=[M.clamp(xz(0)*.75,-.05,.05),M.clamp(height,low ? -.81 : -.22,.075),M.clamp(xz(2)*.3,-.04,.04)];
    aligned.push({p,rot});
  }
  if(looping){
    const last=aligned.at(-1),first=aligned[0];
    const seam=Math.max(...last.rot.map((q,i)=>q.angleTo(first.rot[i])));
    if(seam>.45)throw Error("Choose a closer seam for "+key+" ("+seam+")");
    if(seam>.005){
      for(let k=1;k<=3;k++)aligned[n-k].rot.forEach((q,i)=>{
        const correction=last.rot[i].clone().invert().multiply(first.rot[i]);
        q.multiply(new Q().slerp(correction,(1-k/4)**2));
      });
    }
    aligned[n]=first;
  }
  const bytes=Buffer.alloc(182*(n+1));
  for(let i=0;i<=n;i++){
    const j=looping?i%n:i;
    const y=k=>aligned[looping?M.euclideanModulo(k,n):M.clamp(k,0,n)].p[1];
    const {p,rot}=aligned[j];
    const sample=[p[0],(y(j-1)+2*y(j)+y(j+1))/4,p[2],...rot.flatMap(q=>q.toArray())];
    if(sample.length!==91||!sample.every(Number.isFinite))throw Error("Invalid row");
    sample.forEach((v,k)=>bytes.writeInt16LE(Math.round(v*20000),(i*91+k)*2));
  }
  // Retain the time span of the selected intervals, even for a resampled take.
  const length=meta.length*n/src.frames;
  if(!Number.isFinite(length)||length<=0) throw Error("Missing duration "+key);
  takes[role]={id,frames:n,length,keys:bytes.toString("base64")};
  roll.push({role,id,key,start,period,source:src.sha256,fingerprint:src.fingerprint});
}
const binary=deflateSync(Buffer.from(JSON.stringify({version:1,takes})),{level:9});
const output=process.argv[4]||"src/gameplay/kalagun/cast/mixamo-v1.local.bin";
writeFileSync(output,binary);
writeFileSync(join(base,"selected.json"),JSON.stringify(roll,null,2));
console.log(output,binary.length,createHash("sha256").update(binary).digest("hex"));
console.log("Selection SHA-256", createHash("sha256").update(JSON.stringify(settings)).digest("hex"));
