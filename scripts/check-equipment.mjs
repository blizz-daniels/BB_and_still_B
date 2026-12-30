import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
for(const id of ["charles","reggie"]){
  const {trace}=JSON.parse(readFileSync(process.argv[2]+"-"+id+"/trace.json"));
  const max=k=>Math.max(...trace.map(t=>t[k]??0));
  assert.ok(trace.some(t=>t.view==="first" && t.centre!=null));
  assert.ok(trace.some(t=>t.view==="third" && t.slot===4 && t.state==="Aiming"));
  assert.ok(trace.some(t=>t.service>.99 && t.energy===96));
  assert.ok(trace.some(t=>t.take==="LowLeft") && trace.some(t=>t.take==="SidearmRight"));
  assert.ok(max("primary")<.002 && max("left")<.002 && max("centre")<.002);
  assert.equal(trace.at(-1).slot,-1);
  assert.equal(trace.at(-1).energy,100);
  console.log("PASS",id,trace.length,"steps, palm error (m)",max("primary"),max("left"),"sight error (NDC)",max("centre"));
}
