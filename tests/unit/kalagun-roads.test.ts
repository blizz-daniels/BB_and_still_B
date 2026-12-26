import { it, expect } from "vitest";
import { roads, elevation, plots, sites, greens } from "../../src/world/kalagun";
import { margin, spans } from "../../src/world/kalagun-surface";
import { town, total, pose, X, Z } from "../../src/gameplay/kalos/express/route";
type XY = [number, number];
function gap([x, z]: XY, points: number[][]) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1] as XY,
      [u, v] = points[i] as XY,
      dx = u - a,
      dz = v - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(a + dx * t - x, b + dz * t - z));
  }
  return best;
}
it("connects every Kalagun endpoint except the expressway mouth to another street", () => {
  const loose: number[][] = [];
  for (const r of roads)
    for (const p of [r.points[0]!, r.points.at(-1)!]) {
      if (!roads.some((other) => other !== r && gap(p as XY, other.points) < 0.02)) loose.push(p);
    }
  expect(loose).toEqual([[0, 314]]);
  expect(new Set(roads.map((r) => r.id)).size).toBe(43);
});
it("keeps level foundations and a continuous climb and descent on the road deck", () => {
  for (const p of greens) expect(margin(p.x, p.z)).toBeGreaterThan(0.8);
  for (const b of plots)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        const x = b.x + i * b.w * 0.499,
          z = b.z + j * b.d * 0.499;
        expect(margin(x, z)).toBeGreaterThan(0);
        expect(elevation(x, z)).toBe(elevation(b.x, b.z));
      }
  for (const p of [sites.gate, sites.store, sites.repair, sites.park]) expect(elevation(p.x, p.z)).toBe(0);
  let maxGrade = 0,
    maxMargin = -Infinity,
    peak = 0;
  for (const r of roads)
    for (let i = 1; i < r.points.length; i++) {
      const [a, b] = r.points[i - 1] as XY,
        [u, v] = r.points[i] as XY;
      const len = Math.hypot(u - a, v - b),
        n = Math.ceil(len * 2);
      let old = elevation(a, b);
      for (let j = 1; j <= n; j++) {
        const x = a + ((u - a) * j) / n,
          z = b + ((v - b) * j) / n,
          h = elevation(x, z);
        maxGrade = Math.max(maxGrade, (Math.abs(h - old) * n) / len);
        peak = Math.max(peak, h);
        old = h;
        maxMargin = Math.max(maxMargin, margin(x, z));
      }
    }
  expect(maxGrade).toBeLessThan(0.1);
  expect(peak).toBeGreaterThan(20);
  expect(maxMargin).toBeLessThan(-1.7);
});
it("keeps paint out of junctions and the chauffeur on asphalt until the gate turn", () => {
  for (const span of spans)
    for (const p of span) {
      const near = roads.filter((r) => gap(p as XY, r.points) < r.width / 2 + 2.4);
      expect(near).toHaveLength(1);
    }
  let clearance = Infinity;
  for (let s = town + 2; s < total - 23; s += 0.5) {
    const p = pose(s);
    clearance = Math.min(clearance, -margin(p.x - X, p.z - Z));
  }
  expect(clearance).toBeGreaterThan(1.4);
});

it("keeps road wear on the deck and the planted verges off it", async () => {
  const { roadWear } = await import("../../src/gameplay/vehicles/roads");
  const { countryside } = await import("../../src/world/kalagun");
  for (const p of roadWear) expect(margin(p.x, p.z)).toBeLessThan(0);
  const trees = countryside();
  expect(trees.length).toBeGreaterThan(500);
  expect(trees.every((p) => margin(p.x, p.z) >= 5.2)).toBe(true);
});
