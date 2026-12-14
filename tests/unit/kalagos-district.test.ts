import { expect, it } from "vitest";
import { initializePhysics, PhysicsWorld, characterFootOffset } from "../../src/engine/physics/physics-world";
import { destinations, marketQuarter, spawn } from "../../src/gameplay/kalagos/market-quarter";
import { compileWorld, serializeWorld } from "../../src/world/compile-world";
import { createPedestrianNetwork } from "../../src/world/pedestrian-network";
import { makeGround } from "../../src/world/surface-mesh";
import { readWorldBlueprint } from "../../src/world/world-blueprint";

it("rebuilds the playable district from a valid blueprint with connected public destinations", () => {
  const rebuilt = readWorldBlueprint(JSON.parse(serializeWorld(marketQuarter)));
  const compiled = compileWorld(rebuilt);
  expect(compiled.placements).toEqual(compileWorld(marketQuarter).placements);
  expect(rebuilt.districts.map((district) => district.use)).toContain("Residential");
  expect(rebuilt.roads).toHaveLength(3);
  const network = createPedestrianNetwork(rebuilt.routes);
  for (const { at } of destinations) {
    const guide = network.guideTo(at);
    expect(guide?.(spawn.charles)?.points.at(-1)).toEqual(at);
    expect(guide?.(spawn.reggie)?.distance).toBeGreaterThan(0);
  }
  const garden = network.guideTo([26, -12])?.(spawn.charles);
  expect(garden?.points).toContainEqual([5.25, 5.55]);
  expect(garden?.points).toContainEqual([26, -5.55]);
});

it("uses shortest walks from the projected position and preserves disconnected crossings", () => {
  const network = createPedestrianNetwork([
    { id: "west", name: "West", start: [-10, 0], end: [0, 0], kind: "Pedestrian" },
    { id: "east", name: "East", start: [0, 0], end: [10, 0], kind: "Pedestrian" },
    { id: "north", name: "North", start: [0, 0], end: [0, -7], kind: "Pedestrian" },
    { id: "drive", name: "Drive", start: [10, 0], end: [0, -7], kind: "Traffic" },
    { id: "over", name: "Footbridge", start: [-4, -9], end: [-4, 9], kind: "Pedestrian" },
  ]);
  const route = network.guideTo([0, -7]);
  expect(route?.([6, 2])).toEqual({ approach: 2, distance: 15, points: [[6, 0], [0, 0], [0, -7]] });
  expect(route?.([-4, 6])).toBeUndefined();
  expect(network.guideTo([3, 4])).toBeUndefined();
});

it("grounds the character on the same terrain triangles used in the district view", async () => {
  await initializePhysics();
  const compiled = compileWorld(marketQuarter);
  const at = spawn.charles;
  const world = new PhysicsWorld({ x: at[0], z: at[1], y: 2 });
  const mesh = makeGround(marketQuarter, compiled);
  try {
    world.addTerrain(new Float32Array(mesh.geometry.getAttribute("position").array),
      new Uint32Array(mesh.geometry.index!.array));
    for (let frame = 0; frame < 100; frame++) world.step(1 / 60, { x: 0, z: 0, jump: false });
    const position = world.primary.body.translation();
    expect(world.primary.isGrounded).toBe(true);
    expect(position.y).toBeCloseTo(compiled.heightAt([position.x, position.z]) + characterFootOffset, 2);
  } finally {
    world.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});
