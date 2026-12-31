import { it, expect } from "vitest";
import {
  clusters,
  roster,
  shores,
} from "../../src/gameplay/kalos/explore/coast";
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
import {
  district,
  validDistrict,
} from "../../src/gameplay/kalos/explore/neighbour";
import { onWest } from "../../src/gameplay/kalos/explore/parcelPlan";
import kit from "../../src/gameplay/kalos/explore/islandKit.js";
it("connects every named resident and four beaches to rigged creator presets", () => {
  const plan = neighbourhoodPlan();
  expect(roster.map((r) => r.id).slice(0, 23)).toEqual(
    plan.residents.map((r) => r.id),
  );
  expect(new Set(roster.map((p) => p.id)).size).toBe(plan.residents.length * 3);
  for (const p of roster)
    expect(kit.build(kit.island(p.id, p.look)).joints.length).toBe(22);
}, 30000);
it("avoids simultaneous roles, keeps a watch in rain and rotates guests", () => {
  for (let t = 0; t < 10080; t += 5) {
    const a = clusters(t);
    if (new Set(a.map((p) => p.id)).size !== a.length)
      throw Error("duplicate at " + t);
    for (const p of a)
      if (!Number.isFinite(p.x + p.z + p.y + p.yaw)) throw Error(p.id);
    if (
      t % 1440 >= 390 &&
      t % 1440 < 1130 &&
      a.filter((p) => p.task === "Patrolling the seawall").length !== 4
    )
      throw Error("gap " + t);
  }
  expect(shores.every((s) => onWest(s))).toBe(true);
  expect(clusters(900, true).some((p) => p.action === "Sit")).toBe(false);
  expect(clusters(900).filter((p) => p.action === "Sit").length).toBe(8);
  expect(clusters(0)).toEqual([]);
});
it("holds a referral across a family errand, save and resume", () => {
  const plan = neighbourhoodPlan(),
    a = district(plan, 2 * 1440 + 799);
  a.state.life.applications++;
  a.advance(100);
  const n = a.state.life.hiring.calls;
  const b = district(plan, 0);
  b.restore(a.save(), 0);
  b.advance(1440);
  expect(b.state.life.hiring.calls).toBe(n + 1);
  expect(validDistrict(b.save())).toBe(true);
  expect(clusters(2 * 1440 + 800).find((p) => p.id === "WI-S0")?.task).toMatch(
    /Lunch/,
  );
});
