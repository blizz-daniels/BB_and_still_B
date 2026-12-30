import type { Place, Obstacle } from "./flow";
type Heading = Place & { dx: number; dz: number };
export type Turn = {
  from: Heading;
  via: Place;
  to: Heading;
  exit: number;
  progress: number;
};
const dist = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);

// Intersect the two lane tangents so steering enters and leaves the bend
// aligned to the real road, even where surveying displaced the centreline.
export function planTurn(
  from: Heading,
  to: Heading,
  exit: number,
  obstacles: Obstacle[],
) {
  const det = from.dx * to.dz - from.dz * to.dx;
  if (Math.abs(det) < 0.5) return;
  const t = ((to.x - from.x) * to.dz - (to.z - from.z) * to.dx) / det;
  const via = { x: from.x + t * from.dx, z: from.z + t * from.dz };
  if (t < 2 || t > 16 || dist(via, to) > 16) return;
  const plan = {
    from: { x: from.x, z: from.z, dx: from.dx, dz: from.dz },
    via,
    to,
    exit,
    progress: 0,
  };
  for (let i = 0; i <= 10; i++) {
    const p = onTurn(plan, i / 10);
    if (obstacles.some((o) => dist(o, p) < (o.halfLength ?? o.radius) + 2.5))
      return;
  }
  return plan;
}
export function onTurn({ from: a, via: b, to: c }: Turn, u: number) {
  const r = 1 - u;
  const x = r * r * a.x + 2 * r * u * b.x + u * u * c.x,
    z = r * r * a.z + 2 * r * u * b.z + u * u * c.z;
  const yaw = Math.atan2(
    r * (b.x - a.x) + u * (c.x - b.x),
    r * (b.z - a.z) + u * (c.z - b.z),
  );
  return { x, z, dx: Math.sin(yaw), dz: Math.cos(yaw), yaw };
}
