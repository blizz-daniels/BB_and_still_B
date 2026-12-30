// Scan the exported files through the actual Creator models and the same mixer
// used in the private browser. Include overlap samples at 60 Hz on both actors.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from 'vite';
import {Vector3} from 'three';
import {unpack,player,overlap} from './mixer.js';
const dir=process.argv[2],report=process.argv[3];
const tmp=resolve('.kala-cache/reserve');
mkdirSync(tmp,{recursive:true});
await build({configFile:false,publicDir:false,logLevel:'error',build:{
 outDir:tmp,lib:{entry:'scripts/mixamo-rigs.js',formats:['es'],fileName:()=>'rig.mjs'},
 rollupOptions:{external:['three']}}});
const {models,names}=await import(pathToFileURL(join(tmp,'rig.mjs')));
const clips=JSON.parse(read(join(dir,'index.json')));
const byID=new Map(clips.map(c=>[c.id,c]));
const actors=['Charles','Reggie'].map(id=>{
 const root=models[id],sample=player(root,names);
 const joints=names.map(n=>root.getObjectByName(n));
 const markers=joints.filter((_,i)=>[0,5,8,13,16,21].includes(i));
 const last=markers.map(()=>new Vector3()),rest=joints.map(b=>b.position.clone());
 const v=new Vector3();
 return (a,b,times)=>{
  let peak=0,head=0;
  for(let i=0;i<times.length;i++){
   sample(a,b,times[i]);root.updateMatrixWorld(true);
   for(const [j,bone] of joints.entries()){
    if(!bone.matrixWorld.elements.every(Number.isFinite)||Math.abs(bone.quaternion.lengthSq()-1)>.0001||
       bone.position.distanceToSquared(rest[j])>1e-10)throw Error(id+' invalid joint '+bone.name+' '+a.id);
   }
   for(const [j,bone] of markers.entries()){
    v.setFromMatrixPosition(bone.matrixWorld);
    if(i){const d=v.distanceTo(last[j]);peak=Math.max(peak,d);if(j===1)head=Math.max(head,d)}
    last[j].copy(v);
   }
  }
  return {peak,head};
 };
});
const load=c=>{
 const bin=read(join(dir,'takes',c.id+'.bin'));
 return unpack(c,bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength));
};
let samples=0,blends=0,pairs=0;
for(const c of clips){
 const a=load(c);
 const times=Array.from({length:c.frames},(_,i)=>c.length*i/(c.frames-1));
 const m=actors.map(run=>run(a,null,times));
 samples+=2*times.length;
 c.handFootPeak=+Math.max(...m.map(x=>x.peak)).toFixed(4);
 if(!c.reason && c.handFootPeak>.76)c.reason='fast endpoint';
}
for(const c of clips){
 const a=load(c);
 const valid=[];
 for(const link of c.links){
  const target=byID.get(link.id);
  if(target.reason && target.reason!=='no close exit')continue;
  const b=load(target),fade=overlap(a,b),n=Math.ceil(fade*60);
  const times=Array.from({length:n+3},(_,i)=>a.length-fade+(i-1)*fade/n);
  const m=actors.map(run=>run(a,b,times));
  blends+=times.length*2;pairs++;
  const head=Math.max(...m.map(x=>x.head)),peak=Math.max(...m.map(x=>x.peak));
  if(peak<.315&&head<.17)valid.push({...link,peak:+peak.toFixed(4),head:+head.toFixed(4)});
 }
 c.links=valid;
 if(!c.reason&&!valid.length)c.reason='no smooth blend';
}
const writeJSON=(file,x)=>write(file,JSON.stringify(x,null,1));
const summary={clips:clips.length,samples,blends,pairs,passing:clips.filter(c=>!c.reason).length,
 sameFamily:clips.filter(c=>!c.reason&&c.links.some(l=>byID.get(l.id).group===c.group)).length,
 links:clips.reduce((n,c)=>n+c.links.length,0)};
console.log(summary);
writeJSON(join(dir,'index.json'),clips);
writeJSON(join(report,'metrics.json'),summary);
writeJSON(join(report,'links.json'),clips);
