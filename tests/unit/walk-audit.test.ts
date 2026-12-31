import { steer } from "../../src/gameplay/kalos/explore/routeSafety";
import { it, expect } from "vitest";
import { population } from "../../src/gameplay/kalos/explore/publicLife";
import { blocksRoad } from "../../src/gameplay/kalos/blocks";
import { census, itinerary } from "../../src/gameplay/kalos/explore/westCensus";
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
import { buildWeek } from "../../src/gameplay/kalos/explore/weekPlan";
it("keeps ordinary walks and waiting areas clear of all mapped lanes", () => {
  for (const p of population()) {
    if (p.role === "cross") continue;
    const n = ["wait", "chat", "sell", "door"].includes(p.role)
      ? 0
      : Math.ceil(Math.hypot(p.a.x - p.b.x, p.a.z - p.b.z) * 2);
    for (let k = 0; k <= n; k++) {
      const f = k / (n || 1),
        x = p.a.x * (1 - f) + p.b.x * f,
        z = p.a.z * (1 - f) + p.b.z * f;
      if (blocksRoad(x, z, 0.35))
        throw Error(p.id + " walks in lane at " + x + "," + z);
    }
  }
});
const plan = neighbourhoodPlan();
it("routes foot commutes along pavements between crossings", () => {
  const week = buildWeek();
  const paths = [
    week.leisure,
    week.footCommute,
    ...plan.residents.map((p) => p.points),
  ];
  for (const path of paths) {
    let max = 0,
      exposure = 0;
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]!,
        b = path[i]!,
        len = Math.hypot(a.x - b.x, a.z - b.z);
      const steps = Math.ceil(len * 2);
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        exposure = blocksRoad(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 0)
          ? exposure + len / steps
          : 0;
        max = Math.max(max, exposure);
      }
    }
    // The broadest traversed street is 16 m wide. Allow for a slightly oblique crossing.
    expect(max).toBeLessThan(18);
  }
});
it("stays at the same seat across a change of home activity", () => {
  const people = census(plan).people;
  const p = people.find(
    (p) =>
      p.slot === 1 &&
      itinerary(p, 1168).state === "Eating" &&
      itinerary(p, 1198).state === "Household chat",
  )!;
  const a = itinerary(p, 1168);
  for (let t = 1169; t < 1198; t += 0.5) {
    const q = itinerary(p, t);
    expect(q.x).toBeCloseTo(a.x);
    expect(q.z).toBeCloseTo(a.z);
    expect(q.state).not.toBe("Moving indoors");
  }
});

it("waits at the kerb for approaching traffic before crossing", () => {
  const p = population().find((p) => p.role === "cross")!;
  const yaw = Math.atan2(p.b.x - p.a.x, p.b.z - p.a.z);
  const x = Math.sin(yaw),
    z = Math.cos(yaw);
  const foot = { x: p.a.x + x * 0.65, z: p.a.z + z * 0.65, y: 0, yaw };
  const car = {
    id: "approach",
    x: foot.x + 3 * x + 18 * z,
    z: foot.z + 3 * z - 18 * x,
    y: 0,
    radius: 1,
    vx: -9 * z,
    vz: 9 * x,
  };
  expect(steer("pedestrian", foot, 1.5, 0.1, { items: [car] }).rate).toBe(0);
  expect(steer("pedestrian", foot, 1.5, 0.1, { items: [] }).rate).toBe(1);
});
