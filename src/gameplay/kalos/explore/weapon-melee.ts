import { Euler, MathUtils, Quaternion, Vector3 } from "three";
import { weaponSockets, westActive } from "../../kalagun/cast/kalos-rig";
import type { PoseLayer } from "./pose";
import type { Group } from "three";

const {smoothstep: ease, lerp} = MathUtils;
const V = Vector3;
const forward = new V(0,0,-1);

// Frame numbers in the original 30 Hz performance. Trim the long wait
// at either end and keep the authored acceleration through impact.
const shots = {
  Swing: {role:"BatSlash", start:7, span:24, first:17.7, last:20},
  Baton: {role:"BatonSlash", start:8, span:20, first:17.4, last:18.9},
} as const;
export function slash(move?: string) {
  return westActive && (move === "Swing" || move === "Baton") ? shots[move] : undefined;
}
type Shot = (typeof shots)[keyof typeof shots];
const frame = (shot: Shot, t: number) => shot.start + shot.span * t;
const envelope = (t: number) => ease(t,0,.24) * (1-ease(t,.68,.98));

export function playSlash(root: Group, layer: PoseLayer, shot: Shot, t: number) {
  const last = weaponSockets[shot.role]!.length-1;
  layer.body.sample(root, shot.role, frame(shot,t)/last, envelope(t));
}

function capturedGrip(shot: Shot, t: number) {
  const track = weaponSockets[shot.role]!;
  const f = frame(shot,t);
  const a = track[Math.floor(f)]!, b = track[Math.ceil(f)]!;
  const sample = (i: number) => lerp(a[i]!,b[i]!,f%1)/10000;
  const grip = new V(sample(0),sample(1),sample(2));
  const axis = new V(sample(3),sample(4),sample(5)).normalize();
  const w = envelope(t);
  const bat = shot.role === "BatSlash";
  const ready = bat ? new V(.20,1.19,-.34) : new V(.32,1.03,-.24);
  const carry = bat ? new V(.40,.87,-.29) : new V(.64,.48,-.60);
  // Blend directions rather than Euler angles as the shaft crosses the
  // shoulder. The visible prop and the fixed-step contact use the same keys.
  const aim = new Quaternion().setFromUnitVectors(carry.normalize(),axis);
  const shaft = carry.applyQuaternion(new Quaternion().slerp(aim,w));
  return {grip:ready.lerp(grip,w), rotation:new Quaternion().setFromUnitVectors(forward,shaft)};
}

export function meleePose(kind: string, t: number) {
  const shot = slash(kind === "swing" ? "Swing" : kind === "baton" ? "Baton" : undefined);
  if (shot) return capturedGrip(shot,t);
  // Pulse knuckles and historical installs without the private sword takes.
  const pulse = kind === "pulse";
  const stroke = ease(t,.09,.5) * (1-ease(t,.52,1));
  const sweep = ease(t,0,.17) * (1-ease(t,.67,1));
  const angle = lerp(-.23,-.89 + 1.78*ease(t,.17,.67),sweep);
  const grip = new V(.245-.155*stroke,1.05+.19*stroke,-.28-(pulse?.43:.25)*stroke);
  return {grip,rotation:new Quaternion().setFromEuler(new Euler(pulse ? 0 : .94*(1-stroke),angle,0,"YXZ"))};
}
