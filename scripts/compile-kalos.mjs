// Only KoK-specific tracks for the joint controller. No meshes, FBX files,
// original skeletons, absolute root paths or contact source files are shipped.
import fs from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";
import { creatorTake } from "./creator-take.mjs";
import { validatePack, validateActions } from "../src/gameplay/kalagun/cast/motion-pack.ts";

const dir = "src/gameplay/kalagun/cast/";
const base = JSON.parse(fs.readFileSync(dir + "performance.local.json"));
validatePack(base);
const root = process.argv[2];
if (!root) throw Error("Supply the unpacked KoK_Mixamo_35 directory");
const inputs = fs.readdirSync(root, { recursive: true }).filter(f => f.endsWith(".fbx"));
const clips = { ...base.clips };
const variants = [
  [4, "Backstep"], [6, "ReverseJog"], [8, "Dash"],
  [9, "StepL"], [10, "StepR"], [11, "StrafeL"], [12, "StrafeR"],
  [13, "AdjustL", 0.24, 0.91], [14, "AdjustR", 0.24, 0.91],
  [17, "PivotL", 0.2, 1.35], [18, "PivotR", 0.2, 1.35],
  [20, "ReverseTurn"], [21, "Start", 0.48, 0.82], [22, "SlowStop", 0.85, 1.45],
  [28, "Recoil", 0.08, 0.82], [29, "Stagger", 0.08, 0.85],
  [31, "FallForward", 0, 1.25], [33, "RecoverForward", 1.5, 6.9],
  [34, "FlinchLeft", 0.04, 0.66],
];
for (const [id, name, from = 0, to] of variants) {
  const files = inputs.filter(f => Number(path.basename(f).split("_")[0]) === id);
  if (files.length !== 1) throw Error("Missing or ambiguous take " + id);
  clips[name] = creatorTake(name, path.join(root, files[0]), from, to);
}
const pack = JSON.parse(fs.readFileSync(dir + "actions.local.json"));
validateActions(pack);
const overlay = pack.clips;
// Versioned, joint-major delta coding. Only changed KoK channels are stored.
// Quantise rotations at 1/10000, well below the mesh's visible precision.
const records = [], parts = [];
function compile(name, take, layer) {
  const src = Buffer.from(take.keys, "base64");
  const channels = [];
  for (let j = 0; j < 91; j++) {
    if (layer && name !== "Backstep" && ![1,2,3,4,5,10,11,12,13,18,19,20,21].includes(Math.floor((j-3)/4))) continue;
    const out = Buffer.alloc(2 * (take.frames + 1));
    let last = 0;
    for (let i = 0; i <= take.frames; i++) {
      const value = Math.round(src.readInt16LE(i * 182 + j * 2) / 2);
      out.writeInt16LE(value - last, i * 2);
      last = value;
    }
    if (out.some(b => b)) { parts.push(out); channels.push(j); }
  }
  records.push([name, take.frames, take.length, channels, layer]);
}
for (const [name, take] of Object.entries(clips)) compile(name, take, false);
for (const [name, take] of Object.entries(overlay)) compile(name, take, true);
const header = Buffer.from(JSON.stringify([1, records]) + "\n");
const output = deflateSync(Buffer.concat([header, ...parts]), {level: 9});
fs.writeFileSync(dir + "kalos-rig.bin", output);
console.log(records.length, "KoK motion states,", output.length, "bytes");
