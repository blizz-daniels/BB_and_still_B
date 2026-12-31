import { it, expect } from "vitest";
import { steer, neutral } from "../../src/gameplay/kalos/explore/routeSafety";
import {
  district,
  liveLocate,
  vehiclesAt,
  validDistrict,
} from "../../src/gameplay/kalos/explore/neighbour";
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
import { week, validWeek } from "../../src/gameplay/kalos/explore/week";
import { buildWeek } from "../../src/gameplay/kalos/explore/weekPlan";
const origin = { x: 0, z: 0, y: 0, yaw: 0 },
  body = { ...origin, z: 2, id: "Charles", radius: 0.4 };
it("slows before a crossing vehicle and ignores a different floor, self and rear traffic", () => {
  const check = (x: number, y: number, z: number, id = "bus") =>
    steer("van", origin, 7, 0.135, {
      items: [{ x, y, z, id, radius: 1, vx: -5 }],
    });
  expect(check(4, 0, 6).rate).toBeLessThan(1);
  expect(check(4, 3, 6).rate).toBe(1);
  expect(check(0, 0, -1).rate).toBe(1);
  expect(check(0, 0, 1, "van").rate).toBe(1);
});
it("sidesteps on the free side and returns to the line without contact", () => {
  let m = neutral(),
    z = 0,
    min = 10,
    side = 0;
  for (let i = 0; i < 100; i++) {
    m = steer(
      "a",
      { ...origin, z },
      1.55,
      0.0675,
      { items: [body], clear: (_, b) => b.x <= 0 },
      m,
    );
    z += m.rate * 1.55 * 0.05;
    side = Math.min(side, m.dx);
    min = Math.min(min, Math.hypot(m.dx, z - 2));
  }
  expect(side).toBeLessThan(-0.85);
  expect(min).toBeGreaterThan(0.76);
  expect(z).toBeGreaterThan(5);
  expect(m.dx).toBe(0);
});
it("holds when both sides are blocked and accelerates on release", () => {
  const m = steer("a", origin, 1.55, 0.135, {
    items: [{ ...body, z: 0.88 }],
    clear: () => false,
  });
  expect(m.rate).toBe(0);
  expect(m.dx).toBe(0);
  const next = steer("a", origin, 1.55, 0.135, { items: [] }, m);
  expect(next.rate).toBeGreaterThan(0);
  expect(next.rate).toBeLessThan(1);
});
const plan = neighbourhoodPlan();
it("holds the courier, preserves his van and resumes from a checkpoint", () => {
  const p = plan.residents[10]!,
    motor = p.motor!;
  const time =
    p.start -
    motor.minutes +
    (motor.durations[motor.first]! + motor.durations[motor.last]!) / 2;
  const sim = district(plan, time),
    copy = district(plan);
  const pose = () => liveLocate(p, sim.state.time, sim.state.motion);
  const a = pose();
  expect(a.driving).toBe(true);
  const road = {
    items: [
      {
        ...a,
        id: "block",
        radius: 1,
        x: a.x + Math.sin(a.yaw),
        z: a.z + Math.cos(a.yaw),
      },
    ],
  };
  for (let i = 0; i < 60; i++) sim.advance(0.1, {}, road);
  expect(pose().progress).toBeCloseTo(a.progress, 8);
  expect(pose().reason).toBe("block");
  expect(
    vehiclesAt(plan, sim.state.time, sim.state.motion).find(
      (v) => v.driver === p.id,
    )?.pose.x,
  ).toBeCloseTo(a.x);
  const data = JSON.parse(JSON.stringify(sim.save()));
  expect(validDistrict(data)).toBe(true);
  copy.restore(data, 0);
  for (const model of [sim, copy]) model.advance(0.1, {}, { items: [] });
  expect(copy.save()).toEqual(sim.save());
  expect(pose().progress).toBeGreaterThan(a.progress);
  sim.advance(p.start - sim.state.time);
  expect(pose().state).toBe("out");
  sim.advance(8);
  expect(pose().state).toBe("site");
  expect(sim.state.motion[p.id]).toBeUndefined();
  data.motion[p.id].dx = 500;
  expect(validDistrict(data)).toBe(false);
  delete data.motion;
  copy.restore(data, 0);
  expect(copy.state.motion).toEqual({});
});
it("keeps Emeka's calendar running while his sedan waits", () => {
  const layout = buildWeek(),
    sim = week(layout),
    copy = week(layout);
  while (!sim.view().driving && sim.view().time < 900) sim.advance(1);
  const v = sim.view();
  expect(v.driving).toBe(true);
  const a = v.car;
  const obstacle = {
    ...body,
    x: a.x + Math.sin(a.yaw),
    y: a.y,
    z: a.z + Math.cos(a.yaw),
  };
  for (let i = 0; i < 40; i++) sim.advance(0.1, { items: [obstacle] });
  expect(sim.view().time - v.time).toBeCloseTo(4);
  expect(sim.view().progress).toBeCloseTo(v.progress);
  expect(validWeek(sim.save())).toBe(true);
  copy.restore(sim.save(), 0);
  expect(copy.view()).toEqual(sim.view());
  copy.advance(0.1, { items: [] });
  expect(copy.view().progress).toBeGreaterThan(v.progress);
});
it("keeps a late shared car with its previous driver across midnight", () => {
  const sim = district(plan, 2 * 1440 + 565);
  const first = plan.residents[9]!,
    second = plan.residents[8]!;
  const snap = sim.save();
  snap.motion[first.id] = { ...neutral(), lag: snap.time - (1440 + 1090) };
  sim.restore(snap, 0);
  sim.advance(0.1);
  const cars = vehiclesAt(plan, sim.state.time, sim.state.motion);
  expect(
    cars.filter((c) => c.id === "WI-SHARE-01").map((c) => c.driver),
  ).toEqual([first.id]);
  expect(liveLocate(second, sim.state.time, sim.state.motion).state).toBe(
    "home",
  );
  sim.advance(95);
  expect(
    vehiclesAt(plan, sim.state.time, sim.state.motion).find(
      (c) => c.id === "WI-SHARE-01",
    )?.driver,
  ).toBe(second.id);
});
it("stops the front of a van clear of a barrier at different frame rates", () => {
  for (const fps of [10, 30, 60]) {
    let z = 0,
      m = neutral();
    for (let i = 0; i < fps * 5; i++) {
      m = steer(
        "van",
        { ...origin, z },
        7,
        1.35 / fps,
        { items: [{ ...body, z: 15, radius: 0.85 }] },
        m,
      );
      z += (m.rate * 7) / fps;
    }
    expect(z).toBeGreaterThan(11);
    expect(z + 2.26).toBeLessThan(15 - 0.85);
    expect(m.rate).toBeLessThan(0.001);
  }
});
