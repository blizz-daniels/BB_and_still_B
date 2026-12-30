import type { Place, Obstacle } from "./flow";

// Surveyed walking aisles along the hotel frontage and across the pickup
// apron. Each destination offers two approaches around the parked cars.
const columns = [914, 918, 922, 941, 949];
const points = columns.flatMap((x) => [4103.8, 4130].map((z) => ({ x, z })));
const edges = points.map((_, i) =>
  [i ^ 1, i - 2, i + 2].filter((j) => points[j]),
);
const dist = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
function clear(a: Place, b: Place, cars: Obstacle[]) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  return !cars.some((c) => {
    const t = Math.max(
      0,
      Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz)),
    );
    return (
      Math.hypot(a.x + dx * t - c.x, a.z + dz * t - c.z) <
      (c.halfLength ?? c.radius) + 0.48
    );
  });
}
export const atErrand = (p: Place, target: number) =>
  !!points[target] && dist(p, points[target]!) < 0.12;
export function nextAisle(
  start: Place,
  target: number,
  cars: Obstacle[],
  crowd: Place[],
  reserved: Place[] = [],
) {
  const root = points.findIndex((p) => dist(p, start) < 0.12);
  if (root < 0 || root === target) return;
  const costs = points.map(() => Infinity),
    via = points.map(() => -1);
  const pending = new Set(points.keys());
  costs[root] = 0;
  while (pending.size) {
    let i = -1,
      cost = Infinity;
    for (const j of pending)
      if (costs[j]! < cost) {
        cost = costs[j]!;
        i = j;
      }
    if (i === -1) return;
    if (i === target) return points[via[i]!]!;
    pending.delete(i);
    const a = points[i]!;
    for (const j of edges[i]!) {
      const b = points[j]!;
      if (
        !pending.has(j) ||
        reserved.some((q) => dist(q, b) < 0.1) ||
        !clear(a, b, cars)
      )
        continue;
      const effort =
        cost + dist(a, b) + (crowd.some((p) => dist(p, b) < 1.2) ? 4 : 0);
      if (effort < costs[j]!) {
        costs[j] = effort;
        via[j] = i === root ? j : via[i]!;
      }
    }
  }
}
export function chooseErrand(
  id: number,
  leg: number,
  minute: number,
  weather: string,
) {
  const shift = Math.floor(minute / 240);
  const column = (id + leg * 3 + shift) % columns.length;
  const lobby = weather === "rain" || minute < 420 || minute >= 1200;
  return column * 2 + (lobby && leg % 3 ? 0 : leg % 2);
}
