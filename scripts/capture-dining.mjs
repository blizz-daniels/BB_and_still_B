import {build} from "vite";
import fs from "node:fs";
const dir=process.argv[2];
if(!dir) throw Error("Pass a private output folder");
fs.mkdirSync(dir,{recursive:true});
const [b]=await build({configFile:false,logLevel:"error",build:{write:false,lib:{
  entry:"scripts/dining-review.js",name:"DiningReview",formats:["es"]}}});
const code=b.output.find(o=>o.isEntry).code;
fs.mkdirSync(".kala-cache",{recursive:true});
fs.writeFileSync(".kala-cache/dining-compiled.mjs",code);
const {fixture,meals}=await import("../.kala-cache/dining-compiled.mjs");
for(const id of ["charles","reggie"]){
  const result=[];
  for(const kind of meals) {
    const actor=fixture(id,kind);
    const frames=[];
    for(let i=0;i<=actor.meal.times.duration*30;i++)frames.push(actor.step(i/30));
    const max=Math.max(...frames.map(f=>f.grip));
    const at=frames.find(f=>f.grip===max);
    console.log(id,kind,actor.room,"grip",max.toFixed(3),"at",at.label,at.t,"lip",Math.max(...frames.map(f=>f.lip)).toFixed(3),"marker",actor.root.userData.lips?.toArray());
    result.push({kind,room:actor.room,frames});
    actor.meal.dispose();
  }
  fs.writeFileSync(dir+"/"+id+".json",JSON.stringify(result));
}
