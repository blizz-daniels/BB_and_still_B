import { expect, it } from "vitest";
import {
  beachOrder,
  shorePoint,
  lodges,
  counters,
  openBeaches,
  beachDestinations,
} from "../../src/gameplay/kalos/explore/beachPlan";
import { beachVisitors } from "../../src/gameplay/kalos/explore/coast";
import { navigation } from "../../src/gameplay/kalos/explore/accessRoute";
import { blocksRoad } from "../../src/gameplay/kalos/blocks";
import { onWest } from "../../src/gameplay/kalos/explore/parcelPlan";

it("distributes visitors around usable banks without standing on roads", () => {
  const seen = new Set<string>();
  expect(openBeaches.length).toBeGreaterThan(100);
  for (let t = 360; t <= 1140; t += 15) {
    const people = beachVisitors(t);
    expect(new Set(people.map((p) => p.id)).size).toBe(people.length);
    for (const p of people) seen.add(p.id);
    expect(
      people.filter((p) => !onWest(p) || blocksRoad(p.x, p.z, 0.4)),
    ).toEqual([]);
  }
  for (const a of openBeaches)
    expect(seen.has("DAY-" + a.index + "-0")).toBe(true);
});
it("keeps the same overnight guests at the hotel, on the beach and at lunch", () => {
  const guests = beachVisitors(60)
    .filter((p) => p.task === "Sleeping at hotel")
    .map((p) => p.id);
  expect(guests.length).toBe(6);
  expect(
    beachVisitors(900)
      .filter((p) => p.task === "Hotel beach walk")
      .map((p) => p.id),
  ).toEqual(guests);
  expect(
    beachVisitors(700).filter((p) => p.task === "Buying refreshments"),
  ).toHaveLength(2);
  const wet = beachVisitors(900, true);
  expect(
    wet.filter((p) => p.task === "In guest room").map((p) => p.id),
  ).toEqual(guests);
  expect(wet.some((p) => p.id.startsWith("DAY-"))).toBe(false);
});
it("serves drinks and meals on separate sides during trading hours", () => {
  expect(counters.length).toBe(6);
  for (const c of counters) {
    const a = shorePoint(c, -1.3, 1.2),
      b = shorePoint(c, 1.3, 1.2);
    expect(beachOrder(a, 504)?.price).toBe(0);
    expect(beachOrder(a, 505)?.price).toBe(100);
    expect(beachOrder(b, 1440 + 1089)?.price).toBe(250);
    expect(beachOrder(b, 1090)?.price).toBe(0);
    expect(beachOrder(shorePoint(c, 0, -1), 800)).toBeUndefined();
  }
});
it("leaves two open bays at each hotel and guides visitors from the Grand", () => {
  for (const l of lodges) {
    expect(l.bays.filter((b) => !b.occupied)).toHaveLength(2);
    expect(l.bays.every((b) => onWest(b) && !blocksRoad(b.x, b.z, 2))).toBe(
      true,
    );
  }
  const guide = navigation(() => true),
    start = { x: 928.65, z: 4120 };
  for (const d of beachDestinations) {
    expect(guide(start, d.code, false)?.points.at(-1), d.name).toEqual(d.door);
    if (d.lodge)
      expect(guide(start, d.code, true)?.points.at(-1)).toEqual(
        shorePoint(d.lodge, 0, 4),
      );
  }
});
