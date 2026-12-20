import { AnimationClip, Euler, Quaternion, QuaternionKeyframeTrack, Vector3 } from "three";
import { handSides } from "./humanoid-rig";
import type { FingerName, HandSide, HumanoidRig, JointDefinition } from "./humanoid-rig";
import { gestures, sharedLocomotion } from "./locomotion";
import type { Gait, Gesture } from "./locomotion";
import bindings from "./ual-hand-bindings.json";

const fingers = Object.keys(bindings.fingers) as FingerName[];
const scale = 0.64;

function fingerSegments(side: HandSide, finger: FingerName) {
  const { mount, lengths } = bindings.fingers[finger];
  const [across, forward, spread] = mount as [number, number, number];
  const facing = side === "L" ? 1 : -1;
  const thumb = finger === "thumb";
  const direction = new Vector3(thumb ? facing * 0.37 : 0.07 * facing, -1, thumb ? -0.42 : 0.05).normalize();
  return {
    first: `${finger}1${side}` as const,
    second: `${finger}2${side}` as const,
    third: `${finger}3${side}` as const,
    mount: [across * facing * scale, -forward * scale, -spread * scale] as const,
    offsets: lengths.map((length) => direction.clone().multiplyScalar(length * scale)),
  };
}

export const protagonistHandJoints = handSides.flatMap((side) => fingers.flatMap((finger): JointDefinition[] => {
  const { first, second, third, mount, offsets } = fingerSegments(side, finger);
  return [
    [first, `hand${side}`, mount],
    [second, first, offsets[0]!.toArray()],
    [third, second, offsets[1]!.toArray()],
  ];
}));

export function handDigits(rig: HumanoidRig, side: HandSide) {
  return fingers.map((finger, index) => {
    const { first, second, third, offsets } = fingerSegments(side, finger);
    const last = rig.position(third);
    return {
      joints: [first, second, third] as const,
      points: [rig.position(first), rig.position(second), last, last.clone().add(offsets[2]!)],
      radius: [0.0126, 0.0091, 0.0095, 0.0087, 0.0075][index]!,
    };
  });
}

function fingerTracks(times: number[], curls: number[]) {
  return handSides.flatMap((side) => fingers.flatMap((finger, digit) => {
    const { first, second, third } = fingerSegments(side, finger);
    const facing = side === "L" ? 1 : -1;
    return [first, second, third].map((joint, segment) => {
      const bend = (finger === "thumb" ? 0.41 : 1 + (digit - 2) * 0.08) * [0.55, 1, 0.64][segment]!;
      const poses = curls.flatMap((curl) => new Quaternion().setFromEuler(new Euler(
        finger === "thumb" ? curl * 0.21 : 0, 0, curl * bend * facing,
      )).toArray());
      return new QuaternionKeyframeTrack(`${joint}.quaternion`, times, poses);
    });
  }));
}

function withHands(gait: Gait | Gesture, curls: number[]) {
  const base = { ...sharedLocomotion, ...gestures }[gait];
  const times = curls.map((_, index) => index * base.duration / (curls.length - 1));
  return new AnimationClip(base.name, base.duration, [...base.tracks, ...fingerTracks(times, curls)]);
}

export const protagonistLocomotion = {
  Idle: withHands("Idle", [0.21, 0.30, 0.17, 0.21]),
  Walk: withHands("Walk", [0.38, 0.32, 0.38]),
  Run: withHands("Run", [0.73, 0.66, 0.73]),
  Jump: withHands("Jump", [0.32, 0.05, 0.24]),
} satisfies Record<Gait, AnimationClip>;

export const protagonistGestures = {
  Talk: withHands("Talk", [0.24, 0.09, 0.36, 0.17, 0.24]),
  Fold: withHands("Fold", [0.35, 0.38, 0.35]),
  Nod: withHands("Nod", [0.21, 0.32, 0.21]),
  Reach: withHands("Reach", [0.16, 0.05, 0.76, 0.16]),
  Sit: withHands("Sit", [0.34, 0.31, 0.34]),
  Stroll: withHands("Stroll", [0.28, 0.35, 0.28]),
  Formal: withHands("Formal", [0.37, 0.4, 0.37]),
  Carry: withHands("Carry", [0.48, 0.5, 0.48]),
} satisfies Record<Gesture, AnimationClip>;

export const handArticulation = new AnimationClip("Hand articulation", 3.2, [
  ...fingerTracks([0, 0.65, 1.5, 2.1, 2.75, 3.2], [0.05, 0.05, 1.21, 1.21, 0.05, 0.05]),
  ...handSides.flatMap((side) => {
    const facing = side === "L" ? 1 : -1;
    return [
      new QuaternionKeyframeTrack(`shoulder${side}.quaternion`, [0, 3.2],
        Array(2).fill(new Quaternion().setFromEuler(new Euler(-0.10, 0, -0.50 * facing)).toArray()).flat()),
      new QuaternionKeyframeTrack(`elbow${side}.quaternion`, [0, 3.2],
        Array(2).fill(new Quaternion().setFromEuler(new Euler(0.92, 0, 0)).toArray()).flat()),
    ];
  }),
]);
