import * as T from "three";

// The public, source-only build runs without the owner's motion library.
// These short authored poses use the same timings and collision events as the optional bake.
export function reactionPoses(library: Map<string, T.AnimationClip>) {
  type Pose = [lift: number, tilt: number, bend: number, reach: number, lean?: number, twist?: number];
  const neutral: Pose = [0, 0, 0, 0];
  const floor: Pose = [-0.735, 1.53, 0.05, -0.16];
  function make(name: string, duration: number, poses: Pose[]) {
    if (library.has(name)) return;
    const times = poses.map((_, i) => (i * duration) / (poses.length - 1));
    const keys = new Map<string, number[]>();
    const motion: number[] = [];
    for (const [lift, tilt, bend, reach, lean = 0, twist = 0] of poses) {
      const rotate = (joint: string, x: number, y: number, z: number) => {
        const q = new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
        const values = keys.get(joint) ?? [];
        values.push(...q.toArray());
        keys.set(joint, values);
      };
      motion.push(0, lift, 0);
      rotate("pelvis", tilt, 0, 0);
      rotate("spine", -bend * 0.45, twist, lean);
      rotate("head", bend * 0.25, -twist * 0.24, -lean * 0.45);
      for (const [side, s] of [
        ["L", -1],
        ["R", 1],
      ] as const) {
        rotate("hip" + side, bend, 0, s * 0.06);
        rotate("knee" + side, -2 * bend, 0, 0);
        rotate("foot" + side, bend, 0, 0);
        rotate("shoulder" + side, reach, 0, s * (-0.37 + Math.abs(lean)));
        rotate("elbow" + side, 0.21 + Math.abs(reach) * 0.22, 0, 0);
      }
    }
    library.set(
      name,
      new T.AnimationClip(name, duration, [
        new T.VectorKeyframeTrack("sway.position", times, motion),
        ...Array.from(keys, ([joint, data]) => new T.QuaternionKeyframeTrack(joint + ".quaternion", times, data)),
      ]),
    );
  }
  make("Down", 1.1, [neutral, [-0.11, 0.44, 0.17, 0.5], [-0.52, 1.21, 0.18, 0.36], floor, floor]);
  make("Rise", 1.72, [
    floor,
    [-0.63, 1, 0.55, 0.85],
    [-0.36, -0.06, 0.97, 1.1],
    [-0.09, -0.07, 0.47, 0.55],
    neutral,
  ]);
  make("Stop", 0.64, [neutral, [-0.09, 0.08, 0.45, 0.39], [-0.046, 0.02, 0.3, 0.28], neutral]);
  make("Land", 0.52, [neutral, [-0.15, -0.06, 0.61, 0.36], neutral]);
  make("Brace", 0.65, [neutral, [-0.075, 0.04, 0.42, 1.25], [-0.055, 0.08, 0.31, 1.12], neutral]);
  make("Flinch", 0.56, [neutral, [-0.04, 0.06, 0.29, 0.52, -0.12, -0.28], neutral]);
  for (const [side, s] of [
    ["L", 1],
    ["R", -1],
  ] as const) {
    make("Turn" + side, 0.46, [neutral, [-0.025, 0, 0.25, 0.08, 0.1 * s, 0.28 * s], neutral]);
    make("Bank" + side, 0.61, [neutral, [-0.06, -0.04, 0.39, 0.25, 0.26 * s, 0.17 * s], neutral]);
  }
}
