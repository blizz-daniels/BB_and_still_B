// Usage: node scripts/phase2-report.mjs baseline-dir updated-dir > results.csv
// Compare like input beats. The cycle windows deliberately exclude toe-off.
// A sole is a geometric marker on the rig, not a contact or pressure sensor.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const [before, after] = process.argv.slice(2).map(dir =>
  JSON.parse(readFileSync(join(dir, "trace.json"), "utf8")));
assert.equal(before.length, after.length);
const delta = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const cues = new Set(before.map(f => f.label));
for (let i = 0; i < before.length; i++) {
  const a = before[i], b = after[i];
  assert.equal(a.frame, b.frame);
  assert.equal(a.label, b.label);
  assert.equal(a.lead, b.lead);
  assert.ok(Math.abs(a.heading - b.heading) < 1e-5, "Heading changed at " + i);
  assert.ok(a.pos.every((v,j) => Math.abs(v-b.pos[j]) < 1e-5), "Route changed at " + i);
  for (const f of [a,b]) {
    assert.equal(f.pose.length, 92);
    assert.ok([...f.pos,...f.pose,...f.sole.flat()].every(Number.isFinite));
  }
}
function measure(frames, cue) {
  const limit = { Run: 0.125, Sprint: 0.125, Jog: 0.19, "45": 0.19, "90": 0.19, Recover: 0.19 }[cue] ?? 0.25;
  const group = frames.filter(f => f.label === cue);
  const samples = [];
  let path = 0;
  for (let i = 1; i < group.length; i++) {
    const a = group[i-1], b = group[i];
    const travel = delta(a.pos,b.pos);
    path += travel;
    if (travel * 60 <= 0.25) continue;
    for (let j = 0; j < 2; j++) {
      const p = (a.phase + j / 2) % 1, q = (b.phase + j / 2) % 1;
      if (q > p && q < limit && q-p < 0.06)
        samples.push(100 * delta(a.sole[j], b.sole[j]));
    }
  }
  const count = samples.length;
  const mean = count ? (samples.reduce((a,b)=>a+b,0) / count).toFixed(4) : "";
  const peak = count ? Math.max(...samples).toFixed(4) : "";
  const takes = [...new Set(group.map(f => f.source))].join(" / ");
  return [group.length, (path * 60 / (group.length - 1)).toFixed(3), count, mean, peak, takes];
}
console.log("lead,cue,build,frames,meanSpeedMps,samples,meanDriftCmPerFrame,peakDriftCmPerFrame,takeIDs");
for (const cue of cues) for (const [label,frames] of [["before",before], ["phase2",after]])
  console.log([frames[0].lead,cue,label,...measure(frames,cue)].join(","));
