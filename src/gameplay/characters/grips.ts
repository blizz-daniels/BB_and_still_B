import { Quaternion, Vector3, type Bone } from "three";
import { handSides, type HumanoidRig } from "./humanoid-rig";

export type Grip = "parcel" | "wheel" | "cart";

// Coordinates in the model's local frame, before its height adjustment.
// The wrist ends just short of the prop. Fingers extend along the second vector.
const targets = {
  parcel: [
    [0.209, 1.109, -0.254],
    [0, -0.13, -1],
  ],
  wheel: [
    [0.163, 1.19, -0.319],
    [0, 0.55, -1],
  ],
  cart: [
    [0.245, 1.147, 0.213],
    [0, -1, 0.22],
  ],
} as const;

export function createGripSolver(rig: Pick<HumanoidRig, "root" | "joint">) {
  // Walk the actual parent chain. Creator shoulders have an extra clavicle and spine joint.
  function ancestors(shoulder: Bone) {
    const chain: Bone[] = [];
    for (let b = shoulder.parent; b && b !== rig.root.parent; b = b.parent) chain.unshift(b as Bone);
    return chain;
  }
  const arms = handSides.map((side) => {
    const shoulder = rig.joint(`shoulder${side}`),
      elbow = rig.joint(`elbow${side}`),
      hand = rig.joint(`hand${side}`);
    return {
      sign: side === "L" ? -1 : 1,
      chain: ancestors(shoulder),
      shoulder,
      elbow,
      hand,
      upper: elbow.position.clone().normalize(),
      lower: hand.position.clone().normalize(),
      a: elbow.position.length(),
      b: hand.position.length(),
    };
  });
  // Save the mixed rotations. Three skips writing bindings on identical or paused frames.
  const originals = arms.flatMap(({ shoulder, elbow, hand }) =>
    [shoulder, elbow, hand].map((bone) => ({ bone, q: new Quaternion() })),
  );
  let applied = false;
  const axis = new Vector3(),
    pole = new Vector3(),
    origin = new Vector3(),
    joint = new Vector3(),
    down = new Vector3(0, -1, 0);
  const chestQ = new Quaternion(),
    upperQ = new Quaternion(),
    lowerQ = new Quaternion(),
    wristQ = new Quaternion();
  function release() {
    if (applied) for (const { bone, q } of originals) bone.quaternion.copy(q);
    applied = false;
  }
  function apply(grip: Grip) {
    for (const { bone, q } of originals) q.copy(bone.quaternion);
    applied = true;
    const [[x, y, z], aim] = targets[grip];

    wristQ.setFromUnitVectors(down, axis.fromArray(aim).normalize());
    for (const { chain, sign, shoulder, elbow, hand, upper, lower, a, b } of arms) {
      origin.set(0, 0, 0);
      if (rig.root.parent?.name === "sway") origin.copy(rig.root.parent.position);
      chestQ.identity();
      for (const bone of chain) {
        origin.add(joint.copy(bone.position).applyQuaternion(chestQ));
        chestQ.multiply(bone.quaternion);
      }
      joint.copy(shoulder.position).applyQuaternion(chestQ).add(origin);
      axis.set(sign * x, y, z).sub(joint);
      const d = Math.max(Math.abs(a - b) + 0.001, Math.min(a + b - 0.001, axis.length()));
      axis.normalize();
      // Project the elbow pole into the plane perpendicular to the line of reach.
      pole.set(sign * 0.45, -1, grip === "cart" ? -0.22 : 0.32);
      pole.addScaledVector(axis, -pole.dot(axis)).normalize();
      const along = (a * a - b * b + d * d) / (2 * d);
      joint
        .copy(axis)
        .multiplyScalar(along)
        .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
      upperQ.setFromUnitVectors(upper, pole.copy(joint).normalize());
      lowerQ.setFromUnitVectors(lower, axis.multiplyScalar(d).sub(joint).normalize());
      shoulder.quaternion.copy(chestQ).invert().multiply(upperQ);
      elbow.quaternion.copy(upperQ).invert().multiply(lowerQ);
      hand.quaternion.copy(lowerQ).invert().multiply(wristQ);
    }
  }
  return { apply, release };
}
