import { FullPose } from "../../kalagun/cast/full-pose";
import * as T from "three";
import { solve } from "./contact";
const V = T.Vector3;
const bone = (g: T.Group, name: string) => g.getObjectByName(name)!;
export function reach(g: T.Group, side: string, target: T.Vector3, w: number) {
  solve(
    bone(g, "shoulder" + side),
    bone(g, "elbow" + side),
    bone(g, "hand" + side),
    target,
    new V(side === "R" ? 0.55 : -0.55, -1, 0.35).applyQuaternion(
      g.getWorldQuaternion(new T.Quaternion()),
    ),
    w,
  );
}
// Geometry is in metres. Front is the distance from the seat anchor to the
// unsupported edge. The shins must clear that edge before they can descend.
export const seats = {
  dining: [0.52, 0.285, 0.16, 0.015, 0.04],
  desk: [0.52, 0.285, 0.1, 0.02, 0.065],
  waiting: [0.52, 0.285, 0.025, 0.05, 0.08],
  cinema: [0.52, 0.285, -0.06, 0.045, 0.11],
  suite: [0.55, 0.3, 0.04, 0.025, 0.055],
  lounge: [0.585, 0.47, -0.09, 0.063, 0.105],
  grand: [0.595, 0.5, -0.075, 0.065, 0.12],
  compact: [0.51, 0.215, -0.055, 0.04, 0.09],
  deep: [0.53, 0.425, -0.105, 0.075, 0.08],
  bedside: [0.8, 0.245, 0.13, 0.048, 0.025],
  bench: [0.56, 0.26, 0.11, 0.065, 0.035],
  pavilion: [0.52, 0.35, 0.08, 0.065, 0.045],
} as const;
export type SeatKind = keyof typeof seats;
export function sitAt(
  g: T.Group,
  kind: SeatKind,
  base: T.Vector3,
  time: number,
  speaking = false,
  weight = 1,
  eating = false,
) {
  const [height, front, lean, spread, stagger] = seats[kind];
  const rot = g.getWorldQuaternion(new T.Quaternion());
  const sway = bone(g, "sway");
  sway.position.setScalar(0);
  for (const n of ["pelvis", "lowerSpine", "spine", "chest", "neck", "head"])
    bone(g, n).quaternion.identity();
  bone(g, "lowerSpine").rotation.x = -(eating ? 0.18 : lean);
  bone(g, "chest").rotation.x = 0.013 * Math.sin(time * 1.7);
  bone(g, "head").rotation.set(
    0.5 * lean + (speaking ? 0.045 * Math.sin(time * 3) : 0),
    0.07 * Math.sin(time * 0.7),
    0,
  );
  const midpoint = () =>
    g.worldToLocal(
      bone(g, "hipR")
        .getWorldPosition(new V())
        .lerp(bone(g, "hipL").getWorldPosition(new V()), 0.5),
    );
  const centre = midpoint();
  const clearance = height > 0.56 ? 0.135 : 0.103;
  const thigh = Math.min(
    ...["L", "R"].map((s) => bone(g, "knee" + s).position.length()),
  );
  const shift = Math.max(0.018, front + 0.115 - thigh * 0.94);
  // Centre the actual skeleton rather than the model origin on the cushion.
  const offset = new V(0, height + clearance, -shift)
    .sub(centre)
    .applyQuaternion(g.quaternion);
  const target = base.clone().add(offset);
  g.position.lerp(target, weight);
  for (const side of ["L", "R"]) {
    const sign = side === "L" ? -1 : 1;
    const hip = bone(g, "hip" + side),
      knee = bone(g, "knee" + side),
      foot = bone(g, "foot" + side);
    for (const b of [
      hip,
      knee,
      foot,
      bone(g, "toe" + side),
      bone(g, "clavicle" + side),
    ])
      b.quaternion.identity();
    const h = hip.getWorldPosition(new V()),
      length = h.distanceTo(knee.getWorldPosition(new V()));
    const shin = foot
      .getWorldPosition(new V())
      .distanceTo(knee.getWorldPosition(new V()));
    // Keep the thigh supported even on high furniture. Let the feet hang when
    // the floor is beyond shin reach rather than pulling the knee into the seat.
    const drop = Math.min(
      shin - 0.005,
      height + clearance - g.userData.fit.ankle,
    );
    const extension = Math.sqrt(Math.max(0, shin * shin - drop * drop)) * 0.54;
    const ankle = new V(
      sign * spread,
      -drop,
      -length - extension - (sign > 0 ? stagger : 0),
    )
      .applyQuaternion(rot)
      .add(h);
    solve(
      hip,
      knee,
      foot,
      ankle,
      new V(sign * 0.08, 1, -1).applyQuaternion(rot),
      1,
    );
    foot.quaternion.copy(
      knee.getWorldQuaternion(new T.Quaternion()).invert().multiply(rot),
    );
  }
  restHands(g);
  if (eating)
    reach(
      g,
      "R",
      g.localToWorld(
        centre
          .clone()
          .add(new V(0.08, 0.29 + 0.13 * Math.sin(time * 2), -0.32)),
      ),
      0.88,
    );
}

// Use the seated thighs as anchors so cushion height and body scale
// cannot pull an idle guest's hands up towards the chest.
export function restHands(g: T.Group) {
  for (const side of ["L", "R"]) {
    const sign = side === "L" ? -1 : 1;
    const hip = g.worldToLocal(bone(g, "hip" + side).getWorldPosition(new V()));
    const knee = g.worldToLocal(
      bone(g, "knee" + side).getWorldPosition(new V()),
    );
    const lap = hip.lerp(knee, 0.61).add(new V(sign * 0.035, 0.11, 0));
    bone(g, "shoulder" + side).quaternion.identity();
    bone(g, "elbow" + side).quaternion.identity();
    bone(g, "hand" + side).quaternion.identity();
    reach(g, side, g.localToWorld(lap), 1);
  }
}

// Save local rotations only. Remove the contact layer before the next mixer sample.
export class PoseLayer {
  body = new FullPose();
  saved = new Map<T.Object3D, T.Quaternion>();
  save(g: T.Group, names: string[]) {
    for (const n of names) {
      const b = bone(g, n);
      if (!this.saved.has(b)) this.saved.set(b, b.quaternion.clone());
    }
  }
  arms(g: T.Group) {
    this.save(g, ["shoulderL", "elbowL", "shoulderR", "elbowR", "chest"]);
  }
  restore() {
    for (const [b, q] of this.saved) b.quaternion.copy(q);
    this.saved.clear();
    this.body.restore();
  }
}
