// Usage: node scripts/extract-character-hand-rig.mjs path/to/UAL1_Standard.glb
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const [source] = process.argv.slice(2);
if (!source) throw new Error("Supply the Quaternius UAL1 Standard GLB.");
const bytes = readFileSync(source);
const sha256 = createHash("sha256").update(bytes).digest("hex");
if (sha256 !== "69591853d817488edaa8fd9bf8fc1d821eaeaf789f8627b3cd23b41c4ed67997") {
  throw new Error("The GLB does not match the documented UAL1 Standard release.");
}
const { nodes } = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
const round = (value) => Number(value.toFixed(6));
const fingers = Object.fromEntries(["thumb", "index", "middle", "ring", "pinky"].map((name) => {
  const chains = ["l", "r"].map((side) =>
    ["01", "02", "03", "04_leaf"].map((part) => nodes.find((node) => node.name === `${name}_${part}_${side}`)));
  const [left, right] = chains;
  const translations = left.map((node, index) => {
    if (index && chains.some((chain) => !chain[index - 1].children.includes(nodes.indexOf(chain[index])))) {
      throw new Error(`Missing parent link in the ${name} chain.`);
    }
    return [node.translation, right[index].translation];
  });
  return [name, {
    mount: translations[0][0].map((axis, index) => round((Math.abs(axis) + Math.abs(translations[0][1][index])) / 2)
      * Math.sign(axis)),
    lengths: translations.slice(1).map(([l, r]) => round((Math.hypot(...l) + Math.hypot(...r)) / 2)),
  }];
}));
const target = new URL("../src/gameplay/characters/ual-hand-bindings.json", import.meta.url);
writeFileSync(target, JSON.stringify({ version: 1, sha256, fingers }, null, 2) + "\n");
