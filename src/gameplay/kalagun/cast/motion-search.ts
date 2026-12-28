import {
  Group,
  MathUtils,
  Quaternion,
  Vector3,
  type AnimationClip,
} from "three";
import type { Travel } from "./direction";

// All travel samples use forward time. The steering controller owns
// direction, while pose search matches speed, stride phase and joint pose.
const cycles: [string, number, number][] = [
  ["Stroll", 1.4, 0.173],
  ["Walk", 2.35, 0.148],
  ["Run", 4.35, 0.325],
  ["Dash", 5.3, 0.24],
];
const joints = [
  "hipL",
  "kneeL",
  "hipR",
  "kneeR",
  "shoulderL",
  "shoulderR",
  "elbowL",
  "elbowR",
];
const bins = 24;
const wrap = MathUtils.euclideanModulo;

export function indexMotion(library: Map<string, AnimationClip>) {
  return cycles.map(([id, pace, origin]) => {
    const clip = library.get(id)!.clone();
    const name = "Travel" + id;
    clip.name = name;
    library.set(name, clip);
    const track = (joint: string) =>
      clip.tracks.find((t) => t.name === joint + ".quaternion")!;
    const count = id === "Walk" ? 3 : 1;
    const sample = joints.map((j) => track(j).InterpolantFactoryMethodLinear());
    const frames = Array.from({ length: bins * count }, (_, i) => {
      const time = (wrap(i / bins + origin, count) * clip.duration) / count;
      return sample.map((s) =>
        new Quaternion().fromArray(s.evaluate(time)).normalize(),
      );
    });
    return { id, name, pace, origin, count, frames };
  });
}
type Entry = ReturnType<typeof indexMotion>[number];
export function motionSearch(root: Group, bank: Entry[]) {
  const bones = joints.map((j) => root.getObjectByName(j)!);
  let current: Entry | undefined,
    bias = 0,
    next = 0,
    shift = 0;
  function reset() {
    current = undefined;
    next = bias = shift = 0;
    root.userData.match = "";
  }
  return {
    reset,
    select(dt: number, velocity: Travel, phase: number) {
      const speed = Math.hypot(velocity.x, velocity.z);
      const goal = velocity.control!;
      const mag = MathUtils.lerp(speed, Math.hypot(goal.x, goal.z), 0.28);
      next -= dt;
      if (!current || next <= 0) {
        next = 0.075;
        let cost = Infinity,
          winner = bank[0]!,
          offset = 0;
        for (const entry of bank) {
          const pace = entry.pace;
          const trajectory =
            0.5 * (pace - mag) ** 2 +
            0.16 * (pace - speed) ** 2 +
            (entry === current ? 0 : 0.16);
          if (trajectory > cost) continue;
          // Search neighbouring frames and all three jog cycles. Never swap
          // support legs to achieve a better shoulder or knee match.
          for (let cycle = 0; cycle < entry.count; cycle++) {
            for (let step = -1; step <= 1; step++) {
              const index = wrap(
                Math.round(phase * bins) + step + cycle * bins,
                entry.frames.length,
              );
              const pose = entry.frames[index]!;
              let score = trajectory + 0.045 * step * step + (cycle ? 0.12 : 0);
              for (let j = 0; j < bones.length; j++) {
                const dot = bones[j]!.quaternion.dot(pose[j]!);
                score += (1 - dot * dot) * (j < 4 ? 0.3 : 0.18);
              }
              if (score < cost) {
                cost = score;
                winner = entry;
                offset = cycle + step / bins;
              }
            }
          }
        }
        if (winner !== current) shift = bias = offset;
        else bias = Math.floor(shift + 0.5) + offset - Math.round(offset);
        current = winner;
      }
      shift = MathUtils.damp(shift, bias, 14, dt);
      root.userData.match = current.id;
      return {
        name: current.name,
        time:
          wrap(phase + current.origin + shift, current.count) / current.count,
      };
    },
  };
}

// Retain outgoing joint angles and angular velocity on an interrupted
// transition. The residual decays critically, before foot and hand IK.
// Never write bone offsets, scales or the physics transform.
export function inertialPose(root: Group) {
  const bones = [
    "pelvis",
    "lowerSpine",
    "spine",
    "chest",
    "neck",
    "head",
    ...joints,
    "clavicleL",
    "clavicleR",
    "footL",
    "footR",
  ].map((name) => ({
    joint: root.getObjectByName(name)!,
    base: new Quaternion(),
    last: new Quaternion(),
    speed: new Vector3(),
    offset: new Vector3(),
    velocity: new Vector3(),
  }));
  const q = new Quaternion(),
    v = new Vector3(),
    axis = new Vector3();
  const log = (out: Vector3, a: Quaternion, b: Quaternion) => {
    q.copy(a).invert().multiply(b).normalize();
    out.set(q.x, q.y, q.z);
    const n = out.length();
    return out.multiplyScalar(
      n < 1e-7 ? 0 : ((q.w < 0 ? -2 : 2) * Math.atan2(n, Math.abs(q.w))) / n,
    );
  };
  let key = "",
    age = 1,
    applied = false;
  function restore() {
    if (applied) for (const b of bones) b.joint.quaternion.copy(b.base);
    applied = false;
  }
  return {
    restore,
    reset() {
      restore();
      key = "";
      age = 1;
    },
    apply(dt: number, take: string) {
      if (dt <= 0) return;
      const changed = !!key && key !== take;
      if (changed) age = 0;
      age += dt;
      const w = 34,
        decay = Math.exp(-w * age);
      for (const b of bones) {
        const pose = b.joint.quaternion;
        b.base.copy(pose);
        if (changed) {
          log(b.offset, pose, b.last).clampLength(0, 0.65);
          b.velocity
            .copy(b.speed)
            .clampLength(0, 5)
            .addScaledVector(b.offset, w);
        }
        if (age < 0.23) {
          v.copy(b.offset)
            .addScaledVector(b.velocity, age)
            .multiplyScalar(decay);
          if (v.lengthSq() > 1e-10)
            pose
              .multiply(
                q.setFromAxisAngle(axis.copy(v).normalize(), v.length()),
              )
              .normalize();
        }
        if (key) log(b.speed, b.last, pose).multiplyScalar(1 / dt);
        else b.speed.setScalar(0);
        b.last.copy(pose);
      }
      key = take;
      applied = true;
    },
  };
}
