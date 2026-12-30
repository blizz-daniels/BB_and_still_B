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

export function indexMotion(
  library: Pick<Map<string, AnimationClip>, "get" | "set">,
  walk: string, jog: string, run: string,
) {
  // The GLB compiler already aligns every loop to left touchdown.
  const cycles: [string, number][] = [
    [walk, 1.4], [jog, 2.35], [run, 4.35], ["Dash", 5.3],
  ];
  return cycles.map(([id, pace]) => {
    const name = "Travel" + id;
    const clip = library.get(name) ?? library.get(id)!.clone();
    clip.name = name;
    library.set(name, clip);
    const track = (joint: string) =>
      clip.tracks.find((t) => t.name === joint + ".quaternion")!;
    const sample = joints.map((j) => track(j).InterpolantFactoryMethodLinear());
    const frames = Array.from({ length: bins }, (_, i) => {
      const time = i * clip.duration / bins;
      return sample.map((s) =>
        new Quaternion().fromArray(s.evaluate(time)).normalize(),
      );
    });
    return { id, name, pace, frames };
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
          // Search neighbouring frames on the selected GLB loop. Never swap
          // support legs to achieve a better shoulder or knee match.
          for (let step = -1; step <= 1; step++) {
            const index = wrap(
              Math.round(phase * bins) + step,
              entry.frames.length,
            );
            const pose = entry.frames[index]!;
            let score = trajectory + 0.045 * step * step;
            for (let j = 0; j < bones.length; j++) {
              const dot = bones[j]!.quaternion.dot(pose[j]!);
              score += (1 - dot * dot) * (j < 4 ? 0.3 : 0.18);
            }
            if (score < cost) {
              cost = score;
              winner = entry;
              offset = step / bins;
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
        time: wrap(phase + shift, 1),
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
