import { kalaMotion, accents } from "./kalos-rig";
import * as T from "three";
import { validateActions, type ActionName } from "./motion-pack";
import { boneNames } from "./model";

// Compatibility API for existing gameplay tools, backed exclusively by GLB takes.
export const pack: import("./motion-pack").MotionPack = {
  ...kalaMotion.layers,
  clips: {
    ...kalaMotion.layers.clips,
    Backstep: kalaMotion.body.clips.Backstep!,
  },
};
export const hasActions = true;
validateActions(pack);
// Base locomotion owns pelvis, feet and travel. Decode only the overlay joints once.
const upper = [1, 2, 3, 4, 5, 10, 11, 12, 13, 18, 19, 20, 21];
type Accent = (typeof accents)[number];
const library = new Map<
  ActionName | Accent,
  { length: number; frames: number; rot: T.Quaternion[][] }
>();
function overlay(name: ActionName | Accent) {
  if (name === "Backstep") return;
  const cached = library.get(name);
  if (cached) return cached;
  const take = kalaMotion.layers.clips[name];
  if (!take) throw Error("Missing GLB action " + name);
  const { length, frames, keys } = take;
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
  const clip = { length, frames, rot };
  library.set(name, clip);
  return clip;
}
const bones = upper.map((i) => boneNames[i]!);
function sample(row: T.Quaternion[], phase: number, q: T.Quaternion) {
  const f = T.MathUtils.clamp(phase, 0, 1) * (row.length - 1);
  const i = Math.floor(f);
  return q.slerpQuaternions(
    row[i]!,
    row[Math.min(i + 1, row.length - 1)]!,
    f - i,
  );
}
// Sample before the game's hand contacts. Each caller owns restoration of
// the affected bones. Never seek the shared clip or touch a physics transform.
export function accent(
  root: T.Group,
  saved: Map<T.Object3D, T.Quaternion>,
  name: Accent,
  phase: number,
  weight: number,
  mirror = false,
) {
  if (weight <= 0) return false;
  const clip = overlay(name);
  if (!clip) throw Error("Missing GLB action " + name);
  const q = new T.Quaternion();
  bones.forEach((bone, i) => {
    const b = root.getObjectByName(bone)!;
    if (!saved.has(b)) saved.set(b, b.quaternion.clone());
    const channel = mirror && i >= 5 ? (i < 9 ? i + 4 : i - 4) : i;
    sample(clip.rot[channel]!, phase, q);
    if (mirror) q.set(q.x, -q.y, -q.z, q.w);
    b.quaternion.slerp(q, weight);
  });
  return true;
}

export function layers(root: T.Group, seed: number) {
  const joints = upper.map((i) => root.getObjectByName(boneNames[i]!)!);
  const original = joints.map(() => new T.Quaternion());
  const last = joints.map(() => new T.Quaternion());
  const q = new T.Quaternion(),
    offset = new T.Quaternion();
  let section: ActionName | Accent | undefined, sectionAge = 0;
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
      previous = section = undefined;
      age = weight = 0;
    },
    update(dt: number, name?: ActionName, phase?: number, mirror = false) {
      if (previous !== name) {
        age = 0;
        previous = name;
      }
      age += dt;
      // Phase is the full phone visit or signed steering deflection.
      let take: ActionName | Accent | undefined = name;
      let turnClip: ReturnType<typeof library.get>;
      let phaseSide: "SteerLeft" | "SteerRight" | undefined;
      let deflection = 0;
      if (name === "Steer" && phase !== undefined) {
        phaseSide = phase < 0 ? "SteerLeft" : "SteerRight";
        turnClip = overlay(phaseSide);
        deflection = T.MathUtils.clamp(Math.abs(phase), 0, 1);
        phase = undefined;
      }
      if (name === "Call" && phase !== undefined) {
        if (phase < 0.2) {
          take = "PhoneIn";
        } else if (phase > 0.8) {
          take = "PhoneOut";
        } else phase = undefined;
      }
      if (section !== take) {
        sectionAge = 0;
        section = take;
      }
      sectionAge += dt;
      if (take === "PhoneIn" || take === "PhoneOut")
        phase = sectionAge / overlay(take)!.length;
      if (
        phase === undefined &&
        take &&
        ["Wave", "Greet", "Startled"].includes(take)
      )
        phase = age / overlay(take)!.length;
      const clip = take && overlay(take);
      root.userData.motionLayer =
        deflection > 0.05
          ? phaseSide === "SteerLeft"
            ? "SteerLeft"
            : "SteerRight"
          : take;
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
            if (turnClip)
              q.slerp(
                sample(turnClip.rot[channel]!, deflection, offset),
                T.MathUtils.smoothstep(deflection, 0, 0.5),
              );
            if (mirror) q.set(q.x, -q.y, -q.z, q.w);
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
