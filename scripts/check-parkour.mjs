// Pass trace directories from stride-charles-traversal and stride-reggie-traversal.
// The fixture runs toward world -Z, including the recovery after every landing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Add --stop for the two stride-<lead>-stop-traversal traces.
const stopped = process.argv.includes("--stop");
const dirs = process.argv.slice(2).filter(x=>x!=="--stop");
assert.equal(dirs.length, 2, "Expected Charles and Reggie trace directories");
for (const [index, dir] of dirs.entries()) {
  const trace = JSON.parse(readFileSync(join(dir, "trace.json"), "utf8"));
  const lead = index === 0 ? "Charles" : "Reggie";
  for (const [label, take] of [
    ["Step over", "RunningLeap"],
    ["Speed vault", "VaultLift"],
    ["Fence climb", "WallDrive"],
    ["Mantle", "WallDrive"],
    ["Slide", "FeetFirst"],
    ["Roll", index === 0 ? "ForwardRoll" : "RollToRun"],
  ]) {
    if (stopped && !["Speed vault","Fence climb","Mantle"].includes(label)) continue;
    const frames = trace.filter((f) => f.label === label);
    const active = frames.filter((f) => f.active);
    const name = lead + " / " + label;
    assert(active.some((f) => f.take === take), name + " missing " + take);
    if (label==="Mantle") {
      const rise = active.filter(f=>f.take==="TopOut");
      assert(rise.length>=40 && rise.at(-1).seconds>.8, name+" lost the stand-up");
      assert(rise.at(-1).offset[1]-rise[0].offset[1]>.16, name+" failed to rise");
    }
    if (label==="Speed vault" || label==="Fence climb") {
      const landing = frames.filter(f=>f.take===(stopped ? "StandLanding" : "RunLanding"));
      assert(landing.length>0, name+" missing landing take");
      for (let i=1; i<landing.length; i++)
        assert(Math.abs(landing[i].seconds-landing[i-1].seconds-1/60)<1e-5, name+" uneven landing");
      assert(landing[0].active && landing.at(-1).after>0, name+" missing follow-through");
      assert(landing.at(-1).seconds>(stopped ? .9 : 1.15), name+" clipped the recovery");
    }
    if (label==="Roll") {
      const drop = frames.filter(f=>!f.active && !f.after);
      assert(drop.some(f=>f.take==="FreeFall"),name+" missing drop");
      assert(drop.filter(f=>f.take==="RunLanding").length>=14,name+" missing reach");
      assert(!drop.some(f=>f.take==="Jump"),name+" played a new jump off the edge");
    }
    assert(active.at(-1).phase > 0.95, name + " interrupted");
    assert(frames.at(-1).after >= 30, name + " missing recovery");
    if (stopped) {
      assert.equal(frames.at(-1).take, "Idle",name+" did not stand");
      assert(Math.abs(frames.at(-1).pos[2]-active.at(-1).pos[2])<.05, name+" drifted");
    } else assert(["Run", "StreetRun", "Dash"].includes(frames.at(-1).take), name + " failed to run out");
    for (const [i, f] of frames.entries()) {
      assert([...f.pos, ...f.offset, ...f.orient, ...f.pose].every(Number.isFinite), name);
      if (i) assert(f.pos[2] <= frames[i - 1].pos[2] + 1e-5, name + " reversed at tick " + i);
      if (!f.active) continue;
      assert.equal(f.active, label);
      if (frames[i - 1]?.active) assert(f.phase > frames[i - 1].phase, name + " reversed phase");
      const [x, y] = f.orient;
      assert(1 - 2 * (x*x + y*y) > 0.9999, name + " turned away at tick " + i);
    }
    console.log(name, take, frames.length, "ticks OK");
  }
}
