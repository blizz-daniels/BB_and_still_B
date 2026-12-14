import { Bone, Skeleton, Vector3 } from "three";

type Offset = readonly [number, number, number];
export type JointDefinition = readonly [name: Joint, parent: Joint | null, offset: Offset];

export const humanoidJoints = [
  ["pelvis", null, [0, 0.91, 0]],
  ["spine", "pelvis", [0, 0.15, 0]],
  ["chest", "spine", [0, 0.18, 0]],
  ["neck", "chest", [0, 0.224, 0]],
  ["head", "neck", [0, 0.10, 0]],
  ["shoulderL", "chest", [-0.205, 0.115, 0]],
  ["elbowL", "shoulderL", [-0.030, -0.248, 0]],
  ["handL", "elbowL", [-0.016, -0.223, -0.012]],
  ["shoulderR", "chest", [0.205, 0.115, 0]],
  ["elbowR", "shoulderR", [0.030, -0.248, 0]],
  ["handR", "elbowR", [0.016, -0.223, -0.012]],
  ["hipL", "pelvis", [-0.101, -0.022, 0]],
  ["kneeL", "hipL", [0, -0.385, -0.012]],
  ["footL", "kneeL", [0, -0.371, 0.012]],
  ["hipR", "pelvis", [0.101, -0.022, 0]],
  ["kneeR", "hipR", [0, -0.385, -0.012]],
  ["footR", "kneeR", [0, -0.371, 0.012]],
] as const satisfies readonly (readonly [string, string | null, Offset])[];

export const handSides = ["L", "R"] as const;
export type HandSide = typeof handSides[number];
export type FingerName = "thumb" | "index" | "middle" | "ring" | "pinky";
export type FingerJoint = `${FingerName}${1 | 2 | 3}${HandSide}`;
export type Joint = typeof humanoidJoints[number][0] | FingerJoint;

export function createHumanoidRig(shoulderWidth: number, extensions: readonly JointDefinition[] = []) {
  const bones = new Map<Joint, Bone>();
  const index = new Map<Joint, number>();

  for (const [name, parent, [x, y, z]] of [...humanoidJoints, ...extensions]) {
    const bone = new Bone();
    bone.name = name;
    bone.position.set(parent === "chest" && name !== "neck" ? x * shoulderWidth : x, y, z);
    if (parent) bones.get(parent)!.add(bone);
    index.set(name, bones.size);
    bones.set(name, bone);
  }
  const root = bones.get("pelvis")!;
  root.updateMatrixWorld(true);
  return {
    root,
    skeleton: new Skeleton([...bones.values()]),
    index,
    position(name: Joint): Vector3 { return bones.get(name)!.getWorldPosition(new Vector3()); },
    joint(name: Joint): Bone { return bones.get(name)!; },
  };
}

export type HumanoidRig = ReturnType<typeof createHumanoidRig>;
