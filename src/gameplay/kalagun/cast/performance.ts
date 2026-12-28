import { indexMotion, motionSearch, inertialPose } from "./motion-search";
import { kalosRig } from "./kalos-rig";
import {
  directionalPose,
  gaitWeights,
  localVelocity,
  strideRate,
  type Travel,
} from "./direction";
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
// Give reverse playback its own action so crossing zero never seeks a live clip.
if (!pack) library.set("ReverseWalk", library.get("Stroll")!.clone());
reactionPoses(library);
let bank: ReturnType<typeof indexMotion> | undefined;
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
  let search: ReturnType<typeof motionSearch> | undefined;
  let inertia: ReturnType<typeof inertialPose> | undefined;
  let matched: {name:string; time:number} | undefined;
  let overlay: ReturnType<typeof layers> | undefined;
  let current: Gait = "Idle",
    phase = start % 1,
    priorSpeed = 0;
  root.userData.stridePhase = phase;
  root.userData.direction = "idle";
  let correction: ReturnType<typeof directionalPose> | undefined;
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
  // All fading actions keep advancing on one clock. Reversing a fade
  // starts at the pose's current weight, even on a third input mid-blend.
  const playing = new Map<string, T.AnimationAction>();
  const goal = new Map<string, number>();
  function blend(
    dt: number,
    name: string,
    gait: boolean,
    speed: number,
    reverse: number,
    cut = false,
  ) {
    const previous = root.userData.motion;
    const seat = name === "Sit" || previous === "Sit";
    if (cut || (!seatFade && seat && name !== previous)) {
      mixer.stopAllAction();
      playing.clear();
    }
    goal.clear();
    if (matched) {
      const move = T.MathUtils.smoothstep(speed, 0.1, 0.72);
      goal.set(matched.name, move);
      goal.set(idle, 1 - move);
    } else if (gait && /^(Step[LR]|Strafe[LR]|ReverseJog|CarefulBackstep|Dash)$/.test(name)) {
      goal.set(name, 1);
    } else if (gait) {
      const w = gaitWeights(speed);
      const moving = T.MathUtils.smoothstep(speed, 0.05, 0.73);
      goal.set(idle, 1 - moving);
      goal.set("Stroll", moving * w.walk * (1 - reverse));
      goal.set(pack ? "Backstep" : "ReverseWalk", moving * w.walk * reverse);
      goal.set("Walk", moving * w.jog);
      goal.set("Run", moving * w.run);
    } else goal.set(name, 1);
    const fade = seat
      ? seatFade * 0.92
      : name === "Land" || name === "Jump"
        ? 0.085
        : name === "Stop"
          ? 0.14
          : gait && previous === "Stop"
            ? 0.075
            : gait
              ? 0.115
              : 0.16;
    const alpha = playing.size && fade ? 1 - Math.exp((-3.8 * dt) / fade) : 1;
    for (const [key, target] of goal) {
      if (target <= 0 || playing.has(key)) continue;
      const a = mixer.clipAction(library.get(key)!);
      const once = key === "Jump" || key === transient || key === "Reach";
      a.reset()
        .setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity)
        .setEffectiveWeight(0)
        .play();
      a.clampWhenFinished = once;
      if (key === idle) a.time = start % a.getClip().duration;
      playing.set(key, a);
    }
    for (const [key, a] of playing) {
      const target = goal.get(key) ?? 0;
      const amount = T.MathUtils.lerp(a.weight, target, alpha);
      if (target === 0 && amount < 0.0005) {
        a.stop();
        playing.delete(key);
        continue;
      }
      a.setEffectiveWeight(amount);
      if (key.startsWith("Travel")) {
        a.setEffectiveTimeScale(0);
        if (matched?.name === key) a.time = matched.time * a.getClip().duration;
      } else if (
        ["Stroll", "Walk", "Run", "Backstep", "ReverseWalk", "Carry"].includes(
          key,
        )
      ) {
        const cycles = key === "Walk" ? 3 : 1;
        const offset =
          key === "Backstep"
            ? 0.16
            : key === "Run"
                ? 0.325
                : key === "Walk"
                  ? 0.148
                  : key === "Stroll"
                    ? 0.173
                    : 0;
        // In reverse the trailing foot becomes the first foot to land.
        const time = key === "ReverseWalk" ? 0.5 - phase : phase;
        a.setEffectiveTimeScale(0);
        a.time =
          (T.MathUtils.euclideanModulo(time + offset, cycles) *
            a.getClip().duration) /
          cycles;
      } else a.setEffectiveTimeScale(1);
    }
    root.userData.motion = name;
    mixer.update(dt);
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
      correction?.reset();
      inertia?.reset();
      search?.reset();
      matched = undefined;
      phase = start % 1;
      root.userData.stridePhase = phase;
      transient = undefined;
      priorSpeed = air = remaining = cooldown = 0;
      blend(0, idle, false, 0, 0, true);
    },
    update(
      dt: number,
      speed: number,
      ground: boolean,
      gesture?: Gesture,
      contact?: number,
      backward = false,
      travel?: Travel | number,
      sprint = false,
    ) {
      const velocity = typeof travel === "number" ? undefined : travel;
      const lateral = typeof travel === "number" ? travel : 0;
      overlay?.restore();
      correction?.restore();
      inertia?.restore();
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
        gesture === "Sit" ||
        (gesture && !groundedReaction())
      )
        transient = undefined;
      if (
        speed > 0.26 &&
        ((transient === "Stop" &&
          (remaining < 0.35 || speed > priorSpeed + 0.035)) ||
          transient?.startsWith("Turn") ||
          (velocity && transient?.startsWith("Bank")) ||
          (transient === "Land" && remaining < 0.36) ||
          (transient === "Brace" && speed > 2 && remaining < 0.32))
      )
        transient = undefined;
      priorSpeed = speed;
      current = gaitFor(speed, ground);
      // The legacy Walk slot holds the jog. Stroll is the full walking stride.
      const locomotion =
        current === "Idle"
          ? idle
          : current === "Walk" && strideGait(speed) === "walk"
            ? "Stroll"
            : current;
      const name =
        transient && groundedReaction()
          ? transient
          : (gesture ?? transient ?? locomotion);
      const gait =
        ground &&
        (!gesture || gesture === "Stroll") &&
        !transient &&
        speed >= 0.19;
      const localZ = velocity
        ? localVelocity(velocity, root.rotation.y).forward
        : 0;
      const reverse = velocity?.control ? 0 : backward
        ? 1
        : T.MathUtils.smoothstep(-localZ / Math.max(0.12, speed), 0.12, 0.98);
      if (gait || name === "Carry") {
        if (contact !== undefined && contact >= 0) {
          if (contact + 0.5 < phase % 1) phase += 1;
          phase = (Math.floor(phase) + contact) % 3;
        } else phase = (phase + dt * strideRate(speed)) % 3;
      }
      // Retain isolated legacy clip previews. Player controls supply a world vector.
      const take = gait && lateral
        ? (speed < 2 ? "Step" : "Strafe") + (lateral < 0 ? "L" : "R")
        : gait && backward && speed >= 2 ? "ReverseJog"
        : gait && backward && speed < 0.66 ? "CarefulBackstep"
        : sprint && name === "Run" ? "Dash"
        : reverse > 0.5 && name === "Stroll" && pack ? "Backstep" : name;
      const active = velocity?.control && ground && !transient && !gesture;
      matched = undefined;
      if (active && gait) {
        bank ??= indexMotion(library);
        search ??= motionSearch(root, bank);
        matched = search.select(dt, velocity!, phase);
      } else search?.reset();
      blend(
        dt,
        take,
        gait,
        speed,
        reverse,
      );
      if (active) {
        inertia ??= inertialPose(root);
        inertia.apply(dt, matched?.name ?? idle);
      } else inertia?.reset();
      if (
        velocity &&
        ground &&
        (active || gait ||
          name === "Carry" ||
          ((name === "Stop" || name === idle) && correction))
      ) {
        correction ??= directionalPose(root);
        correction.update(
          dt,
          velocity,
          phase,
          gait || name === "Carry" ? 1 : 0,
        );
      } else if (name === "Sit") correction?.reset();
      else correction?.release(dt);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
