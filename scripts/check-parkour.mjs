// Pass trace directories from stride-charles-traversal and stride-reggie-traversal.
// The fixture runs toward world -Z, including the recovery after every landing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const dirs = process.argv.slice(2);
assert.equal(dirs.length, 2, "Expected Charles and Reggie trace directories");
for (const [index, dir] of dirs.entries()) {
  const trace = JSON.parse(readFileSync(join(dir, "trace.json"), "utf8"));
  const lead = index === 0 ? "Charles" : "Reggie";
  for (const [label, take] of [
    ["Step over", "RunningLeap"],
    ["Speed vault", "BoxPass"],
    ["Fence climb", "WallDrive"],
    ["Mantle", "WallDrive"],
    ["Slide", "FeetFirst"],
    ["Roll", index === 0 ? "ForwardRoll" : "RollToRun"],
  ]) {
    const frames = trace.filter((f) => f.label === label);
    const active = frames.filter((f) => f.active);
    const name = lead + " / " + label;
    assert(active.some((f) => f.take === take), name + " missing " + take);
    assert(active.at(-1).phase > 0.95, name + " interrupted");
    assert(frames.at(-1).after >= 30, name + " missing recovery");
    assert(["Run", "StreetRun", "Dash"].includes(frames.at(-1).take), name + " failed to run out");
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
