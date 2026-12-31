import { it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import R from "@dimforge/rapier3d-compat";
import { initializePhysics } from "../../src/engine/physics/physics-world";
import { freshCondition } from "../../src/gameplay/vehicles/vehicle-condition";
import {
  vehicleYaw,
  chassisHeight,
  createVehiclePhysics,
} from "../../src/gameplay/vehicles/vehicle-physics";
import { fromExport } from "../../src/gameplay/vehicles/handling";
import { commuteInput } from "../../src/gameplay/kalos/explore/commuteMotor";
import { traffic, routes } from "../../src/gameplay/kalos/explore/flow";
import {
  board,
  dispatch,
  validBoard,
  traceDriver,
} from "../../src/gameplay/kalos/explore/dutyBoard";
import { week, validWeek } from "../../src/gameplay/kalos/explore/week";
import { buildWeek } from "../../src/gameplay/kalos/explore/weekPlan";
beforeAll(initializePhysics);
it("steers a physical sedan onto an offset line and brakes at its endpoint", () => {
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 60;
  world.createCollider(
    R.ColliderDesc.cuboid(100, 0.15, 100).setTranslation(0, -0.15, 0),
  );
  const profile = fromExport(
    JSON.parse(
      readFileSync("public/kalagun/fleet/fleet-02-sedan.json", "utf8"),
    ),
  );
  const car = createVehiclePhysics(
    world,
    profile,
    { x: 0, y: chassisHeight + 0.025, z: 0 },
    0,
    false,
  );
  const condition = freshCondition(),
    end = { x: 3, y: 0, z: -35, yaw: 0 };
  world.step();
  for (let i = 0; i < 1000; i++) {
    const p = car.body.translation();
    const u = commuteInput(
      { ...p, yaw: vehicleYaw(car.body), speed: car.speed() },
      {
        end,
        remaining: Math.max(0, 35 + p.z),
        target: { ...end, z: Math.max(end.z, p.z - 6) },
        rate: 1,
      },
    );
    car.prepare(1 / 60, u, condition, 1);
    world.step();
    car.impact();
  }
  const p = car.body.translation();
  console.log("sedan final", p.x, p.z, car.speed());
  expect(Math.hypot(p.x - 3, p.z + 35)).toBeLessThan(1.2);
  expect(car.speed()).toBeLessThan(0.4);
  world.free();
});
it("waits for the actual chassis when a car falls behind and preserves it on reload", () => {
  const layout = buildWeek(),
    sim = week(layout);
  while (!sim.view().driving && sim.view().time < 800) sim.advance(1);
  const start = sim.view();
  expect(sim.guidance()).toBeDefined();
  for (let i = 0; i < 200; i++)
    sim.advance(0.1, { items: [] }, { ...start.car, speed: 0 });
  expect(sim.view().progress - start.progress).toBeLessThan(0.1);
  expect(validWeek(sim.save())).toBe(true);
  const other = week(layout);
  other.restore(sim.save(), 0);
  expect(other.view()).toEqual(sim.view());
  other.advance(800);
  expect(other.view().chassis).toBeUndefined();
});
it("dispatches two different jobs on the Grand circuit using existing kerb control", () => {
  const t = traffic("normal", 0),
    s = board();
  const taxi = t.cars.find(
    (c) => c.dir === 1 && c.model === 13 && c.brain.tier === "citizen",
  )!;
  const van = t.cars.find(
    (c) => c.dir === 1 && c.model === 11 && c.brain.tier === "citizen",
  )!;
  for (const c of [taxi, van]) {
    c.enabled = true;
    c.s = 75;
    Object.assign(c, routes[0]!.pose(75, 1));
    dispatch(s, [c]);
    expect(s.runs.length).toBe(1);
    const booking = s.runs[0]!.passenger;
    c.s = c.destination;
    c.shift = 3;
    c.arrival = 2;
    c.brain.goal++;
    dispatch(s, [c]);
    expect(traceDriver(c, s).booking).toBe(booking);
    c.s = c.destination;
    c.brain.goal++;
    dispatch(s, [c]);
    expect(s.runs).toHaveLength(0);
  }
  expect(s.fares).toBe(1);
  expect(s.jobs).toBe(1);
  expect(validBoard(s)).toBe(true);
});
it("releases a missed pickup and rotates the bus driver at the Grand after eight stops", () => {
  const t = traffic("normal", 0),
    s = board(),
    bus = t.cars.find((c) => c.dir === -1 && c.model === 8)!;
  const taxi = t.cars.find(
    (c) => c.dir === 1 && c.model === 13 && c.brain.tier === "citizen",
  )!;
  taxi.s = 76;
  dispatch(s, [taxi]);
  taxi.s = 120;
  dispatch(s, [taxi]);
  expect(s.cancelled).toBe(1);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 0, 0]) {
    bus.lastServed = n;
    dispatch(s, [bus]);
  }
  expect(s.handovers).toBe(1);
  expect(validBoard(s)).toBe(true);
});
it("runs dispatch on a populated Grand circuit with real traffic updates", () => {
  const t = traffic("normal", 0),
    s = board();
  const focus = routes[0]!.pose(125, 1);
  for (let i = 0; i < 3600; i++) {
    dispatch(s, t.cars);
    t.update(1 / 30, [], focus, "normal", false);
  }
  console.log(
    "Grand circuit over 120 seconds",
    s.bookings,
    s.fares,
    s.jobs,
    s.cancelled,
    s.runs.length,
  );
  expect(validBoard(s)).toBe(true);
  expect(s.bookings).toBe(s.fares + s.jobs + s.cancelled + s.runs.length);
  expect(s.fares + s.jobs).toBeGreaterThan(0);
}, 30000);
it("drives Emeka's actual route coordinates on a flat Rapier track", () => {
  const layout = buildWeek(),
    sim = week(layout, 430);
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 60;
  world.createCollider(
    R.ColliderDesc.cuboid(600, 0.15, 600).setTranslation(1100, -0.15, 4060),
  );
  const profile = fromExport(
    JSON.parse(
      readFileSync("public/kalagun/fleet/fleet-02-sedan.json", "utf8"),
    ),
  );
  const car = createVehiclePhysics(
    world,
    profile,
    { x: layout.a.x, y: chassisHeight + 0.025, z: layout.a.z },
    layout.a.yaw,
    false,
  );
  const condition = freshCondition();
  world.step();
  for (const [end, phase] of [
    [layout.b, "toDesk"],
    [layout.a, "upstairs"],
  ] as const) {
    while (!sim.view().driving && sim.view().time < 1440) sim.advance(0.1);
    expect(sim.view().driving).toBe(true);
    let ticks = 0,
      maxDeviation = 0;
    while (sim.view().driving && ticks++ < 12000) {
      const p = car.body.translation(),
        actual = {
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: vehicleYaw(car.body),
          speed: car.speed(),
        };
      const g = sim.guidance()!;
      const u = commuteInput(actual, g);
      maxDeviation = Math.max(
        maxDeviation,
        Math.hypot(p.x - g.target.x, p.z - g.target.z),
      );
      car.prepare(1 / 60, u, condition, 1);
      world.step();
      car.impact();
      sim.advance(1.35 / 60, { items: [] }, actual);
    }
    const p = car.body.translation(),
      error = Math.hypot(p.x - end.x, p.z - end.z);
    console.log(
      "Emeka flat replay",
      ticks,
      maxDeviation,
      error,
      sim.view().phase,
      sim.view().progress,
    );
    expect(sim.view().phase).toBe(phase);
    expect(error).toBeLessThan(1.2);
    expect(car.speed()).toBeLessThan(0.4);
  }
  world.free();
}, 30000);
