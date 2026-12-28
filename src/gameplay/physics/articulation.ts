// Creator skeleton is always the visual authority. No joint positions or bind matrices are written.
import * as T from "three";
import { boneNames } from "../kalagun/cast/model";
export function bonesOf(root: T.Group) {
  const nodes = boneNames.map((k) => root.getObjectByName(k)!);
  const lengths = nodes.map((b) => b.position.length());
  return {
    nodes,
    sway: root.getObjectByName("sway")!,
    get: (key: string) =>
      nodes[boneNames.indexOf(key as (typeof boneNames)[number])]!,
    capture: () => nodes.map((n) => n.quaternion.clone()),
    check: () =>
      nodes.every(
        (b, i) =>
          Math.abs(b.position.length() - lengths[i]!) < 1e-6 &&
          Math.abs(b.quaternion.lengthSq() - 1) < 0.002,
      ),
  };
}
