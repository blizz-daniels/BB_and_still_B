import { kalaMotion } from "../../kalagun/cast/kalos-rig";
import * as T from "three";
import { boneNames } from "../../kalagun/cast/model";
import { solve } from "./contact";
import type { creatorRig } from "../models/creator";
type Seat = NonNullable<ReturnType<typeof creatorRig>["driverSeat"]>;

const V = T.Vector3,
  Q = T.Quaternion,
  s = T.MathUtils.smoothstep,
  lerp = T.MathUtils.lerp;
function decode(name: string) {
  const clip = kalaMotion.cabin.clips[name]!;
  const raw = new DataView(
    Uint8Array.from(atob(clip.keys), (c) => c.charCodeAt(0)).buffer,
  );
  let cursor = 0;
  const next = () => {
    cursor += 2;
    return raw.getInt16(cursor - 2, true) / 20000;
  };
  const frames = Array.from({ length: clip.frames + 1 }, () => ({
    pos: new V(next(), next(), next()),
    rot: boneNames.map(() => new Q(next(), next(), next(), next()).normalize()),
  }));
  return {
    name,
    source: kalaMotion.sources[name]![0]!,
    ticks: clip.frames,
    frames,
  };
}
const sets = ["L", "R"].map((side) => ({
  open: decode("Open" + side),
  enter: decode("In" + side),
  shut: decode("Shut" + side),
  exit: decode("Out" + side),
  close: decode("Close" + side),
}));
const seats = [decode("Driver"), decode("Passenger")];
export const travelSeconds =
  (sets[0]!.open.ticks + sets[0]!.enter.ticks + sets[0]!.shut.ticks) / 60;

// A shared reservation clock drives the car and both passenger seats. Each side
// has its own source takes. Exit has a short seated lead-in and standing settle.
export function doorTravel(
  time: number,
  exit: boolean,
  driver = true,
  openCab = false,
) {
  const group = sets[driver ? 0 : 1]!;
  const t = T.MathUtils.clamp(time / travelSeconds, 0, 1);
  const { open, enter, shut, exit: out, close } = group;
  if (openCab) {
    const clip = exit ? out : enter;
    const u = T.MathUtils.clamp((time - (travelSeconds - clip.ticks / 60) / 2) * 60 / clip.ticks, 0, 1);
    return {
      t,
      door: 0,
      inside: exit ? 1 - s(u, 0.43, 0.95) : s(u, 0.07, 0.8),
      grip: exit ? 1 - s(u, 0, 0.19) : s(u, 0.83, 1),
      clip,
      tick: u * clip.ticks,
      u,
      group,
    };
  }
  const entryTicks = open.ticks + enter.ticks + shut.ticks;
  const exitTicks = out.ticks + close.ticks;
  // A shorter passenger or exit sequence has a lead-in and settle
  // inside the shared car reservation. Preserve every authored interval.
  const ticks = exit ? exitTicks : entryTicks;
  const lead = (travelSeconds * 60 - ticks) * (exit ? 0.32 : 0.5);
  const clock = T.MathUtils.clamp(time * 60 - lead, 0, ticks);
  const clip = exit
    ? clock < out.ticks
      ? out
      : close
    : clock < open.ticks
      ? open
      : clock < open.ticks + enter.ticks
        ? enter
        : shut;
  const tick = Math.max(
    0,
    clock -
      (exit
        ? clip === out
          ? 0
          : out.ticks
        : clip === open
          ? 0
          : clip === enter
            ? open.ticks
            : open.ticks + enter.ticks),
  );
  const u = tick / clip.ticks;
  const door = exit
    ? s(clock, 1, out.ticks * 0.36) -
      s(clock, out.ticks + close.ticks * 0.12, out.ticks + close.ticks * 0.78)
    : s(clock, open.ticks * 0.17, open.ticks * 0.94) -
      s(
        clock,
        open.ticks + enter.ticks + shut.ticks * 0.14,
        entryTicks - shut.ticks * 0.13,
      );
  const grip = exit
    ? 1 - s(clock, 0, out.ticks * 0.19)
    : s(clock, entryTicks - shut.ticks * 0.28, entryTicks);
  const inside = exit
    ? 1 - s(clock, 0.43 * out.ticks, 0.95 * out.ticks)
    : s(clock, open.ticks + 0.07 * enter.ticks, open.ticks + 0.8 * enter.ticks);
  return { t, door, inside, grip, clip, tick, u, group };
}

export function carTake(root: T.Group) {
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
      c: Seat,
      seat: T.Vector3,
      door: T.Mesh | undefined,
      time: number,
      exit: boolean,
      outside: T.Vector3,
      angle: number,
      dt: number,
      driver: boolean,
      steer = 0,
      reverse = false,
      paired = false,
      rim?: T.Object3D,
      curbSide = false,
    ) {
      const {
        t,
        door: open,
        grip,
        clip,
        tick,
        u,
        group,
      } = doorTravel(time, exit, driver || curbSide, c.n === 9);
      const { frames } = clip;
      const index = Math.floor(tick);
      const a = frames[index]!,
        b = frames[Math.min(index + 1, frames.length - 1)]!;
      const f = tick;
      const motion = new V().lerpVectors(a.pos, b.pos, tick - index);
      const first = frames[0]!.pos,
        last = frames[frames.length - 1]!.pos;
      const sign = driver || curbSide ? 1 : -1;
      const blend = exit ? 1 - s(t, 0.885, 1) : s(t, 0, 0.156);
      const edge = door?.userData.grip as T.Vector3;
      const handleX = door
        ? Math.abs(door.position.x + edge.x)
        : "edge" in c
          ? c.edge
          : 0;
      const handleZ = door ? (door.userData.entryZ ?? -(door.position.z + edge.z)) : seat.z + 0.16;
      const entry = clip === group.enter,
        leaving = clip === group.exit;
      const transfer = entry || leaving;
      const incoming = clip === group.open;
      const seated = clip === group.shut;
      const distance = last.x - first.x;
      const crossing = transfer
        ? T.MathUtils.clamp((motion.x - first.x) / distance, 0, 1)
        : 0;
      const exterior = transfer
        ? entry
          ? 1 - crossing
          : crossing
        : seated
          ? 0
          : 1;
      // Map source root travel to the true door and H-point. The source side
      // is X-reflected because the vehicle rig faces -Z. Preserve the original
      // side step and duck rather than interpolating a generic standing pose.
      const edgeZ = handleZ + 0.16;
      const walk = exit ? s(t, 0.77, 1) : 1 - s(t, 0, 0.25);
      const approach = group.open.frames.at(-1)!.pos;
      const frameX = sign * (handleX + 0.425);
      const dx = transfer
        ? 0
        : incoming
          ? approach.x - motion.x
          : seated
            ? last.x - motion.x
            : first.x - motion.x;
      const dz = transfer
        ? motion.z - lerp(first.z, last.z, crossing)
        : incoming
          ? motion.z - approach.z
          : seated
            ? motion.z - last.z
            : motion.z - first.z;
      const x = lerp(seat.x, frameX, exterior) + dx * 0.78;
      const z = lerp(seat.z, edgeZ, exterior) + dz * 0.83;
      const hip = bones[0]!.position.y;
      const up = transfer
        ? motion.y - lerp(first.y, last.y, crossing)
        : incoming
          ? motion.y - approach.y
          : seated
            ? motion.y - last.y
            : motion.y - first.y;
      const stand = outside.y + hip;
      const drop = transfer ? Math.sin(Math.PI * u) : 0;
      const tuck = drop * Math.max(0, 1.63 - c.spec.liner - c.lift) * 0.58;
      const y = lerp(seat.y, stand, exterior) + up * 0.78 - tuck;
      root.position.set(
        lerp(x, outside.x, walk),
        lerp(outside.y, y - hip, blend),
        lerp(z, outside.z, walk),
      );
      root.userData.motionSource = String(clip.source);
      root.userData.motionTake = clip.name;
      if (!exit && t >= 1) {
        root.userData.motionTake = driver ? "Driver" : "Passenger";
        root.userData.motionSource = String(seats[driver ? 0 : 1]!.source);
      }
      root.scale.setScalar(1);
      root.rotation.set(0, angle * (1 - blend), 0);
      drift.copy(sway.position);
      sway.position.multiplyScalar(1 - blend);
      applied = true;
      bones.forEach((bone, i) => {
        const j = i >= 6 ? (i < 14 ? i + 8 : i - 8) : i;
        q.slerpQuaternions(a.rot[j]!, b.rot[j]!, f - index);
        // Close from the seat only on entry. On exit the standing close
        // starts at the final get-out pose. Ease only the short seams.
        if (entry && tick < 6)
          q.slerp(group.open.frames.at(-1)!.rot[j]!, 1 - s(tick, 0, 6));
        if (leaving && tick < 5)
          q.slerp(group.shut.frames.at(-1)!.rot[j]!, 1 - s(tick, 0, 5));
        // Ease into the actual chair take as the door latches. Keep it
        // underneath steering and the passenger upper body while riding.
        if (grip > 0) q.slerp(seats[driver ? 0 : 1]!.frames[0]!.rot[j]!, grip);
        q.set(q.x, -q.y, -q.z, q.w);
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
        // rest their hands on their lap instead of steering.
        const arm = (i >= 10 && i < 14) || i >= 18;
        bone.quaternion.slerp(
          q,
          blend * (1 - (arm || (i >= 1 && i <= 5) ? grip : 0)),
        );
      });
      // Shift the ribs before solving the hands. The wheel lives under
      // the reflected Creator shell, including its suspension travel.
      look = T.MathUtils.damp(look, driver ? (reverse ? .8 : steer*.34)
        : .22*(1-s(time,travelSeconds+.24,travelSeconds+1.38)),6,dt);
      if (driver) {
        bones[1]!.rotateX(-(.23+.125*Math.abs(steer)) * grip);
        bones[3]!.rotateZ(-steer*.115 * grip);
      }
      bones[3]!.rotateY(look*.33*grip);
      bones[5]!.rotateY(look*.78*grip);
      const rotation = frame.getWorldQuaternion(new Q());
      const turn = T.MathUtils.clamp(steer * 1.55, -0.68, 0.68);
      const inner = seated || leaving;
      const hand = incoming
        ? s(u, 0, 0.16) * (1 - s(u, 0.63, 0.92))
        : seated
          ? s(u, 0.06, 0.29) * (1 - s(u, 0.72, 0.97))
          : leaving
            ? s(u, 0, 0.11) * (1 - s(u, 0.22, 0.4))
            : entry
              ? 0
              : s(u, 0.07, 0.24) * (1 - s(u, 0.67, 0.84));
      for (const side of [1, -1]) {
        const i = side > 0 ? 6 : 14;
        const pole = new V(side * 0.6, -1, 0.12).applyQuaternion(rotation);
        if (
          door &&
          hand > 0 &&
          side === sign &&
          (!paired || (!exit && inner))
        ) {
          const target: T.Vector3 = (inner ? door.userData.pull : edge).clone();
          // Push against the trailing part of the open panel, sliding to
          // the exterior latch as the door swings back into reach.
          if (exit && !inner) target.z *= 1 - 0.135 * open;
          const goal = door.localToWorld(target);
          solve(bones[i + 5]!, bones[i + 6]!, bones[i + 7]!, goal, pole, hand);
        }
        // As the hips drop, guide the inside hand towards the wheel
        // (or lap) and let the door hand trail the sill until the pull.
        // Blend the wrist position first so a raised source elbow cannot
        // arc over the head between the entry and door-closing takes.
        if (!exit && (entry || seated) && grip < 1) {
          const outer = side === sign;
          const settle = entry ? s(u, .36, .61) : 1;
          const influence = settle * (outer ? 1 - hand : 1);
          if (influence > 0) {
            const shoulder = bones[i + 5]!, wrist = bones[i + 7]!;
            const start = frame.worldToLocal(shoulder.getWorldPosition(new V()));
            const point = frame.worldToLocal(wrist.getWorldPosition(new V()));
            const rest = start.clone().add(outer
              ? new V(side * .16, -.26, -.19)
              : new V(side * .025, -.21, -.34));
            if (driver) rest.lerp(c.wheel.clone().add(new V(side * .174, -.05, .08)), grip);
            else rest.lerp(seat.clone().add(new V(side * .165, .144, -.29)), grip);
            point.lerp(rest, influence);
            solve(shoulder, bones[i + 6]!, wrist, frame.localToWorld(point), pole, influence);
          }
        }
        if (driver && grip > 0) {
          const goal = rim ? rim.localToWorld(new V(-side*.174,0,0)) :
            frame.localToWorld(c.wheel.clone().add(new V(side*.174*Math.cos(turn),
              side*.174*Math.sin(turn),0)));
          const wrist=bones[i+7]!;
          const toward=goal.clone().sub(bones[i+5]!.getWorldPosition(new V())).normalize();
          solve(bones[i+5]!,bones[i+6]!,wrist,goal.clone().addScaledVector(toward,-.078),pole,grip);
          const axis=wrist.position.clone().normalize().applyQuaternion(wrist.getWorldQuaternion(new Q()));
          const to=goal.sub(wrist.getWorldPosition(new V())).normalize();
          const parent=wrist.parent!.getWorldQuaternion(new Q());
          const adjust=new Q().setFromUnitVectors(axis,to);
          wrist.quaternion.premultiply(parent.clone().invert().multiply(new Q().slerp(adjust,grip)).multiply(parent));
        }
        if(!driver && grip>0){
          const lap=seat.clone().add(new V(side*.165,.144,-.29));
          solve(bones[i+5]!,bones[i+6]!,bones[i+7]!,frame.localToWorld(lap),pole,grip);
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

      return open;
    },
  };
}
