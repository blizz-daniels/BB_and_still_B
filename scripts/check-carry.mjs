// Run against capture-west-action.mjs stride-{charles,reggie}-trace-carry.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {join} from "node:path";

const dirs = process.argv.slice(2);
assert(dirs.length, "Pass a mounted carry trace directory");
for (const dir of dirs) {
  const frames = JSON.parse(readFileSync(join(dir,"trace.json"),"utf8"));
  const phone = frames.filter(f=>f.held);
  assert(phone.length > 90 && !frames.at(-1).held, "Phone draw and stow");
  assert(phone.every(f=>Math.abs(f.phoneDist-.01)<.001), "Phone left the palm");
  const bat = frames.filter(f=>f.bat && f.i>=210);
  assert(bat.length>=170 && bat.some(f=>f.move==="Swing"), "Missing running swing");
  assert(bat.every(f=>f.drift<.001), "Bat left the palm");
  for (const [start,end] of [[260,302],[365,389]]) {
    const run = frames.slice(start,end+1);
    assert(run.every(f=>["Run","StreetRun"].includes(f.take)), "Missing run");
    assert(run.every(f=>f.sep>.22), "Support hand locked while running");
    const reach = run.map(f=>f.arm[2]);
    assert(Math.max(...reach)-Math.min(...reach)>.05,"Weapon arm frozen");
  }
  console.log(dir, "passed", phone.length, "phone ticks and", bat.length, "bat ticks");
}
