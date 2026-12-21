import { it, expect } from "vitest";
import { neighbours, neighbourAssets, routine } from "../../src/gameplay/kalagun/neighbours";
import { validateDefinition, validId } from "../../src/engine/assets/asset-definition";
import { roadSurface, inYard, sites, distance } from "../../src/world/kalagun";
import { inStore, inGarage } from "../../src/gameplay/kalagun/journey";
import { createCitizen } from "../../src/gameplay/kalagos/citizen-model";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
it("maintains 50 distinct editable street identities and working skinned meshes", () => {
  expect(new Set(neighbours.map((n) => n.number)).size).toBe(50);
  expect(new Set(neighbours.map((n) => n.name)).size).toBe(50);
  expect(new Set(neighbours.map((n) => JSON.stringify(n.appearance))).size).toBe(50);
  for (const [i, n] of neighbours.entries()) {
    const entry = neighbourAssets[i]!;
    expect(entry.id).toBe(n.assetId);
    expect(validId(entry.id)).toBe(true);
    expect(validateDefinition(entry.revisions[0]!.data)).toEqual([]);
    const a = createCitizen(n, 0);
    a.animate(0.4, 1, true);
    expect(a.root.userData.motion).toBe("Talk");
    a.dispose();
    disposeMeshScene(a.root);
  }
});
it("reconstructs routes from the clock and keeps work paths out of the road and interiors", () => {
  const bad = new Set<number>();
  for (const n of neighbours) {
    expect(routine(n, 720)).toEqual(routine(n, 2160));
    expect(routine(n, 720).active).toBe(true);
    expect(routine(n, 100).active).toBe(false);
    for (let i = 0; i <= 20; i++) {
      const p = { x: n.x + ((n.tx - n.x) * i) / 20, z: n.z + ((n.tz - n.z) * i) / 20 };
      if (roadSurface(p) || inYard(p) || inStore(p) || inGarage(p) || distance(p, sites.repair) < 1.4)
        bad.add(n.number);
    }
  }
  expect([...bad]).toEqual([]);
});

import { pitches, sitesInProgress } from "../../src/gameplay/kalagun/streetscape";
import { AdaptiveScale } from "../../src/engine/rendering/adaptive-scale";
import { windAt, tradeWind } from "../../src/gameplay/kalagun/breeze";
it("leaves a body-width of clearance around produce and building works", () => {
  for (const n of neighbours)
    for (let i = 0; i <= 24; i++) {
      const x = n.x + ((n.tx - n.x) * i) / 24,
        z = n.z + ((n.tz - n.z) * i) / 24;
      const hit =
        pitches.some(([a, b]) => Math.abs(x - a) < 1.5 && Math.abs(z - b) < 0.92) ||
        sitesInProgress.some(([a, b]) => Math.abs(x - a) < 4 && Math.abs(z - b) < 3);
      if (hit) throw Error(n.name);
    }
});
it("bounds pixel scaling and restores it after sustained recovery", () => {
  const quality = new AdaptiveScale(30);
  for (let i = 0; i < 150; i++) quality.sample(0.1);
  expect(quality.scale).toBe(0.68);
  for (let i = 0; i < 650; i++) quality.sample(1 / 60);
  expect(quality.scale).toBe(1);
  expect(quality.sample(4)).toBe(false);
});
it("keeps the trade wind deterministic, adjustable and gusting", () => {
  expect(windAt(2)).toEqual(windAt(2));
  expect(windAt(2)).not.toEqual(windAt(3));
  expect(windAt(2, { ...tradeWind, strength: 0 })).toEqual({ x: 0, z: 0 });
});
