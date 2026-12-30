import {build} from "vite";
import fs from "node:fs";
import assert from "node:assert/strict";
const folder=process.argv[2];
if(!folder)throw Error("Pass a private output directory");
fs.mkdirSync(folder,{recursive:true});
const [b]=await build({configFile:false,logLevel:"error",build:{write:false,lib:{
  entry:"scripts/equipment-review.js",name:"GearReview",formats:["es"]}}});
fs.mkdirSync(".kala-cache",{recursive:true});
fs.writeFileSync(".kala-cache/gear-compiled.mjs",b.output.find(o=>o.isEntry).code);
const {drills}=await import("../.kala-cache/gear-compiled.mjs");
for(const id of ["charles","reggie"]){
  const runs=drills(id);
  fs.writeFileSync(folder+"/"+id+".json",JSON.stringify(runs));
  for(const {slot,frames} of runs){
    const max=k=>Math.max(...frames.map(f=>f[k]??0));
    const cost=Math.min(...frames.map(f=>f.energy));
    console.log(id,slot,frames[30].device,max("primary").toFixed(4),max("left").toFixed(4),max("ring").toFixed(4),cost,frames.at(-1).energy);
    assert.ok(frames.every(f=>f.hand.every(Number.isFinite)));
    assert.ok(max("primary")<.002 && max("left")<.002 && max("ring")<.002);
    assert.equal(frames.at(-1).device,undefined);
    if(slot>=3){
      // At step 77 the strafe stops one tick before the camera switch.
      const last=frames[76].hand,stop=frames[77].hand;
      assert.ok(Math.hypot(...last.map((v,i)=>v-stop[i]))<.125);
      assert.ok(cost<100 && frames.some(f=>f.cell>.98));
      assert.equal(frames.at(-1).energy,100);
    }
  }
}
const {rig}=await import("../.kala-cache/gear-compiled.mjs");
for(const id of ["charles","reggie"]){
  const r=rig(id),samples=[];
  const cases=[
    [3,"SidearmIdle",0,0],[3,"SidearmWalk",0,-1.4],[3,"SidearmBack",0,1.3],
    [3,"SidearmRetreat",0,3.1],[3,"SidearmLeft",-2,0],[3,"SidearmRight",2,0],
    [4,"RifleLeft",-3,0],[4,"RifleRight",3,0],[4,"RifleBack",0,3],
    [4,"LowLeft",-1,0],[4,"LowRight",1,0],
  ];
  for(const [slot,name,x,z] of cases){
    r.gear.choose(slot);
    const keys=name.startsWith("Low")?["KeyC"]:[];
    let prev,checks=0;
    for(let i=0;i<105;i++){
      const f=r.step(keys,false,x,z);
      if(i<62)continue;
      assert.equal(f.take,name);
      if(prev && f.seconds>prev.seconds){
        assert.ok(Math.abs(f.seconds-prev.seconds-1/60)<.0001);
        checks++;
      }
      prev=f;
      samples.push(f);
    }
    assert.ok(checks>=39);
    console.log("PASS",id,name,checks,"native intervals");
  }
  fs.writeFileSync(folder+"/"+id+"-gaits.json",JSON.stringify(samples));
}
