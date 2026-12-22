// Usage: node scripts/bake-kalagun-cast.mjs <unpacked KoK_Mixamo_35 folder> [creator motion.js]
// Only the in-game take windows are baked. Sources and the local bake stay outside version control.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { Matrix4, Quaternion, Vector3 } from "three";
import Kala from "../src/gameplay/kalagun/cast/creator.js";
const require = createRequire(import.meta.url);
const source = process.argv[2];
if (!source) throw Error("Supply the private KoK_Mixamo_35 folder");
const Motion = require(resolve(process.argv[3] || "../KoK-Character-Creator/motion.js"));
const { joints, parts } = Kala.build(Kala.leads.Charles);
const files = readdirSync(source, { recursive: true }).filter((f) => /\.fbx$/i.test(f));
const y = new Vector3(0, 1, 0);
const clips = {};
// Number, start and end fractions, playback length, net turn to subtract, initial yaw correction.
// The motor owns the collision capsule, facing and ballistic arc, even during a transient.
const takes = {
  Idle: [1, 0, 1],
  Breathe: [2, 0, 1],
  Stroll: [3, 0, 1],
  Walk: [5, 0, 1, 2.34],
  Run: [7, 0, 1, 0.59],
  TurnL: [15, 0, 1, 0.46, Math.PI / 2],
  TurnR: [16, 0, 1, 0.46, -Math.PI / 2],
  BankL: [35, 0, 1, 0.61, 0.76],
  BankR: [19, 0, 1, 0.61, -0.76],
  Stop: [23, 0, 0.88, 0.64],
  Brace: [24, 0.12, 0.85, 0.65],
  Jump: [25, 0.31, 0.62, 0.68],
  Land: [26, 0.24, 0.88, 0.52],
  Flinch: [27, 0, 0.88, 0.56, 0, 0.87],
  Down: [30, 0.27, 0.72, 1.1, 0, -0.9],
  Rise: [32, 0.24, 0.8, 1.72, -0.68, 0.105],
};
for (const [name, [n, start, end, duration, turn = 0, offset = 0]] of Object.entries(takes)) {
  const path = files.find((f) =>
    f
      .split(/[\\/]/)
      .pop()
      .startsWith(String(n).padStart(2, "0") + "_"),
  );
  if (!path) throw Error("Missing take " + n);
  const [clip] = await Motion.read(Uint8Array.from(readFileSync(join(source, path))).buffer);
  const rig = Motion.bind(clip, joints);
  if (rig.mapped !== joints.length) throw Error("Incomplete rig on " + path);
  const length = duration ?? clip.duration,
    frames = Math.ceil(length * (n <= 2 ? 12 : 30));
  const bytes = Buffer.alloc((frames + 1) * (3 + 4 * joints.length) * 2);
  let cursor = 0;
  function put(v) {
    if (!Number.isFinite(v) || Math.abs(v) > 1.6) throw Error("Invalid sample in " + name);
    bytes.writeInt16LE(Math.round(v * 20000), cursor);
    cursor += 2;
  }
  for (let i = 0; i <= frames; i++) {
    const t = i / frames;
    const { matrices, drift } = rig.pose(clip.duration * (start + t * (end - start)));
    const clamp = (v, r) => Math.max(-r, Math.min(v, r));
    put(-clamp(drift[0], 0.055));
    // Align the two ground takes to the same road plane, including hair and headphones.
    let lift = name === "Jump" ? -0.045 : drift[1];
    if (name === "Down" || name === "Rise") {
      let low = Infinity;
      for (const part of Motion.skin(parts, { matrices })) for (const v of part.vs) low = Math.min(low, v[1]);
      lift += Math.max(0, -low);
    }
    put(lift);
    put(-clamp(drift[2], 0.04));
    const world = matrices.map((m) => {
      const M = new Matrix4().makeBasis(...[0, 3, 6].map((k) => new Vector3().fromArray(m, k)));
      const q = new Quaternion().setFromRotationMatrix(M).normalize();
      // Creator looks along +Z, game actors face -Z.
      q.x *= -1;
      q.z *= -1;
      return q;
    });
    joints.forEach(({ parent }, k) => {
      const base =
        parent < 0 ? new Quaternion().setFromAxisAngle(y, offset - turn * t) : world[parent].clone().invert();
      base.multiply(world[k]).normalize().toArray().forEach(put);
    });
  }
  clips[name] = { length, frames, keys: bytes.toString("base64") };
}
writeFileSync(
  "src/gameplay/kalagun/cast/performance.local.json",
  JSON.stringify({ version: 1, bones: joints.map((j) => j.name), clips }),
);
console.log("Prepared " + Object.keys(clips).length + " gameplay takes on " + joints.length + " joints");
