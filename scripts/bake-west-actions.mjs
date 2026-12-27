// Local-only motion-only Mixamo FBX -> Creator bind space. Node 24.
import fs from "node:fs";
import path from "node:path";
import * as T from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import Kala from "../src/gameplay/kalagun/cast/creator.js";
import {
  sourceJoints,
  validateActions,
  validateCabin,
} from "../src/gameplay/kalagun/cast/motion-pack.ts";

const joints = Kala.build(Kala.leads.Charles).joints.slice(0, 22);
const V = T.Vector3,
  Q = T.Quaternion;
const point = (i) => new V(...joints[i].pos);
const basis = new Q().setFromAxisAngle(new V(0, 1, 0), Math.PI);
const clips = {};
const seen = new Set();
const cabin = process.argv.includes("--cabin");
const sources = cabin
  ? [
      ["Enter", "Entering Car", 0, 164 / 30],
      ["Exit", "Exiting Car", 0, 174 / 30],
    ]
  : [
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
    ];
for (const [name, file, from, to] of sources) {
  const bytes = fs.readFileSync(path.join(process.argv[2], file + ".fbx"));
  const scene = new FBXLoader().parse(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    "",
  );
  const clip = scene.animations[0];
  if (
    !clip ||
    clip.duration < to - 0.02 ||
    (!cabin && scene.getObjectByProperty("isMesh", true)) ||
    (cabin && Math.abs(clip.duration - to) > 0.001)
  )
    throw Error("Check skeleton or duration for " + file);
  const key = JSON.stringify(clip.tracks[0].values);
  if (seen.has(key)) throw Error("Duplicate motion " + file);
  seen.add(key);
  const nodes = sourceJoints.map((n) => scene.getObjectByName("mixamorig" + n));
  if (nodes.some((b, i) => !b || joints[i].name !== sourceJoints[i]))
    throw Error("Expected 22 Creator joints");
  const offsets = [];
  const correction = nodes.map((b, i) => {
    const next = joints.findIndex((j) => j.parent === i);
    const offset =
      next < 0
        ? offsets[joints[i].parent]
        : new Q().setFromUnitVectors(
            point(next).sub(point(i)).normalize(),
            nodes[next]
              .getWorldPosition(new V())
              .sub(b.getWorldPosition(new V()))
              .normalize(),
          );
    offsets.push(offset);
    return b.getWorldQuaternion(new Q()).invert().multiply(offset);
  });
  const mixer = new T.AnimationMixer(scene);
  const a = mixer.clipAction(clip).setLoop(T.LoopOnce, 1);
  a.clampWhenFinished = true;
  a.play();
  const length = to - from,
    frames = cabin
      ? Math.round(length * 30)
      : Math.ceil(length * (name === "Enter" || name === "Exit" ? 24 : 15));
  const data = Buffer.alloc((frames + 1) * 182);
  let ptr = 0;
  const emit = (value) => {
    data.writeInt16LE(Math.round(value * 20000), ptr);
    ptr += 2;
  };
  for (let k = 0; k <= frames; k++) {
    mixer.setTime(from + (k / frames) * length);
    // The cabin controller needs a seat-relative hip trajectory. Its three
    // translation words store millimetres, leaving room for the full walk.
    if (cabin) {
      const hip = nodes[0].getWorldPosition(new V());
      const travel =
        name === "Enter"
          ? new V(193.6 - hip.z, hip.y, -13 - hip.x)
          : new V(hip.x, hip.y, 2 - hip.z);
      travel.toArray().forEach((value) => emit(value / 2000));
    } else [0, 0, 0].forEach(emit);
    const world = nodes.map((b, i) =>
      b
        .getWorldQuaternion(new Q())
        .multiply(correction[i])
        .premultiply(basis)
        .multiply(basis.clone().invert()),
    );
    if (cabin && name === "Enter") {
      const facing = new Q().setFromAxisAngle(new V(0, 1, 0), -Math.PI / 2);
      world.forEach((q) => q.premultiply(facing));
    }
    world.forEach((q, i) => {
      const parent = joints[i].parent;
      if (parent >= 0)
        q = q.clone().premultiply(world[parent].clone().invert());
      q.normalize().toArray().forEach(emit);
    });
  }
  clips[name] = { length, frames, keys: data.toString("base64") };
  console.log(name, clip.duration.toFixed(2), frames);
}
const pack = { version: 1, bones: sourceJoints, clips };
if (cabin) validateCabin(pack);
else validateActions(pack);
const dest =
  "src/gameplay/kalagun/cast/" + (cabin ? "cabin" : "actions") + ".local.json";
const output = JSON.stringify(pack);
if (!fs.existsSync(dest))
  fs.writeFileSync(dest, output, { flag: "wx", mode: 0o600 });
else if (fs.readFileSync(dest, "utf8") !== output)
  throw Error("Move existing " + dest + " aside first");
