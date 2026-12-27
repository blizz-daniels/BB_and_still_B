import R from "@dimforge/rapier3d-compat";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { createVehiclePhysics, chassisHeight, vehicleYaw } from "../src/gameplay/vehicles/vehicle-physics";
import { fromExport } from "../src/gameplay/vehicles/handling";
import { freshCondition } from "../src/gameplay/vehicles/vehicle-condition";

// Identical entry conditions, free chassis throughout each manoeuvre. Each row is
// [km/h, input ticks, steer, service ticks, handbrake ticks, throttle, road, load].
export const routes = {
  uTurn: [15, 330, 1, 0, 0, 0.32],
  parking: [15, 90, 1, 0, 0, 0.13],
  city: [40, 90, 1],
  circle: [60, 135, 0.55, 0, 0, 0.27],
  corner: [80, 90, 1],
  power: [80, 90, 1, 0, 0, 1],
  trail: [80, 90, 1, 45],
  emergency: [80, 75, 1, 75],
  lane: [100, 48, (i) => (i < 24 ? 1 : -1)],
  avoid: [120, 54, (i) => (i < 27 ? 1 : -1)],
  reverseSteer: [95, 90, (i) => (Math.floor(i / 15) % 2 ? 1 : -1)],
  slalom: [70, 180, (i) => Math.sin((i * Math.PI) / 30), 0, 0, 0.24],
  drift: [60, 36, 1, 0, 23],
  tap: [60, 36, 1, 0, 5],
  wet: [80, 90, 1, 0, 0, 0, "wet"],
  verge: [75, 60, 0.65, 0, 0, 0, "verge"],
  loaded: [60, 95, 0.7, 0, 0, 0, "asphalt", true],
  stop: [80, 360, 0, 360],
  fast: [160, 40, 0.45],
  top: [175, 40, 0.35],
  rightAngle: [60, 132, 1, 39, 0, 0.12],
  release: [60, 132, 1, 0, 0, 0.12],
};
export async function measure(spec, bus) {
  await initializePhysics();
  const result = {},
    dt = 1 / 60,
    deg = 180 / Math.PI;
  for (const [
    name,
    [speed, n, axis, brakes = 0, hand = 0, throttle = 0, surface = "asphalt", load],
  ] of Object.entries(routes)) {
    const p = fromExport(load ? bus : spec),
      world = new R.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = dt;
    world.createCollider(R.ColliderDesc.cuboid(500, 0.1, 500).setTranslation(0, -0.1, 0));
    const car = createVehiclePhysics(world, p, { x: 0, y: chassisHeight, z: 0 }, 0, false, (_, z) => ({
      surface: surface === "verge" ? (z > -8 ? "grass" : "asphalt") : surface,
    }));
    const { body, telemetry: h } = car,
      condition = freshCondition();
    car.rebalance(load ? 10 : 1, load ? 80 : 0);
    world.step();
    const step = (forward, strafe, brake, handbrake) => {
      car.prepare(dt, { forward, strafe, brake, handbrake }, condition, 1);
      world.step();
      car.impact();
    };
    for (let i = 0; i < 60; i++) step(0, 0, false, false);
    body.setLinvel({ x: 0, y: 0, z: -speed / 3.6 }, true);
    for (const w of h.wheels) w.omega = speed / 3.6 / w.radius;
    h.gear = Math.min(p.ratios.length, Math.max(1, Math.round(speed / 27)));
    const start = body.translation();
    let slip = 0,
      ay = 0,
      lag = null,
      rc = null,
      distance = null,
      heading = 0,
      radius = null,
      side = 0,
      roll = 0,
      reversal = null,
      turnTime = null,
      spin = false,
      yawTravel = 0,
      unsettled = -1;
    let trace = [];
    const begin = performance.now();
    for (let i = 0; i < n + 180; i++) {
      const steer = i >= n ? 0 : typeof axis === "function" ? axis(i) : axis;
      const prev = body.linvel(),
        yaw = vehicleYaw(body);
      step(i < n ? throttle : 0, steer, i < brakes, i < hand);
      const v = body.linvel(),
        rate = body.angvel().y,
        lat = Math.abs((v.x - prev.x) * Math.cos(yaw) - (v.z - prev.z) * Math.sin(yaw)) / dt;
      const pos = body.translation(),
        speedNow = car.speed();
      yawTravel += rate * dt;
      if (Math.abs(yawTravel) >= Math.PI && turnTime === null) turnTime = (i + 1) * dt;
      if (speedNow > 2 && Math.abs(h.slip) > Math.PI / 2) spin = true;
      if (lag === null && Math.abs(rate) > 0.08) lag = (i + 1) * dt * 1000;
      if (name === "lane" && i >= 24 && rate > 0.08 && reversal === null) reversal = (i - 23) * dt * 1000;
      if (i === n - 1) {
        heading = vehicleYaw(body) * deg;
        side = pos.x;
      }
      if (i === Math.min(n - 1, 59)) radius = Math.abs(rate) > 0.01 ? speedNow / Math.abs(rate) : null;
      if (speedNow > 2) {
        slip = Math.max(slip, Math.abs(h.slip) * deg);
        ay = Math.max(ay, lat);
      }
      roll = Math.max(roll, Math.abs(h.roll) * deg);
      if (i >= n && (Math.abs(rate) > 0.08 || Math.abs(h.slip) * deg > 2)) unsettled = i;
      if (distance === null && speedNow < 0.1) distance = Math.hypot(pos.x - start.x, pos.z - start.z);
      if (i % 10 === 0)
        trace.push([
          i,
          h.steer * deg,
          h.slip * deg,
          rate * deg,
          lat,
          h.speed * 3.6,
          h.wheels[0].angle * deg,
          h.wheels.at(-1).angle * deg,
          h.esc ?? 0,
        ]);
    }
    rc = unsettled === n + 179 ? null : Math.max(0, (unsettled + 1 - n) * dt);
    result[name] = {
      lag,
      turnTime,
      spin,
      radius,
      slip,
      ay,
      rc,
      distance,
      heading,
      side,
      reversal,
      roll,
      us: ((performance.now() - begin) * 1000) / (n + 180),
      trace,
    };
    world.free();
  }
  return JSON.parse(JSON.stringify(result, (_, v) => (typeof v === "number" ? +v.toFixed(3) : v)));
}
