import { expect, it } from "vitest";
import { Trip, total, pose, district, marks } from "../../src/gameplay/kalos/trip";
import { capitalTypes } from "../../src/gameplay/kalos/capital-types";

it("runs the chauffeur route continuously and leaves at least fourteen minutes for dialogue", () => {
  const trip = new Trip();
  let previous = pose(0);
  let maxStep = 0;
  const areas = new Set<string>();
  while (trip.s < total && trip.elapsed < 960) {
    trip.advance(1 / 60);
    areas.add(district(trip.s));
    const p = pose(trip.s);
    maxStep = Math.max(maxStep, Math.hypot(p.x - previous.x, p.z - previous.z));
    previous = p;
  }
  expect(maxStep).toBeLessThan(0.4);
  expect([...areas]).toEqual(["West Island", "Lagoon Bridge", "Old Town", "Civic Heights", "Financial District", "Mega Park"]);
  expect(marks.length).toBe(27);
  expect(trip.s).toBeCloseTo(9267.716, 2);
  expect(trip.elapsed).toBeGreaterThanOrEqual(840);
  expect(trip.speed).toBe(0);
  const end = trip.elapsed;
  trip.advance(1 / 60);
  expect(trip.elapsed).toBe(end);
});

it("keeps the KoK catalog complete with stable keys", () => {
  expect(new Set(capitalTypes.map(k => k.id)).size).toBe(300);
  expect(new Set(capitalTypes.map(k => k.name)).size).toBe(300);
  const counts = [...new Set(capitalTypes.map(k => k.family))].map(name => capitalTypes.filter(k => k.family === name));
  expect(counts.length).toBe(12);
  for (const group of counts) expect(group).toHaveLength(25);
});

it("puts the car at its paused position on the island and omits it after the bridge", async () => {
  const { atlasData } = await import("../../src/gameplay/kalos/atlas/model");
  const island = atlasData(215);
  expect(island.here).toEqual(pose(215));
  expect(island.all).toHaveLength(172);
  expect(island.roads).toHaveLength(15);
  expect(island.ride[0]).toEqual([928,4144]);
  expect(island.ride[2]).toEqual([1672,4088]);
  expect(atlasData(800).here).toBeNull();
  expect(atlasData(800).district).toBe("Lagoon Bridge");
});
