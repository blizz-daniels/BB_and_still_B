import * as T from "three";
import { solve } from "../../characters/two-link";
const smooth = T.MathUtils.smoothstep;
export function shotPose(root: T.Group, u: number, shooter: boolean) {
  const gather = smooth(u, 0.21, 0.33),
    release = smooth(u, 0.3, 0.39),
    relax = 1 - smooth(u, 0.48, 0.64);
  const jump = shooter ? 0.22 * Math.max(0, 1 - ((u - 0.392) / 0.091) ** 2) : 0;
  const crouch = shooter
    ? 0.15 * smooth(u, 0.17, 0.255) * (1 - smooth(u, 0.255, 0.315))
    : 0.055;
  const push = (1 - Math.cos(4 * Math.PI * Math.min(1, u / 0.22))) * 0.5;
  root.position.y += jump - crouch;
  const point = (x: number, y: number, z: number) =>
    root.localToWorld(new T.Vector3(x, y, z));
  for (const side of ["R", "L"]) {
    const sign = side === "R" ? 1 : -1;
    const bone = (part: string) => root.getObjectByName(part + side)!;
    const target = shooter
      ? point(
          sign * (0.33 - 0.21 * gather),
          1.16 - 0.42 * push + 0.51 * gather + 0.32 * release,
          -0.43 - 0.08 * release,
        )
      : point(0.38 * sign, 1.15 + 0.23 * smooth(u, 0.62, 0.81), -0.45);
    solve(
      bone("shoulder"),
      bone("elbow"),
      bone("hand"),
      target,
      point(0.5 * sign, 0.87, -0.1),
      shooter ? (side === "R" ? 1 : gather) * relax : 0.82,
    );
    if (crouch > 0) {
      const foot = bone("foot").getWorldPosition(new T.Vector3());
      foot.y += crouch;
      solve(
        bone("hip"),
        bone("knee"),
        bone("foot"),
        foot,
        point(0.15 * sign, 0.55, -0.62),
        1,
      );
    }
  }
}
export function possession(
  u: number,
  a: T.Vector3,
  b: T.Vector3,
  rim: T.Vector3,
  ground: number,
) {
  const ball = new T.Vector3();
  function arc(from: T.Vector3, to: T.Vector3, v: number, seconds: number) {
    ball.lerpVectors(from, to, v);
    ball.y += 4.905 * seconds ** 2 * v * (1 - v);
    return ball;
  }
  if (u < 0.22) {
    const v = (u % 0.11) / 0.11;
    ball.copy(a);
    ball.y = ground + 0.125 + (a.y - ground - 0.125) * (2 * v - 1) ** 2;
    return ball;
  }
  if (u < 0.39) return a.clone();
  if (u < 0.66) return arc(a, rim, (u - 0.39) / 0.27, 1);
  const floor = rim.clone().lerp(b, 0.42);
  floor.y = ground + 0.125;
  if (u < 0.83) return arc(rim, floor, (u - 0.66) / 0.17, 0.63);
  return arc(floor, b, (u - 0.83) / 0.17, 0.63);
}

export function prepareFood(root: T.Group, t: number) {
  const point = (x: number, y: number, z: number) =>
    root.localToWorld(new T.Vector3(x, y, z));
  for (const side of ["R", "L"]) {
    const sign = side === "R" ? 1 : -1;
    const bone = (part: string) => root.getObjectByName(part + side)!;
    solve(
      bone("shoulder"),
      bone("elbow"),
      bone("hand"),
      point(
        0.13 * sign,
        1.07 + (sign > 0 ? 0.065 * (1 + Math.sin(t * 8)) : 0),
        -0.46,
      ),
      point(0.48 * sign, 1, -0.18),
      0.94,
    );
  }
}

// A spectator stays upright and follows the shooter with relaxed arms.
export function watchPlay(root: T.Group, t: number) {
  const rotation = root.getWorldQuaternion(new T.Quaternion());
  for (const side of ["L", "R"]) {
    const sign = side === "R" ? 1 : -1;
    const bone = (name: string) => root.getObjectByName(name + side)!;
    const target = bone("hip")
      .getWorldPosition(new T.Vector3())
      .add(
        new T.Vector3(
          sign * 0.16,
          -0.085 + 0.014 * Math.sin(t + sign),
          -0.04,
        ).applyQuaternion(rotation),
      );
    solve(
      bone("shoulder"),
      bone("elbow"),
      bone("hand"),
      target,
      new T.Vector3(sign * 0.65, -0.22, 0.56).applyQuaternion(rotation),
      1,
    );
  }
}
