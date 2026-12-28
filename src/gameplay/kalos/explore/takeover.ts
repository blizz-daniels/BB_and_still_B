import { accent } from "../../kalagun/cast/layers";
import * as T from "three";
import { solve } from "./contact";

const V = T.Vector3,
  Q = T.Quaternion,
  s = T.MathUtils.smoothstep,
  mix = T.MathUtils.lerp;
const up = new V(0, 1, 0);
export const releaseAt = 3.68;

// Seconds on a single timeline. The latch is released before the second
// contact starts. Both roles share this clock even when a frame is skipped.
export function takeoverPhase(t: number) {
  const span = (a: number, b: number, c: number, d: number) =>
    s(t, a, b) * (1 - s(t, c, d));
  return {
    latch: span(0.16, 0.54, 1.03, 1.29),
    open: s(t, 0.64, 1.36),
    notice: span(0.37, 0.86, 1.52, 1.94),
    catchArm: span(1.39, 1.91, 2.34, 2.69),
    pull: s(t, 1.97, 2.61),
    stagger: span(2.24, 2.74, 2.84, 3.55),

    // Normalized exit time, held for the shared arm contact.
    source:
      0.0724 * s(t, 0.44, 1.06) +
      0.2207 * s(t, 0.99, 1.7) +
      0.2259 * s(t, 1.66, 2.54) +
      0.481 * s(t, 2.46, releaseAt),
  };
}
export function sharedDoor(normal: number, progress: number) {
  return progress < 0.5 ? 1 : normal;
}
// Skip the second reach for a closed handle. Preserve the slower seat
// pivot and final pull on the interior grip.
export function entryTime(elapsed: number, duration: number) {
  const cut = duration * 0.335;
  const quick = Math.min(0.68, cut);
  return elapsed < quick
    ? (elapsed * cut) / quick
    : cut + (elapsed - quick) * 1.17;
}

function joints(root: T.Group) {
  const bone = (n: string) => root.getObjectByName(n)!;
  const spine = bone("lowerSpine"),
    chest = bone("chest"),
    head = bone("head");
  const limbs = ["R", "L"].map((side) => ({
    shoulder: bone("shoulder" + side),
    elbow: bone("elbow" + side),
    wrist: bone("hand" + side),
    hip: bone("hip" + side),
    knee: bone("knee" + side),
    foot: bone("foot" + side),
  }));
  const all = [spine, chest, head, ...limbs.flatMap((l) => Object.values(l))];
  const saved = all.map(() => new Q());
  const overlay = new Map<T.Object3D, T.Quaternion>();
  let active = false;
  return {
    spine,
    chest,
    head,
    limbs,
    overlay,
    save() {
      all.forEach((b, i) => saved[i]!.copy(b.quaternion));
      active = true;
    },
    restore() {
      for (const [b, q] of overlay) b.quaternion.copy(q);
      overlay.clear();
      if (active) all.forEach((b, i) => b.quaternion.copy(saved[i]!));
      active = false;
    },
  };
}

export function pairedMotion(
  charles: T.Group,
  driver: T.Group,
  frame: T.Group,
  hinge: { door: T.Mesh; angle: number },
  landing: T.Vector3,
) {
  const lead = joints(charles),
    other = joints(driver),
    door = hinge.door;
  const point = (b: T.Object3D) => b.getWorldPosition(new V());
  const world = (v: T.Vector3) => frame.localToWorld(v);
  const initial = frame.worldToLocal(point(charles));
  const rotation = frame.getWorldQuaternion(new Q());
  const initialYaw = new T.Euler().setFromQuaternion(
    rotation.clone().invert().multiply(charles.quaternion),
    "YXZ",
  ).y;
  const grip = door.userData.grip as T.Vector3;
  const latch = frame.worldToLocal(door.localToWorld(grip.clone()));
  const origin = frame.worldToLocal(point(door));
  const arc = (open: number) =>
    latch
      .clone()
      .sub(origin)
      .applyAxisAngle(up, open * T.MathUtils.degToRad(hinge.angle))
      .add(origin);
  const startFeet = lead.limbs.map((l) => frame.worldToLocal(point(l.foot)));
  const x = latch.x,
    z = latch.z;
  const aim = (side: number) =>
    new V(side * 0.26, -1, 0.29).applyQuaternion(frame.quaternion);
  const position = (t: number) => {
    const p = takeoverPhase(t);
    // Start behind the sweep. Follow the edge just until the panel has
    // enough momentum to finish opening. Then move in towards the seat.
    const hand = arc(Math.min(0.55, p.open));
    const a = initial
      .clone()
      .lerp(new V(hand.x + 0.34, 0, hand.z + 0.29), s(t, 0, 0.57));
    a.lerp(new V(x + 0.37, 0, z + 0.13), s(t, 1.03, 1.76));
    a.lerp(new V(x + 0.76, 0, z + 0.59), p.pull);
    return a.lerp(new V(x + 0.47, 0, z + 0.26), s(t, 2.93, releaseAt));
  };
  const facing = (t: number) => {
    const face =
      1.08 -
      0.75 * s(t, 0.68, 1.21) +
      0.42 * s(t, 1.18, 1.79) -
      0.56 * s(t, 1.95, 2.61) +
      1.13 * s(t, 2.93, releaseAt);
    return (
      initialYaw +
      Math.atan2(Math.sin(face - initialYaw), Math.cos(face - initialYaw)) *
        s(t, 0, 0.51)
    );
  };
  // Footfalls alternate across four short shuffles. Each landing is
  // expressed in chassis space, independent of the animation sample rate.
  const footprints = lead.limbs.map((_, i) =>
    [0.57, 1.08, 1.79, 2.65, releaseAt].map((time, k) => {
      const offset = i === 0 ? 1 : -1;
      const p = position(time).add(
        new V(0.147 * offset, 0, -0.065 * offset).applyAxisAngle(
          up,
          facing(time),
        ),
      );
      // A sideways step begins with the foot nearest the direction of travel.
      const prior =
        k === 0 ? initial : position([0.57, 1.08, 1.79, 2.65][k - 1]!);
      const right = new V(1, 0, 0).applyAxisAngle(up, facing(time));
      const first = position(time).sub(prior).dot(right) * offset > 0;
      const end = time - (first ? 0.11 : 0);
      return { p, end };
    }),
  );
  return {
    restore() {
      lead.restore();
      other.restore();
    },
    position,
    driverPose(t: number) {
      const p = takeoverPhase(t);
      other.save();
      // The driver recoils against the pull. Preserve the underlying leg
      // transfer so each foot still clears the specific vehicle's sill.
      accent(
        driver,
        other.overlay,
        "Displaced",
        (t - 0.37) / 3.26,
        s(t, 0.47, 1.3) * (1 - s(t, 2.9, 3.62)) * 0.86,
        true,
      );
      // Brace, turn toward the open door, then take a catch step. Avoid
      // bringing the exit take's door-closing gesture back across the body.
      other.head.rotateY(-0.79 * p.notice + 0.28 * p.stagger);
      other.chest.rotateY(-0.29 * p.notice);
      other.spine.rotateX(-0.24 * p.catchArm - 0.38 * p.stagger);
      const stride = s(t, 2.31, 3.22);
      driver.position.x += 0.185 * s(t, 1.71, 2.32) * (1 - stride);
      driver.position.x = mix(driver.position.x, landing.x, stride);
      driver.position.z = mix(driver.position.z, landing.z, s(t, 2.61, 3.27));
      driver.position.y -= 0.115 * p.stagger;
      const rotation = frame.quaternion;
      other.limbs.forEach(({ shoulder, elbow, wrist, hip, knee, foot }, i) => {
        const side = i === 0 ? 1 : -1;
        const raised = s(t, 1.05, 1.7) * (1 - s(t, 3.07, 3.63));
        const target = point(shoulder).add(
          new V(
            0.32 + 0.13 * p.stagger,
            -0.1 - 0.15 * p.stagger,
            -side * (0.18 + 0.23 * p.stagger),
          ).applyQuaternion(rotation),
        );
        solve(shoulder, elbow, wrist, target, aim(side), raised);
        const step = s(t, 2.37 + i * 0.25, 2.96 + i * 0.25);
        const at = frame.worldToLocal(point(foot));
        at.x = mix(at.x, landing.x + side * 0.13, step);
        at.z = mix(at.z, landing.z - side * 0.175, step);
        at.y = landing.y + 0.094 + 0.14 * Math.sin(Math.PI * step);
        solve(
          hip,
          knee,
          foot,
          world(at),
          new V(1, 0.1, -0.4).applyQuaternion(rotation),
          s(t, 2.27, 2.55) * (1 - s(t, 3.39, releaseAt)),
        );
      });
    },
    playerPose(t: number, ground: number) {
      lead.save();
      // Approach the latch, then switch to the matching pull as it releases.
      const latch = 1 - s(t, 1.01, 1.37);
      accent(
        charles,
        lead.overlay,
        "Latch",
        t / 1.26,
        latch * s(t, 0, 0.24),
        true,
      );
      accent(
        charles,
        lead.overlay,
        "PullDriver",
        (t - 1.05) / 2.27,
        (1 - latch) * (1 - s(t, 3.02, releaseAt)),
        true,
      );
      charles.userData.motionTake = latch > 0.5 ? "Latch" : "PullDriver";
      charles.userData.motionSource = latch > 0.5 ? "49" : "53";
      const p = takeoverPhase(t),
        a = position(t);
      const hingeDip = s(t, 0.18, 0.54) * (1 - s(t, 1, 1.31));
      const lean = s(t, 1.28, 1.78) * (1 - s(t, 1.96, 2.53));
      const effort = s(t, 2.13, 2.52) * (1 - s(t, 2.55, 2.94));
      charles.position.copy(world(a));
      charles.position.y =
        ground - 0.164 * hingeDip - 0.155 * lean - 0.07 * effort;
      charles.rotation.set(
        0,
        new T.Euler().setFromQuaternion(frame.quaternion, "YXZ").y + facing(t),
        0,
        "YXZ",
      );
      lead.spine.rotateX(-0.52 * hingeDip - 0.65 * lean + 0.17 * effort);
      lead.chest.rotateY(0.16 * hingeDip - 0.24 * lean + 0.21 * effort);
      lead.head.rotateX(-0.23 * hingeDip + 0.21 * lean);
      lead.head.rotateY(0.36 * s(t, 0.72, 1.32) * (1 - s(t, 2.06, 2.51)));
      lead.limbs.forEach(({ shoulder, elbow, wrist, hip, knee, foot }, i) => {
        const side = i === 0 ? 1 : -1;
        const at = startFeet[i]!.clone();
        let rise = 0;
        for (const { p, end } of footprints[i]!) {
          const phase = s(t, end - 0.31, end);
          at.lerp(p, phase);
          rise += Math.sin(phase * Math.PI) * 0.075;
        }
        const goal = world(at);
        goal.y = ground + 0.097 + rise;
        const flat = foot.getWorldQuaternion(new Q());
        solve(
          hip,
          knee,
          foot,
          goal,
          new V(0.17 * side, 0.04, -1).applyQuaternion(charles.quaternion),
          s(t, 0, 0.16) * (1 - s(t, 3.43, releaseAt)),
        );
        // Counter-rotate the ankle after a knee bend to plant the sole.
        foot.quaternion.slerp(
          knee.getWorldQuaternion(new Q()).invert().multiply(flat),
          1 - rise * 6,
        );
        if (i === 0) {
          solve(
            shoulder,
            elbow,
            wrist,
            door.localToWorld(grip.clone()),
            aim(1),
            p.latch,
          );
          const arm = other.limbs[0]!;
          const catchAt = point(arm.shoulder).lerp(point(arm.elbow), 0.32);
          solve(shoulder, elbow, wrist, catchAt, aim(1), p.catchArm);
        } else {
          // The free hand comes under the near forearm as the weight shifts.
          const arm = other.limbs[0]!;
          const support = point(arm.elbow).lerp(point(arm.wrist), 0.55);
          solve(
            shoulder,
            elbow,
            wrist,
            support,
            aim(-1),
            s(t, 1.68, 2.02) * (1 - s(t, 2.38, 2.77)),
          );
        }
      });
    },
  };
}

// The occupied seat is released once, even when a blocked approach prevents entry.
export function advanceExchange(
  state: { time: number; interrupted?: boolean; pair?: unknown },
  dt: number, fallback: number, speed: number, down: boolean, distance: number,
  approach: (time: number) => boolean,
) {
  const duration = state.pair ? releaseAt : fallback;
  if (state.time >= duration) return "finished";
  state.time = Math.min(duration, state.time + (state.pair ? 1 : 1.36) * dt);
  if (down || speed > 1.2) state.interrupted = true;
  if (state.time < duration) {
    if (state.pair && !state.interrupted && !approach(state.time)) state.interrupted = true;
    return "pending";
  }
  return !state.interrupted && distance < 4 && speed < 0.7 ? "enter" : "release";
}
