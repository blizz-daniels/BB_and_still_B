import * as T from "three";
import { stance } from "./stance";
import { solve } from "../../characters/two-link";

const V = T.Vector3,
  Q = T.Quaternion,
  { smoothstep: fade, damp, euclideanModulo: wrap } = T.MathUtils;
export type Travel = {
  x: number;
  z: number;
  control?: { x: number; z: number; gaze: number; aim: number };
  terrain?: (x: number, z: number, y: number) => number | undefined;
};
export function localVelocity(v: Travel, yaw: number) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return { right: c * v.x - s * v.z, forward: -s * v.x - c * v.z };
}
export function direction(right: number, forward: number) {
  if (Math.hypot(right, forward) < 0.15) return "idle";
  return [
    "forward",
    "forward-right",
    "right",
    "back-right",
    "back",
    "back-left",
    "left",
    "forward-left",
  ][wrap(Math.round((Math.atan2(right, forward) * 4) / Math.PI), 8)]!;
}
// The baked jog contains three cycles. All clips address the same left
// touchdown at phase zero, including during an interrupted speed change.
export function gaitWeights(speed: number) {
  const jog = fade(speed, 1.42, 2.52),
    run = fade(speed, 3.12, 4.92);
  return { walk: 1 - jog, jog: jog - run, run };
}
export function strideRate(speed: number) {
  const g = gaitWeights(speed);
  return (
    speed *
    (g.walk / (1.5 * 1.035) + g.jog / (2.7 * 0.68) + g.run / (5.3 * 0.59))
  );
}
export function directionalPose(root: T.Group) {
  const posture = stance(root);
  const get = (name: string) => root.getObjectByName(name)!;
  const pelvis = get("pelvis"),
    chest = get("chest"),
    head = get("head"),
    sway = get("sway");
  const legs = ["L", "R"].map((side) => ({
    hip: get("hip" + side),
    knee: get("knee" + side),
    foot: get("foot" + side),
    sign: side === "R" ? 1 : -1,
    anchor: new V(),
    lastTarget: new V(),
    planted: false,
  }));
  const joints = [
    pelvis,
    chest,
    head,
    ...legs.flatMap((l) => [l.hip, l.knee, l.foot]),
  ];
  const saved = joints.map(() => new Q()),
    offset = new V();
  const previous = joints.map(() => new Q()),
    previousOffset = new V();
  let applied = false,
    right = 0,
    forward = 0,
    weight = 0,
    pitch = 0,
    lean = 0,
    crossing = 0,
    tracking = false;
  function restore() {
    if (!applied) return;
    joints.forEach((b, i) => {
      previous[i]!.copy(b.quaternion);
      b.quaternion.copy(saved[i]!);
    });
    previousOffset.copy(sway.position);
    sway.position.copy(offset);
    applied = false;
  }
  function reset() {
    posture.reset();
    restore();
    weight = right = forward = pitch = lean = crossing = 0;
    tracking = false;
    for (const l of legs) l.planted = false;
    root.userData.direction = "idle";
  }
  // Leave the last corrected pose gradually when a jump or gesture takes over.
  function release(dt: number) {
    posture.reset();
    if (!weight) return;
    tracking = false;
    const decay = Math.exp(-32 * dt);
    weight *= decay;
    if (weight < 0.003) {
      reset();
      return;
    }
    for (const l of legs) l.planted = false;
    applied = true;
    root.userData.direction = "idle";
    joints.forEach((b, i) => {
      saved[i]!.copy(b.quaternion);
      b.quaternion.slerp(previous[i]!, decay);
    });
    offset.copy(sway.position);
    sway.position.lerp(previousOffset, decay);
  }
  function update(dt: number, velocity: Travel, phase: number, mix: number) {
    // Player roots already steer into travel. A collision or a residual
    // sideways impulse must not twist the pelvis into a strafe pose.
    const v = velocity.control
      ? {right:0,forward:Math.hypot(velocity.x,velocity.z)}
      : localVelocity(velocity, root.rotation.y);
    const speed = Math.hypot(v.right, v.forward);
    root.userData.direction = direction(v.right, v.forward);
    root.userData.stridePhase = phase;
    // A hard reversal can cross zero in a single physics tick. Keep the
    // recovery foot on a continuous path even when the new pole flips.
    crossing =
      right * v.right + forward * v.forward < -0.01
        ? 0.15
        : Math.max(0, crossing - dt);
    right = damp(right, v.right, 22, dt);
    forward = damp(forward, v.forward, 22, dt);
    const influence = mix * fade(speed, 0.06, 0.59);
    weight = damp(
      weight,
      influence,
      weight > influence && speed < 0.6 ? 8 : 24,
      dt,
    );
    if (weight < 0.003 && !velocity.control) {
      reset();
      return;
    }
    applied = true;
    joints.forEach((b, i) => saved[i]!.copy(b.quaternion));
    offset.copy(sway.position);
    const stationary =
      velocity.control &&
      speed < 0.23 &&
      Math.hypot(velocity.control.x, velocity.control.z) < 0.2;
    if (stationary) {
      tracking = false;
      for (const leg of legs) leg.planted = false;
      if (weight < 0.003) {
        posture.apply(dt, velocity, phase);
        return;
      }
    }
    const mag = Math.hypot(right, forward),
      inv = 1 / Math.max(0.68, mag);
    const lateral = right * inv,
      side = Math.abs(lateral),
      back = Math.max(0, -forward * inv);
    const { jog, run } = gaitWeights(mag);
    const rot = root.getWorldQuaternion(new Q());
    const along = Math.min(1, side + back);
    // Flex the hips so a side step can reach the ground without lengthening
    // a bone. Oppose the shoulder/hip twist and keep the gaze near the camera axis.
    const yaw = -lateral * (0.27 + 0.23 * jog + 0.44 * run) * (1 - back);
    lean = damp(
      lean,
      T.MathUtils.clamp((v.right - right) * 0.09 + right * 0.025, -0.18, 0.18),
      11,
      dt,
    );
    sway.position.y -= weight * (0.023 + side * 0.052 + run * 0.012);
    sway.position.x *= 1 - 0.64 * weight;
    pelvis.rotateY(yaw * weight);
    chest.rotateY(-yaw * 0.32 * weight);
    // Lean into acceleration and let the chest settle back while braking.
    pitch = damp(pitch, T.MathUtils.clamp((v.forward - forward) * 0.18 + run * 0.075, -0.13, 0.16), 12, dt);
    chest.rotateX(-pitch * weight);
    head.rotateX(pitch * 0.55 * weight);
    chest.rotateZ(-lean * weight);
    head.rotateY(-yaw * 0.43 * weight);
    head.rotateZ(lean * 0.62 * weight);
    // Lower the centre of mass before solving a planted leg. Idle feet
    // are handled after the walking pose fades, so only one solver owns them.
    if (!stationary) posture.apply(dt, velocity, phase);
    // Two-dimensional step path. During stance, relative travel cancels
    // actual motion. During swing the recovering foot passes the support leg.
    const period = 1 / Math.max(0.64, strideRate(mag));
    // Narrow the shuffle and flex at double support. A full sagittal
    // stride rotated through 90 degrees would outrun the hip's reach.
    const reach = Math.min(
      0.548 - 0.19 * back,
      0.555 - 0.27 * side + 0.058 * jog + 0.03 * run,
    );
    const span = period * mag;
    const support = Math.min(
      0.45 - 0.155 * jog - 0.255 * run,
      reach / Math.max(0.01, span),
    );
    for (const l of legs) {
      const p = wrap(phase + (l.sign > 0 ? 0.5 : 0), 1);
      const swing = fade(p, support, 1);
      const lift = Math.sin(Math.PI * swing);
      const clearance = lift * (1 - side * 0.3);
      const stride = p < support ? 0.5 - p / support : swing - 0.5;
      const distance = span * support;
      const width = Math.max(0.099, side * distance * 0.5 + 0.044);
      const x = l.sign * width + lateral * distance * stride;
      const z =
        -forward * inv * distance * stride + side * (0.065 * lift - 0.025);
      const target = new V(
        x,
        0.099 +
          clearance * (0.114 + 0.113 * jog + 0.196 * run) * (1 - 0.48 * side),
        z,
      );
      const foot = l.foot;
      const original = root.worldToLocal(foot.getWorldPosition(new V()));
      // Keep the distinctive captured heel recovery at speed going forward.
      target.lerp(original, (1 - along) * lift * 0.82);
      if (tracking && crossing > 0) {
        const delta = target.clone().sub(l.lastTarget);
        target.copy(l.lastTarget).add(delta.clampLength(0, dt * 2.1));
      }
      l.lastTarget.copy(target);
      root.localToWorld(target);
      const floor = velocity.terrain?.(target.x, target.z, target.y);
      if (floor !== undefined)
        target.y += T.MathUtils.clamp(floor - root.position.y, -0.15, 0.17);
      // Do not snap back to the old anchor during a change of support.
      const contact = p < support && speed > 0.26 && crossing <= 0;
      let slope = 0;
      if (contact && velocity.terrain && floor !== undefined) {
        const toe = new V(0, 0, -1).applyQuaternion(rot);
        const fore = velocity.terrain(target.x + toe.x*0.15, target.z + toe.z*0.15, target.y);
        const heel = velocity.terrain(target.x - toe.x*0.08, target.z - toe.z*0.08, target.y);
        // Reject stair edges. A tread is flat even when its neighbour is higher.
        if (fore !== undefined && heel !== undefined && Math.abs(fore-heel) < 0.1 &&
            Math.abs(floor - (fore*0.08+heel*0.15)/0.23) < 0.012)
          slope = Math.atan2(fore-heel, 0.23) * (1 - fade(p/support,0.8,1));
      }
      if (contact) {
        if (!l.planted) l.anchor.copy(target);
        const delta = l.anchor.clone().sub(target);
        delta.y = 0;
        target.addScaledVector(
          delta,
          (1 - fade(delta.length(), 0.07, 0.21)) *
            (1 - fade(p / support, 0.83, 1)),
        );
      }
      l.planted = contact;
      const pole = new V(
        l.sign * 0.16 + lateral * 0.48,
        0.08,
        -1,
      ).applyQuaternion(rot);
      solve(l.hip, l.knee, foot, target, pole, weight);
      // Start the next reversal at the solved ankle, including any retained plant.
      if (contact || crossing > 0 || weight < 0.95)
        root.worldToLocal(foot.getWorldPosition(l.lastTarget));
      const shoe = foot
        .parent!.getWorldQuaternion(new Q())
        .invert()
        .multiply(rot);
      shoe.multiply(
        new Q().setFromEuler(
          new T.Euler(slope - 0.27 * lift, yaw * 0.72 - l.sign * 0.065, 0),
        ),
      );
      foot.quaternion.slerp(shoe, weight * (1 - lift * (1 - along) * 0.86));
    }
    tracking = true;
    if (stationary) posture.apply(dt, velocity, phase);
  }
  return { update, restore, reset, release };
}

// Preserve analog magnitude below full throw. Normalize diagonals once,
// before rotating the command from camera space to world space.
export function travelIntent(
  right: number,
  forward: number,
  yaw: number,
  walk: boolean,
  sprint: boolean,
) {
  const d = Math.max(1, Math.hypot(right, forward));
  // Pulling down walks toward the camera. Run is available in every direction.
  const back = T.MathUtils.smoothstep(-forward / Math.max(0.001, Math.hypot(right,forward)),0.72,0.99);
  const pace = walk ? 1.4 : sprint ? 5.3 : 2.35-0.95*back;
  const gain = pace / d;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return {
    x: (right * c - forward * s) * gain,
    z: (-right * s - forward * c) * gain,
  };
}
