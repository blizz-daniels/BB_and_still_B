import { expect, it } from "vitest";
import {
  district,
  validDistrict,
  liveLocate,
  vehiclesAt,
} from "../../src/gameplay/kalos/explore/neighbour";
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
import { activity } from "../../src/gameplay/kalos/explore/community";
import { writeFileSync } from "node:fs";
const plan = neighbourhoodPlan();
it("keeps beds and households through a lift outage", () => {
  const alt = neighbourhoodPlan(true);
  expect(plan.residents.filter((p) => p.lift)).toHaveLength(5);
  for (const [i, p] of alt.residents.entries()) {
    expect(p.home).toBe(plan.residents[i]!.home);
    expect(p.points[0]).toEqual(p.bed);
    expect(p.lift).toBe(false);
  }
  const old = JSON.parse(JSON.stringify(district(plan, 990).save()));
  delete old.life;
  delete old.registry;
  delete old.claims;
  expect(validDistrict(old)).toBe(true);
  const sim = district(alt);
  sim.restore(old, 0);
  sim.advance(800);
  expect(validDistrict(sim.save())).toBe(true);
  expect(() =>
    sim.restore({ ...sim.save(), registry: "different" }, 0),
  ).toThrow(/migration/);
});
it("waits for a companion then reschedules and remembers the outcome", () => {
  const sim = district(plan, 730);
  sim.advance(10, { absent: "WI-N306" });
  expect(sim.state.life.lunch.status).toBe("waiting");
  sim.advance(30, { absent: "WI-N306" });
  expect(sim.state.life.lunch.status).toBe("missed");
  const copy = district(plan);
  copy.restore(sim.save(), 0);
  copy.advance(1440 + 800 - 770);
  expect(copy.state.life.lunch.status).toBe("met");
  expect(copy.state.life.applications).toBe(1);
  expect(copy.state.life.journal["WI-N305"]?.at(-1)).toContain("application");
});
it("never passes to an absent athlete and rotates a resting player", () => {
  const sim = district(plan, 695);
  sim.advance(30, { absent: "WI-N322" });
  expect(sim.state.life.sport.pair).toEqual(expect.arrayContaining([0, 2]));
  expect(sim.state.life.sport.receiver).not.toBe(1);
  sim.advance(20);
  expect(sim.state.life.sport.subs).toBeGreaterThan(0);
  sim.advance(5, { rain: true });
  expect(sim.state.life.sport.pair).toEqual([]);
  sim.advance(75);
  expect(sim.state.games).toBe(1);
});
it("binds payment, guest turnover and activity to service state", () => {
  const sim = district(plan, 735);
  expect(sim.state.life.guest).toBe("");
  expect(district(plan, 3 * 1440 + 735).state.life.guest).toBe("WI-N316");
  expect(activity(plan.residents[4]!, sim.state).pose).toBe("Sit");
  sim.advance(705);
  const v = sim.state.life;
  expect(v.cash.cafe).toBe(sim.state.served * 600);
  expect(v.cash.market).toBe(sim.state.purchases * 1200);
  expect(v.guest).toBe("");
  expect(v.meals).toBe(1);
  v.cash.cafe++;
  expect(validDistrict(sim.save())).toBe(false);
});
it("revokes an approaching courier's reservation if Charles blocks it", () => {
  const p = plan.residents[10]!,
    m = p.motor!,
    bay = m.end;
  const sim = district(plan, p.start - m.minutes + m.durations[m.last]! - 1.5);
  sim.advance(0.05, {}, { items: [] });
  expect(sim.state.claims.some((c) => c.driver === p.id)).toBe(true);
  for (let i = 0; i < 50; i++)
    sim.advance(0.1, {}, { items: [{ ...bay, id: "Charles", radius: 0.45 }] });
  expect(sim.state.claims.some((c) => c.driver === p.id)).toBe(false);
  expect(liveLocate(p, sim.state.time, sim.state.motion).driving).toBe(true);
  sim.advance(15);
  expect(
    vehiclesAt(plan, sim.state.time, sim.state.motion).find(
      (v) => v.driver === p.id,
    )?.bay,
  ).toBe(bay.id);
});
it("compares a month of watched and distant days with checkpoint recovery", () => {
  const a = district(plan),
    b = district(plan),
    sample: number[] = [],
    week = [];
  for (let day = 0; day < 30; day++) {
    for (let i = 0; i < 288; i++) {
      const t = performance.now();
      a.advance(5);
      a.obstacles();
      sample.push(performance.now() - t);
      if (day < 7 && i % 3 === 0) week.push(a.save());
    }
    b.advance(1440);
    expect(a.save()).toEqual(b.save());
    b.restore(JSON.parse(JSON.stringify(b.save())), 0);
  }
  const snapshots = Array.from({ length: 20 }, () => district(plan));
  const before = performance.now();
  for (const sim of snapshots) sim.advance(10080);
  const ms = performance.now() - before;
  sample.sort((x, y) => x - y);
  console.log(
    "watched ms",
    sample[4320],
    sample[8208],
    sample[8553],
    "20 independent weeks",
    ms,
    "bytes",
    JSON.stringify(a.save()).length,
  );
  if (process.env.SOCIAL)
    writeFileSync(process.env.SOCIAL, JSON.stringify(week));
});
