import {
  AnimationClip,
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from "three";
import type { AnimationAction, Object3D } from "three";
import { kalaMotion } from "../kalagun/cast/kalos-rig";
import { boneNames } from "../kalagun/cast/model";
import { Quaternion, Vector3 } from "three";
import { humanoidJoints } from "./humanoid-rig";

export type Gait = "Idle" | "Walk" | "Run" | "Jump";
export type Gesture =
  | "Fold"
  | "Talk"
  | "Nod"
  | "Sit"
  | "Reach"
  | "Stroll"
  | "Formal"
  | "Carry";
export type Motion = Gait | Gesture;
// The 17-joint editor and the 22-joint game consume the same GLB library.
// Fold missing parents into their children so the smaller skeleton retains
// the shoulder slope and chest twist of the actual performer.
function decode(name: Motion) {
  const fitted = kalaMotion.sources[name]![0]! > 330;
  const { keys, frames, length } = kalaMotion.body.clips[name]!;
  const bytes = new DataView(
    Uint8Array.from(atob(keys), (v) => v.charCodeAt(0)).buffer,
  );
  const times = Float32Array.from(
    { length: frames + 1 },
    (_, i) => (i * length) / frames,
  );
  const read = (f: number, k: number) =>
    bytes.getInt16(182 * f + 2 * k, true) / 20000;
  const values = new Float32Array((frames + 1) * 3);
  // The smaller rig has no toe joints or foot-plant solver. Reduce the
  // vertical travel of retargeted runs to keep the hips above bent knees.
  const rise = fitted && (name === "Walk" || name === "Run") ? 0.31 : 1;
  for (let f = 0; f <= frames; f++)
    values.set([read(f, 0), 0.91 + rise * read(f, 1), read(f, 2)], f * 3);
  const sample = (f: number, b: string) => {
    const k = 3 + boneNames.indexOf(b) * 4;
    if (k < 3) throw Error("Unbound motion joint " + b);
    return new Quaternion(
      read(f, k),
      read(f, k + 1),
      read(f, k + 2),
      read(f, k + 3),
    ).normalize();
  };
  return new AnimationClip(name, length, [
    new VectorKeyframeTrack("pelvis.position", times, values),
    ...humanoidJoints.map(([bone]) => {
      const v = new Float32Array(4 * (frames + 1));
      for (let i = 0; i <= frames; i++) {
        const q = sample(i, bone);
        if (bone === "spine") q.premultiply(sample(i, "lowerSpine"));
        if (bone === "spine" && name === "Sit")
          q.premultiply(
            new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.155),
          );
        if (bone.startsWith("shoulder")) {
          if (name === "Talk" && bone.endsWith("L"))
            q.premultiply(
              new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), 0.16),
            );
          if (name === "Stroll")
            q.premultiply(
              new Quaternion().setFromAxisAngle(
                new Vector3(1, 0, 0),
                bone.endsWith("R") ? 0.07 : -0.07,
              ),
            );
          q.premultiply(sample(i, "clavicle" + bone.slice(-1)));
          q.multiply(
            new Quaternion().setFromAxisAngle(
              new Vector3(0, 0, 1),
              (bone.endsWith("R") ? 1 : -1) * (fitted ? 0.62 : 0.36),
            ),
          );
        }
        q.toArray(v, i * 4);
      }
      return new QuaternionKeyframeTrack(bone + ".quaternion", times, v);
    }),
  ]);
}
export const sharedLocomotion: Record<Gait, AnimationClip> = {
  Idle: decode("Idle"),
  Walk: decode("Walk"),
  Run: decode("Run"),
  Jump: decode("Jump"),
};
export const gestures: Record<Gesture, AnimationClip> = {
  Stroll: decode("Stroll"),
  Formal: decode("Formal"),
  Carry: decode("Carry"),
  Fold: decode("Fold"),
  Talk: decode("Talk"),
  Nod: decode("Nod"),
  Sit: decode("Sit"),
  Reach: decode("Reach"),
};

export function gaitFor(speed: number, grounded: boolean): Gait {
  if (!grounded) return "Jump";
  if (speed < 0.19) return "Idle";
  return speed < 3.9 ? "Walk" : "Run";
}

export function animateProtagonist(
  root: Object3D,
  idleStart = 0,
  clips = sharedLocomotion,
  extra = gestures,
) {
  const mixer = new AnimationMixer(root);
  const library = { ...clips, ...extra };
  const actions = new Map<Motion, AnimationAction>();
  let current: Gait = "Idle";
  let active: Motion | undefined;
  let phase = 0;

  function play(name: Motion, instant = false) {
    let action = actions.get(name);
    if (!action) {
      action = mixer.clipAction(library[name]);
      const once = name === "Jump" || name === "Reach" || name === "Nod";
      action.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
      action.clampWhenFinished = once;
      actions.set(name, action);
    }
    if (name !== active || instant) {
      const prev = active && actions.get(active);
      const cut = instant || name === "Sit" || active === "Sit";
      if (cut) mixer.stopAllAction();
      action.reset().setEffectiveWeight(1).play();
      if (name === "Idle" || name === "Fold" || name === "Stroll")
        action.time = idleStart % library[name].duration;
      if (prev && !cut) {
        action.crossFadeFrom(prev, name === "Jump" ? 0.08 : 0.16, false);
      }
      root.userData.motion = active = name;
    }
    return action;
  }

  return {
    get gait() {
      return current;
    },
    reset() {
      current = "Idle";
      phase = 0;
      play("Idle", true);
      mixer.update(0);
    },
    update(
      seconds: number,
      speed: number,
      grounded: boolean,
      gesture?: Gesture,
      contactPhase?: number,
    ) {
      current = gaitFor(speed, grounded);
      const name = gesture ?? current;
      const action = play(name);
      if (name === "Walk" || name === "Run" || name === "Carry") {
        const duration = library[name].duration;
        const reference = name === "Run" ? 5.3 : name === "Carry" ? 1.52 : 2.7;
        phase =
          contactPhase ??
          (phase + (seconds * speed) / (reference * duration)) % 1;
        action.setEffectiveTimeScale(0);
        action.time = phase * duration;
      } else if (name === "Stroll" || name === "Formal") {
        action.setEffectiveTimeScale(Math.max(0.3, speed / 0.88));
      } else {
        phase = 0;
        action.setEffectiveTimeScale(1);
      }
      mixer.update(seconds);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
      actions.clear();
    },
  };
}
