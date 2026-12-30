// Run against the captures from capture-fight.mjs with the private tables installed.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";
const dir=process.argv[2];
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for (const id of ["charles","reggie"]) {
  const trials=JSON.parse(readFileSync(join(dir,id+".json")));
  const get=name=>trials.find(t=>t.action===name);
  const cues=name=>get(name).events.map(e=>e.type);
  for (const {action,trace,events} of trials) {
    for (const [i,f] of trace.entries()) {
      for (const who of ["a","b"]) {
        const p=f[who], prev=trace[i-1]?.[who];
        assert([...p.pose,...p.offset].every(Number.isFinite));
        if (prev?.take===p.take && ["LeadJab","LeadHook","RearCross","BodyBlow","LongJab","ReturnPunch"].includes(p.take))
          assert(Math.abs(p.seconds-prev.seconds-1/60)<1e-5, id+" "+action+" source time");
      }
    }
    for (const e of events.filter(e=>e.type==="out")) {
      const f=trace[e.i];
      if (action!=="Push") assert(f.t>=.445 && f.t<=.59);
      const hand=["Hook","Jab","Rush"].includes(f.move) ? "handL" : "handR";
      const z=f.a.joints[f.move==="Kick"?"footR":hand][2];
      assert(z<-.65, id+" "+action+" reach "+z);
    }
  }
  const combo=get("Combination");
  assert.deepEqual(combo.events.filter(e=>e.type==="out").map(e=>combo.trace[e.i].a.take),
    ["LeadJab","RearCross","LeadHook"]);
  for (const side of ["footL","footR"]) {
    const drift=combo.trace.slice(30,120).map(f=>dist(f.a.joints[side],combo.trace[30].a.joints[side]));
    assert(Math.max(...drift)<.035, id+" "+side+" drift "+Math.max(...drift));
  }
  for (const name of ["Jab","Kick","Push","Rush","Heavy"]) assert.deepEqual(cues(name),["land","out"]);
  for (const name of ["Miss","Dodge","Footwork"]) assert.deepEqual(cues(name),[]);
  assert.deepEqual(cues("Reaction"),["land","in"]);
  assert(get("Reaction").trace.some(f=>f.a.take==="HeadRecoil"));
  assert.deepEqual(cues("Block"),["cloth"]);
  const counter=get("Counter");
  assert.deepEqual(cues("Counter"),["cloth","land","out"]);
  const [first,hit]=counter.events;
  assert(hit.i>first.i);
  const cover=counter.trace.slice(first.i,hit.i);
  const gap=Math.min(...cover.map(f=>dist(f.a.joints.handL,f.b.joints.handR)));
  assert(gap<.16);
  assert(cover.every(f=>dist(f.a.joints.head,f.b.joints.handR)>.24));
  console.log(id,trials.length,"trials passed. Parry wrist gap",gap.toFixed(3),"m, return after",hit.i-first.i,"ticks.");
}
