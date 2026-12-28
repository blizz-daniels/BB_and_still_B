import { kalosRig } from "../../kalagun/cast/kalos-rig";
import * as T from "three";
import { boneNames } from "../../kalagun/cast/model";
import { validateCabin, type MotionPack } from "../../kalagun/cast/motion-pack";
import { solve } from "./contact";
import { boardSeconds } from "./boarding";
import type { Cabin } from "../models/cabin";

const pack = import.meta.glob<MotionPack>(
  "../../kalagun/cast/cabin.local.json",
  { eager: true, import: "default" },
)["../../kalagun/cast/cabin.local.json"] ?? kalosRig.cabin;
if (pack) validateCabin(pack);
const V = T.Vector3,
  Q = T.Quaternion,
  s = T.MathUtils.smoothstep,
  lerp = T.MathUtils.lerp;
export const travelSeconds = pack ? 4.95 : boardSeconds;
export const hasCabinTakes = !!pack;
function decode(name: string) {
  const clip = pack!.clips[name]!;
  const data = new DataView(
    Uint8Array.from(atob(clip.keys), (c) => c.charCodeAt(0)).buffer,
  );
  let offset = 0;
  const word = () => {
    const v = data.getInt16(offset, true);
    offset += 2;
    return v;
  };
  return Array.from({ length: clip.frames + 1 }, () => ({
    pos: new V(word(), word(), word()).multiplyScalar(0.001),
    rot: boneNames.map(() => new Q(word(), word(), word(), word()).normalize()),
  }));
}
const takes = pack
  ? { enter: decode("Enter"), exit: decode("Exit") }
  : undefined;
export function doorTravel(time: number, exit: boolean) {
  // Source seconds, including the first step up to the handle and the
  // separate closing pull after the second leg clears the rocker.
  const t =
    (T.MathUtils.clamp(time / travelSeconds, 0, 1) * (exit ? 174 : 164)) / 30;
  const door = exit
    ? s(t, 0.72, 1.63) - s(t, 3.58, 4.45)
    : s(t, 1.04, 1.92) - s(t, 3.55, 4.32);
  const inside = exit ? 1 - s(t, 1.7, 2.48) : s(t, 2.26, 3.14);
  const grip = exit ? 1 - s(t, 0.08, 0.56) : s(t, 4.39, 4.89);
  return { t, door, inside, grip };
}

export function carTake(root: T.Group) {
  if (!takes) return;
  const bones = boneNames.map((n) => root.getObjectByName(n)!);
  const sway = root.getObjectByName("sway")!;
  const base = bones.map(() => new Q()),
    drift = new V(),
    q = new Q();
  let applied = false,
    look = 0;
  function restore() {
    if (!applied) return;
    bones.forEach((b, i) => b.quaternion.copy(base[i]!));
    sway.position.copy(drift);
    applied = false;
  }
  return {
    restore,
    apply(
      frame: T.Group,
      c: Cabin,
      seat: T.Vector3,
      door: T.Mesh,
      time: number,
      exit: boolean,
      outside: T.Vector3,
      angle: number,
      dt: number,
      driver: boolean,
      steer = 0,
      reverse = false,
      paired = false,
    ) {
      const { t, door: open, inside, grip } = doorTravel(time, exit);
      const frames = exit ? takes.exit : takes.enter;
      const f = Math.min(frames.length - 1, t * 30),
        index = Math.floor(f);
      const a = frames[index]!,
        b = frames[Math.min(index + 1, frames.length - 1)]!;
      const motion = new V().lerpVectors(a.pos, b.pos, f - index);
      const sign = driver ? 1 : -1;
      const blend = exit ? 1 - s(t, 5.34, 5.8) : s(t, 0, 0.36);
      const out = exit ? s(t, 4.21, 5.8) : 1 - s(t, 0, 0.94);
      const edge = door.userData.grip as T.Vector3;
      const handleZ = -(door.position.z + edge.z);
      const handleX = Math.abs(door.position.x + edge.x);
      const crossing = exit ? s(t, 1.67, 2.98) : 1 - s(t, 1.58, 2.64);
      const x =
        seat.x +
        sign *
          (motion.x * 0.86 +
            (handleX + 0.466 - Math.abs(seat.x) - 1.17) * crossing);
      // Delay the step past the latch until the hips and trailing knee
      // are outside the pillar. Keep the source turn and stride intact.
      const clear = s(Math.abs(x), handleX + 0.095, handleX + 0.42);
      const sweep = exit ? s(t, 2.39, 3.35) * (1 - s(t, 3.64, 4.42)) : 0;
      const lane =
        lerp(
          seat.z + motion.z * 0.81,
          handleZ + 0.26 + motion.z * 0.32,
          crossing,
        ) -
        sweep * 0.536;
      const z = lerp(Math.min(lane, seat.z + 0.155), lane, clear);
      const hipY = lerp(
        outside.y + 0.88 + (motion.y - 1.028) * 0.83,
        seat.y + (motion.y - 0.878) * 0.58,
        inside,
      );
      root.position.set(x, hipY - bones[0]!.position.y, z);
      // Keep the hip below the upper jamb while the head traverses it.
      const tuck = exit
        ? s(t, 1.38, 2.02) - s(t, 2.31, 2.7)
        : s(t, 1.86, 2.28) - s(t, 2.41, 2.95);
      root.position.y -= tuck * Math.max(0, 1.705 - c.spec.liner - c.lift);
      // Stand up only once the head clears the upper door frame.
      if (exit)
        root.position.y -= 0.111 * s(t, 2.18, 2.58) * (1 - s(t, 2.76, 3.17));
      root.position.x = lerp(root.position.x, outside.x, out);
      root.position.z = lerp(root.position.z, outside.z, out);
      root.position.y = lerp(root.position.y, outside.y, 1 - blend);
      root.scale.setScalar(1);
      root.rotation.set(0, angle * (1 - blend), 0);
      drift.copy(sway.position);
      sway.position.multiplyScalar(1 - blend);
      applied = true;
      bones.forEach((bone, i) => {
        const j = driver && i >= 6 ? (i < 14 ? i + 8 : i - 8) : i;
        q.slerpQuaternions(a.rot[j]!, b.rot[j]!, f - index);
        if (driver) q.set(q.x, -q.y, -q.z, q.w);
        base[i]!.copy(bone.quaternion);
        if (i === 0 && blend < 1) {
          // Approach and take can straddle ±π. Blend the pelvis in the
          // vehicle frame so two individually short turns cannot add up
          // to a full spin. Then return to the current root's local space.
          const facing = new Q().setFromAxisAngle(new V(0, 1, 0), angle);
          bone.quaternion
            .premultiply(facing)
            .slerp(q, blend)
            .premultiply(root.quaternion.clone().invert());
          return;
        }
        // Preserve the captured leg pose throughout driving. Passengers
        // relax their arms into the existing Rider layer instead of steering.
        const arm = (i >= 10 && i < 14) || i >= 18;
        bone.quaternion.slerp(
          q,
          blend *
            (1 -
              (!driver && arm ? grip : i === 4 || i === 5 ? grip * 0.27 : 0)),
        );
      });
      const rotation = frame.getWorldQuaternion(new Q());
      const turn = T.MathUtils.clamp(steer * 1.55, -0.68, 0.68);
      const hand = exit
        ? s(t, 0.26, 0.71) * (1 - s(t, 1.15, 1.66)) +
          s(t, 3.28, 3.65) * (1 - s(t, 4.39, 4.67))
        : s(t, 0.56, 0.94) * (1 - s(t, 1.36, 1.81)) +
          s(t, 3.24, 3.59) * (1 - s(t, 4.24, 4.53));
      const inner = exit ? t < 2.4 : t > 2.5;
      for (const side of [1, -1]) {
        const i = side > 0 ? 6 : 14;
        const pole = new V(side * 0.6, -1, 0.12).applyQuaternion(rotation);
        if (hand > 0 && side === sign && (!paired || (!exit && inner))) {
          const target: T.Vector3 = (inner ? door.userData.pull : edge).clone();
          // Push against the trailing part of the open panel, sliding to
          // the exterior latch as the door swings back into reach.
          if (exit && !inner) target.z *= 1 - 0.135 * open;
          const goal = door.localToWorld(target);
          solve(bones[i + 5]!, bones[i + 6]!, bones[i + 7]!, goal, pole, hand);
        }
        if (driver && grip > 0) {
          const goal = c.wheel
            .clone()
            .add(
              new V(
                side * 0.17 * Math.cos(turn),
                side * 0.17 * Math.sin(turn),
                0.022,
              ),
            );
          solve(
            bones[i + 5]!,
            bones[i + 6]!,
            bones[i + 7]!,
            frame.localToWorld(goal),
            pole,
            grip,
          );
        }
        const foot = bones[i + 2]!;
        const ankle = frame.worldToLocal(foot.getWorldPosition(new V()));
        const across = 1 - s(Math.abs(ankle.x), handleX - 0.11, handleX + 0.15);
        const surface = lerp(outside.y, c.floor, across);
        const sill =
          1 - s(Math.abs(Math.abs(ankle.x) - handleX + 0.07), 0.05, 0.18);
        const minimum =
          lerp(
            surface,
            Math.max(c.spec.floor, c.spec.sill + 0.017) + 0.037,
            sill,
          ) +
          0.093 +
          0.032 * across;
        if (ankle.y < minimum) {
          ankle.y = minimum;
          solve(
            bones[i]!,
            bones[i + 1]!,
            foot,
            frame.localToWorld(ankle),
            new V(side * 0.21, 0.15, -1).applyQuaternion(rotation),
            blend,
          );
        }
      }
      look = T.MathUtils.damp(look, reverse ? 0.8 : steer * 0.34, 6, dt);
      if (driver) bones[5]!.rotateY(look * grip);
      return open;
    },
  };
}
