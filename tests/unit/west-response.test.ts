import { it, expect } from "vitest";
import {
  observes,
  checkpoint,
  reinforcement,
  lookoutSites,
  chasePlan,
} from "../../src/gameplay/kalos/explore/response";
import {
  distance,
  pursuitInput,
  PatrolRoads,
} from "../../src/gameplay/kalos/explore/patrol";
import { motorRoutes, stops } from "../../src/gameplay/kalos/explore/flow";
import { places, inRoom } from "../../src/gameplay/kalos/explore/places";
import { Wanted } from "../../src/gameplay/kalos/explore/wanted";

it("keeps lookouts on West Island and clear of traffic lanes, buildings and stops", () => {
  expect(lookoutSites).toHaveLength(15);
  for (const site of lookoutSites) {
    expect(site.x).toBeLessThan(1650);
    expect(places.some((v) => inRoom(v, site))).toBe(false);
    expect(stops.some((p) => distance(p, site) < 6)).toBe(false);
    for (const road of motorRoutes) {
      expect(
        road.road.some(
          (p, i) =>
            distance(p, site) < 9 &&
            [1, -1].some((dir) => distance(road.pose(i, dir), site) < 2.18),
        ),
        site.name,
      ).toBe(false);
    }
  }
});
const p = { x: 0, z: 0 },
  v = { x: 0, z: -12 };
it("accounts for the direction of a parked patrol, proximity, darkness and rain", () => {
  const q = { x: 0, z: -80 };
  expect(observes(p, 0, q, "day", false)).toBe(true);
  expect(observes(p, Math.PI, q, "day", false)).toBe(false);
  expect(observes(p, 0, q, "day", true)).toBe(false);
  expect(observes(p, 0, q, "rain", false)).toBe(false);
  expect(observes(p, Math.PI, { x: 2, z: -9 }, "day", false)).toBe(true);
});
it("closes behind a fleeing vehicle at three shields, then brakes after contact or surrender", () => {
  const lead = { x: 0, z: -5 };
  const plan = (level: number, recover = false) =>
    chasePlan(p, lead, v, level, 0, recover);
  expect(plan(2).tactic).toBe("Follow");
  expect(plan(3).tactic).toBe("Contact");
  expect(plan(3).targetSpeed).toBeGreaterThan(12);
  expect(
    pursuitInput(p, 0, 12, plan(3).aim, 5, 0, false, plan(3).targetSpeed)
      .forward,
  ).toBe(1);
  expect(plan(3, true).targetSpeed).toBeLessThan(12);
  expect(chasePlan(p, lead, p, 6, 0, false).tactic).toBe("Follow");
  expect(pursuitInput(p, 0, 12, lead, 5, 12, false).brake).toBe(true);
});
it("separates the flankers and uses an ahead unit for interception", () => {
  const a = chasePlan(p, v, v, 4, 1, false),
    b = chasePlan(p, v, v, 4, 2, false);
  expect(a.tactic).toBe("Contain");
  expect(a.aim.x * b.aim.x).toBeLessThan(0);
  expect(chasePlan({ x: 2, z: -34 }, v, v, 4, 2, false).tactic).toBe(
    "Intercept",
  );
});
it("keeps six shields for 44 seconds out of sight, restarting only on a sighting", () => {
  const w = new Wanted(),
    e = [{ name: "Witness", quality: 0.88 }];
  for (const type of ["hijack", "damage", "serious"] as const)
    w.report(type, "car", p, 0, e);
  w.tick(2.1, p, "car", 10, 0, Infinity, false, false);
  for (let i = 0; i < 5; i++)
    w.tick(w.interval, p, "car", 10, 0, 30, false, false);
  expect(w.level).toBe(6);
  w.tick(43, v, "car", 10, 0, Infinity, false, false);
  expect(w.seconds).toBe(1);
  expect(w.last).toEqual(p);
  w.tick(0.1, v, "car", 10, 0, 30, false, false);
  expect(w.seconds).toBe(44);
  expect(w.last).toEqual(v);
});
it("searches in different directions from the last sighting", () => {
  const path = new PatrolRoads(),
    last = { x: 842, z: 4138 };
  path.route(last);
  expect(distance(path.search(last, 1), path.search(last, 2))).toBeGreaterThan(
    20,
  );
});

it("escalates mobile support independently from the cross-road line", () => {
  expect(reinforcement(2, 1)).toBe("Patrol");
  expect(reinforcement(3, 1)).toBe("Jeep");
  expect(reinforcement(3, 2)).toBe("Patrol");
  expect(reinforcement(4, 2)).toBe("SWAT");
  expect(reinforcement(6, 4)).toBe("Jeep");
});
it("only blocks clear carriageways ahead of a fast enough sighting", () => {
  const at = { x: 1479, z: 4197 },
    velocity = { x: 0, z: 9 };
  const line = (level: number) => checkpoint(at, velocity, level, () => true);
  expect(line(3)).toBeUndefined();
  expect(line(4)?.row.map((v) => v.kind)).toEqual(["Jeep"]);
  expect(line(5)?.row.map((v) => v.kind)).toEqual(["SWAT", "Jeep"]);
  const b = line(6)!;
  expect(b.row.map((v) => v.kind)).toEqual(["SWAT", "Tank"]);
  expect(b.z - at.z).toBeGreaterThanOrEqual(74);
  expect(distance(b.row[0]!, b.row[1]!)).toBeGreaterThan(5.1);
  expect(checkpoint(at, velocity, 6, (p) => p.x < 1480)).toBeUndefined();
  expect(checkpoint(at, { x: 0, z: 4 }, 6, () => true)).toBeUndefined();
  expect(checkpoint(at, { x: 10, z: 1 }, 6, () => true)).toBeUndefined();
  expect(
    checkpoint({ x: 1480, z: 4290 }, { x: 0, z: -10 }, 6, () => true)?.z,
  ).toBeLessThan(4220);
});

it("leaves enough room for a heavy tank next to the SWAT cab", () => {
  const line = checkpoint(
    { x: 1479, z: 4197 },
    { x: 0, z: 10 },
    6,
    () => true,
  )!;
  expect(distance(line.row[0]!, line.row[1]!)).toBeGreaterThan(6.25);
});
