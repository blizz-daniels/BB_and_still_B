// Order in the motion-only bake. The skinned target uses the corresponding
// entries of boneNames, not the exporting program's bone names.
export const sourceJoints = [
  "Hips",
  "Spine",
  "Spine1",
  "Spine2",
  "Neck",
  "Head",
  ...["Right", "Left"].flatMap((side) =>
    [
      "UpLeg",
      "Leg",
      "Foot",
      "ToeBase",
      "Shoulder",
      "Arm",
      "ForeArm",
      "Hand",
    ].map((part) => side + part),
  ),
];
export const requiredTakes = [
  "Idle",
  "Breathe",
  "Stroll",
  "Walk",
  "Run",
  "TurnL",
  "TurnR",
  "BankL",
  "BankR",
  "Stop",
  "Brace",
  "Jump",
  "Land",
  "Flinch",
  "Down",
  "Rise",
];
export type MotionPack = {
  version: number;
  bones: string[];
  clips: Record<string, { frames: number; length: number; keys: string }>;
};
export function validatePack(input: unknown): asserts input is MotionPack {
  validate(input, requiredTakes);
}
export const actions = [
  "Enter",
  "Exit",
  "Steer",
  "Rider",
  "Converse",
  "Call",
  "Wave",
  "Startled",
  "Observe",
  "Greet",
  "Backstep",
] as const;
export type ActionName = (typeof actions)[number];
export function validateActions(input: unknown): asserts input is MotionPack {
  validate(input, actions);
}
function validate(input: unknown, names: readonly string[]) {
  const p = input as MotionPack;
  if (
    p?.version !== 1 ||
    !Array.isArray(p.bones) ||
    p.bones.length !== sourceJoints.length ||
    sourceJoints.some((name, i) => name !== p.bones[i])
  )
    throw Error("The performance pack needs the Creator v1 joint order");
  for (const name of names) {
    if (!Object.hasOwn(p.clips ?? {}, name))
      throw Error("Missing performance take " + name);
  }
  for (const [name, clip] of Object.entries(p.clips)) {
    if (
      !clip ||
      !Number.isSafeInteger(clip.frames) ||
      clip.frames < 1 ||
      clip.frames > 18000 ||
      !Number.isFinite(clip.length) ||
      clip.length <= 0 ||
      typeof clip.keys !== "string"
    )
      throw Error("Invalid timing or data for " + name);
    const bytes = atob(clip.keys);
    const stride = 3 + sourceJoints.length * 4;
    if (bytes.length !== 2 * (clip.frames + 1) * stride)
      throw Error("Incorrect frame size for " + name);
    for (let i = 0; i <= clip.frames; i++) {
      for (let j = 0; j < sourceJoints.length; j++) {
        let sq = 0;
        for (let k = 0; k < 4; k++) {
          const offset = (i * stride + 3 + j * 4 + k) * 2;
          const value =
            ((bytes.charCodeAt(offset) | (bytes.charCodeAt(offset + 1) << 8)) <<
              16) >>
            16;
          sq += (value / 20000) ** 2;
        }
        if (Math.abs(sq - 1) > 0.002)
          throw Error(
            "Invalid rotation in " +
              name +
              " frame " +
              i +
              " joint " +
              sourceJoints[j],
          );
      }
    }
  }
}

export function validateCabin(input: unknown): asserts input is MotionPack {
  validate(input, ["Enter", "Exit"]);
  for (const [key, frames] of [
    ["Enter", 164],
    ["Exit", 174],
  ] as const) {
    const clip = (input as MotionPack).clips[key]!;
    if (clip.frames !== frames || Math.abs(clip.length - frames / 30) > 0.0001)
      throw Error("Cabin timing mismatch for " + key);
    // Distinguish the full seat-relative tracks from the earlier,
    // rotation-only action pack even if their labels match.
    const bytes = Uint8Array.from(atob(clip.keys), (ch) => ch.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const seated =
      (key === "Enter" ? frames : 0) * (6 + sourceJoints.length * 8);
    const standing =
      (key === "Exit" ? frames : 0) * (6 + sourceJoints.length * 8);
    const at = (i: number) => view.getInt16(i, true);
    if (
      Math.abs(at(seated)) > 25 ||
      Math.abs(at(seated + 2) - 877) > 25 ||
      Math.abs(at(seated + 4)) > 25 ||
      Math.abs(at(standing) - 1950) > 100
    )
      throw Error("Cabin origin mismatch for " + key);
  }
}
