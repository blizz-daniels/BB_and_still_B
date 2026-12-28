import { expect, it } from "vitest";
import {
  addresses,
  hotel,
  navigatorFor,
  playable,
} from "../../src/gameplay/kalos/explore/navigation";
import {
  fit,
  rotate,
  transformView,
  worldAt,
} from "../../src/gameplay/kalos/explore/mapView";
import { range } from "../../src/gameplay/kalos/explore/places";

const market = { x: 236, z: 398 },
  park = { x: 313, z: 361 };
const grand = { x: 928.65, z: 4120 };
it("connects every mapped entrance and stop to the district arrival point", () => {
  for (const m of [false, true]) {
    const start = m ? market : grand,
      guide = navigatorFor(m, start);
    const destinations = addresses[+m]!;
    expect(new Set(destinations.map((a) => a.code)).size).toBe(
      destinations.length,
    );
    for (const a of destinations) {
      expect(playable(a.door, m), a.name).toBe(true);
      const trip = guide(a.door);
      expect(trip, a.name).toBeDefined();
      expect(trip!.points.at(-1)).toEqual(start);
      expect(trip!.meters).toBeGreaterThanOrEqual(range(a.door, start) - 0.01);
      expect(trip!.meters).toBeLessThan(4300);
    }
  }
}, 30000);
it("trims the route on Road 8, reroutes from another road, and detects arrival", () => {
  const gps = navigatorFor(true, park);
  const a = gps(market)!;
  expect(a.points.length).toBeGreaterThan(10);
  expect(a.instruction).toContain("Left");
  expect(a.meters).toBeGreaterThan(range(market, park) + 5);
  const progress = gps(a.points[7]!)!;
  expect(progress.meters).toBeLessThan(a.meters - 5);
  const detour = { x: 247, z: 430 },
    rerouted = gps(detour)!;
  expect(rerouted.points[0]).toEqual(detour);
  expect(rerouted.points[1]).not.toEqual(a.points[1]);
  expect(rerouted.meters).toBeGreaterThan(progress.meters);
  expect(rerouted.points.at(-1)).toEqual(park);
  expect(gps(park)?.arrived).toBe(true);
});
it("guides Charles through the hotel's front entrance and stays on the island", () => {
  const hospital = addresses[0]![0]!.door;
  const gps = navigatorFor(false, hospital);
  const trip = gps({ x: hotel.x, z: hotel.z })!;
  expect(trip.points[1]).toEqual(hotel.address.door);
  expect(trip.points.every((p) => playable(p, false))).toBe(true);
  expect(trip.points.at(-1)).toEqual(hospital);
  expect(playable({ x: 1910, z: 4042 }, false)).toBe(false);
  expect(playable({ x: 123, z: 340 }, true)).toBe(false);
});
it("keeps the world point under the cursor through a pan and a pinch", () => {
  const from = { x: 161, z: 212 },
    to = { x: 246, z: 194 },
    size = { w: 548, h: 450 },
    view = { ...market, span: 205 };
  const point = worldAt(view, from.x, from.z, size);
  const moved = transformView(true, size, view, from, to, 0.65);
  expect(range(worldAt(moved, to.x, to.z, size), point)).toBeLessThan(0.001);
  expect(moved.span).toBeCloseTo(133.25);
});
it("fits each district in the visible panel even in portrait", () => {
  for (const m of [true, false])
    for (const size of [
      { w: 548, h: 450 },
      { w: 390, h: 363 },
    ]) {
      const view = fit(m, size),
        center = rotate(view);
      for (const a of addresses[+m]!) {
        const pos = rotate(a.door);
        expect(
          Math.abs(((pos.x - center.x) * size.w) / view.span),
        ).toBeLessThan(size.w / 2);
        expect(
          Math.abs(((pos.z - center.z) * size.w) / view.span),
        ).toBeLessThan(size.h / 2 - 52);
      }
    }
});
