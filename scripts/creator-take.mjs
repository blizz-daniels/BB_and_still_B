// Local-only motion-only Mixamo FBX -> Creator bind space. Node 24.
import fs from "node:fs";
import * as T from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import Kala from "../src/gameplay/kalagun/cast/creator.js";
import {
  sourceJoints,
} from "../src/gameplay/kalagun/cast/motion-pack.ts";

const joints = Kala.build(Kala.leads.Charles).joints.slice(0, 22);
const V = T.Vector3,
  Q = T.Quaternion;
const point = (i) => new V(...joints[i].pos);
const basis = new Q().setFromAxisAngle(new V(0, 1, 0), Math.PI);
export function creatorTake(name, file, from, to, seen = new Set()) {
  const bytes = fs.readFileSync(file);
  const scene = new FBXLoader().parse(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length),
    "",
  );
  const clip = scene.animations[0];
  to ??= clip?.duration;
  if (
    !clip ||
    clip.duration < to - 0.02 ||
    scene.getObjectByProperty("isMesh", true)
  )
    throw Error("Check motion-only file " + file);
  const key = JSON.stringify(clip.tracks[0].values);
  if (seen.has(key)) throw Error("Duplicate motion " + file);
  seen.add(key);
  const nodes = sourceJoints.map((n) => scene.getObjectByName("mixamorig" + n));
  if (nodes.some((b, i) => !b || joints[i].name !== sourceJoints[i]))
    throw Error("Expected 22 Creator joints");
  const hipsHeight = nodes[0].position.y;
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
    frames = Math.ceil(
      length * (name === "Enter" || name === "Exit" ? 24 : 15),
    );
  const data = Buffer.alloc((frames + 1) * 182);
  let ptr = 0;
  const emit = (value) => {
    data.writeInt16LE(Math.round(value * 20000), ptr);
    ptr += 2;
  };
  for (let k = 0; k <= frames; k++) {
    mixer.setTime(from + (k / frames) * length);
    // Horizontal travel stays on the physics capsule. Only full-body
    // ground reactions need the original pelvis offset to reach the floor.
    const fallen = name === "FallForward" || name === "RecoverForward";
    const standing = name === "RecoverForward" ? 0.85 : 1;
    const y = nodes[0].position.y / hipsHeight / standing;
    const sway = fallen ? point(0).y * (Math.max(0.12, Math.min(1, y)) - 1) : 0;
    [0, sway, 0].forEach(emit);
    const world = nodes.map((b, i) =>
      b
        .getWorldQuaternion(new Q())
        .multiply(correction[i])
        .premultiply(basis)
        .multiply(basis.clone().invert()),
    );
    world.forEach((q, i) => {
      const parent = joints[i].parent;
      if (parent >= 0)
        q = q.clone().premultiply(world[parent].clone().invert());
      q.normalize().toArray().forEach(emit);
    });
  }
  return { length, frames, keys: data.toString("base64") };
}
