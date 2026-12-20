import {
  AnimationClip,
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  QuaternionKeyframeTrack,
  VectorKeyframeTrack,
} from "three";
import type { AnimationAction, Object3D } from "three";
import pack from "./tyron-motion.json";
import { humanoidJoints } from "./humanoid-rig";

export type Gait = "Idle" | "Walk" | "Run" | "Jump";
export type Gesture = "Fold" | "Talk" | "Nod" | "Sit" | "Reach" | "Stroll" | "Formal" | "Carry";
export type Motion = Gait | Gesture;
const width = 3 + pack.joints.length * 4;
if (pack.joints.join() !== humanoidJoints.map(([name]) => name).join()) throw Error("Rebuild the Tyron motion pack");

// Baked by scripts/retarget-tyron.mjs. Static imports keep character startup synchronous and offline.
// One clip library, one independent action clock per model. No source rig is needed at runtime.
function decode(key: keyof typeof pack.clips, name: Motion, seconds?: number) {
  const clip = pack.clips[key];
  const bytes = atob(clip.data);
  const count = clip.frames + 1;
  if (bytes.length !== 2 * count * width) throw Error("Truncated motion " + key);
  const data = new DataView(Uint8Array.from(bytes, (c) => c.charCodeAt(0)).buffer);
  const duration = seconds ?? clip.duration;
  const times = Float32Array.from({ length: count }, (_, i) => (duration * i) / clip.frames);
  function values(offset: number, size: number) {
    const a = new Float32Array(count * size);
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < size; k++) a[i * size + k] = data.getInt16((i * width + offset + k) * 2, true) / 20000;
      if (size === 4) {
        const n = Math.hypot(...a.subarray(i * 4, i * 4 + 4));
        if (Math.abs(n - 1) > 0.001) throw Error("Invalid orientation in " + key);
        for (let k = 0; k < 4; k++) a[i * 4 + k] = a[i * 4 + k]! / n;
      }
    }
    return a;
  }
  return new AnimationClip(name, duration, [
    new VectorKeyframeTrack("pelvis.position", times, values(0, 3)),
    ...pack.joints.map((j, i) => new QuaternionKeyframeTrack(j + ".quaternion", times, values(3 + 4 * i, 4))),
  ]);
}

// Kala's default 2.7 m/s gait is a jog. Keep the established public names and contact times.
export const sharedLocomotion: Record<Gait, AnimationClip> = {
  Idle: decode("Idle", "Idle"),
  Walk: decode("Jog", "Walk", 0.78),
  Run: decode("Sprint", "Run", 0.59),
  Jump: decode("Jump", "Jump", 0.72),
};
export const gestures: Record<Gesture, AnimationClip> = {
  Stroll: decode("Walk", "Stroll"),
  Formal: decode("Formal", "Formal"),
  Carry: decode("Carry", "Carry", 0.78),
  Fold: decode("Fold", "Fold"),
  Talk: decode("Talk", "Talk"),
  Nod: decode("Nod", "Nod"),
  Sit: decode("Sit", "Sit"),
  Reach: decode("Reach", "Reach", 0.82),
};

export function gaitFor(speed: number, grounded: boolean): Gait {
  if (!grounded) return "Jump";
  if (speed < 0.19) return "Idle";
  return speed < 3.9 ? "Walk" : "Run";
}

export function animateProtagonist(root: Object3D, idleStart = 0, clips = sharedLocomotion, extra = gestures) {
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
      if (name === "Idle" || name === "Fold" || name === "Stroll") action.time = idleStart % library[name].duration;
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
    update(seconds: number, speed: number, grounded: boolean, gesture?: Gesture, contactPhase?: number) {
      current = gaitFor(speed, grounded);
      const name = gesture ?? current;
      const action = play(name);
      if (name === "Walk" || name === "Run" || name === "Carry") {
        const duration = library[name].duration;
        const reference = name === "Run" ? 5.3 : name === "Carry" ? 1.52 : 2.7;
        phase = contactPhase ?? (phase + (seconds * speed) / (reference * duration)) % 1;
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
