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
      if (f.move==="Kick" || f.move==="Push") {
        const z=f.a.joints[f.move==="Kick"?"footR":"handR"][2];
        assert(z<-.65,id+" "+action+" reach "+z);
      } else {
        const side=["Hook","Jab","Rush"].includes(f.move) ? "L" : "R";
        const mark=f.b.joints[f.move==="Heavy" ? "chest" : "head"];
        const gap=dist(f.a.fists[side],mark);
        assert(gap<.135 && gap>.05,id+" "+action+" knuckle distance "+gap);
      }
    }
  }
  const combo=get("Combination");
  assert.deepEqual(combo.events.filter(e=>e.type==="out").map(e=>combo.trace[e.i].a.take),
    ["LeadJab","RearCross","LeadHook"]);
  // An advancing combination should keep a support point on the court
  // without pinning both feet. Test the ball of the foot during heel lift.
  const feet=["toeL","toeR"];
  const steps=combo.trace.slice(38,121).map(f=>f.a);
  const slips=steps.slice(1).map((a,i)=>Math.min(...feet.map(n=>dist(a.joints[n],steps[i].joints[n]))));
  assert(Math.max(...slips)<.009,id+" sliding support");
  for(const n of feet)
    assert(steps[0].joints[n][2]-steps.at(-1).joints[n][2]>.28,id+" missing step");
  for(const e of combo.events.filter(e=>e.type==="out")) {
    const frames=combo.trace.slice(e.i-11,e.i+1);
    const shift=frames.map(f=>f.a.joints.pelvis[2]-f.a.pos[2]);
    assert(Math.max(...shift)-Math.min(...shift)>.053,id+" missing weight transfer");
  }
  const turn=get("Turn").trace.slice(24,145);
  for(const n of ["handL","handR"]) {
    const jumps=turn.slice(1).map((f,i)=>dist(f.a.joints[n],turn[i].a.joints[n]));
    assert(Math.max(...jumps)<.05,id+" guard discontinuity");
    assert(dist(turn[0].a.joints[n],turn[50].a.joints[n])>.2,id+" frozen guard");
  }
  assert.deepEqual(cues("Escape"),["land","out"]);
  assert.equal(get("Escape").trace[get("Escape").events[1].i].move,"Jab");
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
  if(process.argv[3]) {
    const live=JSON.parse(readFileSync(process.argv[3]+"-"+id+"/trace.json"));
    assert.deepEqual(live.events.map(e=>e.move),["Jab","Cross","Hook"]);
    const jaw=live.events.map(e=>{
      const f=live.trace[e.i];
      return dist(f.a.fists[e.move==="Cross"?"R":"L"],f.b.joints.head);
    });
    assert(jaw.every(x=>x>.05 && x<.14),id+" West Island contact");
    console.log(id,"West Island fist to head centre (cm)",jaw.map(x=>(100*x).toFixed(1)).join(", "));
  }
  console.log(id,"max support step (mm)",(1000*Math.max(...slips)).toFixed(1));
  console.log(id,trials.length,"trials passed. Parry wrist gap",gap.toFixed(3),"m, return after",hit.i-first.i,"ticks.");
}
