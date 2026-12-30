// Supply the trace.json paths from scripts/capture-west-action.mjs.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const cases = new Set();
const timing = new Map();
const paths = {
  escape: ["Free", "Lunge", "Tackle", "Struggle", "Escape", "Free"],
  lose: ["Free", "Lunge", "Tackle", "Struggle", "Restrain", "Busted", "Blackout"],
  yield: ["Free", "Surrender", "Cuff", "Busted", "Blackout"],
  miss: ["Free", "Lunge", "Miss", "Free", "Lunge", "Miss"],
};
const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
for (const filename of process.argv.slice(2)) {
  const {id, route, trace} = JSON.parse(readFileSync(filename, "utf8"));
  const stages = trace.filter((f,i)=>trace[i-1]?.stage!==f.stage);
  const frames = stage=>trace.filter(f=>f.stage===stage);
  assert.deepEqual(stages.map(f=>f.stage),paths[route],filename);
  if (route==="escape" || route==="lose") {
    assert.equal(frames("Tackle").length,38);
    assert(frames("Struggle").every(f=>!f.rings));
    // Head is in lead space. Add the moving root to measure world height.
    const heights=frames("Struggle").map(f=>f.lead[1]+f.head[1]);
    assert(Math.max(...heights)-Math.min(...heights)>.02);
  }
  if (route==="escape") {
    assert.equal(frames("Escape").length,60);
    assert(trace.every(f=>f.visible), filename+" vanished before or during the catch");
    assert(Math.min(...frames("Escape").map(f=>f.copHead[1]))<.25);
    const release=stages.at(-1).i;
    assert(trace[release].launch);
    assert(trace[release].copHead[1] < .85);
    assert(trace[release+9].lead[2] < trace[release].lead[2] - .35);
    assert(trace.slice(release,release+20).every(f=>f.take!=="Idle"));
    assert(trace.at(-1).lead[2]<frames("Escape").at(-1).lead[2]-1);
  }
  if (route==="yield") {
    const up=frames("Surrender").some(f=>f.hands.every(h=>h.wrist[1]>1.4));
    assert(up,filename);
  }
  if (route==="lose") assert.equal(frames("Struggle").length,90);
  let error = 0;
  if (route==="lose" || route==="yield") {
    const booked=frames("Busted");
    assert(booked.every(f=>f.rings));
    for(const f of booked) {
      assert(dist(f.hands[0].wrist,f.hands[1].wrist)<.19);
      for(const h of f.hands) error=Math.max(error,dist(h.wrist,h.palm));
    }
    assert(error<.035, filename+" wrist error "+error);
    assert(trace.find(f=>f.rings).i < booked[0].i);
  } else assert(trace.every(f=>!f.rings));
  const band = trace.find(f=>f.rings)?.i;
  const timeline = { starts: stages.map(f=>f.i), band };
  if (timing.has(route)) assert.deepEqual(timeline,timing.get(route), route+" lead timing");
  timing.set(route,timeline);
  console.log(id,route,stages.map(f=>f.stage+"@"+f.i).join(" "),
    band === undefined ? "" : "first band@"+band+" booking wrist error (mm) "+(error*1000).toFixed(2));
  cases.add(id+"-"+route);
}
for (const id of ["charles","reggie"]) for (const route of Object.keys(paths))
  assert(cases.has(id+"-"+route),id+"-"+route);
