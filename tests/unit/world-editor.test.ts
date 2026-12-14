import { Raycaster, Vector3 } from "three";
import { expect, it } from "vitest";
import { compileWorld, serializeWorld } from "../../src/world/compile-world";
import { generatedId, readWorldBlueprint } from "../../src/world/world-blueprint";
import { marketQuarter } from "../../src/studio/world-editor/world-fixture";
import { makeWorldScene } from "../../src/studio/world-editor/world-scene";
import { encodeWorldFile, WorldStore } from "../../src/studio/world-editor/world-store";

it("reconstructs the exact terrain and placements from a portable world file", () => {
  const first = compileWorld(marketQuarter);
  const restored = readWorldBlueprint(JSON.parse(encodeWorldFile(marketQuarter)));
  const second = compileWorld(restored);
  expect(second.fingerprint).toBe(first.fingerprint);
  expect(second.values).toEqual(first.values);
  expect(second.placements).toEqual(first.placements);
  expect(second.assets.size).toBe(5);
  expect(second.placements).toHaveLength(42);
  const reordered = Object.fromEntries(Object.entries(restored).reverse());
  expect(serializeWorld(readWorldBlueprint(reordered))).toBe(serializeWorld(restored));
});

it("keeps an overridden placement tied to its ID across seed changes", () => {
  const id = generatedId("layout-market", 0, 0);
  const otherId = generatedId("layout-market", 0, 1);
  const original = compileWorld(marketQuarter);
  const edited = readWorldBlueprint({
    ...marketQuarter,
    seed: marketQuarter.seed + 1,
    overrides: [{ id, transform: { at: [-37, -31], yaw: 80, scale: 1.25 }, hidden: true }],
  });
  const next = compileWorld(edited);
  expect(next.placements.find((item) => item.id === id)).toMatchObject({
    at: [-37, -31], yaw: 80, scale: 1.25, hidden: true, overridden: true,
  });
  expect(next.placements.find((item) => item.id === otherId)?.at)
    .not.toEqual(original.placements.find((item) => item.id === otherId)?.at);

  const viewport = makeWorldScene(edited, next);
  try {
    expect([...viewport.picks.values()].flat()).not.toContain(id);
  } finally {
    viewport.dispose();
  }
});

it("conforms rendered roads to the same edited terrain that raises placements", () => {
  const world = readWorldBlueprint({
    ...marketQuarter,
    terrain: { ...marketQuarter.terrain, relief: 0, edits: [
      { at: [0, 0], height: 3 }, { at: [4, 0], height: 4 }, { at: [0, 4], height: 6 },
    ] },
    roads: [{ id: "ramp-road", name: "Slope test", start: [-9, 1], end: [10, 1], width: 7 }],
  });
  const compiled = compileWorld(world);
  expect(compiled.heightAt([1, 1])).toBeCloseTo(4);
  const viewport = makeWorldScene(world, compiled);
  try {
    const road = viewport.root.getObjectByName("Road surfaces");
    if (!road) throw new Error("Road fixture did not render");
    viewport.root.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(1, 15, 1), new Vector3(0, -1, 0));
    expect(ray.intersectObject(viewport.terrain)[0]?.point.y).toBeCloseTo(4);
    expect(ray.intersectObject(road)[0]?.point.y).toBeCloseTo(4.13);
  } finally {
    viewport.dispose();
  }
});

it("rejects unsupported versions, missing assets, out-of-bounds layouts and duplicate edits", () => {
  expect(() => readWorldBlueprint({ ...marketQuarter, version: 2 })).toThrow("version 1");
  expect(() => readWorldBlueprint({ ...marketQuarter, assets: [] })).toThrow("asset revision missing");
  expect(() => readWorldBlueprint({
    ...marketQuarter, layouts: [{ ...marketQuarter.layouts[0], origin: [58, 10] }],
  })).toThrow("outside the terrain");
  expect(() => readWorldBlueprint({
    ...marketQuarter,
    terrain: { ...marketQuarter.terrain, edits: [{ at: [0, 0], height: 1 }, { at: [0, 0], height: 2 }] },
  })).toThrow("more than one height");
});

it("saves and reloads a validated draft and refuses a stale writer", async () => {
  let saved: unknown;
  const store = new WorldStore({
    async read() { return structuredClone(saved); },
    async update(_key, apply) {
      const value = apply(structuredClone(saved));
      saved = structuredClone(value);
      return value;
    },
  }, marketQuarter);
  const first = await store.load();
  expect(first.revision).toBe(0);
  const changed = { ...first.world, name: "Market East rehearsal" };
  await expect(store.save(changed, 0)).resolves.toMatchObject({ revision: 1 });
  await expect(store.save(first.world, 0)).rejects.toThrow("another tab");
  expect((await store.load()).world.name).toBe(changed.name);
});
