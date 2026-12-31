// Pass trace directories from stride-charles-traversal and stride-reggie-traversal.
// The fixture runs toward world -Z, including the recovery after every landing.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const moves = new Set(["RunningLeap","BoxPass","WallDrive","FeetFirst","ForwardRoll","RollToRun"]);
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
    const name = lead + " / " + label;
    for (const f of frames) {
      if (label === "Roll" && f.i >= 24 && f.pos[2] > f.front) {
        assert((frames[f.i-1].pos[2] - f.pos[2]) * 60 > 4, name + " stalled on deck at tick " + f.i);
      }
      assert(f.visible, name + " hidden at tick " + f.i);
      assert(!["Brace", "Flinch"].includes(f.take), name + " false impact at tick " + f.i);
    }
    const active = frames.filter((f) => f.active);
    assert(active.some((f) => f.take === take), name + " missing " + take);
    assert(active.at(-1).phase > 0.95, name + " interrupted");
    assert(frames.at(-1).after >= 30, name + " missing recovery");
    // Held run must keep advancing throughout the last part of the route
    // and enter a running clip immediately, not just by the end of the trace.
    const release = frames.findIndex(f => f.after === 1);
    for (let i = release - 7; i <= release + 6; i++) {
      assert(frames[i-1].pos[2] - frames[i].pos[2] > .002, name + " stopped at " + i);
      if (i >= release || !moves.has(frames[i].take)) {
        assert(["Run","StreetRun"].includes(frames[i].take),
          name + " lost stride to " + frames[i].take + " at " + i);
      }
    }
    const exitSpeed = (frames[release-1].pos[2] - frames[release].pos[2]) * 60;
    const nextSpeed = (frames[release].pos[2] - frames[release+1].pos[2]) * 60;
    assert(Math.abs(exitSpeed-nextSpeed) < .25, name + " speed spike at touchdown");
    assert(["Run", "StreetRun"].includes(frames.at(-1).take), name + " failed to run out");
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
