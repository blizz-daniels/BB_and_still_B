import { beforeAll, expect, it } from "vitest";
import R from "@dimforge/rapier3d-compat";
import { initializePhysics } from "../../src/engine/physics/physics-world";
import {
  driveTraffic,
  tyreState,
} from "../../src/gameplay/kalos/explore/trafficTyres";
import { driveway } from "../../src/gameplay/kalos/explore/driveway";
import { allParcels } from "../../src/gameplay/kalos/explore/parcelPlan";
import {
  vehicleYaw,
  createVehiclePhysics,
  parked,
} from "../../src/gameplay/vehicles/vehicle-physics";
import { freshCondition } from "../../src/gameplay/vehicles/vehicle-condition";
import { fromExport } from "../../src/gameplay/vehicles/handling";
import { readFileSync } from "node:fs";
beforeAll(initializePhysics);
const dt = 1 / 60;
function collision(mass: number, offset: number) {
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const car = (m: number, x: number, z: number) => {
    const b = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .enabledTranslations(true, false, true)
        .enabledRotations(false, true, false)
        .setTranslation(x, 0, z)
        .setCcdEnabled(true),
    );
    world.createCollider(
      R.ColliderDesc.cuboid(0.9, 0.65, 2.2).setMass(m).setRestitution(0.12),
      b,
    );
    return b;
  };
  const npc = car(mass, 0, 0),
    player = car(1500, -4, offset),
    state = tyreState();
  player.setLinvel({ x: 10, y: 0, z: 0 }, true);
  let speed = 0,
    spin = 0,
    reaction = 0;
  for (let i = 0; i < 42; i++) {
    driveTraffic(npc, state, dt, vehicleYaw(npc), 0, 0, 4.4, 1);
    world.step();
    speed = Math.max(speed, npc.linvel().x);
    spin = Math.max(spin, Math.abs(npc.angvel().y));
    reaction = Math.max(reaction, state.settle);
  }
  world.free();
  return { speed, spin, reaction };
}
it("transfers more speed to a lighter car and rotates a car struck off centre", () => {
  const light = collision(990, 0),
    heavy = collision(2800, 0),
    side = collision(1500, 2.35);
  expect(light.speed).toBeGreaterThan(heavy.speed * 1.3);
  expect(side.spin).toBeGreaterThan(light.spin + 0.45);
  expect(side.reaction).toBeGreaterThan(0);
});
it("does not pull a stopped driver sideways to rejoin a lane", () => {
  const world = new R.World({ x: 0, y: 0, z: 0 }),
    state = tyreState();
  const car = world.createRigidBody(R.RigidBodyDesc.dynamic());
  world.createCollider(R.ColliderDesc.cuboid(0.9, 0.7, 2).setMass(1500), car);
  for (let i = 0; i < 120; i++) {
    driveTraffic(car, state, dt, 0, 1, 0, 4, 1);
    world.step();
  }
  expect(car.translation().x).toBeCloseTo(0, 5);
  expect(car.angvel().y).toBeCloseTo(0, 5);
  world.free();
});
it("holds a parked sedan on a rain-soaked grade", () => {
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.createCollider(
    R.ColliderDesc.cuboid(100, 0.1, 100)
      .setTranslation(0, -0.1, 0)
      .setRotation({ x: 0, y: 0, z: Math.sin(0.04), w: Math.cos(0.04) }),
  );
  const profile = fromExport(
    JSON.parse(
      readFileSync("public/kalagun/fleet/fleet-02-sedan.json", "utf8"),
    ),
  );
  const car = createVehiclePhysics(
    world,
    profile,
    { x: 0, y: 0.59, z: 0 },
    0,
    false,
    () => ({ surface: "wet", wetness: 1 }),
  );
  const c = freshCondition();
  world.step();
  for (let i = 0; i < 480; i++) {
    car.prepare(dt, parked, c, 1);
    world.step();
  }
  expect(Math.abs(car.body.translation().x)).toBeLessThan(0.23);
  expect(car.speed()).toBeLessThan(0.04);
  world.free();
});
it("crosses each fenced entrance within the piers and finishes aligned", () => {
  let count = 0;
  for (const p of allParcels)
    if (p.fenced)
      for (const b of p.bays) {
        const path = driveway(b);
        const end = path.at(-1)!;
        if (
          Math.hypot(end.x - b.x, end.z - b.z) > 0.01 ||
          Math.cos(end.heading - b.yaw) > -0.999
        )
          throw Error(b.id);
        for (const q of path) {
          const dx = q.x - p.building.x,
            dz = q.z - p.building.z,
            r = p.building.r;
          const x = dx * Math.cos(r) - dz * Math.sin(r),
            z = dx * Math.sin(r) + dz * Math.cos(r);
          if (Math.abs(z - p.front) < 0.4 && Math.abs(x) + 1.05 > p.gate / 2)
            throw Error(b.id);
        }
        count++;
      }
  expect(count).toBeGreaterThan(20);
});

import {
  homeDrive,
  homeRoad,
} from "../../src/gameplay/kalos/explore/homeDrive";
import { allBays } from "../../src/gameplay/kalos/explore/parcelPlan";
it.each(["WI-H-987-4025-B0", "WI-782-3848-B1", "WI-903-3789-B0"])(
  "steers a returning sedan from a road to %s on wet tarmac",
  (id) => {
    const bay = allBays.find((b) => b.id === id)!;
    const path = homeRoad(bay, bay)!;
    expect(path.length).toBeGreaterThan(26);
    const trip = homeDrive(path, true),
      world = new R.World({ x: 0, y: -9.81, z: 0 });
    const { first, startYaw } = trip;
    const plot = allParcels.find((a) => a.bays.includes(bay))!;
    const r = plot.building.r;
    for (const sign of [-1, 1]) {
      const edge = plot.half * sign;
      world.createCollider(
        R.ColliderDesc.cuboid(0.06, 0.8, plot.front / 2)
          .setTranslation(
            plot.building.x +
              Math.cos(r) * edge +
              (Math.sin(r) * plot.front) / 2,
            0.8,
            plot.building.z -
              Math.sin(r) * edge +
              (Math.cos(r) * plot.front) / 2,
          )
          .setRotation({ x: 0, y: Math.sin(r / 2), z: 0, w: Math.cos(r / 2) }),
      );
      const w = plot.half - plot.gate / 2;
      const x = (sign * (plot.gate + w)) / 2;
      world.createCollider(
        R.ColliderDesc.cuboid(w / 2, 0.8, 0.08)
          .setTranslation(
            plot.building.x + Math.cos(r) * x + Math.sin(r) * plot.front,
            0.8,
            plot.building.z - Math.sin(r) * x + Math.cos(r) * plot.front,
          )
          .setRotation({ x: 0, y: Math.sin(r / 2), z: 0, w: Math.cos(r / 2) }),
      );
    }
    world.createCollider(
      R.ColliderDesc.cuboid(600, 0.1, 600).setTranslation(bay.x, -0.1, bay.z),
    );
    const profile = fromExport(
      JSON.parse(
        readFileSync("public/kalagun/fleet/fleet-02-sedan.json", "utf8"),
      ),
    );
    const car = createVehiclePhysics(
      world,
      profile,
      { ...first, y: 0.55 },
      startYaw,
      false,
      () => ({ surface: "asphalt", wetness: 1 }),
    );
    const condition = freshCondition();
    world.step();
    let steps = 0;
    for (; steps < 9400; steps++) {
      const at = {
        ...car.body.translation(),
        speed: car.speed(),
        yaw: vehicleYaw(car.body),
      };
      const control = trip.control(at, true, () => false);
      if (!control) break;
      car.prepare(dt, control, condition, 1);
      world.step();
      car.impact();
    }
    const end = car.body.translation();
    const offset = Math.hypot(end.x - bay.x, end.z - bay.z);
    const heading = Math.cos(vehicleYaw(car.body) - bay.yaw);
    console.log(id, steps, offset, heading);
    expect(steps).toBeLessThan(9400);
    expect(Math.abs(heading)).toBeGreaterThan(0.98);
    expect(offset).toBeLessThan(0.8);
    expect(car.speed()).toBeLessThan(0.4);
    world.free();
  },
  30000,
);

it("keeps wet traffic rolling in the direction of the wheels through a bend", () => {
  const world = new R.World({ x: 0, y: 0, z: 0 }),
    state = tyreState();
  const car = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .enabledTranslations(true, false, true)
      .enabledRotations(false, true, false),
  );
  world.createCollider(R.ColliderDesc.cuboid(0.9, 0.7, 2).setMass(1500), car);
  car.setLinvel({ x: 0, y: 0, z: 6 }, true);
  let drift = 0;
  for (let i = 0; i < 270; i++) {
    const heading = vehicleYaw(car);
    driveTraffic(car, state, dt, heading, i * 0.004 - heading, 6, 4.4, 1);
    world.step();
    const { x, z } = car.linvel();
    drift = Math.max(
      drift,
      Math.abs(x * Math.cos(heading) - z * Math.sin(heading)),
    );
  }
  expect(drift).toBeLessThan(0.75);
  expect(vehicleYaw(car)).toBeGreaterThan(0.7);
  expect(car.translation().x).toBeGreaterThan(6);
  world.free();
});
