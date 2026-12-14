import { Quaternion, Vector3 } from "three";
import { expect, it } from "vitest";
import { initializePhysics, PhysicsWorld } from "../../src/engine/physics/physics-world";
import {
  buildingShell, buildingSites, doorHeight, doorWidth, floorTop, fromBuilding, inBuildingSpace, interiorCameraLimit, isInside,
} from "../../src/gameplay/kalagos/buildings";
import { marketQuarter } from "../../src/gameplay/kalagos/market-quarter";
import {
  activeUtilities, decodeProperties, hasBuildingAccess, PropertyAccessError, PropertyStore,
} from "../../src/gameplay/kalagos/property-store";
import { compileWorld } from "../../src/world/compile-world";

const [home, shop] = buildingSites(compileWorld(marketQuarter));

it("aligns the building shell and doorway with the existing rotated terrace", async () => {
  await initializePhysics();
  const site = home!;
  const { plan } = site;
  const front = plan.depth / 2;
  const position = (...at: Parameters<typeof fromBuilding>[1]) => new Vector3(...fromBuilding(site, at));
  const viewFrom = position(plan.doorX, 1.6, front - 0.8);
  expect(interiorCameraLimit(site, viewFrom, new Vector3(0, 0, -1), 3)).toBeCloseTo(0.715);
  const scaled = { ...site, scale: 1.35 };
  const worldPosition = fromBuilding(scaled, [1.1, 1.3, -0.4]);
  const local = inBuildingSpace(scaled, { x: worldPosition[0], y: worldPosition[1], z: worldPosition[2] });
  expect(local).toEqual([expect.closeTo(1.1), expect.closeTo(1.3), expect.closeTo(-0.4)]);
  const start = position(plan.doorX, 1.04, front + 1.22);
  const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), site.yaw);
  const world = new PhysicsWorld(start);
  try {
    world.addBox(position(0, -0.20, 0), new Vector3(12, 0.4, 12), rotation);
    for (const box of buildingShell(plan)) world.addBox(position(...box.position), new Vector3(...box.size), rotation);
    const door = world.addBox(position(plan.doorX, floorTop + doorHeight / 2, front - 0.09),
      new Vector3(doorWidth - 0.05, doorHeight - 0.05, 0.10), rotation);
    const trace = new Vector3(0, 0, -1).applyQuaternion(rotation);
    function walk() {
      for (let frame = 0; frame < 95; frame++) {
        world.step(1 / 60, { x: trace.x * 2.7, z: trace.z * 2.7, jump: false });
      }
      return inBuildingSpace(site, world.primary.body.translation());
    }
    expect(walk()[2]).toBeGreaterThan(front);
    door.setEnabled(false);
    expect(isInside(plan, walk())).toBe(true);
    world.primary.move(position(plan.doorX + 1.28, 1.04, front + 1.22));
    expect(walk()[2]).toBeGreaterThan(front);
  } finally {
    world.dispose();
  }
});

it("commits resident rights and independent furniture and utility changes through versioned updates", async () => {
  let document: unknown;
  let transactions: Promise<unknown> = Promise.resolve();
  const store = new PropertyStore({
    async read() { return structuredClone(document); },
    update(_key, change) {
      const operation = transactions.then(() => {
        const updated = change(structuredClone(document));
        document = structuredClone(updated);
        return updated;
      });
      transactions = operation.catch(() => undefined);
      return operation;
    },
  });
  const initial = await store.load();
  expect(hasBuildingAccess(home!.plan, initial["clockmaker-flat"], "charles")).toBe(false);
  expect(hasBuildingAccess(shop!.plan, initial["ade-provisions"], "reggie")).toBe(true);
  await store.save(home!.plan, "charles", { kind: "register" });
  await expect(store.save(home!.plan, "reggie", { kind: "register" })).rejects.toBeInstanceOf(PropertyAccessError);
  await expect(store.save(home!.plan, "reggie", { kind: "chair", slot: 1 })).rejects.toBeInstanceOf(PropertyAccessError);
  await Promise.all([
    store.save(home!.plan, "charles", { kind: "chair", slot: 1 }),
    store.save(home!.plan, "charles", { kind: "electricity", on: false }),
    store.save(shop!.plan, "reggie", { kind: "tap", open: true }),
  ]);
  const saved = await store.load();
  expect(saved["clockmaker-flat"]).toEqual({ resident: "charles", electricityOn: false, tapOpen: false, chairSlot: 1 });
  expect(saved["ade-provisions"]).toMatchObject({ resident: null, electricityOn: true, tapOpen: true });
  expect(activeUtilities(shop!.plan, saved["ade-provisions"])).toEqual({ powered: true, runningWater: true });
  expect(activeUtilities(shop!.plan, saved["ade-provisions"], { "market-feeder": false, "market-main": false }))
    .toEqual({ powered: false, runningWater: false });
});

it("keeps older browser documents readable and rejects malformed property records", () => {
  const initial = decodeProperties(undefined);
  expect(decodeProperties({ version: 1, properties: {} })).toEqual(initial);
  expect(decodeProperties({ version: 1, properties: { "clockmaker-flat": initial["clockmaker-flat"] } })).toEqual(initial);
  expect(() => decodeProperties({ version: 2, properties: initial })).toThrow("unsupported format");
  expect(() => decodeProperties({
    version: 1, properties: { ...initial, "clockmaker-flat": { ...initial["clockmaker-flat"], chairSlot: 2 } },
  })).toThrow("invalid");
});
