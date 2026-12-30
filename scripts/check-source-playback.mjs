// Usage: pass two pace directories and two traversal directories in lead order.
import assert from "node:assert/strict";
import {existsSync, readFileSync} from "node:fs";
import {join} from "node:path";
import {inflateSync} from "node:zlib";

const table = JSON.parse(inflateSync(readFileSync(
  "src/gameplay/kalagun/cast/mixamo-v1.local.bin"))).takes;
const west = "src/gameplay/kalagun/cast/mixamo-west.local.bin";
if (existsSync(west)) {
  const {BatSlash,BatonSlash} = JSON.parse(inflateSync(readFileSync(west))).takes;
  Object.assign(table,{BatSlash,BatonSlash});
}
const folders = process.argv.slice(2);
assert.equal(folders.length, 4, "Need both pace traces then both traversal traces");
const moves = ["RunningLeap","WallDrive","BoxPass","FeetFirst","ForwardRoll","RollToRun"];
for (const [i,folder] of folders.entries()) {
  const reggie = i%2 === 1;
  const lead = reggie ? "REGGIE" : "CHARLES";
  const frames = JSON.parse(readFileSync(join(folder,"trace.json"),"utf8"));
  const expected = i < 2 ? ["Walk", reggie ? "StreetRun" : "Run","Dash"] :
    moves.filter(m=>m !== (reggie ? "ForwardRoll" : "RollToRun"));
  const counts = new Map();
  let error = 0;
  for (const [j,frame] of frames.entries()) {
    if (frame.lead) assert.equal(frame.lead, "CHR-"+lead+"-001");
    const prev = frames[j-1], role = frame.take;
    if (!prev || frame.label !== prev.label || role !== prev.take || !expected.includes(role)) continue;
    const {length} = table[role];
    const delta = (frame.seconds - prev.seconds + length) % length;
    error = Math.max(error, Math.abs(60 * delta - 1));
    assert(error < 0.0001, lead+" "+role+" at "+j+" has a discontinuity or speed change");
    counts.set(role,1+(counts.get(role) ?? 0));
  }
  for (const role of expected) assert(counts.get(role)>=10, "Missing take "+role);
  console.log(lead,Object.fromEntries(counts),"max relative error",error);
}
