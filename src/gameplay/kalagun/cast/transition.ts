import { Group, Quaternion, Vector3 } from "three";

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
