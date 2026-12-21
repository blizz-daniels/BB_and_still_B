import { beforeAll, expect, it, vi } from "vitest";
import { Scene, Vector3 } from "three";
import { physicsStep } from "../../src/engine/core/fixed-step";
import { initializePhysics, PhysicsWorld } from "../../src/engine/physics/physics-world";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
import { defaultWardrobe } from "../../src/gameplay/characters/protagonist-definitions";
import { createProtagonistParty } from "../../src/gameplay/characters/protagonist-party";
import { marketQuarter } from "../../src/gameplay/kalagos/market-quarter";
import { createTrafficView } from "../../src/gameplay/kalagos/traffic-view";
import { parkedVehicles, serviceBay, vehicleModels } from "../../src/gameplay/kalagos/vehicle-definitions";
import { openVehicles } from "../../src/gameplay/kalagos/vehicle-runtime";
import { defaultVehicles, readVehicles, VehicleStore } from "../../src/gameplay/kalagos/vehicle-store";
import { applyImpact, canDrive, conditionScore, freshCondition, impactZone } from "../../src/gameplay/vehicles/vehicle-condition";
import { chassisHeight, createVehiclePhysics } from "../../src/gameplay/vehicles/vehicle-physics";
import { compileWorld } from "../../src/world/compile-world";

beforeAll(initializePhysics);
const identity = { x: 0, y: 0, z: 0, w: 1 };
const idle = { x: 0, z: 0, jump: false };
const forward = { forward: 1, strafe: 0, brake: false };

it("accelerates different chassis, steers, brakes, reverses, and registers a directional Rapier impact", () => {
  const world = new PhysicsWorld({ x: 15, y: 1, z: 0 });
  world.addBox({ x: 0, y: -0.2, z: 0 }, { x: 80, y: 0.4, z: 80 }, identity);
  world.addBox({ x: 0, y: 1, z: -11 }, { x: 3, y: 2, z: 1 }, identity);
  const compact = createVehiclePhysics(world.world, vehicleModels.compact, { x: 0, y: chassisHeight, z: 0 }, 0);
  const van = createVehiclePhysics(world.world, vehicleModels.van, { x: 9, y: chassisHeight, z: 0 }, 0);
  const condition = freshCondition();
  function tick(compactInput = forward, vanInput = forward) {
    compact.prepare(physicsStep, compactInput, condition, 1);
    van.prepare(physicsStep, vanInput, condition, 1);
    world.step(physicsStep, idle);
    return compact.impact();
  }
  try {
    for (let i = 0; i < 75; i++) tick();
    expect(van.speed()).toBeGreaterThan(2);
    expect(compact.speed()).toBeGreaterThan(van.speed() + 1);
    let impact;
    for (let i = 0; i < 180 && !impact; i++) impact = tick();
    expect(impact?.zone).toBe("front");
    expect(impact?.speed).toBeGreaterThan(4);
    expect(compact.body.translation().z).toBeGreaterThan(-9);
    for (let i = 0; i < 80; i++) tick({ ...forward, brake: true }, { ...forward, brake: true });
    expect(compact.speed()).toBeLessThan(0.1);
    const before = compact.body.translation().z;
    for (let i = 0; i < 75; i++) tick({ ...forward, forward: -1, strafe: 1 }, { ...forward, brake: true });
    expect(compact.body.translation().z).toBeGreaterThan(before + 1);
    expect(Math.abs(compact.body.rotation().y)).toBeGreaterThan(0.1);
  } finally {
    world.dispose();
  }
});

it("records oriented component damage, loss of operation, repair and ownership independently", async () => {
  expect(impactZone(1, 0, -Math.PI / 2)).toBe("front");
  expect(impactZone(0, 1, -Math.PI / 2)).toBe("right");
  const side = applyImpact(freshCondition(), { zone: "left", speed: 10 });
  expect(side.parts.tyres).toBeGreaterThan(0);
  expect(side.parts.engine).toBe(0);
  expect(side.panels.right).toBe(0);
  let stored: unknown;
  const store = new VehicleStore({
    async read() { return stored; },
    async update(_key, edit) { const result = edit(stored); stored = structuredClone(result); return result; },
  });
  const id = "delivery-van";
  expect((await store.load())[id].owner).toBeNull();
  await store.edit(id, { kind: "claim", actor: "reggie" });
  await expect(store.edit(id, { kind: "claim", actor: "charles" })).rejects.toThrow("owner");
  const baseline = defaultVehicles()[id];
  const damage = await store.edit(id, {
    kind: "trip", pose: { at: [21, 4], yaw: -Math.PI / 2 }, fuelUsed: 0.2,
    impacts: [{ zone: "front", speed: 15 }, { zone: "front", speed: 15 }],
  });
  expect(canDrive(damage.condition, damage.fuel)).toBe(false);
  expect((await store.load())[id]).toEqual(damage);
  expect(damage.fuel).toBeCloseTo(baseline.fuel - 0.2);
  const repaired = await store.edit(id, { kind: "service", actor: "reggie" });
  expect(conditionScore(repaired.condition)).toBe(100);
  expect(repaired.fuel).toBe(1);
  expect(repaired.pose).toEqual(damage.pose);
  expect(readVehicles(undefined)["market-compact"].owner).toBe("charles");
  expect(() => readVehicles({ version: 2 })).toThrow("unsupported");
});

it("takes a danfo rider to the next stop and holds the stop for alighting", () => {
  const compiled = compileWorld(marketQuarter);
  const world = new PhysicsWorld({ x: 15, y: 1, z: 18 });
  const scene = new Scene();
  const traffic = createTrafficView(scene, compiled, world);
  try {
    expect(traffic.shuttle().stop?.name).toBe("Clockmaker Court");
    const farSide = traffic.shuttle().at[1] + vehicleModels.danfo.width * 0.49;
    for (const car of Object.values(parkedVehicles)) {
      expect(farSide).toBeLessThan(car.at[1] - vehicleModels[car.model].width * 0.49);
    }
    traffic.seatPassenger(true);
    for (let i = 0; i < 60 * 37; i++) traffic.step(physicsStep, []);
    expect(traffic.shuttle().terminal).toBe(true);
    expect(traffic.shuttle().stop?.roadX).toBeCloseTo(26.5);
    traffic.seatPassenger(false);
    for (let i = 0; i < 60 * 8; i++) traffic.step(physicsStep, []);
    expect(traffic.shuttle().stop).toBeUndefined();
  } finally {
    traffic.dispose();
    world.dispose();
  }
});

it("repairs a disabled car at the service bay, seats the driver and finds a clear exit", async () => {
  const compiled = compileWorld(marketQuarter);
  const scene = new Scene();
  const [x, z] = serviceBay.at;
  const spawn = new Vector3(x, compiled.heightAt([x, z + 2]) + 0.90, z + 2);
  const world = new PhysicsWorld(spawn);
  const party = createProtagonistParty(world, spawn, defaultWardrobe);
  const traffic = createTrafficView(scene, compiled, world);
  const initial = defaultVehicles();
  const compact = initial["market-compact"];
  compact.pose = { at: serviceBay.at, yaw: -Math.PI / 2 };
  compact.fuel = 0;
  compact.condition = applyImpact(freshCondition(), { zone: "front", speed: 12 });
  const garage = openVehicles(scene, world, compiled, party, traffic, initial);
  function step() {
    garage.prepare(physicsStep, forward);
    party.step(physicsStep, idle);
    garage.afterStep(physicsStep, forward);
  }
  try {
    expect(garage.context(party.sample())).toMatchObject({ disabled: true, service: "Repair and refuel" });
    garage.service();
    await vi.waitFor(() => expect(garage.context(party.sample())).toMatchObject({ condition: 100, fuel: 100 }));
    garage.action();
    expect(garage.riding).toBe(true);
    expect(party.activeMotor.body.isEnabled()).toBe(false);
    for (let frame = 0; frame < 3; frame++) step();
    garage.action();
    expect(garage.riding).toBe(false);
    expect(party.activeMotor.body.isEnabled()).toBe(true);
    expect(Math.abs(party.sample().actors.charles.z - z)).toBeGreaterThan(1.3);
    for(let cycle=0;cycle<7;cycle++){
      garage.action();
      expect(garage.riding).toBe(true);
      expect(party.activeMotor.body.isEnabled()).toBe(false);
      garage.action();
      expect(garage.riding).toBe(false);
      expect(party.activeMotor.body.isEnabled()).toBe(true);
    }
  } finally {
    garage.dispose();
    traffic.dispose();
    party.dispose();
    for (const root of party.roots) disposeMeshScene(root);
    world.dispose();
  }
});
