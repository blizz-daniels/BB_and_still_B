import { westShore, networks, elevation } from "../roads";
import { blocksRoad } from "../blocks";
import { worldPoint, contains, inLandscape, onWest } from "./parcelPlan";

export type Frame = { x: number; z: number; r: number };
export const shorePoint = worldPoint;
export const coastEdges = westShore.slice(0, -1).map(([x, z], i) => {
  const [u, v] = westShore[i + 1]!;
  const r = Math.atan2(z - v, u - x);
  return {
    x: (x + u) / 2,
    z: (z + v) / 2,
    r,
    index: i,
    length: Math.hypot(x - u, z - v),
  };
});
export const shores = [24, 64, 112, 160].map((i, j) => {
  const a = coastEdges[i]!;
  return {
    ...worldPoint(a, -a.length / 2, 12),
    r: a.r,
    name: ["North", "East", "South", "West"][j]!,
  };
});
export const lodges = [115, 158].map((i, k) => {
  const a = coastEdges[i]!,
    p = { ...worldPoint(a, 0, 29), r: a.r };
  const road = networks[0]!.v.reduce((b, q) =>
    Math.hypot(q[0] - p.x, q[1] - p.z) < Math.hypot(b[0] - p.x, b[1] - p.z)
      ? q
      : b,
  );
  const entry = worldPoint(p, 0, 4);
  const d = Math.hypot(road[0] - entry.x, road[1] - entry.z);
  const drive = {
    x: (entry.x + road[0]) / 2,
    z: (entry.z + road[1]) / 2,
    r: Math.atan2(road[0] - entry.x, road[1] - entry.z),
    w: 7,
    d,
  };
  return {
    ...p,
    name: k ? "Palm Tide Hotel" : "South Pearl Hotel",
    drive,
    index: i,
    bays: Array.from({ length: 6 }, (_, j) => ({
      ...worldPoint(p, 3.2 + j * 2.83, -2.4),
      yaw: p.r,
      id: "WI-BEACH-" + k + "-" + j,
      occupied: (j + k) % 3 !== 1,
    })),
  };
});
export const counters = [
  ...shores.map((p) => ({ ...worldPoint(p, 4, 1.97), r: p.r })),
  ...lodges.map((p) => ({ ...worldPoint(p, 7, -15), r: p.r })),
];
export function beachOrder(p: { x: number; z: number }, minute: number) {
  const t = minute % 1440;
  for (const [i, c] of counters.entries()) {
    const x = (p.x - c.x) * Math.cos(c.r) - (p.z - c.z) * Math.sin(c.r),
      z = (p.x - c.x) * Math.sin(c.r) + (p.z - c.z) * Math.cos(c.r);
    if (Math.abs(x) > 2.45 || z < 0.32 || z > 2.3) continue;
    if (t < 505 || t >= 1090)
      return { product: "Closed · 08:25–18:10", price: 0 };
    return x < 0
      ? { product: i % 2 ? "Chilled coconut" : "Cold zobo", price: 100 }
      : { product: i % 2 ? "Suya wrap" : "Grilled fish", price: 250 };
  }
}
export const seaLevel = (p: { x: number; z: number }) =>
  elevation(p.x, p.z) - 0.09;
export function resortLand(p: { x: number; z: number }, pad = 0) {
  return (
    lodges.some(
      (l) =>
        contains({ ...l, w: 39, d: 23 }, p, pad) ||
        contains(l.drive, p, pad + 1.7),
    ) || counters.some((c) => contains({ ...c, w: 7, d: 6 }, p, pad))
  );
}
// Sample the playable side of each bank and narrow the sand at roads and parcels.
export const strand = coastEdges.map((a) => {
  let depth = 21 + 3 * Math.sin(a.index * 1.71) + 2 * Math.cos(a.index * 0.43);
  for (let z = 2; z < depth; z += 2) {
    if (
      [-0.43, 0, 0.43].some((f) => {
        const p = worldPoint(a, a.length * f, z);
        return !onWest(p) || blocksRoad(p.x, p.z, 2) || inLandscape(p, 1.25);
      })
    ) {
      depth = Math.max(0, z - 2);
      break;
    }
  }
  // The two surveyed hotel forecourts replace the old planted shore setback.
  if (lodges.some((l) => l.index === a.index)) depth = 20;
  return { ...a, depth };
});
const grid = new Map<number, typeof strand>();
for (const a of strand) {
  if (!a.depth) continue;
  const k = Math.floor(a.x / 48) * 1024 + Math.floor(a.z / 48);
  const row = grid.get(k) ?? [];
  row.push(a);
  grid.set(k, row);
}
export function beachLand(p: { x: number; z: number }, pad = 0) {
  if (resortLand(p, pad)) return true;
  const k = Math.floor(p.x / 48) * 1024 + Math.floor(p.z / 48);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) {
      const row = grid.get(k + i * 1024 + j);
      if (
        row?.some((a) =>
          contains(
            { ...a, ...worldPoint(a, 0, a.depth / 2), w: a.length, d: a.depth },
            p,
            pad,
          ),
        )
      )
        return true;
    }
  return false;
}
export const openBeaches = strand.filter(
  (a) =>
    a.depth >= 10 &&
    shores.every((p) => Math.hypot(p.x - a.x, p.z - a.z) > 29) &&
    lodges.every((p) => Math.hypot(p.x - a.x, p.z - a.z) > 31) &&
    [-0.44, 0, 0.44].every((f) =>
      [3, 8].every((z) => {
        const p = worldPoint(a, f * a.length, z);
        return (
          !blocksRoad(p.x, p.z, 2) &&
          onWest(p) &&
          !inLandscape(p, 0.65) &&
          !resortLand(p, 1)
        );
      }),
    ),
);

export const beachDestinations = [
  ...lodges.map((l, i) => ({
    code: "WI-LODGE-" + i,
    name: l.name,
    category: "Landmarks",
    door: shorePoint(l, -4.1, 1.75),
    lodge: l,
  })),
  ...counters.map((c, i) => ({
    code: "WI-COAST-" + i,
    name:
      "Palm & Pepper · " + (shores[i]?.name ?? lodges[i - shores.length]!.name),
    category: "Food",
    door: shorePoint(c, -1.3, 1.32),
    lodge: lodges[i - shores.length],
  })),
];

const roofs = [
  ...lodges.map((l) => ({
    ...worldPoint(l, -10.1, -2.1),
    r: l.r,
    w: 16.2,
    d: 8.6,
  })),
  ...counters.map((c) => ({ ...worldPoint(c, 0, -1), r: c.r, w: 5.2, d: 3.5 })),
];
export function beachShelter(p: { x: number; z: number }) {
  return roofs.some((roof) => contains(roof, p));
}
