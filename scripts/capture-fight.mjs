import {build} from "vite";
import fs from "node:fs";
const dir=process.argv[2];
if(!dir) throw Error("Pass a private output folder");
fs.mkdirSync(dir,{recursive:true});
const [b]=await build({configFile:false,logLevel:"error",build:{write:false,lib:{
  entry:"scripts/fight-review.js",name:"Review",formats:["es"]}}});
const code=b.output.find(o=>o.isEntry).code;
const {trial,inspect}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
for(const name of process.argv.slice(3))
  fs.writeFileSync(dir+"/"+name+".json",JSON.stringify(inspect(name,30)));
for(const id of ["charles","reggie"]){
  const takes=[];
  for(const [action,frames] of Object.entries({Jab:126,Combination:150,Block:138,Counter:138,Dodge:126,Reaction:126,Heavy:162,Kick:132,Push:126,Footwork:166,Miss:118,Rush:140,Turn:185,Escape:146})){
    const result=trial(id,action,frames);
    takes.push(result);
    console.log(id,action,result.events.map(e=>e.i+" "+e.type).join(", "));
  }
  fs.writeFileSync(dir+"/"+id+".json",JSON.stringify(takes));
}
