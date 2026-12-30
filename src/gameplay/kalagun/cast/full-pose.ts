import * as T from "three";
import { boneNames } from "./model";
import { bodyTake } from "./performance";
import { kalaMotion } from "./kalos-rig";

const rigs = new WeakMap<T.Group, { sway: T.Object3D; bones: T.Object3D[] }>();
// A one-shot can own the whole skeleton while the normal gait mixer keeps
// time underneath it. No shared mixer clock, root motion or bind edits.
export class FullPose {
  private original = new Map<T.Object3D, T.Quaternion>();
  private offset = new T.Vector3();
  private sway?: T.Object3D;
  private q = new T.Quaternion();
  private end = new T.Quaternion();
  private v = new T.Vector3();
  private last = new T.Vector3();
  sample(
    root: T.Group,
    name: string,
    phase: number,
    weight = 1,
    mirror = false,
    lowerBody = 1,
  ) {
    if (weight <= 0) return;
    const tracks = bodyTake(name).tracks;
    let rig = rigs.get(root);
    if (!rig) {
      rig = {
        sway: root.getObjectByName("sway")!,
        bones: boneNames.map((n) => root.getObjectByName(n)!),
      };
      rigs.set(root, rig);
    }
    if (!this.sway) {
      this.sway = rig.sway;
      this.offset.copy(rig.sway.position);
    }
    const pos = tracks[0]!;
    const t = T.MathUtils.clamp(phase, 0, 1) * (pos.times.length - 1);
    const a = Math.floor(t),
      b = Math.ceil(t);
    const v = this.v
      .fromArray(pos.values, 3 * a)
      .lerp(this.last.fromArray(pos.values, 3 * b), t - a);
    if (mirror) v.x *= -1;
    rig.sway.position.lerp(v, weight * lowerBody);
    for (const [i, bone] of rig.bones.entries()) {
      if (!this.original.has(bone))
        this.original.set(bone, bone.quaternion.clone());
      const k = mirror && i >= 6 ? (i < 14 ? i + 8 : i - 8) : i;
      const values = tracks[k + 1]!.values;
      const q = this.q
        .fromArray(values, a * 4)
        .slerp(this.end.fromArray(values, b * 4), t - a);
      if (mirror) q.set(q.x, -q.y, -q.z, q.w);
      // Moving guard can leave the planted leg and pelvis with locomotion.
      const lower = i === 0 || (i >= 6 && i < 10) || (i >= 14 && i < 18);
      bone.quaternion.slerp(q, lower ? weight * lowerBody : weight);
    }
    if (weight >= 0.5) {
      root.userData.takeSeconds = phase * bodyTake(name).duration;
      root.userData.motionTake = name;
      root.userData.motionSource = kalaMotion.sources[name]!.join("+");
    }
  }
  restore() {
    if (this.sway) this.sway.position.copy(this.offset);
    this.sway = undefined;
    for (const [b, q] of this.original) b.quaternion.copy(q);
    this.original.clear();
  }
}
