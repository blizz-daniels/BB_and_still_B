import { kalosRig } from "./kalos-rig";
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
})["./actions.local.json"] ?? kalosRig.layers;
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
  const q = new T.Quaternion(), offset = new T.Quaternion(), euler = new T.Euler();
  function turn(x: number, y: number, z: number) {
    q.multiply(offset.setFromEuler(euler.set(x, y, z)));
  }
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
            // Additive acting over the locomotion, seated or reach pose.
            // Vehicle IK takes the wrists after this layer is applied.
            const time = age + seed;
            const side = mirror ? -1 : 1;
            const right = b.name === "shoulderR", elbow = b.name === "elbowR";
            if (name === "Wave" || name === "Call") {
              if (right) q.setFromEuler(euler.set(name === "Wave" ? 1.15 : 0.55, 0, name === "Wave" ? 0.56 : -0.27));
              if (elbow) q.setFromEuler(euler.set(1.9, 0, name === "Wave" ? 0.34 * Math.sin(age * 12) : -0.62));
            }
            if (b.name === "head") {
              const glance = name === "Observe" ? 0.45 : name === "Steer" ? 0.065 : 0.12;
              const nod = name === "Greet" ? Math.sin(Math.min(1, age / 0.6) * Math.PI) : 0;
              turn(0.045 * Math.cos(5 * age) + 0.24 * nod,
                glance * Math.sin(2 * age + seed), name === "Call" ? -0.12 : 0);
            }
            if (name === "Enter" || name === "Exit") {
              const t = name === "Exit" ? 1 - (phase ?? 1) : (phase ?? 0);
              const reach = Math.sin(Math.PI * t);
              if (b.name === "chest") turn(-0.12 * reach, 0.31 * side * reach, 0.10 * side * reach);
              if (b.name === "neck") turn(-0.18 * reach, -0.14 * side * reach, 0);
            } else if (name === "Steer" || name === "Rider") {
              if (b.name === "spine") turn((name === "Steer" ? -0.07 : 0.05) + 0.016 * Math.sin(time * 2.4), 0, 0);
              if (name === "Rider" && b.name === "chest") turn(0, 0.12 * side * Math.sin(time), 0);
            } else if (name === "Converse" || name === "Greet") {
              if (b.name === "chest") turn(0, 0.07 * Math.sin(time * 3.1), 0);
              if (elbow) turn(0.17 + 0.14 * Math.sin(time * 4.3), 0, -0.06);
            } else if (name === "Startled") {
              const recoil = Math.sin(Math.PI * Math.min(1, age / 0.65));
              if (b.name === "chest") turn(0.21 * recoil, 0, -0.05 * recoil);
              if (b.name === "elbowL" || elbow) turn(0.52 * recoil, 0, 0);
            }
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
