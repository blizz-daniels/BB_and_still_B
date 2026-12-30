// Offline validation only. A passing pose/skeleton check isn't a creative
// approval or a substitute for testing the intended controller and props.
import {build} from 'vite';
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from 'three';
const dir=process.argv[2];
if(!dir)throw Error("Pass the private motion folder");
const tmp=resolve('.kala-cache/mixamo-screen');
mkdirSync(tmp,{recursive:true});
await build({configFile:false,logLevel:"error",build:{
  outDir:tmp,emptyOutDir:false, minify:false,lib:{entry:"scripts/mixamo-rigs.js",formats:["es"],fileName:()=>"rigs.mjs"},
  rollupOptions:{external:["three"]}}});
const {models,names}=await import(pathToFileURL(join(tmp,"rigs.mjs")).href);
const fits=JSON.parse(readFileSync(join(dir,"fits.json")));
const report=[];
for (const take of fits) {
  if (take.error || take.duplicate)continue;
  const {rows}=JSON.parse(readFileSync(join(dir,"fitted",take.sha256+".json")));
  const time=rows.map((_,i)=>i*take.length/take.frames);
  const clips=names.map((k,j)=>new T.QuaternionKeyframeTrack(k+".quaternion",time,
    rows.flatMap(x=>x.rot[j])));
  const clip=new T.AnimationClip("motion-review",take.length,clips);
  if(!clip.validate()) throw Error("Invalid clip "+take.key);
  const tested=[];
  for(const [id,root] of Object.entries(models)){
    const mx=new T.AnimationMixer(root);
    const action=mx.clipAction(clip);
    const bones=names.map(name=>root.getObjectByName(name));
    const rest=bones.map(b=>b.position.clone());
    const p=new T.Vector3(), current=new T.Vector3();
    action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;
    action.play();
    let error=0,peak=0,min=10,max=-10,finite=true;
    for(let f=0;f<=take.frames;f++){
      action.time=time[f];mx.update(0);root.updateMatrixWorld(true);
      for(let j=0;j<bones.length;j++){
        const b=bones[j];
        error=Math.max(error,b.position.distanceTo(rest[j]),Math.abs(1-b.quaternion.lengthSq()));
        if(!b.matrixWorld.elements.every(Number.isFinite))finite=false;
      }
      current.setFromMatrixPosition(bones[5].matrixWorld);
      if(f)peak=Math.max(peak,current.distanceTo(p));
      p.copy(current);
      for(const j of [8,16]){
        const height=bones[j].matrixWorld.elements[13]+rows[f].root[1]-.89;
        min=Math.min(min,height);max=Math.max(max,height);
      }
    }
    tested.push({id,finite,error,peak,min,max});
    mx.stopAllAction();mx.uncacheRoot(root);
  }
  report.push({key:take.key,frames:take.frames+1,valid:tested.every(t=>t.finite && t.error<0.001),tested});
}
writeFileSync(join(dir,"screen.json"),JSON.stringify(report));
console.log(report.length, "distinct performances,",report.filter(x=>x.valid).length,
 "structural passes,",report.reduce((s,x)=>s+x.frames*x.tested.length,0),"rig frames");
