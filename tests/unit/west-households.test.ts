import { expect, it } from "vitest";
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
import { census, itinerary } from "../../src/gameplay/kalos/explore/westCensus";
import { outing } from "../../src/gameplay/kalos/explore/households";
import {
  commuterSlots,
  demand,
  journey,
  householdParking,
} from "../../src/gameplay/kalos/explore/householdTravel";
import { allBays } from "../../src/gameplay/kalos/explore/parcelPlan";
import { motorRoutes, traffic } from "../../src/gameplay/kalos/explore/flow";
const n = neighbourhoodPlan(),
  d = census(n);
it("preserves 502 addresses, personal relationships and reciprocal connections", () => {
  expect(d.local).toBe(1500);
  expect(d.visitors).toBe(22);
  expect(d.homes.size).toBe(502);
  expect(new Set(d.entries.map((p) => p.id)).size).toBe(1500);
  let solo = 0,
    family = 0,
    roommates = 0;
  for (const { kind, members } of d.homes.values()) {
    if (kind === "solo") solo++;
    if (kind === "family") family++;
    if (kind === "roommates") roommates++;
    expect(members.length).toBeLessThanOrEqual(4);
    for (const p of members) {
      const contacts = d.links.get(p.id)!;
      if (
        !contacts.length ||
        contacts.some(
          (c) =>
            c.id === p.id || !d.links.get(c.id)?.some((a) => a.id === p.id),
        )
      )
        throw Error(p.id);
    }
  }
  console.log({ solo, family, roommates });
  expect(solo + family + roommates).toBe(d.homes.size);
});
it("keeps one routine per member across seven days", () => {
  for (const p of d.people.filter((p) => p.slot)) {
    for (let day = 0; day < 7; day++) {
      const { start, stay } = outing(p, day);
      if (start === 1440) continue;
      if (start + 2 * p.minutes + stay > 1440) throw Error("late " + p.id);
      const time = day * 1440 + start;
      for (const [t, state] of [
        [time + 1, "out"],
        [time + p.minutes + 1, "away"],
        [time + p.minutes + stay + 1, "back"],
      ] as const) {
        const q = itinerary(p, t);
        if (!Number.isFinite(q.x + q.z + q.y) || q.state !== state)
          throw Error(p.id + " " + q.state + " vs " + state);
      }
    }
  }
});
it("converts daily trips into bounded traffic while retaining long-stay cars", () => {
  const lines = motorRoutes.map((_, i) =>
    commuterSlots(traffic("normal", i), i),
  );
  const fleet = lines.flatMap((l) => l.cars);
  expect(new Set(fleet.map((c) => c.id)).size).toBe(fleet.length);
  const reserved = new Set(["WI-H-987-4025-B0", "WI-1200-4081-B0"]);
  for (const r of n.residents)
    if (r.motor) {
      reserved.add(r.motor.start.id);
      reserved.add(r.motor.end.id);
    }
  const parking = householdParking(allBays, d.people, reserved);
  const update = demand(d.people);
  expect([...parking.keys()].every((id) => !reserved.has(id))).toBeTruthy();
  expect(new Set([...parking.values()].map((p) => p.id)).size).toBe(
    parking.size,
  );
  const permanent = [...parking.values()].filter(
    (p) => p.mode !== "drive",
  ).length;
  console.log({
    permanent,
    parking: parking.size,
    slots: fleet.filter((c) => c.commuter).length,
  });
  expect(permanent).toBeGreaterThan(0);
  for (const time of [180, 480, 780, 1020, 1200, 1410]) {
    const pinned = new Set(
      [...parking.values()]
        .filter((p) => p.mode !== "drive" || journey(p, time) === "home")
        .map((p) => p.id),
    );
    update(time, fleet, pinned);
    for (let j = 0; j < 3; j++)
      for (const line of lines)
        line.update(0.033, [], { x: 928, z: 4110 }, "normal", false);
    const cars = fleet.filter((c) => c.commuter && c.householdDriver);
    const active = cars.filter((c) => c.enabled).length;
    const away = d.people.filter(
      (p) => !p.visitor && itinerary(p, time).state === "away",
    ).length;
    console.log({
      time,
      away,
      parked: pinned.size,
      drivers: cars.length,
      active,
    });
    expect(new Set(cars.map((c) => c.householdDriver)).size).toBe(cars.length);
    expect(cars.every((c) => !pinned.has(c.householdDriver))).toBe(true);
    if (time === 480 || time === 1020) expect(active).toBeGreaterThan(5);
    if (time === 180) expect(active).toBe(0);
  }
});
