import type { Position } from "./weekPlan";
// Work in chassis coordinates. Project a walking approach around the bumper
// when the driver's door lies on the opposite side of a parked vehicle.
export function doorPath(b: Position & { yaw: number }, from: Position) {
  const c = Math.cos(b.yaw),
    s = Math.sin(b.yaw);
  const x = (from.x - b.x) * c - (from.z - b.z) * s,
    z = (from.x - b.x) * s + (from.z - b.z) * c;
  const at = (u: number, v: number) => ({
    x: b.x + u * c + v * s,
    y: b.y,
    z: b.z - u * s + v * c,
  });
  const flank = z < 0 ? -3.15 : 3.15;
  const nodes: Position[] = [];
  if (x < 1.42) {
    if (x < -1.42 && Math.abs(z) < 3.15) nodes.push(at(-1.62, flank));
    nodes.push(at(1.58, flank));
  }
  nodes.push(at(1.5, 0));
  return nodes;
}
