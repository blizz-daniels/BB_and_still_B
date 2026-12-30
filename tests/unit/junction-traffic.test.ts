import { localTraffic } from "../../src/gameplay/kalos/explore/local-traffic";
import { test, expect } from "vitest";
import {
  traffic,
  merges,
  routes,
  giveWay,
  motorRoutes,
} from "../../src/gameplay/kalos/explore/flow";
import { junctionTraffic } from "../../src/gameplay/kalos/explore/junction-traffic";

for (const [id, pair] of merges.entries())
  for (const dir of [1, -1]) {
    test(
      "junction " +
        id +
        " transfers into direction " +
        dir +
        " only when clear",
      () => {
        const lines = routes.map((_, i) => traffic("busy", i)),
          step = junctionTraffic();
        const a = pair[0]!,
          b = pair[1]!,
          r = routes[a.index]!;
        const all = lines.flatMap((l) => l.cars);
        for (const q of all) q.enabled = false;
        const c = lines[a.index]!.cars.find(
          (q) => q.model !== 8 && q.dir === 1,
        )!;
        c.enabled = true;
        c.s = r.wrap(a.s - 13);
        Object.assign(c, r.pose(c.s));
        c.brain.goal = 8 + (dir === 1 ? 2 : 3) - ((c.id + id) % 4);
        step(lines, giveWay(lines), [{ ...c, radius: 1 }], 1 / 30);
        expect(c.changingRoad).toBe(false);
        for (let i = 0; i < 300 && c.route === a.index; i++) {
          const x = c.x,
            z = c.z,
            yaw = c.yaw;
          step(lines, giveWay(lines), [], 1 / 30);
          expect(Math.hypot(c.x - x, c.z - z)).toBeLessThan(0.32);
          expect(Math.cos(c.yaw - yaw)).toBeGreaterThan(0.98);
        }
        expect(c.route).toBe(b.index);
        expect(c.dir).toBe(dir);
        expect(new Set(lines.flatMap((l) => l.cars)).size).toBe(all.length);
      },
    );
  }
test("every local trip proceeds around a block without a mid-street reversal, including across the seam", () => {
  for (const r of motorRoutes.slice(routes.length)) {
    let worst = 1,
      minimumAdvance = Infinity;
    for (const [i, p] of r.road.entries()) {
      for (const dir of [-1, 1]) {
        const a = r.pose(i, dir, 2.45),
          b = r.pose(i + dir, dir, 2.45);
        minimumAdvance = Math.min(
          minimumAdvance,
          a.dx * (b.x - a.x) + a.dz * (b.z - a.z),
        );
      }
      for (const d of [8, 16, 24, 32]) {
        const q = r.road[r.wrap(i + d)]!;
        worst = Math.min(worst, p.dx * q.dx + p.dz * q.dz);
      }
    }
    expect(minimumAdvance, r.name).toBeGreaterThan(0);
    expect(worst, r.name).toBeGreaterThan(-0.8);
    expect(r.circuit).toBeGreaterThan(500);
  }
});
test("local drivers can take different onward roads without jumping lanes or resetting travel", () => {
  const lines = motorRoutes.map((_, i) => traffic("normal", i));
  const fleet = lines.flatMap((l) => l.cars);
  const local = fleet.filter((c) => c.enabled && c.route >= routes.length);
  const before = local.map((c) => ({ ...c }));
  for (const c of local) {
    c.brain.goal = 1;
    c.travel = 200;
  }
  localTraffic(lines, fleet, local[0]!);
  let changed = 0;
  for (const [i, c] of local.entries()) {
    const old = before[i]!;
    if (old.route === c.route) continue;
    changed++;
    const next = motorRoutes[c.route]!.pose(c.s, c.dir);
    expect(Math.hypot(next.x - old.x, next.z - old.z)).toBeLessThan(0.09);
    expect(c.travel).toBe(200);
    expect(c.dx * next.dx + c.dz * next.dz).toBeGreaterThan(0.99);
  }
  expect(changed).toBeGreaterThan(5);
  expect(new Set(lines.flatMap((l) => l.cars)).size).toBe(fleet.length);
});
test("steers around a stationary car and returns to lane", () => {
  const r = routes[1]!,
    line = traffic("busy", 1),
    c = line.cars[0]!;
  const start = 120;
  c.s = start;
  Object.assign(c, r.pose(start));
  for (const q of line.cars) if (q !== c) q.claimed = true;
  const stop = { ...r.pose(start + 18), radius: 0.95, halfLength: 2 };
  let peak = 0,
    turn = 0;
  for (let i = 0; i < 450; i++) {
    line.update(1 / 30, [stop], c, "busy", false);
    peak = Math.max(peak, c.shift);
    turn = Math.max(turn, Math.abs(c.steering));
    if (Math.abs(c.s - start - 18) < 4) expect(c.shift).toBeGreaterThan(2);
  }
  expect(peak).toBeGreaterThan(2.8);
  expect(turn).toBeGreaterThan(0.08);
  expect(c.s).toBeGreaterThan(start + 40);
  expect(c.shift).toBeLessThan(0.1);
});
