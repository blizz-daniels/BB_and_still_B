import * as T from "three";
import {
  actions,
  validateActions,
  type ActionName,
  type MotionPack,
} from "./motion-pack";
import { boneNames } from "./model";

export const pack = import.meta.glob<MotionPack>("./actions.local.json", {
  eager: true,
  import: "default",
})["./actions.local.json"];
export const hasActions = !!pack;
if (pack) validateActions(pack);
// Base locomotion owns pelvis, feet and travel. Decode only the overlay joints once.
const upper = [1, 2, 3, 4, 5, 10, 11, 12, 13, 18, 19, 20, 21];
const library = new Map<
  ActionName,
  { length: number; frames: number; rot: T.Quaternion[][] }
>();
if (pack)
  for (const name of actions) {
    if (name === "Backstep") continue;
    const { length, frames, keys } = pack.clips[name]!;
    const data = new DataView(
      Uint8Array.from(atob(keys), (c) => c.charCodeAt(0)).buffer,
    );
    const rot = upper.map((i) =>
      Array.from({ length: frames + 1 }, (_, f) => {
        const p = f * 182 + 6 + i * 8;
        return new T.Quaternion(
          ...[0, 2, 4, 6].map((j) => data.getInt16(p + j, true) / 20000),
        ).normalize();
      }),
    );
    library.set(name, { length, frames, rot });
  }
export function layers(root: T.Group, seed: number) {
  const joints = upper.map((i) => root.getObjectByName(boneNames[i]!)!);
  const original = joints.map(() => new T.Quaternion());
  const last = joints.map(() => new T.Quaternion());
  const q = new T.Quaternion();
  let applied = false,
    previous: ActionName | undefined,
    age = 0,
    weight = 0;
  function restore() {
    if (applied) joints.forEach((b, i) => b.quaternion.copy(original[i]!));
    applied = false;
  }
  return {
    restore,
    reset() {
      restore();
      previous = undefined;
      age = weight = 0;
    },
    update(dt: number, name?: ActionName, phase?: number, mirror = false) {
      if (previous !== name) {
        age = 0;
        previous = name;
      }
      age += dt;
      const clip = name && library.get(name);
      weight = T.MathUtils.damp(weight, name ? 1 : 0, 14, dt);
      if (!name && weight < 0.002) return;
      const f = clip
        ? clip.frames *
          (phase === undefined
            ? ((age +
                (name === "Wave" || name === "Startled" || name === "Greet"
                  ? 0
                  : seed)) %
                clip.length) /
              clip.length
            : T.MathUtils.clamp(phase, 0, 1))
        : 0;
      const n = Math.floor(f);
      joints.forEach((b, i) => {
        const base = original[i]!.copy(b.quaternion);
        if (name) {
          if (clip) {
            // Reflect in rig space, exchanging both arm chains, without
            // mutating the shared clip or changing the planted feet.
            const channel = mirror && i >= 5 ? (i < 9 ? i + 4 : i - 4) : i;
            const row = clip.rot[channel]!;
            q.slerpQuaternions(
              row[n]!,
              row[Math.min(n + 1, clip.frames)]!,
              f - n,
            );
            if (mirror) q.set(q.x, -q.y, -q.z, q.w);
            // Keep the reach mainly on the handle side. The full translated
            // motion would throw the other arm through the window.
            if (name === "Enter" || name === "Exit") {
              if (i < 5) q.slerp(base, 0.75);
              else if (channel >= 9) q.slerp(base, 0.88);
            }
          } else {
            q.copy(base);
            // Procedural public edition. Keep character-specific base poses.
            const arm = b.name === "shoulderR",
              elbow = b.name === "elbowR";
            if (name === "Wave" || name === "Call") {
              if (arm)
                q.setFromEuler(
                  new T.Euler(
                    name === "Wave" ? 1.15 : 0.55,
                    0,
                    name === "Wave" ? 0.56 : -0.27,
                  ),
                );
              if (elbow)
                q.setFromEuler(
                  new T.Euler(
                    1.9,
                    0,
                    name === "Wave" ? 0.34 * Math.sin(age * 12) : -0.62,
                  ),
                );
            }
            if (b.name === "head")
              q.multiply(
                new T.Quaternion().setFromEuler(
                  new T.Euler(
                    0.045 * Math.cos(5 * age),
                    0.12 * Math.sin(2 * age + seed),
                    0,
                  ),
                ),
              );
          }
          const saved = last[i]!;
          if (weight < 0.01 || (age === dt && weight < 0.65)) saved.copy(base);
          saved.slerp(q, 1 - Math.exp(-dt * 24));
        }
        b.quaternion.slerp(last[i]!, weight);
      });
      applied = true;
    },
  };
}
