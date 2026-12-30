import * as T from "three";
const V = T.Vector3,
  Q = T.Quaternion;
const pos = (o: T.Object3D) => o.getWorldPosition(new V());
import { solve } from "../../characters/two-link";
export { solve };
export function contacts(root: T.Group) {
  const bones = ["shoulder", "elbow", "hand", "hip", "knee", "foot"].flatMap(
    (key) => ["R", "L"].map((side) => root.getObjectByName(key + side)!),
  );
  const head = root.getObjectByName("head")!;
  bones.push(head);
  const saved = bones.map(() => new Q());
  let applied = false;
  let platform: T.Object3D | undefined;
  const anchors: (T.Vector3 | undefined)[] = [];
  function begin() {
    if (!applied) bones.forEach((b, i) => saved[i]!.copy(b.quaternion));
    applied = true;
  }
  return {
    reset() {
      if (applied) bones.forEach((b, i) => b.quaternion.copy(saved[i]!));
      applied = false;
    },
    releasePlatform() {
      platform = undefined;
      anchors.length = 0;
    },
    ground(height: (x: number, z: number, y: number) => number | undefined, support?: T.Object3D) {
      if (platform !== support) {
        platform = support;
        anchors.length = 0;
      }
      const pole = new V(0, 0, -1).applyQuaternion(
        root.getWorldQuaternion(new Q()),
      );
      for (const i of [0, 1]) {
        const foot = bones[10 + i]!,
          p = pos(foot),
          y = height(p.x, p.z, p.y);
        if (y === undefined) continue;
        const correction = y + root.userData.fit.ankle * root.scale.y - p.y;
        if (correction < -0.055 || correction > 0.2) continue;
        begin();
        p.y += correction;
        if (support) {
          const local = support.worldToLocal(p.clone());
          const held = anchors[i];
          // A deliberate pivot or step gets a new foothold.
          if (!held || local.distanceTo(held) > 0.12) anchors[i] = local;
          else p.copy(support.localToWorld(held.clone()));
        }
        const orientation = foot.getWorldQuaternion(new Q());
        solve(
          bones[6 + i]!,
          bones[8 + i]!,
          foot,
          p,
          pole,
          support ? 1 : T.MathUtils.smoothstep(correction, -0.055, 0.005),
        );
        // Preserve the shoe's world orientation after the knee bends.
        foot.quaternion.copy(foot.parent!.getWorldQuaternion(new Q()).invert().multiply(orientation));
      }
    },
  };
}
