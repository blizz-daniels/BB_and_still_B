import {
  AnimationClip, AnimationMixer, Euler, LoopOnce, LoopRepeat, Quaternion, QuaternionKeyframeTrack, VectorKeyframeTrack,
} from "three";
import type { AnimationAction, Object3D } from "three";
import type { Joint } from "./humanoid-rig";

export type Gait = "Idle" | "Walk" | "Run" | "Jump";

function rotation(joint: Joint, times: number[], poses: readonly (readonly [number, number, number])[]) {
  return new QuaternionKeyframeTrack(`${joint}.quaternion`, times, poses.flatMap(([x, y, z]) =>
    new Quaternion().setFromEuler(new Euler(x, y, z)).toArray()));
}

function pitch(joint: Joint, times: number[], values: number[]) {
  return rotation(joint, times, values.map((x) => [x, 0, 0]));
}

function pelvis(times: number[], heights: number[]) {
  return new VectorKeyframeTrack("pelvis.position", times, heights.flatMap((y) => [0, 0.91 + y, 0]));
}

function stride(name: "Walk" | "Run", duration: number, distance: number, knee: number, lean: number) {
  const times = [0, 0.25, 0.5, 0.75, 1].map((phase) => phase * duration);
  const step = [distance, 0.07, -distance, -0.18, distance];
  const knees = [-0.17, -0.08, -knee * 0.4, -knee, -0.17];
  const feet = [0.095, -0.08, 0.11, -0.16, 0.095];
  const otherSide = (values: number[]) => [values[2]!, values[3]!, values[0]!, values[1]!, values[2]!];
  const arm = step.map((angle) => -angle * (name === "Run" ? 0.78 : 0.53));
  const elbow = name === "Run" ? 1.17 : 0.26;
  return new AnimationClip(name, duration, [
    pelvis(times, [0.012, name === "Run" ? 0.055 : 0.027, 0.012, name === "Run" ? 0.055 : 0.027, 0.012]),
    rotation("spine", times, [[-lean, 0.055, 0.045], [-lean, 0, 0], [-lean, -0.055, -0.045], [-lean, 0, 0], [-lean, 0.055, 0.045]]),
    pitch("hipL", times, step),
    pitch("hipR", times, otherSide(step)),
    pitch("kneeL", times, knees),
    pitch("kneeR", times, otherSide(knees)),
    pitch("footL", times, feet),
    pitch("footR", times, otherSide(feet)),
    rotation("shoulderL", times, arm.map((angle) => [angle - lean, 0, -0.105])),
    rotation("shoulderR", times, otherSide(arm).map((angle) => [angle - lean, 0, 0.105])),
    pitch("elbowL", times, [elbow, elbow + 0.18, elbow + 0.26, elbow + 0.09, elbow]),
    pitch("elbowR", times, [elbow + 0.26, elbow + 0.09, elbow, elbow + 0.18, elbow + 0.26]),
  ]);
}

const idleTimes = [0, 1.28, 2.7, 3.9];
const jumpTimes = [0, 0.19, 0.44, 0.72];

export const sharedLocomotion: Record<Gait, AnimationClip> = {
  Idle: new AnimationClip("Idle", 3.9, [
    pelvis(idleTimes, [0, 0.012, 0.005, 0]),
    rotation("spine", idleTimes, [[0.01, 0, -0.023], [0.035, 0.035, 0.018], [0.005, 0, 0.012], [0.01, 0, -0.023]]),
    rotation("head", idleTimes, [[0, 0.02, 0], [-0.012, -0.09, -0.016], [0.02, 0.115, 0.035], [0, 0.02, 0]]),
    rotation("shoulderL", idleTimes, [[0.04, 0, -0.115], [0.11, 0, -0.133], [0.07, 0, -0.101], [0.04, 0, -0.115]]),
    rotation("shoulderR", idleTimes, [[0.035, 0, 0.115], [0.045, 0, 0.105], [0.09, 0, 0.147], [0.035, 0, 0.115]]),
    pitch("elbowL", idleTimes, [0.23, 0.26, 0.22, 0.23]),
    pitch("elbowR", idleTimes, [0.19, 0.22, 0.20, 0.19]),
  ]),
  Walk: stride("Walk", 0.78, 0.58, 0.92, 0.045),
  Run: stride("Run", 0.59, 0.97, 1.43, 0.18),
  Jump: new AnimationClip("Jump", 0.72, [
    pelvis(jumpTimes, [-0.04, 0.015, 0.035, -0.065]),
    pitch("spine", jumpTimes, [-0.15, -0.23, -0.11, -0.23]),
    pitch("hipL", jumpTimes, [0.17, 0.62, 0.45, 0.29]),
    pitch("hipR", jumpTimes, [0.14, 0.20, 0.42, 0.29]),
    pitch("kneeL", jumpTimes, [-0.53, -0.84, -0.60, -0.59]),
    pitch("kneeR", jumpTimes, [-0.50, -0.73, -0.61, -0.59]),
    pitch("shoulderL", jumpTimes, [0.43, 0.88, 0.33, 0.12]),
    pitch("shoulderR", jumpTimes, [0.50, 0.77, 0.40, 0.09]),
    pitch("elbowL", jumpTimes, [0.68, 0.87, 0.52, 0.4]),
    pitch("elbowR", jumpTimes, [0.68, 0.80, 0.64, 0.4]),
  ]),
};

const gaits = Object.keys(sharedLocomotion) as Gait[];

export function gaitFor(speed: number, grounded: boolean): Gait {
  if (!grounded) return "Jump";
  if (speed < 0.19) return "Idle";
  return speed < 3.9 ? "Walk" : "Run";
}

export function animateProtagonist(root: Object3D, idleStart = 0, clips = sharedLocomotion) {
  const mixer = new AnimationMixer(root);
  const actions = Object.fromEntries(gaits.map((gait) => {
    const action = mixer.clipAction(clips[gait]);
    action.setLoop(gait === "Jump" ? LoopOnce : LoopRepeat, gait === "Jump" ? 1 : Infinity);
    action.clampWhenFinished = gait === "Jump";
    action.setEffectiveWeight(gait === "Idle" ? 1 : 0);
    action.play();
    return [gait, action] as const;
  })) as Record<Gait, AnimationAction>;
  actions.Idle.time = idleStart;
  let current: Gait = "Idle";
  const weights: Record<Gait, number> = { Idle: 1, Walk: 0, Run: 0, Jump: 0 };

  return {
    get gait() { return current; },
    reset() {
      current = "Idle";
      for (const gait of gaits) {
        weights[gait] = gait === "Idle" ? 1 : 0;
        actions[gait].reset().setEffectiveWeight(weights[gait]).play();
      }
      actions.Idle.time = idleStart;
      mixer.update(0);
    },
    update(seconds: number, speed: number, grounded: boolean) {
      const next = gaitFor(speed, grounded);
      if (next === "Jump" && current !== "Jump") actions.Jump.reset().play();
      current = next;
      const smoothing = 1 - Math.exp(-16 * seconds);
      for (const gait of gaits) {
        weights[gait] += ((gait === current ? 1 : 0) - weights[gait]) * smoothing;
        actions[gait].setEffectiveWeight(weights[gait]);
      }
      actions.Walk.setEffectiveTimeScale(Math.max(0.48, Math.min(speed / 2.7, 1.35)));
      actions.Run.setEffectiveTimeScale(Math.max(0.6, Math.min(speed / 5.3, 1.24)));
      mixer.update(seconds);
    },
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}
