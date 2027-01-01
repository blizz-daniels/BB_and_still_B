import { speech } from "./speech";
import { acting } from "./acting";
import { inertialPose } from "./transition";
import { kalaMotion, cycles, runRoots } from "./kalos-rig";
import {
  directionalPose,
  gaitWeights,
  localVelocity,
  strideRate,
  speedTier,
  type Travel,
} from "./direction";
import { layers } from "./layers";
import { strideGait } from "../../../engine/tyron/FootfallClock";

import * as T from "three";
import { gaitFor, type Gesture, type Gait } from "../../characters/locomotion";
import { boneNames } from "./model";

export const hasPerformance = true;
const library = new Map<string, T.AnimationClip>();
export function adapt(clip: T.AnimationClip) {
  // The studio calibration pass tests the 30 extra finger joints. Keep
  // its curl tracks on top of a GLB pose instead of loading a second rig.
  const calibration = clip.name === "Hand articulation";
  const source = lookup.get(calibration ? "Talk" : clip.name);
  if (!source) throw Error("Unknown GLB motion " + clip.name);
  const result = source.clone();
  if (calibration) {
    result.name = clip.name;
    // The calibration is shorter than Talk. Trim the body instead of
    // speeding it up to fit the hand exercise.
    result.duration = Math.min(result.duration, clip.duration);
    result.trim();
  }
  for (const track of clip.tracks)
    if (/[123][LR]\.quaternion$/.test(track.name))
      result.tracks.push(track.clone());
  return result;
}
// Keep the original role index available for fallback checks. Build Three
// tracks only when a role first participates in a pose.
const lookup = {
  set: library.set.bind(library),
  has(name: string) {
    return library.has(name) || Object.hasOwn(kalaMotion.body.clips, name);
  },
  get(name: string) {
    const cached = library.get(name);
    if (cached || !lookup.has(name)) return cached;
    const { length, frames, keys } = kalaMotion.body.clips[name]!;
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
        new T.VectorKeyframeTrack("sway.position", times, runRoots[name]?.flat() ?? values(0, 3)),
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
    return library.get(name);
  },
};
export function bodyTake(name: string) {
  const clip = lookup.get(name);
  if (!clip) throw Error("Unknown body take " + name);
  return clip;
}
export type Reaction =
  | "AdjustL"
  | "AdjustR"
  | "PivotL"
  | "PivotR"
  | "ReverseTurn"
  | "Start"
  | "SlowStop"
  | "Recoil"
  | "Stagger"
  | "FlinchLeft"
  | "FallForward"
  | "RecoverForward"
  | "Stop"
  | "SoftLand"
  | "Land"
  | "Flinch"
  | "Brace"
  | "ImpactLand"
  | "Down"
  | "Rise"
  | "TurnL"
  | "TurnR"
  | "BankL"
  | "BankR";
export function performResident(root: T.Group, start: number, seatFade = 0) {
  return perform(root, start, seatFade, true);
}
export function perform(
  root: T.Group,
  start: number,
  seatFade = 0,
  westNPC = false,
) {
  const mouth = westNPC ? speech(root, start) : undefined;
  let phrase = 0;
  const mixer = new T.AnimationMixer(root);
  let inertia: ReturnType<typeof inertialPose> | undefined;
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
    air = 0,
    apex = root.position.y;
  const idle = start > 1 && lookup.has("Breathe") ? "Breathe" : "Idle";
  const reggie = root.userData.assetId === "CHR-REGGIE-001";
  const actingLayer = acting(root, start, reggie);
  const resident = westNPC || (start > 0 && !root.userData.assetId);
  const variant = Math.round(start * 100) % 3;
  const standing = resident && variant === 2 ? "Waiting" : idle;
  // Match the captured forward takes to their own contact clocks. Keep
  // directional clips for side steps and reversing around an obstruction.
  const walk = westNPC
    ? variant === 1
      ? "QuickWalk"
      : "Stroll"
    : reggie
      ? "QuickWalk"
      : resident
        ? ["StreetWalk", "EasyWalk", "QuickWalk"][variant]!
        : "Stroll";
  const jog = !westNPC && resident && variant === 1 ? "StreetJog" : "Walk";
  const run =
    westNPC && variant === 0 ? "Run" : reggie || resident ? "StreetRun" : "Run";
  const tiers = { walk, jog, run };
  root.userData.animationSet = "kala-glb-v2";
  let launch = 0;
  const groundedReaction = () =>
    transient === "Down" ||
    transient === "Rise" ||
    transient === "FallForward" ||
    transient === "RecoverForward";
  function react(name: Reaction) {
    if (!lookup.has(name)) return;
    if (groundedReaction()) return;
    if (
      (cooldown > 0 || transient) &&
      /^(Turn|Bank|Adjust|Pivot|Flinch|Start|ReverseTurn)/.test(name)
    )
      return;
    transient = name;
    remaining = lookup.get(name)!.duration;
    cooldown = remaining + 0.18;
  }
  // All fading actions keep advancing on one clock. Reversing a fade
  // starts at the pose's current weight, even on a third input mid-blend.
  const playing = new Map<string, T.AnimationAction>();
  const goal = new Map<string, number>();
  // The contact clock seeds a new cycle. After entry every action,
  // including outgoing actions, has its own 1x clock.
  const cyclic = (name: string) =>
    cycles.has(name) ||
    ["HurtWalk", "HurtRun", "Carry", "Formal"].includes(name);
  function blend(
    dt: number,
    name: string,
    gait: boolean,
    speed: number,
    reverse: number,
    cut = false,
    lateral = 0,
    hurt = 0,
    travelTake?: string,
  ) {
    const previous = root.userData.motion;
    const seat = name === "Sit" || previous === "Sit";
    if (cut || (!seatFade && seat && name !== previous)) {
      mixer.stopAllAction();
      playing.clear();
    }
    goal.clear();
    if (travelTake) {
      const move = T.MathUtils.smoothstep(speed, 0.1, 0.72);
      goal.set(travelTake, move);
      goal.set(standing, 1 - move);
    } else if (gait) {
      // Weight the measured local velocity, including inertia after key-up.
      // Seed new directions and speed tiers on the same supporting foot.
      const { smoothstep: ramp } = T.MathUtils;
      const w = gaitWeights(speed);
      const moving = ramp(speed, 0.05, 0.73);
      const side = Math.min(1, lateral * lateral);
      const straight = moving * (1 - side);
      const forward = straight * (1 - reverse);
      const fast = ramp(speed, 1.45, 2.65);
      const push = forward * 0.78 * ramp(launch, 0, 0.28);
      const stride = forward - push;
      goal.set(standing, 1 - moving);
      goal.set("Start", push);
      goal.set(walk, stride * w.walk);
      goal.set(jog, stride * w.jog);
      goal.set(run, stride * w.run);
      goal.set("Backstep", straight * reverse * (1 - fast));
      goal.set("ReverseJog", straight * reverse * fast);
      goal.set(lateral < 0 ? "StepL" : "StepR", moving * side * (1 - fast));
      goal.set(lateral < 0 ? "StrafeL" : "StrafeR", moving * side * fast);
    } else goal.set(name === idle ? standing : name, 1);
    // Crossfade the injury layer without stretching either gait.
    // The original pack remains playable without the private hurt takes.
    if (hurt > 0 && lookup.has("HurtIdle")) {
      const moving = T.MathUtils.smoothstep(speed, 0.12, 0.64);
      const run = T.MathUtils.smoothstep(speed, 1.45, 2.25);
      for (const [key, weight] of goal) goal.set(key, weight * (1 - hurt));
      goal.set("HurtIdle", hurt * (1 - moving));
      goal.set("HurtWalk", hurt * moving * (1 - run));
      goal.set("HurtRun", hurt * moving * run);
    }
    const fade = seat
      ? seatFade * 0.92
      : name === "Land" || name === "SoftLand" || name === "Jump"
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
      const a = mixer.clipAction(lookup.get(key)!);
      const once =
        key === "Jump" ||
        key === "Start" ||
        key === transient ||
        key === "Reach";
      a.reset()
        .setLoop(once ? T.LoopOnce : T.LoopRepeat, once ? 1 : Infinity)
        .setEffectiveWeight(0)
        .play();
      a.clampWhenFinished = once;
      if (westNPC && key === "Talk") {
        // Different phrases from the same capture, with room for a full turn.
        a.time =
          ((start * 0.73 + phrase++ * 0.381966) % 1) *
          Math.max(0, a.getClip().duration - 2.7);
      }
      if (key === standing) a.time = start % a.getClip().duration;
      if (cyclic(key)) {
        a.time = T.MathUtils.euclideanModulo(
          phase * a.getClip().duration - dt,
          a.getClip().duration,
        );
      }
      playing.set(key, a);
    }
    let dominant = -1;
    let selected: T.AnimationAction | undefined;
    for (const [key, a] of playing) {
      const target = goal.get(key) ?? 0;
      const amount = T.MathUtils.lerp(a.weight, target, alpha);
      if (target === 0 && amount < 0.0005) {
        a.stop();
        playing.delete(key);
        continue;
      }
      if (amount > dominant) {
        dominant = amount;
        selected = a;
        const take = key;
        root.userData.motionTake = take;
        root.userData.motionSource = kalaMotion.sources[take]?.join("+");
      }
      a.setEffectiveWeight(amount);
      a.setEffectiveTimeScale(1);
    }
    root.userData.motion = name === "SoftLand" ? "Land" : name;
    mixer.update(dt);
    root.userData.takeSeconds = selected?.time;
  }
  return {
    speech(dt: number, speaking: boolean) {
      mouth?.update(dt, speaking);
    },
    get recovering() {
      return groundedReaction();
    },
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
      // Talk already owns both arms and the chest (the same take as Converse).
      if (westNPC && name === "Converse" && root.userData.motion === "Talk")
        name = undefined;
      if (!overlay && name) overlay = layers(root, start);
      overlay?.update(dt, name, progress, mirror);
    },
    reset() {
      overlay?.reset();
      mouth?.reset();
      phrase = 0;
      root.userData.sourceRun = false;
      root.userData.cadenceTake = undefined;
      current = "Idle";
      actingLayer.restore();
      correction?.reset();
      inertia?.reset();
      phase = start % 1;
      root.userData.stridePhase = phase;
      transient = undefined;
      priorSpeed = air = remaining = cooldown = launch = 0;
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
      _run = false,
    ) {
      // Fold is a supported lean. Free-standing residents need planted feet.
      if (westNPC && (gesture === "Stroll" || gesture === "Fold")) gesture = undefined;
      const velocity = typeof travel === "number" ? undefined : travel;
      const lateral = typeof travel === "number" ? travel : 0;
      overlay?.restore();
      actingLayer.restore();
      correction?.restore();
      inertia?.restore();
      cooldown = Math.max(0, cooldown - dt);
      if (transient && (remaining -= dt) <= 0) {
        const down = transient === "Down",
          forward = transient === "FallForward";
        transient = undefined;
        if (down) react("RecoverForward");
        if (forward) react("Rise");
      }
      if (!ground) {
        apex = air ? Math.max(apex, root.position.y) : root.position.y;
        air += dt;
        if (!groundedReaction()) transient = undefined;
      } else if (air > 0) {
        if (air > 0.26 && !gesture)
          react(
            apex - root.position.y > 1.65
              ? "ImpactLand"
              : air < 0.54
                ? "SoftLand"
                : "Land",
          );
        air = 0;
      }
      if (
        gesture === "Sit" ||
        (transient === "Start" && speed < 0.2) ||
        (transient === "SlowStop" && speed > 0.3)
      )
        transient = undefined;
      if (gesture === "Sit" || (gesture && !groundedReaction()))
        transient = undefined;
      if (
        speed > 0.26 &&
        ((transient === "Stop" &&
          (remaining < 0.35 || speed > priorSpeed + 0.035)) ||
          transient?.startsWith("Turn") ||
          (velocity && transient?.startsWith("Bank")) ||
          ((transient === "Land" || transient === "SoftLand") &&
            remaining < 0.22) ||
          (transient === "Brace" && speed > 2 && remaining < 0.32))
      )
        transient = undefined;
      if (westNPC && gesture === "Carry" && speed < 0.19) gesture = undefined;
      const accelerating = priorSpeed < 0.19 && speed >= 0.19;
      priorSpeed = speed;
      current = gaitFor(speed, ground);
      // The legacy Walk slot holds the jog. Stroll is the full walking stride.
      const locomotion =
        !ground && air > 0.33 && apex - root.position.y > 0.98
          ? apex - root.position.y > 2.25
            ? "AirDrop"
            : "AirDrift"
          : current === "Idle"
            ? idle
            : current === "Walk" && strideGait(speed) === "walk"
              ? "Stroll"
              : current;
      // Formal and Stroll are strides, even when played at zero speed.
      if (speed < 0.19 && (gesture === "Formal" || gesture === "Stroll"))
        gesture = undefined;
      const name =
        transient && groundedReaction()
          ? transient
          : (gesture ?? transient ?? locomotion);
      mouth?.update(dt, name === "Talk");
      const gait =
        ground &&
        (!gesture || gesture === "Stroll") &&
        !transient &&
        speed >= 0.19;
      const local = velocity && localVelocity(velocity, root.rotation.y);
      const localZ = local?.forward ?? 0;
      const side = local ? local.right / Math.max(0.19, speed) : lateral;
      const reverse = velocity?.control
        ? 0
        : backward
          ? 1
          : T.MathUtils.smoothstep(-localZ / Math.max(0.12, speed), 0.12, 0.98);
      const forwardTake =
        westNPC && gait && !backward && reverse < 0.12 && Math.abs(side) < 0.35
          ? tiers[speedTier(speed)]
          : undefined;
      launch =
        !gait || reverse > 0.25 || Math.abs(side) > 0.6
          ? 0
          : accelerating && speed < 1.7
            ? 0.36
            : Math.max(0, launch - dt);
      if (gait || name === "Carry" || name === "Formal") {
        if (contact !== undefined && contact >= 0) {
          if (contact + 0.5 < phase % 1) phase += 1;
          phase = (Math.floor(phase) + contact) % 3;
        } else
          phase = (phase + dt * strideRate(speed, reggie, forwardTake)) % 3;
      }
      // Legacy scenes supply a signed axis. Free roam supplies world velocity
      // and uses the continuous eight-way pose correction below.
      const take =
        gait && lateral
          ? (speed < 2 ? "Step" : "Strafe") + (lateral < 0 ? "L" : "R")
          : gait && backward && speed >= 2
            ? "ReverseJog"
            : gait && backward && speed < 0.66
              ? "CarefulBackstep"
              : reverse > 0.5 && name === "Stroll"
                ? "Backstep"
                : name;
      const active = velocity?.control && ground && !transient && !gesture;
      const travelTake =
        forwardTake ?? (active && gait ? tiers[speedTier(speed)] : undefined);
      const hurt = active
        ? T.MathUtils.clamp(velocity.control?.hurt ?? 0, 0, 1)
        : 0;
      const cadence =
        name === "Carry" || name === "Formal"
          ? name
          : hurt > 0.5 && lookup.has("HurtWalk")
            ? speed > 1.85
              ? "HurtRun"
              : "HurtWalk"
            : travelTake;
      root.userData.cadenceTake = cadence;
      blend(dt, take, gait, speed, reverse, false, side, hurt, travelTake);
      // The locomotion FBXs already contain the complete body pose. Keep the
      // mixer transition, then leave every sampled joint and root track alone.
      const sourceRun = !!(
        travelTake &&
        speed >= 1.05 &&
        !hurt &&
        runRoots[travelTake] &&
        velocity?.control &&
        Math.hypot(velocity.control.x, velocity.control.z) > 0.3
      );
      root.userData.sourceRun = sourceRun;
      if (sourceRun) {
        inertia?.reset();
        correction ??= directionalPose(root);
        correction.reset();
        correction.trackTravel(velocity!);
        root.userData.direction = "forward";
        root.userData.stridePhase = phase;
        return;
      }
      if (active) {
        inertia ??= inertialPose(root);
        inertia.apply(dt, travelTake ?? standing);
      } else inertia?.reset();
      if (
        velocity &&
        ground &&
        (active ||
          gait ||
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
      actingLayer.update(
        dt,
        speed,
        phase,
        ground && !gesture && (!transient || transient === "Stop"),
        velocity?.control?.gaze ?? 0,
      );
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
