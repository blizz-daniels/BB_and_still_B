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
  let applied = false,
    look = 0;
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
    vehicle(
      frame: T.Group,
      seat: T.Vector3,
      door: T.Object3D | undefined,
      t: number,
      steer: number,
      reverse: boolean,
      dt: number,
      driver = true,
    ) {
      begin();
      const s = T.MathUtils.smoothstep;
      const rotation = frame.getWorldQuaternion(new Q());
      const grip = driver ? s(t, 1.45, 2.08) : 0;
      const handle =
        s(t, 0.09, 0.38) * (1 - s(t, 0.66, 1.05)) +
        0.65 * s(t, 1.34, 1.55) * (1 - s(t, 1.72, 2.04));
      for (const i of [0, 1]) {
        const side = i === 0 ? 1 : -1;
        const pole = new V(side * 0.5, -1, 0.18).applyQuaternion(rotation);
        const reach = (target: T.Vector3, w: number) =>
          solve(bones[i]!, bones[2 + i]!, bones[4 + i]!, target, pole, w);
        if (door && handle > 0 && i === (driver ? 0 : 1)) {
          if (!door.userData.grip) {
            const mesh = door as T.Mesh;
            mesh.geometry.computeBoundingBox();
            const box = mesh.geometry.boundingBox!;
            door.userData.grip = new V(
              driver ? box.min.x : box.max.x,
              box.min.y + (box.max.y - box.min.y) * 0.58,
              box.min.z * 0.84,
            );
          }
          reach(door.localToWorld(door.userData.grip.clone()), handle);
        }
        if (grip > 0) {
          const turn = T.MathUtils.clamp(steer * 1.55, -0.68, 0.68);
          reach(
            frame.localToWorld(
              seat
                .clone()
                .add(
                  new V(
                    side * 0.16 * Math.cos(turn),
                    1.28 + side * 0.16 * Math.sin(turn),
                    -0.44,
                  ),
                ),
            ),
            grip,
          );
        }
      }
      look = T.MathUtils.damp(look, reverse ? 0.85 : steer * 0.36, 6, dt);
      head.rotateY(grip * look);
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
        const correction = y + 0.087 - p.y;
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
