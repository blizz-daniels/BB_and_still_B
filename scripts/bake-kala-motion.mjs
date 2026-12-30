// Node 24. Build from the pinned, private GLBs. Compile motion only.
import { join } from "node:path";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";
import { Vector3 as V, Quaternion as Q, Matrix4, MathUtils as M } from "three";
import Kala from "../src/gameplay/kalagun/cast/creator.js";
import { sourceJoints } from "../src/gameplay/kalagun/cast/motion-pack.ts";

import { sourceClips } from "./glb-library.mjs";

const target = Kala.build(Kala.leads.Charles).joints.slice(0, 22);
if (target.map((j) => j.name).join() !== sourceJoints.join())
  throw Error("Creator rig changed");
const dir = process.argv[2] || ".kala-cache/GLB";
const manifestBytes = readFileSync(join(dir, "..", "index.json"));
const pin = JSON.parse(readFileSync("motion/source.json", "utf8"));
if (
  createHash("sha256").update(manifestBytes).digest("hex") !== pin.indexSha256
)
  throw Error("Unexpected GLB inventory");
const manifest = JSON.parse(manifestBytes);
const clips = sourceClips(dir, manifest);
const sourceTicks = JSON.parse(readFileSync("motion/glb-ticks.json","utf8"));
for (const [id, ticks] of Object.entries(sourceTicks)) {
  if (clips.get(Number(id))?.duration !== ticks)
    throw Error("Unexpected source duration for " + id);
}
const basis = new Q();
const axis = new V(1, 0, 0);
const parent = new Map([
  [0, -1],
  [1, 0],
  [2, 1],
  [3, 2],
  [4, 3],
  [5, 4],
  [21, 3],
  [22, 21],
  [23, 22],
  [24, 23],
  [31, 3],
  [32, 31],
  [33, 32],
  [34, 33],
  [41, 1],
  [42, 41],
  [43, 42],
  [44, 43],
  [51, 1],
  [52, 51],
  [53, 52],
  [54, 53],
]);
function sample(track, t) {
  const i = track.findIndex((k) => k.t >= t);
  if (i <= 0) return track[i === 0 ? 0 : track.length - 1];
  const a = track[i - 1],
    b = track[i],
    w = (t - a.t) / (b.t - a.t);
  return { q: a.q.clone().slerp(b.q, w), p: a.p.clone().lerp(b.p, w) };
}
const idle = clips.get(195);
const point = (i) => new V(...target[i].pos).multiply(new V(-1, 1, -1));
const child = (i) => target.findIndex((j) => j.parent === i);
const direction = (i) => point(child(i)).sub(point(i)).normalize();
const source = [
  1, 2, 3, 3, 4, 5, 51, 52, 53, 54, 21, 22, 23, 24, 41, 42, 43, 44, 31, 32, 33,
  34,
];
// Use the actual A-pose arm slopes and leg axes. A direct T-pose transfer
// would rotate the elbows into the abdomen. All bind corrections are global.
const corrections = source.map((id, i) => {
  const up = new V(0, 1, 0),
    front = new V(0, 0, -1);
  let x = up,
    y = front;
  const arm = id >= 21 && id <= 34;
  if (arm) {
    x = new V(id < 30 ? 1 : -1, 0, 0);
    y = front.clone().negate();
  } else if (id > 40) x = up.clone().negate();
  let bind = new Q().setFromRotationMatrix(
    new Matrix4().makeBasis(x, y, new V().crossVectors(x, y)),
  );
  if ([24, 34, 44, 54].includes(id)) bind.multiply(idle.tracks.get(id)[0].q);
  const align = arm
    ? new Q().setFromUnitVectors(direction(child(i) < 0 ? i - 1 : i), x)
    : [41, 42, 51, 52].includes(id)
      ? new Q().setFromUnitVectors(direction(i), x)
      : new Q();
  return bind.invert().multiply(align);
});
const zero = new Q();
function pose(id, t) {
  const { tracks } = clips.get(id);
  const world = new Map([[-1, basis]]);
  let p;
  for (const [j, par] of parent) {
    const key = sample(tracks.get(j) ?? [idle.tracks.get(j)[0]], t);
    if (!j) p = key.p;
    world.set(j, world.get(par).clone().multiply(key.q));
  }
  const global = source.map((j, i) =>
    world.get(j).clone().multiply(corrections[i]),
  );
  // Split the upper source spine across the Creator's two chest links.
  global[2] = global[1].clone().slerp(global[3], 0.56);
  const rot = global.map((q, i) =>
    i ? global[target[i].parent].clone().invert().multiply(q) : q,
  );
  return { rot, p };
}
function between(a, b, w) {
  return {
    rot: a.rot.map((v, i) => v.clone().slerp(b.rot[i], w)),
    p: a.p.clone().lerp(b.p, w),
  };
}
function mirror(pose) {
  return {
    rot: pose.rot.map((_, i) => {
      const q = pose.rot[i < 6 ? i : i < 14 ? i + 8 : i - 8];
      return new Q(q.x, -q.y, -q.z, q.w);
    }),
    p: pose.p.clone().multiply(new V(-1, 1, 1)),
  };
}
// A source take may be long, masked or travel several metres. Remove planar
// displacement. Solve the height using the adapted shoe and heel, not the source leg length.
function floorLift(rot) {
  const q = [],
    pos = [];
  let min = Infinity;
  for (let i = 0; i < 22; i++) {
    const parent = target[i].parent;
    q.push((q[parent] ?? zero).clone().multiply(rot[i]));
    pos.push(
      i
        ? point(i)
            .sub(point(parent))
            .applyQuaternion(q[parent])
            .add(pos[parent])
        : point(i),
    );
    if (i === 8 || i === 16) {
      for (const offset of [new V(0, -0.091, 0.026), new V(0, -0.091, -0.143)])
        min = Math.min(min, offset.applyQuaternion(q[i]).add(pos[i]).y);
    }
  }
  return M.clamp(-min, -0.78, 0.12);
}
const records = [],
  parts = [],
  inventory = [];
function bake(name, ids, opts = {}) {
  ids = [ids].flat();
  const durations = ids.map((i) => clips.get(i).duration);
  const ticks = durations.reduce((a, b) => a + b);
  // Preserve the pinned v2 storage layout. Its legacy length field sets
  // sample density only. kalos-rig reads source time from glb-ticks.json.
  for (const id of ids) if (!sourceTicks[id]) throw Error("Unindexed GLB " + id);
  const length = opts.duration ?? ticks / 60;
  const frames = Math.max(2, Math.round(length * (opts.fps ?? 60)));
  function get(u) {
    let t = M.clamp(u, 0, 1) * ticks;
    let i = 0;
    while (i < ids.length - 1 && t > durations[i]) {
      t -= durations[i];
      i++;
    }
    const next = pose(ids[i], t);
    // Bridge cuts at the car door or the launch/glide handover.
    return i && t < 6
      ? between(pose(ids[i - 1], durations[i - 1]), next, M.smoothstep(t, 0, 6))
      : next;
  }
  const a = get(0),
    b = get(1);
  const rows = [];
  for (let i = 0; i <= frames; i++) {
    const u = i / frames;
    let t =
      opts.contact !== undefined
        ? M.euclideanModulo(u + opts.contact / ticks, 1)
        : u;
    if (opts.reverse) t = 1 - t;
    let v = get(t);
    const drift = v.p.clone().sub(a.p.clone().lerp(b.p, t));
    // Ease discontinuities in cyclic secondary channels, preserving the leading contact.
    if (opts.loop || opts.contact !== undefined) {
      const w = M.smoothstep(t, 0.87, 1);
      v.rot.forEach((q, j) => q.slerp(a.rot[j], w));
      v.p.z = M.lerp(v.p.z, a.p.z, w);
    }
    if (opts.mirror) v = mirror(v);
    if (opts.arms) {
      // Side and reverse takes contain a fixed two-handed weapon stance.
      // Keep their legs. Blend the unarmed shoulder and spine counter-swing
      // from the same contact phase, with less twist on slow shuffles.
      const marker = opts.arms === 272 ? 46 : 5;
      const d = clips.get(opts.arms).duration;
      const swing = pose(opts.arms, d * M.euclideanModulo(u + marker / d, 1));
      for (const j of [10, 11, 12, 13, 18, 19, 20, 21]) v.rot[j] = swing.rot[j];
      for (const j of [0, 1, 2, 3, 4, 5])
        v.rot[j].slerp(swing.rot[j], opts.arms === 272 ? 0.8 : 0.58);
    }
    if (name === "Fold") {
      // Keep the standing base and use the relaxed hands held together on the lap.
      const rest = pose(244, u * clips.get(244).duration);
      for (const j of [10, 11, 12, 13, 18, 19, 20, 21]) v.rot[j] = rest.rot[j];
      for (const j of [11, 19])
        v.rot[j].premultiply(
          new Q().setFromAxisAngle(new V(0, 1, 0), j === 11 ? 0.19 : -0.19),
        );
    }
    if (opts.seated)
      v.rot[1].premultiply(new Q().setFromAxisAngle(axis, -0.135));
    if (name === "Dash") {
      // Retain the sprint's forward drive while keeping the runner looking ahead.
      v.rot[1].premultiply(new Q().setFromAxisAngle(axis, 0.1));
      v.rot[4].premultiply(new Q().setFromAxisAngle(axis, 0.06));
    }
    if (opts.stride) {
      // Preserve knee flex and relax long authored reaches for Kala's shorter legs.
      for (const j of [6, 14]) v.rot[j].slerp(zero, opts.stride);
    }
    const x = M.clamp(drift.x * 0.67, -0.055, 0.055),
      z = M.clamp(-drift.y * 0.32, -0.05, 0.05);
    let y = opts.air
      ? M.clamp(v.p.z * 0.33, -0.065, 0.04)
      : opts.fall
        ? M.clamp((v.p.z - 0.025) * 0.88, -0.751, 0.035)
        : opts.layer
          ? 0
          : floorLift(v.rot);
    if (opts.contact !== undefined && !opts.layer) {
      // Keep the flight portion of a fast stride above the support plane.
      y = Math.max(y, M.clamp((v.p.z - 0.03) * 0.65, -0.109, 0.045));
    }
    // Centre the airborne high point between heel strikes. Contact IK owns
    // the support foot, with a little vertical travel left in the pelvis.
    if (name === "Dash")
      y += 0.028 + 0.037 * Math.sin(Math.PI * 2 * (u - 0.08)) ** 2;
    // Full cabin tracks keep the GLB root in metres at every source tick.
    // Seat and sill placement happen only after interpolation in vehicle space.
    if (opts.cabin)
      rows.push({ rot: v.rot, pos: [v.p.x, v.p.z + 0.985, -v.p.y] });
    else rows.push({ rot: v.rot, pos: [x, opts.seated ? 0 : y, z] });
  }
  const data = rows.map((r, i) => {
    const pos = r.pos.slice();
    const loop = opts.loop || opts.contact !== undefined;
    const neighbour = (j) =>
      rows[loop ? M.euclideanModulo(j, frames) : M.clamp(j, 0, frames)].pos[1];
    if (!opts.cabin)
      pos[1] = (neighbour(i - 1) + 2 * pos[1] + neighbour(i + 1)) / 4;

    return [...pos, ...r.rot.flatMap((q) => q.toArray())];
  });
  if (opts.loop || opts.contact !== undefined) data[frames] = data[0];
  const channels = [];
  for (let k = 0; k < 91; k++) {
    if (
      opts.layer &&
      ![1, 2, 3, 4, 5, 10, 11, 12, 13, 18, 19, 20, 21].includes(
        Math.floor((k - 3) / 4),
      )
    )
      continue;
    const buf = Buffer.alloc((frames + 1) * 2);
    let last = 0;
    for (let f = 0; f <= frames; f++) {
      const value = Math.round(data[f][k] * 20000);
      if (!Number.isFinite(value) || Math.abs(value) > 32767) throw Error(name);
      buf.writeUInt16LE((value - last) & 65535, f * 2);
      last = value;
    }
    if (buf.some((x) => x)) {
      channels.push(k);
      parts.push(buf);
    }
  }
  records.push([
    name,
    frames,
    length,
    channels,
    opts.cabin ? 2 : opts.layer ? 1 : 0,
    [
      ...new Set([
        ...ids,
        ...(opts.arms ? [opts.arms] : name === "Fold" ? [244] : []),
      ]),
    ],
  ]);
  inventory.push([
    name,
    ids.map((i) => i + " " + clips.get(i).name).join(" + "),
    length.toFixed(3),
  ]);
}

// Each movement cycle is baked with left stance at zero. Source ticks were
// measured at the heel and checked against the knee swing.
for (const [name, id, contact, stride] of [
  ["Stroll", 272, 46, 0.06],
  ["Walk", 200, 5, 0.14],
  ["Run", 237, 36, 0.12],
  ["Dash", 252, 29, 0.1],
  ["StreetWalk", 296, 1, 0.05],
  ["EasyWalk", 297, 1, 0.035],
  ["QuickWalk", 298, 1, 0.06],
  ["StreetJog", 199, 3, 0.075],
  ["StreetRun", 230, 43, 0.1],
  ["StrafeL", 235, 15, 0.07],
  ["StrafeR", 238, 2, 0.07],
])
  bake(name, id, {
    contact,
    stride,
    arms: name.startsWith("Strafe") ? 200 : undefined,
  });
for (const [name, id, contact] of [
  ["Backstep", 166, 13],
  ["StepL", 168, 15],
  ["StepR", 169, 13],
])
  bake(name, id, { contact, arms: 272 });
bake("ReverseJog", 200, { contact: 28, reverse: true, stride: 0.17 });
bake("Idle", 195, { loop: true, fps: 15 });
bake("Breathe", 314, { loop: true, fps: 15 });
bake("Waiting", 281, { loop: true, fps: 15 });
bake("Start", 275, { duration: 0.42 });
bake("Stop", 240, { duration: 0.67 });
bake("TurnL", 260, { duration: 0.49 });
bake("TurnR", 261, { duration: 0.49 });
bake("Jump", [203, 201], { air: true, duration: 0.65 });
bake("Land", 202, { duration: 0.36 });
bake("SoftLand", 139, { duration: 0.43 });
for (const [name, id, time] of [
  ["Brace", 186, 0.63],
  ["Flinch", 184, 0.43],
  ["FlinchLeft", 183, 0.46],
  ["Recoil", 179, 0.48],
  ["Stagger", 181, 0.68],
  ["Down", 214, 1.1],
  ["Rise", 161, 1.72],
  ["FallForward", 215, 1.25],
  ["RecoverForward", 162, 2.18],
])
  bake(name, id, { duration: time, fall: [214, 215, 161, 162].includes(id) });
// All single-character gestures also come from the GLB set. Carry uses a
// walking base and the object solver places each wrist on the actual load.
bake("Carry", 263, { contact: 1 });
bake("Formal", 295, { contact: 1 });
bake("Fold", 312, { loop: true, fps: 20 });
bake("Talk", 190, { loop: true, fps: 24 });
bake("Nod", 124, { duration: 0.95 });
bake("Reach", 3, { duration: 1.2 });
bake("Sit", 61, { loop: true, seated: true });
bake("BankL", 235, { duration: 0.52, arms: 200 });
bake("BankR", 238, { duration: 0.52, arms: 200 });
for (const [name, id] of Object.entries({
  OpenL: 49,
  InL: 32,
  ShutL: 19,
  OutL: 36,
  CloseL: 21,
  OpenR: 50,
  InR: 33,
  ShutR: 20,
  OutR: 37,
  CloseR: 22,
  Driver: 61,
  Passenger: 62,
}))
  bake(name, id, { cabin: true });
for (const [name, id] of Object.entries({
  Latch: 49,
  PullDriver: 53,
  Displaced: 39,
  HandsUp: 175,
  Dodge: 127,
  Tuck: 75,
  Crouch: 280,
  Aim: 173,
  Steer: 61,
  Rider: 62,
  Converse: 190,
  Call: 221,
  PhoneIn: 219,
  PhoneOut: 220,
  Observe: 224,
  Startled: 74,
  Greet: 123,
  Wave: 196,
  Guard: 148,
  Cross: 142,
  Hook: 143,
  Heavy: 144,
  Push: 326,
  Block: 145,
  Hang: 67,
  Pull: 71,
  Climb: 72,
  Vault: 68,
  SteerLeft: 103,
  SteerRight: 111,
}))
  bake(name, id, {
    layer: true,
    loop: ["Call", "Rider", "Converse", "Observe", "Hang", "Guard"].includes(
      name,
    ),
  });
// Full-body takes for short actions that temporarily own the feet too.
for (const [name, id] of Object.entries({
  LowReady: 280,
  LowBack: 164,
  LowAdvance: 165,
  Sneak: 222,
  GunBack: 166,
  GunForward: 167,
  GunLeft: 168,
  GunRight: 169,
  ArmedIdle: 189,
  ArmedWalk: 262,
  ArmedRun: 229,
  PistolRun: 228,
  ArmedDash: 328,
  BoxIdle: 148,
  BoxBack: 151,
  BoxForward: 152,
  BoxLeft: 153,
  BoxRight: 154,
  AirDrop: 136,
  AirDrift: 138,
}))
  bake(name, id, {
    loop: true,
    fps: [280, 189, 148].includes(id) ? 20 : 40,
    air: name.startsWith("Air"),
  });
for (const [name, id] of Object.entries({
  Straight: 142,
  HookStrike: 143,
  Finisher: 144,
  Check: 145,
  Shove: 326,
  StrikeLow: 172,
  StrikeStock: 171,
  RollLeft: 75,
  RollRight: 76,
  TakeEdge: 68,
  Ascend: 71,
  ClearEdge: [72, 73],
  ImpactLand: 135,
  KnockLeft: 209,
  KnockRight: 210,
  ShotFall: 212,
}))
  bake(name, id, {
    fall: [209, 210, 212, 75, 76].includes(id),
    air: [68, 71].includes(id) || Array.isArray(id),
  });
const unpacked = Buffer.concat([
  Buffer.from(
    JSON.stringify([
      2,
      records,
      createHash("sha256").update(manifestBytes).digest("hex"),
    ]) + "\n",
  ),
  ...parts,
]);
if (
  records.length !== pin.roles ||
  createHash("sha256").update(unpacked).digest("hex") !== pin.tableSha256
)
  throw new Error(
    "Unexpected GLB bake. Check the source revision and retargeter before replacing the installed table.",
  );
const table = deflateSync(unpacked, { level: 9 });
const dest = "src/gameplay/kalagun/cast/kala-glb-v2.local.bin";
writeFileSync(dest, table, {
  flag: process.argv.includes("--replace") ? "w" : "wx",
});
console.table(inventory);
console.log(
  dest,
  table.length,
  createHash("sha256").update(table).digest("hex"),
);
