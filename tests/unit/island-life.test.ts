import { expect, it } from "vitest";
import {
  traffic,
  circuit,
  delta,
  pose,
  zebra,
  stop,
  signals,
  type Density,
} from "../../src/gameplay/kalos/explore/flow";
import {
  advancePeople,
  population,
  closest,
  greet,
} from "../../src/gameplay/kalos/explore/publicLife";
import { platform } from "../../src/gameplay/kalos/models/creator";
import { sample } from "../../src/gameplay/kalos/trip";

const focus = { x: 928, z: 4120 },
  dt = 1 / 60;
it("keeps the directed lanes continuous at the seam and lines the zebra up with the street", () => {
  expect(pose(circuit)).toEqual(pose(0));
  expect(pose(-1)).toEqual(pose(circuit - 1));
  const a = pose(zebra, 1, 0),
    b = sample(zebra);
  expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.55);
  for (const c of traffic().cars)
    expect(c.half * 2).toBeCloseTo(platform(c.model).length);
  for (const s of signals) {
    const p = pose(s, 1, 0);
    expect(Math.hypot(p.x - 842, p.z - 4138)).toBeLessThan(1.3);
  }
});
it("holds the first lane behind Charles and releases it when he leaves", () => {
  const sim = traffic(),
    first = sim.cars[0]!;
  const obstacle = { ...pose(23), radius: 0.42 };
  for (let i = 0; i < 270; i++)
    sim.update(dt, [obstacle], focus, "normal", false);
  expect(first.s).toBeLessThan(23 - first.half - 1);
  expect(first.s).toBeGreaterThan(16);
  expect(first.speed).toBeLessThan(0.1);
  expect(first.braking).toBe(true);
  for (let i = 0; i < 135; i++) sim.update(dt, [], focus, "normal", false);
  expect(first.s).toBeGreaterThan(23);
});
it("lets both walkers finish, stops the danfo and arbitrates the two approaches", () => {
  const sim = traffic("busy"),
    crowd = population(),
    bus = sim.cars[97]!;
  const green = new Set<number>();
  let served = 0,
    minGap = Infinity,
    walked = false,
    queue = false,
    overlap = false,
    completed = false,
    following = Infinity;
  for (let i = 0; i < 1800; i++) {
    advancePeople(
      crowd,
      dt,
      focus,
      undefined,
      [],
      sim.walking,
      "busy",
      i === 0,
    );
    const crossing = crowd.some((p) => p.walking);
    sim.update(dt, [], focus, "busy", crossing);
    green.add(sim.green);
    if (
      walked &&
      !crossing &&
      crowd.filter((p) => p.role === "cross").every((p) => p.back)
    )
      completed = true;
    if (bus.dwell > 0 && Math.abs(delta(bus.s - stop)) < 0.2 && bus.shift > 2)
      served += dt;
    let axes = 0;
    for (const c of sim.cars) {
      const laneSize = sim.cars.length / 2;
      const leader =
        sim.cars[
          Math.floor(c.id / laneSize) * laneSize +
            ((c.id + c.dir + laneSize) % laneSize)
        ]!;
      following = Math.min(
        following,
        Math.abs(delta(c.s - leader.s)) - c.half - leader.half,
      );
      if (crossing) {
        walked = true;
        minGap = Math.min(minGap, Math.abs(delta(c.s - zebra)) - c.half);
        if (c.speed < 0.1 && Math.abs(delta(c.s - zebra)) < 10) queue = true;
      }
      for (let k = 0; k < 2; k++)
        if (Math.abs(delta(c.s - signals[k]!)) < 9) axes |= 1 << k;
    }
    if (axes === 3) overlap = true;
  }
  expect(walked && queue).toBe(true);
  expect(completed).toBe(true);
  expect(following).toBeGreaterThan(1.9);
  expect(minGap).toBeGreaterThan(3.5);
  expect(served).toBeGreaterThan(4);
  expect(bus.lastServed).toBe(0);
  expect(bus.stopId).toBe(1);
  expect(green).toEqual(new Set([1, -1, 0]));
  expect(overlap).toBe(false);
});
it("defers walking when a car blocks the crossing and gives people a chance to react", () => {
  const sim = traffic(),
    crowd = population();
  const car = { ...pose(zebra), radius: 1, halfLength: 2.3 };
  sim.update(dt, [car], focus, "normal", false);
  expect(sim.walking).toBe(false);
  const runner = crowd.find((p) => p.role === "run")!;
  advancePeople(
    crowd,
    dt,
    runner,
    undefined,
    [{ x: runner.x - 6, z: runner.z, radius: 1, vx: 8 }],
    false,
    "normal",
    true,
  );
  expect(runner.alarm).toBeGreaterThan(0);
  expect(runner.pace).toBe(0);
  const n = closest(crowd, { x: 937.4, z: 4114.3 })!;
  expect(greet(n)).toContain("Bisi");
  expect(n.talk).toBeGreaterThan(0);
});
it("seeds distinct activity levels, preserves nearby vehicles on changes and replays the same reset", () => {
  const density: Density[] = ["quiet", "normal", "busy"];
  const totals = density.map((d) => {
    const sim = traffic(d),
      people = population();
    advancePeople(people, dt, focus, undefined, [], false, d, true);
    return [
      sim.cars.filter((c) => c.enabled).length,
      people.filter((p) => p.enabled).length,
    ];
  });
  for (const i of [0, 1]) {
    expect(totals[0]![i]).toBeLessThan(totals[1]![i]!);
    expect(totals[1]![i]).toBeLessThan(totals[2]![i]!);
  }
  const run = () => {
    const sim = traffic("busy");
    const nearby = sim.cars.filter(
      (c) => Math.hypot(c.x - focus.x, c.z - focus.z) < 100,
    );
    for (let i = 0; i < 240; i++)
      sim.update(dt, [], focus, i < 120 ? "quiet" : "normal", false);
    expect(nearby.every((c) => c.enabled)).toBe(true);
    return sim.cars.map((c) => [c.s, c.speed, c.enabled]);
  };
  expect(run()).toEqual(run());
});
