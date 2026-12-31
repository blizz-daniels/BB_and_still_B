import { westActive } from "./kalos-rig";
import { seconds } from "./source-time";
import * as T from "three";
import { stance, type RigFit } from "./stance";
import { solve } from "../../characters/two-link";

const V = T.Vector3,
  Q = T.Quaternion,
  { smoothstep: fade, damp, euclideanModulo: wrap } = T.MathUtils;
export type Travel = {
  x: number;
  z: number;
  control?: { x: number; z: number; gaze: number; aim: number; hurt?: number };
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
// The GLB loops all address the same left
// touchdown at phase zero, including during an interrupted speed change.
export function gaitWeights(speed: number) {
  const jog = fade(speed, 1.42, 2.52),
    run = fade(speed, 3.12, 4.92);
  return { walk: 1 - jog, jog: jog - run, run };
}
// Use the same speed bands for playback and the footfall clock.
export function speedTier(speed: number) {
  return speed < 1.88 ? "walk" : speed < 3.35 ? "jog" : "run";
}
export function strideRate(speed: number, reggie = false, take?: string) {
  if (speed <= 0) return 0;
  const tier = speedTier(speed);
  const role = take ?? (tier === "walk" ? (reggie ? "QuickWalk" : "Stroll")
    : tier === "jog" ? "Walk" : reggie ? "StreetRun" : "Run");
  return 1 / seconds(role);
}
export function directionalPose(root: T.Group) {
  const posture = stance(root);
  const fit: RigFit = root.userData.fit;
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
    resting: new V(),
    goal: new V(),
    slope: 0,
    plantedYaw: 0,
    lift: 0,
    lastTarget: new V(),
    planted: false,
    toeOff: false,
  }));
  const joints = [
    get("lowerSpine"),
    pelvis,
    chest,
    head,
    ...legs.flatMap((l) => [l.hip, l.knee, l.foot]),
  ];
  const saved = joints.map(() => new Q()),
    offset = new V();
  const previous = joints.map(() => new Q()),
    previousOffset = new V();
  let ready = false, firstStep = 1, leading = 0;
  let applied = false,
    right = 0,
    forward = 0,
    weight = 0,
    pitch = 0,
    lean = 0,
    crossing = 0,
    load = 0,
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
    ready = false;
    firstStep = 1;
    posture.reset();
    restore();
    weight = right = forward = pitch = lean = crossing = load = 0;
    tracking = false;
    for (const l of legs) l.toeOff = l.planted = false;
    root.userData.direction = "idle";
  }
  // Leave the last corrected pose gradually when a jump or gesture takes over.
  function release(dt: number) {
    ready = false;
    firstStep = 1;
    posture.reset();
    load = 0;
    if (!weight) return;
    tracking = false;
    const decay = Math.exp(-32 * dt);
    weight *= decay;
    if (weight < 0.003) {
      reset();
      return;
    }
    for (const l of legs) l.toeOff = l.planted = false;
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
    const influence = mix * fade(speed, 0.06, velocity.control ? 0.38 : 0.59);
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
      load = 0;
      tracking = false;
      for (const leg of legs) leg.toeOff = leg.planted = false;
      if (weight < 0.003) {
        posture.apply(dt, velocity, phase);
        for (const l of legs) l.foot.getWorldPosition(l.resting);
        ready = true;
        firstStep = 1;
        return;
      }
    }
    // The first footfall is 0.11 cycles ahead on the shared clock. Start
    // from the two actual idle footprints, even before the clock advances.
    const input = velocity.control;
    if (ready && !stationary) {
      ready = false;
      const request = input ? Math.hypot(input.x, input.z) : 0;
      if (request > 0.30 && request <= 1.5 &&
          legs.every(l => l.resting.distanceTo(root.position) < 0.45)) {
        firstStep = 0;
        leading = 0;
      }
    }
    if (firstStep < 1) {
      if (!input || stationary || speed > 1.65 || (firstStep > 0 && speed <= 0.30)) firstStep = 1;
      else if (speed > 0.3) {
        if (!leading) leading = wrap(phase + 0.25, 1) < 0.5 ? -1 : 1;
        firstStep = Math.min(1, firstStep + dt * strideRate(speed));
      }
    }
    const mag = Math.hypot(right, forward),
      inv = 1 / Math.max(velocity.control ? 0.26 : 0.68, mag);
    const lateral = right * inv,
      side = Math.abs(lateral),
      back = Math.max(0, -forward * inv);
    const { jog, run } = gaitWeights(mag);
    const rot = root.getWorldQuaternion(new Q());
    const along = Math.min(1, side + back);
    // Flex the hips so a side step can reach the ground without lengthening
    // a bone. Oppose the shoulder/hip twist and keep the gaze near the camera axis.

    const yaw = -lateral * (0.27 + 0.23 * jog + 0.44 * run) * (1 - back)
      * 0.65;
    lean = damp(
      lean,
      T.MathUtils.clamp((v.right - right) * 0.09 + right * 0.025, -0.18, 0.18),
      11,
      dt,
    );
    // Match the support leg at mid-stance. With a longer step the pelvis
    // follows a shallow arc down toward double support. The reach pass below
    // handles the remaining difference from the actual world-space plant.
    const rate = strideRate(mag, root.userData.assetId === "CHR-REGGIE-001", root.userData.cadenceTake);
    const upright = (1 - jog - run) * (1 - along) * (1 - (velocity.control?.hurt ?? 0));
    const halfStep = Math.min(0.274, mag * 0.225 / Math.max(0.3, rate));
    const arc = halfStep ** 2 / (2 * fit.leg);
    const bend = 0.0045 + arc * fade(firstStep, 0, 0.11) *
      (0.07 + 0.82 * Math.cos(2 * Math.PI * (phase + 0.045)) ** 2);
    sway.position.y = T.MathUtils.lerp(
      sway.position.y - weight * (0.023 + side * 0.052 + run * 0.012),
      -bend, upright * (velocity.control ? 1 : weight),
    );
    // Running uses a short support phase and a flight phase. Apply one
    // hip-height curve in rig space, never a second squat on the source hips.
    const running = fade(mag, 1.42, 2.32) * (1 - along) * (1 - (input?.hurt ?? 0));
    const even = westActive && velocity.control && running > 0;
    const contactDistance = even ? T.MathUtils.lerp(.548, .398, running) : .548;
    const groundTime = Math.min(0.45 - 0.155*jog - 0.255*run, contactDistance*rate/Math.max(mag,0.1));
    const beat = wrap(phase, 0.5);
    const flight = Math.sin(Math.PI * fade(beat,groundTime,0.5));
    // The loaded leg flexes after contact and extends again on push-off.
    // The capture already supplies lateral transfer and spine rotation.
    const loadBeat = Math.sin(Math.PI * Math.min(1,beat/groundTime));
    // A smooth rise and fall on each step. Avoid a narrow upward spike
    // between toe-off and the next landing when the render rate drops.
    const height = even ? -.037 + (.035 + .009 * run) *
      (.5 - .5 * Math.cos(4 * Math.PI * (beat - groundTime * .5))) : -0.005 - (0.019 - 0.004*run)*loadBeat + (0.042 + 0.018*run)*flight;
    sway.position.y = T.MathUtils.lerp(sway.position.y, height * fit.leg/0.7564, running * weight);
    sway.position.x *= 1 - 0.64 * weight * (even ? 1-.48*running : 1-running);
    // Reduce asymmetric hip roll before the shared leg reach calculation.
    if (even) {
      pelvis.rotation.z *= 1 - .8 * running * weight;
      pelvis.rotation.y *= 1 - .32 * running * weight;
    }
    pelvis.rotateY(yaw * weight);
    chest.rotateY(-yaw * 0.32 * weight);
    // Lean into acceleration and let the chest settle back while braking.
    pitch = damp(pitch, T.MathUtils.clamp((v.forward - forward) * 0.18 * (1 - 0.85 * upright) + run * 0.012, -0.13, 0.16), 12, dt);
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
    const period = 1 / Math.max(0.30, rate);
    // Narrow the shuffle and flex at double support. A full sagittal
    // stride rotated through 90 degrees would outrun the hip's reach.
    const reach = Math.min(
      contactDistance - 0.19 * back,
      0.555 - 0.27 * side + 0.058 * jog + 0.03 * run,
    );
    const span = period * mag;
    const full = velocity.control ? fade(mag, 0.42, 1.4) : 1;
    const support = Math.min(
      0.45 - 0.155 * jog - 0.255 * run,
      reach / Math.max(0.01, span),
    );
    let compression = 0;
    for (const l of legs) {
      const p = wrap(phase + (l.sign > 0 ? 0.5 : 0), 1);
      const swing = fade(p, support, 1);
      const lift = Math.sin(Math.PI * swing);
      const clearance = lift * (1 - side * 0.3) * (0.45 + 0.55 * full);
      const stride = p < support ? 0.5 - p / support : swing - 0.5;
      const distance = span * support;
      const width = Math.max(T.MathUtils.lerp(0.099, fit.hip + 0.014, upright), side * distance * 0.5 + 0.044);
      const x = l.sign * width + lateral * distance * stride;
      const z =
        -forward * inv * distance * stride + side * (0.065 * lift - 0.025);
      const target = new V(
        x,
        fit.ankle +
          clearance * (0.114 - 0.052 * upright + 0.113 * jog + 0.196 * run) * (1 - 0.48 * side),
        z,
      );
      const foot = l.foot;
      const original = root.worldToLocal(foot.getWorldPosition(new V()));
      // Keep the distinctive captured heel recovery at speed going forward.
      const freeSwing = fade(p, support, support + 0.15) * (1 - fade(p, 0.78, 1));
      const recovery = lift * (0.12 + 0.70 * full) * (1 - (velocity.control ? .38 : .72) * upright);
      target.lerp(original, (1 - along) * T.MathUtils.lerp(recovery, freeSwing, running));
      if (even) {
        // Use the same sagittal path on each side, half a cycle apart.
        // Ground velocity cancels travel until toe-off. The heel folds
        // behind the knee, passes it, then reaches forward for contact.
        const u = T.MathUtils.clamp((p-support)/(1-support), 0, 1);
        const rear = .37 + .13*run;
        const front = .27 + .045*run;
        const half = distance * .5;
        const path = u < .25
          ? half + (rear-half) * (1-(1-u/.25)**2)
          : u < .87 ? T.MathUtils.lerp(rear, -front, fade(u,.25,.87))
          : -front + (front-half)*((u-.87)/.13)**2;
        const arc = u < .40 ? fade(u,0,.40) : 1-fade(u,.40,1);
        const y = fit.ankle + (.206 + .175*run) * arc;
        target.lerp(new V(l.sign * (.092 + .012*arc), y,
          p < support ? z : path), running);
      }
      // Retargeted heels can cross the centreline during recovery. Keep
      // each on its own side without widening the actual support footprint.
      if (velocity.control && running > 0) {
        const lane = l.sign * Math.max(0.073, l.sign * target.x);
        target.x = T.MathUtils.lerp(target.x, lane, running);
      }
      // Preserve the heel recovery without pulling a low swing through the road.
      if (velocity.control) target.y = Math.max(target.y, fit.ankle + 0.036 * clearance);
      if (tracking && crossing > 0) {
        const delta = target.clone().sub(l.lastTarget);
        target.copy(l.lastTarget).add(delta.clampLength(0, dt * 2.1));
      }
      l.lastTarget.copy(target);
      root.localToWorld(target);
      if (firstStep < 0.34) {
        const lead = l.sign === leading;
        const t = lead ? fade(firstStep, 0, 0.11) : fade(firstStep, 0.11, 0.34);
        target.x = T.MathUtils.lerp(l.resting.x, target.x, t);
        target.z = T.MathUtils.lerp(l.resting.z, target.z, t);
        target.y = T.MathUtils.lerp(root.position.y + fit.ankle, target.y, t)
          + (lead ? 0.026 * Math.sin(Math.PI * t) : 0);
      }
      const floor = velocity.terrain?.(target.x, target.z, target.y);
      if (floor !== undefined)
        target.y += T.MathUtils.clamp(floor - root.position.y, -0.15, 0.17);
      // Do not snap back to the old anchor during a change of support.
      const contact = p < support && (firstStep >= 0.11 || l.sign === leading) && speed > 0.26 && crossing <= 0;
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
      // During a change of pace the next stride can be longer than the
      // last. Release the rear footprint into swing, never drag it back
      // to make up the extra distance while the shoe is still on the floor.
      if (contact) {
        if (!l.planted) {
          l.anchor.copy(target);
          l.plantedYaw = root.rotation.y;
        }
      }
      l.toeOff = !!input && upright > 0.9 && firstStep > 0.34 && !stationary &&
        (contact || (l.toeOff && p >= support && p < support + 0.21));
      if (contact || l.toeOff) {
        const delta = l.anchor.clone().sub(target);
        delta.y = 0;
        const release = l.toeOff
          ? fade(p - support, 0, 0.21)
          : fade(p / support, 0.83, 1);
        target.addScaledVector(delta, (1 - fade(delta.length(), 0.12, 0.25)) * (1 - release));
      }
      l.planted = contact;
      if (velocity.control && (contact || p > 0.88)) {
        // If the stride would straighten the knee completely, give the hip
        // enough travel to reach the planted shoe without stretching a bone.
        const hip = l.hip.getWorldPosition(new V());
        const knee = l.knee.getWorldPosition(new V());
        const length = hip.distanceTo(knee) + knee.distanceTo(foot.getWorldPosition(new V())) - 0.003;
        const radius = Math.hypot(hip.x-target.x, hip.z-target.z);
        const dy = hip.y - target.y - Math.sqrt(Math.max(0, length*length-radius*radius));
        const anticipate = contact ? 1 : fade(p, 0.88, 0.99);
        compression = Math.max(compression, anticipate * T.MathUtils.clamp(dy, 0, 0.065));
      }
      l.goal.copy(target);
      l.slope = slope;
      l.lift = lift;
    }
    // Take the load immediately and ease out through toe-off. Apply once
    // before solving either leg, including on uneven ground.
    load = Math.max(compression, load * Math.exp(-dt * (even ? 12 : 17)));
    sway.position.y -= load * weight;
    for (const l of legs) {
      const { foot, goal:target, slope, lift, planted:contact } = l;
      const pole = new V(
        l.sign * 0.16 + lateral * 0.48,
        0.08,
        -1,
      ).applyQuaternion(rot);
      const plant = firstStep < 0.34 ? 1 : weight;
      solve(l.hip, l.knee, foot, target, pole, plant);
      // Start the next reversal at the solved ankle, including any retained plant.
      if (contact || crossing > 0 || weight < 0.95)
        root.worldToLocal(foot.getWorldPosition(l.lastTarget));
      const shoe = foot
        .parent!.getWorldQuaternion(new Q())
        .invert()
        .multiply(rot);
      shoe.multiply(
        new Q().setFromEuler(
          new T.Euler(slope - (even ? .84 : .27) * lift, yaw * 0.72 - l.sign * 0.065 +
            (contact && velocity.control
              ? T.MathUtils.clamp(l.plantedYaw - root.rotation.y, -0.34, 0.34)
                * (1 - fade(wrap(phase + (l.sign > 0 ? 0.5 : 0), 1) / support, 0.64, 1))
              : 0), 0),
        ),
      );
      foot.quaternion.slerp(shoe, plant * (1 - lift * (1 - along) * (even ? .12 : .86)));
    }
    tracking = true;
    if (stationary) posture.apply(dt, velocity, phase);
    // During a launch or stop both solvers may still be fading. Correct
    // vertical penetration at the sole without changing its horizontal path.
    if (velocity.control && (stationary || weight < 0.999)) {
      for (const l of legs) {
        const ankle = l.foot.getWorldPosition(new V());
        const shoe = l.foot.getWorldQuaternion(new Q());
        const sole = new V(0, -fit.ankle, -0.06).applyQuaternion(shoe).add(ankle);
        const floor = velocity.terrain?.(sole.x, sole.z, root.position.y + 0.08) ?? root.position.y;
        const dy = floor - sole.y;
        if (dy <= 0.0001 || dy > 0.16) continue;
        ankle.y += dy;
        const pole = new V(l.sign * 0.16, 0, -1).applyQuaternion(rot);
        solve(l.hip, l.knee, l.foot, ankle, pole, 1);
        l.foot.quaternion.copy(l.foot.parent!.getWorldQuaternion(new Q()).invert().multiply(shoe));
      }
    }
  }
  return { update, restore, reset, release, trackTravel: posture.trackTravel };
}

// Preserve analog magnitude below full throw. Normalize diagonals once,
// before rotating the command from camera space to world space.
export function travelIntent(
  right: number,
  forward: number,
  yaw: number,
  walk: boolean,
  run: boolean,
) {
  const d = Math.max(1, Math.hypot(right, forward));
  // Pulling down walks toward the camera. Run is available in every direction.
  const back = T.MathUtils.smoothstep(-forward / Math.max(0.001, Math.hypot(right,forward)),0.72,0.99);
  const pace = walk ? 1.4 : run ? 4.35 : 2.35-0.95*back;
  const gain = pace / d;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return {
    x: (right * c - forward * s) * gain,
    z: (-right * s - forward * c) * gain,
  };
}
