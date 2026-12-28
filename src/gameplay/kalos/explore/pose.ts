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
