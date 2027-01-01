import RAPIER from "@dimforge/rapier3d-compat";
import type { RigidBody, Vector } from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion, MathUtils } from "three";
import { canDrive, impactZone } from "./vehicle-condition";
import type { Condition, Impact } from "./vehicle-condition";
import {
  calibration,
  steeringLock,
  surfaces,
  type DriveProfile,
  type Road,
  type Surface,
  type Tune,
} from "./handling";
export type { DriveProfile } from "./handling";
export interface DriveInput {
  forward: number;
  strafe: number;
  brake: boolean;
  handbrake?: boolean;
}
export const parked: DriveInput = { forward: 0, strafe: 0, brake: true };
export const chassisHeight = 0.51;
export function vehicleYaw(body: RigidBody) {
  const q = body.rotation();
  return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));
}
export function chassisRotation(yaw: number) {
  return { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
}
const { clamp, damp } = MathUtils;
const dry: Road = () => ({ surface: "asphalt" });
const axes = { x: 0, y: 0, z: 0, w: 1 };
const vec = (v: Vector) => new V(v.x, v.y, v.z);
const torqueBand = (rpm: number) =>
  rpm < 3000 ? 0.66 + (0.34 * rpm) / 3000 : rpm < 4650 ? 1 : clamp(1 - (rpm - 4650) / 4300, 0.18, 1);
export function createVehiclePhysics(
  world: RAPIER.World,
  p: DriveProfile,
  at: Vector,
  yaw: number,
  kinematic = false,
  road: Road = dry,
) {
  const desc = kinematic
    ? RAPIER.RigidBodyDesc.kinematicPositionBased()
    : RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true).setAngularDamping(0.26);
  const body = world.createRigidBody(desc.setTranslation(at.x, at.y, at.z).setRotation(chassisRotation(yaw)));
  const tune = calibration(p),
    t: Tune = tune;
  const drive = p.drivetrain ?? "FWD",
    ratio = p.ratios ?? [3.53, 2.18, 1.5, 1.12, 0.88];
  const clearance = clamp(p.clearance ?? 0.17, 0.12, 0.31);
  const collider = world.createCollider(
    RAPIER.ColliderDesc.cuboid(p.width * 0.481, 0.51 - clearance / 2, p.length * 0.486)
      .setTranslation(0, clearance / 2, 0)
      .setFriction(0.34)
      .setRestitution(0.085)
      .setMass(0),
    body,
  );
  const arrangement =
    p.wheels ??
    [-1, 1].flatMap((s) =>
      [-1, 1].map((e) => ({
        x: s * p.width * 0.43,
        z: e * p.length * 0.31,
        radius: 0.32,
        width: 0.19,
        steerable: e < 0,
      })),
    );
  const wheels = arrangement.map((spec) => ({
    ...spec,
    front: spec.z < 0,
    normal: new V(0, 1, 0),
    point: new V(),
    force: new V(),
    load: 0,
    angle: 0,
    spin: 0,
    omega: 0,
    slip: 0,
    ratio: 0,
    steer: 0,
    compression: 0,
    friction: 1,
    traction: 0,
    brake: 0,
    ground: false,
    surface: "asphalt" as Surface,
    rolling: 0,
    stroke: 0,
    previous: 0,
    tyreSpeed: 0,
  }));
  const front = wheels.filter((w) => w.front),
    rear = wheels.filter((w) => !w.front),
    axles = [front, rear];
  const wheelbase = rear[0]!.z - front[0]!.z;
  const powered = wheels.filter((w) => (drive === "FWD" ? w.front : drive === "RWD" ? !w.front : true));
  const axleWidth = (pair: typeof wheels) =>
    Math.max(...pair.map((w) => w.x)) - Math.min(...pair.map((w) => w.x));
  const frontTrack = axleWidth(front),
    rearTrack = axleWidth(rear);
  const paired = wheels.length === 2;
  let mass = p.mass,
    passengers = 0,
    cargo = 0,
    baseHeight = 0,
    frontWeight = 0,
    cooldown = 0,
    quiet = 0;
  const com = new V(),
    q = new Quaternion(),
    up = new V(),
    right = new V(),
    nose = new V(),
    before = new V(),
    prior = new V();
  const h = {
    rpm: 875,
    gear: 1,
    raw: 0,
    yawRate: 0,
    targetYaw: 0,
    frontSlip: 0,
    rearSlip: 0,
    lateralG: 0,
    grip: 0,
    radius: 0,
    steer: 0,
    roll: 0,
    pitch: 0,
    slip: 0,
    speed: 0,
    along: 0,
    acceleration: 0,
    braking: 0,
    hand: 0,
    pressure: 0,
    entry: 0,
    bias: 0,
    esc: 0,
    torqueCut: 0,
    recovering: false,
    recovery: 0,
    shifting: 0,
    impact: 0,
    shock: 0,
    throttle: 0,
    mass,
    com,
    wheels,
    ms: 0,
    tc: false,
    abs: false,
  };
  function rebalance(riders = passengers, kg = cargo) {
    passengers = clamp(riders, 0, 60);
    cargo = clamp(kg, 0, p.mass);
    mass = p.mass + passengers * 76 + cargo;
    h.mass = mass;
    baseHeight = (p.mass * t.height + passengers * 76 * (t.height + 0.35) + cargo * (t.height + 0.22)) / mass;
    frontWeight = (p.mass * t.front + passengers * 76 * 0.435 + cargo * 0.195) / mass;
    com.set(0, baseHeight - chassisHeight, rear[0]!.z - wheelbase * frontWeight);
    body.setAdditionalMassProperties(
      mass,
      com,
      {
        x: mass * (p.length ** 2 / 13 + 0.13),
        y: (mass * (p.width ** 2 + p.length ** 2)) / 13,
        z: mass * (p.width ** 2 / 11 + 0.113),
      },
      axes,
      true,
    );
    body.recomputeMassPropertiesFromColliders();
    quiet = 0;
  }
  rebalance();
  const speed = () => {
    const v = body.linvel();
    return Math.hypot(v.x, v.z);
  };
  const pulse = (f: V, pt: V, dt: number) => body.applyImpulseAtPoint(f.multiplyScalar(dt), pt, true);
  function prepare(dt: number, input: DriveInput, condition: Condition, fuel: number) {
    if (kinematic || !body.isEnabled() || !(dt > 0)) return;
    if (body.isSleeping() && input.brake && !input.forward) {
      h.impact = h.shock = h.braking = h.speed = h.along = h.ms = 0;
      return;
    }
    const start = performance.now(),
      v = vec(body.linvel()),
      origin = vec(body.translation()),
      parts = condition.parts;
    q.copy(body.rotation());
    up.set(0, 1, 0).applyQuaternion(q);
    nose.set(0, 0, -1).applyQuaternion(q);
    right.set(1, 0, 0).applyQuaternion(q);
    const longitudinal = v.dot(nose),
      lateral = v.dot(right),
      s = Math.abs(longitudinal);
    h.speed = speed();
    h.along = longitudinal;
    h.roll = Math.atan2(right.y, up.y);
    h.pitch = Math.asin(clamp(nose.y, -1, 1));
    h.slip = Math.atan2(lateral, Math.max(1, s));
    h.lateralG = damp(h.lateralG, clamp((lateral - prior.dot(right)) / (9.81 * dt), -3, 3), 15, dt);
    h.acceleration = damp(h.acceleration, clamp((longitudinal - prior.dot(nose)) / dt, -20, 15), 12, dt);
    prior.copy(v);
    cooldown = Math.max(0, cooldown - dt);
    h.impact *= Math.exp(-dt * 8);
    h.shock *= Math.exp(-dt * 12);
    h.raw = clamp(input.strafe, -1, 1);
    h.yawRate = vec(body.angvel()).dot(up);
    h.radius = Math.abs(h.yawRate) > 0.01 ? h.speed / Math.abs(h.yawRate) : 0;
    const inputAmount = Math.abs(h.raw);
    const intent = -h.raw * (t.sensitivity + (1 - t.sensitivity) * inputAmount);
    // Rotation is available only under deliberate forward service braking.
    // Above the slip window restore the rear axle's full cornering force.
    h.entry = !input.brake ? 0 : inputAmount < .12 ? Math.min(1,h.entry + dt * 7) : h.entry;
    const pivot = input.brake && !input.handbrake && !paired && cooldown<=0 && up.y>.8
      ? h.entry * h.pressure * clamp((longitudinal-7)/8,0,1) * clamp((inputAmount-.12)/.6,0,1) *
        clamp((.125-Math.abs(h.slip))/.075,0,1) * clamp(2200/mass,.35,1) : 0;
    const request = clamp(intent * (1 + h.hand), -1, 1) * steeringLock(t, s) * (1+.46*pivot) * (1 - parts.suspension * 0.32);
    const counter = request * h.steer < 0 || (request * h.slip < 0 && Math.abs(h.slip) > 0.055);
    const rate = !request ? t.returnRate : counter ? t.counterRate : t.response;
    const forwardBlend = clamp((longitudinal - 5) / 9, 0, 1);
    // The tyre sees the velocity at the axle, including chassis yaw. Don't
    // add more lock when the front patch is already at its useful slip.
    const incidence = Math.atan2(lateral + h.yawRate * (front[0]!.z - com.z), Math.max(s, 3));
    const useful = Math.max(0.022, t.peakSlip - Math.sign(request) * incidence * (1-.75*pivot));
    const target = request + forwardBlend * (clamp(request, -useful, useful) - request);
    h.steer = damp(h.steer, target, rate*(1+.65*pivot), dt);
    const opposed = input.forward * longitudinal < -0.2;
    const brake = input.brake || opposed;
    h.throttle = damp(h.throttle, brake || !canDrive(condition, fuel) ? 0 : Math.abs(input.forward), 13, dt);
    h.pressure = damp(h.pressure, brake ? 1 : 0, brake ? t.pressureRate : 22, dt);
    if (h.pressure < 0.003) h.pressure = 0;
    let gear = h.gear;
    h.shifting = Math.max(0, h.shifting - dt);
    if (!opposed && s < 0.55 && input.forward !== 0) gear = input.forward < 0 ? -1 : 1;
    const averageOmega = powered.reduce((sum, w) => sum + Math.abs(w.omega), 0) / powered.length;
    const gearing = (g: number) => (g < 0 ? -3.24 : ratio[g - 1]!) * t.finalDrive;
    const coupled = averageOmega * Math.abs(gearing(gear)) * 9.5493;
    h.rpm = damp(h.rpm, clamp(Math.max(865 + h.throttle * 790, coupled), 820, 7060), h.shifting ? 7 : 16, dt);
    if (gear > 0 && h.shifting === 0) {
      if (h.rpm > 5820 && gear < ratio.length && (s * gearing(gear) * 9.55) / powered[0]!.radius > 4650)
        gear++;
      else if (h.rpm < 2100 && gear > 1) gear--;
    }
    if (gear !== h.gear) {
      h.gear = gear;
      h.shifting = 0.22;
    }
    const torque =
      (p.torque ?? p.mass * p.acceleration * 0.031) *
      t.torqueScale *
      torqueBand(h.rpm) *
      (1 - 0.67 * Math.max(parts.engine, parts.radiator * 0.6, parts.transmission));
    const cutoff = clamp(((gear < 0 ? 8 : p.speed) - s) / 2.5, 0, 1);
    let engine =
      h.shifting > 0 || h.rpm > 6900 || brake || !canDrive(condition, fuel)
        ? 0
        : torque * gearing(gear) * h.throttle * 0.87 * cutoff;
    h.braking = 0;
    h.abs = h.tc = false;
    const down = up.clone().negate();
    // Wheel hub offset is measured in the chassis frame. Static preload supports
    // the empty car. Payload therefore changes sag as well as inertia.
    for (const w of wheels) {
      const mount = new V(w.x, w.radius + t.rest - chassisHeight, w.z).applyQuaternion(q).add(origin);
      const max = w.radius + t.rest + t.travel;
      const hit =
        up.y > 0.16
          ? world.castRayAndGetNormal(
              new RAPIER.Ray(mount, down),
              max + 0.15,
              true,
              RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
              undefined,
              undefined,
              body,
            )
          : null;
      const prev = w.ground;
      w.ground = false;
      w.load = 0;
      w.traction = 0;
      w.slip = 0;
      w.angle = 0;
      w.ratio = 0;
      w.brake = 0;
      w.compression = -t.travel;
      w.steer = w.steerable ? h.steer : 0;
      if (!hit || hit.normal.y < 0.35) continue;
      const data = road(
          mount.x + down.x * hit.timeOfImpact,
          mount.z + down.z * hit.timeOfImpact,
          hit.collider.handle,
        ),
        lift = data.lift ?? 0;
      const gap = hit.timeOfImpact - lift;
      if (gap > max) continue;
      w.ground = true;
      w.surface = data.surface;
      w.normal.copy(hit.normal).normalize();
      w.point.copy(mount).addScaledVector(down, gap);
      w.compression = clamp(w.radius + t.rest - gap, -t.travel, t.travel);
      const contactV = vec(body.velocityAtPoint(w.point));
      w.stroke = clamp(-contactV.dot(w.normal) + (prev ? (lift - w.previous) / dt : 0), -3.9, 4.6);
      w.previous = lift;
      const count = w.front ? front.length : rear.length;
      const staticLoad = (p.mass * 9.81 * (w.front ? t.front : 1 - t.front)) / count;
      const damping = w.stroke > 0 ? t.compression : t.rebound;
      const stop = Math.max(0, w.compression - t.travel * 0.78) * t.spring * 2.4;
      w.load = clamp(
        staticLoad +
          w.compression * t.spring * (1 - 0.22 * parts.suspension) +
          damping * w.stroke * (1 - 0.5 * parts.suspension) +
          stop,
        0,
        staticLoad * 6.8,
      );
      h.shock = Math.max(h.shock, Math.abs(w.stroke));
      const [grip, rolling] = surfaces[w.surface];
      w.rolling = rolling;
      w.friction =
        (t.height > 0.65 && w.surface === "asphalt" ? 1.02 : grip) *
        clamp(p.grip / 10, 0.78, 1.22) *
        (1 - 0.49 * parts.tyres) *
        (1 + 0.35 * pivot) *
        (1 -
          (w.surface === "wet"
            ? 0
            : w.surface === "grass"
              ? 0.32
              : w.surface === "asphalt"
                ? 0.17
                : 0.25) *
            clamp(data.wetness ?? 0, 0, 1)) *
        clamp((w.width / 0.19) ** 0.14, 0.78, 1.18) *
        (w.front ? t.frontGrip : t.rearGrip) *
        clamp(1.055 - (0.055 * w.load) / staticLoad, 0.82, 1.055);
    }
    for (const pair of axles)
      if (pair.length === 2) {
        const a = pair[0]!,
          b = pair[1]!;
        if (a.ground && b.ground) {
          const delta = clamp((a.compression - b.compression) * t.antiRoll, -a.load, b.load);
          a.load += delta;
          b.load -= delta;
        }
      }
    const axleLoad = (axle: typeof wheels) => axle.reduce((sum, w) => sum + w.load, 0);
    const frontN = axleLoad(front),
      rearN = axleLoad(rear);
    const totalN = frontN + rearN;
    const frontShare = totalN > 1 ? frontN / totalN : frontWeight;
    h.grip = wheels.reduce((sum, w) => sum + w.load * w.friction, 0) / Math.max(totalN, 1);
    // On tall or narrow vehicles keep a reserve against inside wheel lift.
    // Estimate rollover threshold from support width at the loaded centre of mass.
    const track = frontWeight * frontTrack + (1 - frontWeight) * rearTrack;
    const safeG = paired ? 0.88 : (0.78 * track) / (2 * baseHeight);
    const cornerCeiling = clamp(safeG / Math.max(h.grip, 0.1), 0.45, 1);
    const turning = Math.min(1, (Math.abs(h.steer) / steeringLock(t, s)) * 1.7) * forwardBlend;
    const trail = turning * t.trail;
    // Let actual spring loads bias the brakes, with a small rear stability margin.
    h.bias = clamp(
      t.brakeBias + frontWeight - t.front + (frontShare - frontWeight) * 0.56 - trail * 0.024,
      0.38,
      0.86,
    );
    // Steering feed-forward is limited by the measured contact budget. A
    // single axle in the air cannot supply a correcting couple.
    const support = clamp(Math.min(frontN, rearN) / (mass * 9.81 * 0.26), 0, 1);
    const correcting = h.steer * h.slip < 0 && Math.abs(h.slip) > 0.05;
    const recoveryRate = t.recoveryRate * (correcting ? 1.5 : 1) * clamp(h.grip, 0.6, 1.15);
    h.hand = input.handbrake ? Math.min(1, h.hand + dt * 3.9) : damp(h.hand, 0, recoveryRate, dt);
    if (h.hand < 0.002) h.hand = 0;
    const intention = h.hand * clamp(s / 7, 0, 1);
    const authority = support * forwardBlend * (cooldown > 0 || up.y < 0.72 ? 0 : 1 - 0.92 * intention);
    const rearLoad = rearN / Math.max(mass * 9.81 * (1 - frontWeight), 1);
    const slide = clamp(
      intention *
        t.drift *
        (0.88 + 0.12 * inputAmount) *
        (drive === "RWD" ? 1.06 : drive === "4WD" ? 0.93 : 1) *
        clamp(1.16 - 0.16 * rearLoad, 0.88, 1.14) *
        (1 - 0.22 * clamp(Math.abs(h.slip) / 0.55, 0, 1)),
      0,
      1,
    );
    const limitRate = (h.grip * cornerCeiling * 9.81) / Math.max(s, 3);
    const kinematicRate = (longitudinal * Math.tan(h.steer + Math.sign(h.steer)*pivot*.065)) / (wheelbase + 0.0038 * s * s);
    const targetRate = limitRate * (0.94 + 0.045 * trail * h.pressure + .68*pivot);
    h.targetYaw = clamp(kinematicRate, -targetRate, targetRate);
    const error = h.targetYaw - h.yawRate;
    const under =
      clamp((Math.abs(h.frontSlip) - 0.065) / 0.075, 0, 1) * clamp(error * Math.sign(h.steer) * 6, 0, 1);
    const over = clamp((Math.abs(h.rearSlip) - 0.055) / 0.09, 0, 1);
    h.torqueCut = clamp(authority * t.stability * (0.5 * under + 0.65 * over), 0, 0.8);
    engine *= 1 - h.torqueCut;
    for (const w of wheels) {
      const driven = powered.includes(w),
        locked = !w.front && h.hand > 0.86 && input.handbrake;
      const inertia = 0.61 * t.wheelMass * w.radius * w.radius,
        eq = inertia / (w.radius * w.radius);
      const bias = drive === "AWD" ? (w.front ? 0.41 : 0.59) : 0.5;
      let axle = driven
        ? (engine * (drive === "AWD" ? bias * 2 : 1)) / powered.length
        : 0;
      // Limited-slip torque exchange on a driven axle. The lock is tighter on 4WD.
      const other = (w.front ? front : rear).find((a) => a !== w);
      if (driven && other)
        axle += clamp(
          (other.omega - w.omega) * (drive === "4WD" ? 14 : 4),
          -Math.abs(engine) * 0.095,
          Math.abs(engine) * 0.095,
        );
      if (!w.front) axle *= 1 - h.hand;
      if (!w.ground || w.load < 1) {
        w.omega =
          brake || locked
            ? 0
            : clamp(w.omega + (axle * dt) / inertia, -200, 270) * 0.997;
        w.spin += w.omega * dt;
        continue;
      }
      const fwd = nose
        .clone()
        .applyAxisAngle(up, w.steer)
        .projectOnPlane(w.normal)
        .normalize();
      const side = fwd.clone().cross(w.normal),
        velocity = vec(body.velocityAtPoint(w.point));
      const u = velocity.dot(fwd),
        lat = velocity.dot(side),
        ref = Math.max(3.3, Math.abs(u));
      w.angle = Math.atan2(lat, ref);
      w.ratio = (w.omega * w.radius - u) / ref;
      const capacity = w.load * w.friction;
      // At rest a locked tyre supports the downhill component of gravity.
      // The slip-angle model alone requires a sliding car to produce grip.
      if (
        input.brake &&
        !input.forward &&
        !paired &&
        speed() < 0.32 &&
        up.y > 0.8
      ) {
        const hold = new V(0, 9.81, 0)
          .addScaledVector(velocity, -0.48 / dt)
          .projectOnPlane(w.normal)
          .multiplyScalar((mass * w.load) / Math.max(1, totalN));
        hold.clampLength(0, capacity);
        w.force.copy(w.normal).multiplyScalar(w.load).add(hold);
        w.traction = hold.length() / capacity;
        w.omega = w.tyreSpeed = 0;
        continue;
      }
      if (
        t.tc &&
        Math.abs(w.ratio) > 0.16 &&
        Math.sign(w.ratio) === Math.sign(axle)
      ) {
        axle *= clamp(0.15 / Math.abs(w.ratio), 0.18, 1);
        h.tc = true;
      }
      const share = w.load / Math.max(1, w.front ? frontN : rearN);
      const demand =
        mass * t.brake * h.pressure * (w.front ? h.bias : 1 - h.bias) * share;
      const engineBrake = driven
        ? ((1 - h.throttle) * mass * (0.19 + 0.000118 * h.rpm)) / powered.length
        : 0;
      let stopping = demand + engineBrake + w.rolling * w.load;
      // Reserve a portion of the friction circle before commanding brake
      // torque. Otherwise the patch integrator winds a rolling wheel to lock.
      const need = Math.min(1, (Math.abs(w.angle) * t.tyre) / w.friction);
      const reserve = Math.max(
        pivot * (w.front ? 0.89 : 0.72),
        Math.min(0.89, trail * (w.front ? 0.79 : 0.83) * (0.46 + 0.54 * need)),
      );
      const ceiling = capacity * Math.sqrt(1 - reserve * reserve) * 0.975;
      if (
        demand > 0 &&
        Math.abs(u) > 1.5 &&
        stopping > ceiling &&
        (t.abs || reserve > 0)
      ) {
        stopping = ceiling;
        h.abs = t.abs;
      }
      const brakeForce = clamp(
        (u * (mass / wheels.length) * 0.72) / dt,
        -stopping,
        stopping,
      );

      // Backward Euler tyre patch. Integrate spin against the actual force that
      // fits inside the friction ellipse, leaving excess engine torque as wheelspin.
      const patch = (t.longitudinal * w.load) / ref;
      let longitudinalForce =
        (axle / w.radius - brakeForce + ((w.omega * w.radius - u) * eq) / dt) /
        (1 + eq / (dt * patch));
      // Brush approximation. Approach peak force progressively, then lose
      // adhesion gradually with slip angle rather than raw torque demand.
      const stiffness =
        t.tyre *
        (w.front ? 1 : t.rearStiffness) *
        (1 - 0.22 * parts.suspension);
      const normalized = (stiffness * w.angle) / w.friction;
      const pastPeak = Math.max(0, Math.abs(w.angle) - t.peakSlip);
      const limit = capacity * (1 - (0.16 * pastPeak) / (pastPeak + 0.27));
      let lateralForce =
        -limit *
        clamp(
          normalized / Math.sqrt(Math.sqrt(1 + normalized ** 4)),
          -cornerCeiling,
          cornerCeiling,
        );
      if (!w.front) lateralForce *= 1 - 0.12 * pivot;
      if (!w.front && h.hand > 0) {
        const pull = Math.min(1, h.hand * t.handStrength);
        longitudinalForce +=
          (-capacity * Math.tanh(u * 2) - longitudinalForce) * pull;
        lateralForce *= 1 - 0.91 * slide;
      }
      if (t.abs && demand > 0 && !locked && longitudinalForce * u < 0) {
        longitudinalForce = clamp(longitudinalForce, -ceiling, ceiling);
        const room = Math.sqrt(
          Math.max(0, limit ** 2 - longitudinalForce ** 2),
        );
        lateralForce = clamp(lateralForce, -room, room);
      }
      const requested = Math.hypot(longitudinalForce, lateralForce);
      const scale = Math.min(1, limit / Math.max(0.01, requested));
      const fx = longitudinalForce * scale,
        fy = lateralForce * scale;
      w.brake = brake || locked ? Math.max(0, -Math.sign(u) * fx) : 0;
      h.braking += w.brake;
      w.traction = Math.hypot(fx, fy) / capacity;
      w.slip = Math.max(Math.abs(w.ratio), Math.abs(w.angle));
      const next =
        w.omega + ((axle - (fx + brakeForce) * w.radius) * dt) / inertia;
      w.omega = locked ? 0 : brake && next * u < 0 ? 0 : clamp(next, -160, 270);
      if (
        t.abs &&
        !locked &&
        demand > 0 &&
        Math.abs(u) > 1.5 &&
        (w.omega * w.radius) / u < 0.87
      ) {
        w.omega = (0.87 * u) / w.radius;
        h.abs = true;
      }
      if (!w.front && h.hand && !locked) {
        // A releasing rear wheel spins back up from the patch, without
        // turning the parking brake into propulsive torque.
        const free = u / w.radius;
        w.omega =
          Math.sign(free) *
          Math.min(
            Math.abs(free) * (1 - h.hand * h.hand),
            Math.max(0, w.omega * Math.sign(free)),
          );
      }
      w.tyreSpeed = w.radius * w.omega;
      w.spin += dt * w.omega;
      w.force
        .copy(w.normal)
        .multiplyScalar(w.load)
        .addScaledVector(fwd, fx)
        .addScaledVector(side, fy);
    }
    const slipMean = (axle: typeof wheels) => axle.reduce((sum, w) => sum + w.angle, 0) / axle.length;
    h.frontSlip = slipMean(front);
    h.rearSlip = slipMean(rear);
    for (const w of wheels) if (w.ground && w.load >= 1) pulse(w.force, w.point, dt);
    // Correct yaw only. No pose writes or lateral velocity changes. Centre
    // release damps yaw, and excess rear slip adds an opposing yaw moment.
    const dead = (n: number, band: number) => Math.sign(n) * Math.max(0, Math.abs(n) - band);
    const feedback =
      dead(error, 0.022) * (4.6 + 2.5 * over + 2 * under + 2.8 * trail * h.pressure) -
      dead(h.slip, 0.035) * 7 -
      dead(h.rearSlip, 0.072) * 5;
    const inertiaY = (mass * (p.width ** 2 + p.length ** 2)) / 13;
    const maxMoment = h.grip * Math.min(totalN, mass * 9.81) * wheelbase * (0.084+.05*pivot);
    const moment = clamp(feedback * inertiaY * t.stability, -maxMoment, maxMoment) * authority;
    h.esc = maxMoment > 0 ? moment / maxMoment : 0;
    if (moment) body.applyTorqueImpulse(up.clone().multiplyScalar(moment * dt), true);
    if (Math.abs(h.slip) > 0.09 && s > 4) {
      if (!h.recovering) h.recovery = 0;
      h.recovering = true;
    }
    if (h.recovering) {
      h.recovery += dt;
      if (Math.abs(h.slip) < 0.035 && Math.abs(error) < 0.08) h.recovering = false;
    }
    const air = 0.39 * p.width * (p.mass > 1700 ? 1.75 : 1.14);
    body.applyImpulse(v.clone().multiplyScalar(-air * v.length() * dt), true);
    if (paired && wheels.some((w) => w.ground) && up.y > 0.2) {
      // A rider balances about the tyre line. Lean is a torque target, never a pose.
      const rate = vec(body.angvel()).dot(nose);
      const target = clamp(Math.atan((s * s * Math.tan(h.steer)) / (wheelbase * 9.81)), -0.76, 0.76);
      body.applyTorqueImpulse(
        nose.clone().multiplyScalar(mass * ((h.roll - target) * 18 - rate * 3.5) * dt),
        true,
      );
    }
    before.copy(body.linvel());
    if (
      input.brake &&
      !input.forward &&
      speed() < 0.027 &&
      Math.abs(v.y) < 0.085 &&
      vec(body.angvel()).length() < 0.04 &&
      wheels.every((w) => w.ground)
    ) {
      quiet += dt;
      if (quiet > 0.65) body.sleep();
    } else quiet = 0;
    h.ms = performance.now() - start;
  }
  function impact(): Impact | undefined {
    if (cooldown || body.isSleeping()) return;
    const change = before.clone().sub(vec(body.linvel()));
    const amount = Math.hypot(change.x, change.z);
    if (amount < 1.7) return;
    let strongest: Impact | undefined;
    world.contactPairsWith(collider, (other) =>
      world.contactPair(collider, other, (m, flipped) => {
        const n = m.normal();
        if (Math.abs(n.y) > 0.65) return;
        let impulse = 0;
        for (let i = 0; i < m.numContacts(); i++) impulse += m.contactImpulse(i);
        const sign = flipped ? -1 : 1,
          dx = n.x * sign,
          dz = n.z * sign;
        const delta = Math.max(impulse / mass, Math.abs(change.x * dx + change.z * dz));
        const severity = Math.min(amount, delta) * (1 + clamp(other.friction() - 0.5, -0.4, 0.5) * 0.16);
        if (severity > 1.7 && severity > (strongest?.speed ?? 0))
          strongest = { speed: severity, zone: impactZone(dx, dz, vehicleYaw(body)) };
      }),
    );
    if (!strongest && amount > 2.1)
      strongest = { speed: amount, zone: impactZone(change.x, change.z, vehicleYaw(body)) };
    if (strongest) {
      cooldown = 0.32;
      h.impact = strongest.speed;
    }
    return strongest;
  }
  return {
    body,
    speed,
    prepare,
    impact,
    tune,
    telemetry: h,
    rebalance,
    parkAt(at: Vector, yaw: number) {
      const rotation = chassisRotation(yaw);
      if (
        world.intersectionWithShape(
          { ...at, y: at.y + clearance / 2 },
          rotation,
          collider.shape,
          RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          collider,
          body,
        )
      )
        return false;
      body.setTranslation(at, true);
      body.setRotation(rotation, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      wheels.forEach((w) => {
        w.omega = 0;
        w.ground = false;
      });
      quiet = 0;
      h.entry = h.steer = h.pressure = h.hand = h.recovery = h.esc = h.frontSlip = h.rearSlip = 0;
      h.recovering = false;
      prior.set(0, 0, 0);
      h.gear = 1;
      h.rpm = 865;
      h.shifting = 0;
      return true;
    },
    dispose() {
      world.removeRigidBody(body);
    },
  };
}
export type Motor = ReturnType<typeof createVehiclePhysics>;
