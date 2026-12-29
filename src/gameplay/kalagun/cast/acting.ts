import * as T from "three";

// Shape the upper body after retargeting. Preserve the planted feet, gait
// clock and bone lengths. Restore before the next animation mixer sample.
export function acting(root: T.Group, seed: number, reggie: boolean) {
  const bones = [
    "chest",
    "head",
    "shoulderL",
    "shoulderR",
    "elbowL",
    "elbowR",
  ].map((n) => root.getObjectByName(n)!);
  const saved = bones.map(() => new T.Quaternion());
  let applied = false,
    time = seed * 5.73,
    energy = 0,
    brake = 0,
    last = 0;
  const [chest, head, left, right, l, r] = bones as [
    T.Object3D,
    T.Object3D,
    T.Object3D,
    T.Object3D,
    T.Object3D,
    T.Object3D,
  ];
  const s = T.MathUtils.smoothstep;
  return {
    restore() {
      if (applied) bones.forEach((b, i) => b.quaternion.copy(saved[i]!));
      applied = false;
    },
    update(
      dt: number,
      speed: number,
      phase: number,
      free: boolean,
      lead: number,
    ) {
      time += dt;
      if (last > 1.9 && speed < last - dt * 4)
        brake = Math.max(brake, Math.min(1, last / 5));
      last = speed;
      brake *= Math.exp(-dt * 7);
      energy = T.MathUtils.damp(energy, free ? 1 : 0, 15, dt);
      if (!free || !bones.every(Boolean)) return;
      bones.forEach((b, i) => saved[i]!.copy(b.quaternion));
      applied = true;
      const walk = s(speed, 0.03, 1),
        jog = s(speed, 1.35, 2.7),
        sprint = s(speed, 3.4, 5.25);
      const beat = phase * Math.PI * 2,
        drive = Math.sin(beat);
      const style =
        energy * (reggie ? 1.12 : 1) * (1 + 0.08 * Math.sin(seed * 23));
      const twist =
        style * walk * drive * (0.042 + 0.061 * jog + 0.045 * sprint);
      const rest = style * (1 - walk),
        breath = Math.sin(time * 2.04) * rest;
      const glance =
        Math.pow(Math.max(0, Math.cos(time * 0.76)), 6) *
        Math.sin(time * 1.65) *
        rest;
      const lean = style * (0.072 * jog + 0.115 * sprint - 0.135 * brake);
      chest.rotateX(-lean + 0.018 * breath - 0.018 * walk * Math.cos(beat * 2));
      chest.rotateY(twist + 0.055 * glance);
      chest.rotateZ(0.03 * rest * Math.sin(time * 0.88) + 0.035 * drive * walk);
      head.rotateX(lean * 0.72 - 0.012 * breath);
      head.rotateY(
        0.19 * glance - twist * 0.5 + T.MathUtils.clamp(lead, -0.6, 0.6) * 0.16,
      );
      left.rotateX(-twist);
      right.rotateX(twist);
      left.rotateZ(-0.052 * style);
      right.rotateZ(0.052 * style);
      l.rotateX(0.12 * jog + 0.08 * sprint);
      r.rotateX(0.12 * jog + 0.08 * sprint);
    },
  };
}
