// node --expose-gc scripts/measure-motion.mjs [output.json]
// Run the same workload in the previous checkout before comparing results.
import {build} from 'vite';
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import * as T from 'three';
const dir=resolve('.kala-cache/pools');
mkdirSync(dir,{recursive:true});
const entry=resolve(dir,'measure.js');
writeFileSync(entry,`
export {kalaMotion} from '/src/gameplay/kalagun/cast/kalos-rig';
export {bodyTake,perform} from '/src/gameplay/kalagun/cast/performance';
export {layers} from '/src/gameplay/kalagun/cast/layers';
export {doorTravel} from '/src/gameplay/kalos/explore/carTake';
export {models,names} from '/scripts/mixamo-rigs';
`);
await build({configFile:false,publicDir:false,logLevel:'error',plugins:[{
 name:'inspect-pools',transform(s,id){
 if(id.endsWith('/cast/performance.ts'))return s+'\nglobalThis.bodyLibrary=library;';
 if(id.endsWith('/cast/layers.ts'))return s+'\nglobalThis.overlayLibrary=library;';
 }}],build:{outDir:dir,emptyOutDir:false,lib:{entry,formats:['es'],fileName:()=>'test.mjs'},rollupOptions:{external:['three']}}});
const start=performance.now();
const {models,names,bodyTake,kalaMotion,layers,doorTravel,perform}=await import(pathToFileURL(resolve(dir,'test.mjs')));
const initMs=performance.now()-start;
function pools(){
 const arrays=new Set();
 for(const c of globalThis.bodyLibrary.values())for(const t of c.tracks){
   arrays.add(t.times.buffer);arrays.add(t.values.buffer);
 }
 return {body:globalThis.bodyLibrary.size,overlays:globalThis.overlayLibrary.size,
  trackBytes:[...arrays].reduce((a,b)=>a+b.byteLength,0)};
}
const result={initMs,cold:pools()};
const hash=createHash('sha256');
const record=a=>hash.update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
for(const root of Object.values(models)){
 const active=perform(root,0,.46);
 for(let i=0;i<180;i++){active.update(1/60,i<40?0:1.4,true);root.updateMatrixWorld(true)}
 active.dispose();
}
result.street=pools();
for(const [name,t] of Object.entries(kalaMotion.body.clips)){
 const c=bodyTake(name);
 assert.equal(c,bodyTake(name));
 assert(c.validate() && c.duration===t.length);
 for(const track of c.tracks){record(track.times);record(track.values)}
}
const full=Array.from(Object.keys(kalaMotion.layers.clips));
for(const root of Object.values(models)){
 const layer=layers(root,.17);
 for(const name of full)for(let i=0;i<=12;i++){
   layer.restore();layer.update(1/60,name,i/12,!!(i%2));
   for(const b of names)record(Float32Array.from(root.getObjectByName(b).quaternion.toArray()));
 }
 layer.reset();
}
for(const side of [true,false])for(const leaving of [true,false])for(let i=0;i<=156;i++){
 const d=doorTravel(i/60,leaving,side);
 record(Float64Array.of(d.t,d.tick,d.door,d.inside));
}
result.exhaustive=pools();result.digest=hash.digest('hex');
console.log(result);
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(result,null,2));
