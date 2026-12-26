import fs from "node:fs";
import path from "node:path";
import { sourceJoints, validateActions } from "../src/gameplay/kalagun/cast/motion-pack.ts";
import { creatorTake } from "./creator-take.mjs";

const clips = {};
const seen = new Set();
for (const [name, file, from, to] of [
  ["Enter", "Entering-Car", 2.05, 5.35],
  ["Exit", "Exiting-Car", 0.05, 2.9],
  ["Steer", "Steer", 0, 5],
  ["Rider", "Rider", 2, 10],
  ["Converse", "Converse", 0, 10.26],
  ["Call", "Call", 4, 12],
  ["Wave", "Wave", 0, 0.533],
  ["Startled", "Startled", 0.1, 1.8],
  ["Observe", "Observe", 0, 6.26],
  ["Greet", "Greet", 0.6, 3.55],
  ["Backstep", "Backstep", 0, 1.5],
]) {
  clips[name] = creatorTake(name, path.join(process.argv[2], file + ".fbx"), from, to, seen);
  console.log(name, clips[name].frames);
}
const pack = { version: 1, bones: sourceJoints, clips };
validateActions(pack);
const dest = "src/gameplay/kalagun/cast/actions.local.json";
const output = JSON.stringify(pack);
if (!fs.existsSync(dest))
  fs.writeFileSync(dest, output, { flag: "wx", mode: 0o600 });
else if (fs.readFileSync(dest, "utf8") !== output)
  throw Error("Move existing actions.local.json aside first");
