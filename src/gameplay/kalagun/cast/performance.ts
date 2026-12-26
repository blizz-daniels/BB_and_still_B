import { kalosRig } from "./kalos-rig";
import { layers, pack } from "./layers";
import { strideGait } from "../../../engine/tyron/FootfallClock";
import { reactionPoses } from "./reactions";
import * as T from "three";
import {
  sharedLocomotion,
  gestures,
  gaitFor,
  type Gesture,
  type Gait,
} from "../../characters/locomotion";
import { boneNames } from "./model";

import { validatePack, type MotionPack } from "./motion-pack";
const override = import.meta.glob<MotionPack>("./performance.local.json", {
  eager: true,
  import: "default",
})["./performance.local.json"];
export const hasPerformance = !!kalosRig.body;
const library = new Map<string, T.AnimationClip>();
// Tyron gestures retain the existing mission clock. Remove the rest height from the
// translation track so different leg lengths can use the same motion.
export function adapt(clip: T.AnimationClip) {
  const result = clip.clone();
  for (const t of result.tracks) {
    const v = t.values;
    if (t.name === "pelvis.position") {
      t.name = "sway.position";
      for (let i = 1; i < v.length; i += 3) v[i] = v[i]! - 0.91;
    }
    if (/^shoulder[RL]\.quaternion$/.test(t.name)) {
      const q = new T.Quaternion(),
        offset = new T.Quaternion().setFromAxisAngle(
          new T.Vector3(0, 0, 1),
          t.name.includes("R.") ? -0.36 : 0.36,
        );
      for (let i = 0; i < v.length; i += 4)
        q.fromArray(v, i).multiply(offset).toArray(v, i);
    }
  }
  return result;
}
for (const [name, c] of Object.entries({ ...sharedLocomotion, ...gestures }))
  library.set(name, adapt(c));
if (override) validatePack(override);
{
  for (const [name, { length, frames, keys }] of Object.entries({
    ...kalosRig.body.clips,
    ...override?.clips,
    ...(pack ? { CarefulBackstep: kalosRig.body.clips.Backstep!, Backstep: pack.clips.Backstep! } : {}),
  })) {
    const data = new DataView(
      Uint8Array.from(atob(keys), (c) => c.charCodeAt(0)).buffer,
    );
    const stride = 3 + boneNames.length * 4;
    if (data.byteLength !== (frames + 1) * stride * 2)
      throw Error("Invalid take " + name);
    const times = Float32Array.from(
      { length: frames + 1 },
      (_, i) => (length * i) / frames,
    );
    const values = (k: number, size: number) => {
      const a = new Float32Array(size * (frames + 1));
      const q = new T.Quaternion();
      for (let i = 0; i <= frames; i++) {
        for (let j = 0; j < size; j++)
          a[i * size + j] =
            data.getInt16(2 * (i * stride + k + j), true) / 20000;
        if (size === 4)
          q.fromArray(a, i * 4)
            .normalize()
            .toArray(a, i * 4);
      }
      return a;
    };
    library.set(
      name,
      new T.AnimationClip(name, length, [
        new T.VectorKeyframeTrack("sway.position", times, values(0, 3)),
        ...boneNames.map(
          (b, i) =>
            new T.QuaternionKeyframeTrack(
              b + ".quaternion",
              times,
              values(3 + 4 * i, 4),
            ),
        ),
      ]),
    );
  }
}
reactionPoses(library);
export type Reaction =
  | "AdjustL" | "AdjustR" | "PivotL" | "PivotR" | "ReverseTurn"
  | "Start" | "SlowStop" | "Recoil" | "Stagger" | "FlinchLeft"
  | "FallForward" | "RecoverForward"
  | "Stop"
  | "Land"
  | "Flinch"
  | "Brace"
  | "Down"
  | "Rise"
  | "TurnL"
  | "TurnR"
  | "BankL"
  | "BankR";
export function perform(root: T.Group, start: number, seatFade = 0) {
  const mixer = new T.AnimationMixer(root);
  let overlay: ReturnType<typeof layers> | undefined;
  let current: Gait = "Idle",
    active: T.AnimationAction | undefined,
    phase = start % 1;
  let transient: Reaction | undefined,
    remaining = 0,
    cooldown = 0,
    air = 0;
  const idle = start > 1 && library.has("Breathe") ? "Breathe" : "Idle";
  const groundedReaction = () => transient === "Down" || transient === "Rise" ||
    transient === "FallForward" || transient === "RecoverForward";
  function react(name: Reaction) {
    if (!library.has(name)) return;
    if (groundedReaction()) return;
    if (
      (cooldown > 0 || transient) &&
      /^(Turn|Bank|Adjust|Pivot|Flinch|Start|ReverseTurn)/.test(name)
    )
      return;
    transient = name;
    remaining = library.get(name)!.duration;
    cooldown = remaining + 0.18;
  }
  function play(name: string, cut = false) {
    const clip = library.get(name)!;
    if (active?.getClip() === clip && !cut) return active;
    const prev = active;
    // Existing rides cut to the seated pose. An on-foot boarding sequence can
    // blend the knees and torso out of the reach during the hip drop.
    const entering = name === "Sit" && seatFade > 0;
    if (
      cut ||
      (name === "Sit" && !entering) ||
      (root.userData.motion === "Sit" && !seatFade)
    )
      mixer.stopAllAction();
    const action = mixer.clipAction(clip);
    const once = name === "Jump" || name === transient || name === "Reach";
    action
      .reset()
      .setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity)
      .setEffectiveWeight(1)
      .play();
    action.clampWhenFinished = once;
    if (entering && prev?.enabled && !cut)
      action.crossFadeFrom(prev, seatFade, false);
    else if (
      prev &&
      prev !== action &&
      prev.enabled &&
      !cut &&
      name !== "Sit" &&
      (root.userData.motion !== "Sit" || seatFade > 0)
    )
      action.crossFadeFrom(
        prev,
        name === "Jump" || name === "Land"
          ? 0.085
          : prev.isRunning()
            ? 0.14
            : 0.12,
        false,
      );
    if (name === idle || name === "Stroll") action.time = start % clip.duration;
    root.userData.motion = name;
    active = action;
    return action;
  }
  return {
    get recovering() { return groundedReaction(); },
    get gait() {
      return current;
    },
    react,
    layer(
      dt: number,
      name?: import("./motion-pack").ActionName,
      progress?: number,
      mirror = false,
    ) {
      if (!overlay && name) overlay = layers(root, start);
      overlay?.update(dt, name, progress, mirror);
    },
    reset() {
      overlay?.reset();
      current = "Idle";
      active = undefined;
      transient = undefined;
      air = remaining = cooldown = 0;
      play(idle, true);
      mixer.update(0);
    },
    update(
      dt: number,
      speed: number,
      ground: boolean,
      gesture?: Gesture,
      contact?: number,
      backward = false,
      lateral = 0,
      sprint = false,
    ) {
      overlay?.restore();
      cooldown = Math.max(0, cooldown - dt);
      if (transient && (remaining -= dt) <= 0) {
        const down = transient === "Down", forward = transient === "FallForward";
        transient = undefined;
        if (down) react("Rise");
        if (forward) react("RecoverForward");
      }
      if (!ground) {
        air += dt;
        if (!groundedReaction()) transient = undefined;
      } else if (air > 0) {
        if (air > 0.26 && !gesture) react(air > 1.25 ? "FallForward" : "Land");
        air = 0;
      }
      if (gesture === "Sit" || (transient === "Start" && speed < 0.2) ||
        (transient === "SlowStop" && speed > 0.3)) transient = undefined;
      if (
        (transient === "Stop" && speed > 2 && remaining < 0.32) ||
        (transient === "Land" && speed > 1 && remaining < 0.28) ||
        (transient === "Brace" && speed > 2 && remaining < 0.32)
      )
        transient = undefined;
      current = gaitFor(speed, ground);
      // The legacy Walk slot holds the jog. Stroll is the full walking stride.
      const locomotion =
        current === "Idle"
          ? idle
          : current === "Walk" && strideGait(speed) === "walk"
            ? "Stroll"
            : current;
      const name =
        transient && groundedReaction() ? transient : (gesture ?? transient ?? locomotion);
      if (ground && (!gesture || gesture === "Stroll") && !transient && speed > 0.19 && (backward || lateral)) {
        const slow = speed < 2;
        const direction = lateral
          ? (slow ? "Step" : "Strafe") + (lateral < 0 ? "L" : "R")
          : slow ? (pack && speed < 0.66 ? "CarefulBackstep" : "Backstep") : "ReverseJog";
        const movement = play(direction);
        movement.setEffectiveTimeScale(T.MathUtils.clamp(speed / (slow ? (lateral ? 1.5 : direction === "CarefulBackstep" ? 0.62 : 0.76) : 2.65), 0.4, 1.55));
        mixer.update(dt);
        return;
      }
      const a = play(sprint && name === "Run" ? "Dash" : name);
      const cycles = name === "Walk" ? 3 : 1;
      if (
        name === "Walk" ||
        name === "Run" ||
        name === "Carry" ||
        (name === "Stroll" && contact !== undefined)
      ) {
        const duration = a.getClip().duration,
          ref = name === "Run" ? 5.3 : name === "Carry" ? 1.52 : 2.7;
        if (contact !== undefined && contact >= 0) {
          if (contact + 0.5 < phase % 1) phase += 1;
          phase = (Math.floor(phase) + contact) % cycles;
        } else
          phase = (phase + ((dt * speed) / (ref * duration)) * cycles) % cycles;
        a.setEffectiveTimeScale(0);
        a.time = (phase * duration) / cycles;
      } else
        a.setEffectiveTimeScale(
          name === "Stroll" ? Math.max(0.38, speed / 1.33) : 1,
        );
      mixer.update(dt);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
