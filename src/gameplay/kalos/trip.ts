import route from "./route.json" with { type: "json" };
export const points = route.waypoints.map(([x, z]) => ({ x: x!, z: z! }));
// Target metres per second for the six World Builder road legs.
const limits = [6.6, 10.85, 12.85, 11.93, 11.7, 7.65];
export const marks = [0];
export const segments = points.slice(1).map((b, i) => {
  const a = points[i]!, length = Math.hypot(b.x - a.x, b.z - a.z), start = marks[i]!, yaw = Math.atan2(b.x - a.x, b.z - a.z);
  marks.push(start + length);
  const leg = [2, 7, 12, 20, 24, 26].findIndex(k => i < k);
  return { a, b, start, length, yaw, leg, speed: limits[leg]!, width: [14, 21, 16, 23, 18, 12][leg]! };
});
export const total = marks.at(-1)!;
export function sample(s: number) {
  const i = segments.findIndex(v => v.start + v.length > s);
  const part = segments[i < 0 ? segments.length - 1 : i]!;
  const t = (s - part.start) / part.length;
  return { x: part.a.x + (part.b.x - part.a.x) * t, z: part.a.z + (part.b.z - part.a.z) * t, part };
}
export function pose(s: number) {
  // Blend the heading over the wheel approach and exit at waypoint corners.
  const a = sample(s - 6), b = sample(s + 6), mid = sample(s);
  const yaw = Math.atan2(b.x - a.x, b.z - a.z);
  return { x: (a.x + mid.x * 2 + b.x) / 4 - Math.cos(yaw) * 1.8, z: (a.z + mid.z * 2 + b.z) / 4 + Math.sin(yaw) * 1.8, yaw };
}
export const inWater = (s: number) => s >= marks[2]! && s < marks[4]!;
export const district = (s: number) => s < marks[2]! ? "West Island" : inWater(s) ? "Lagoon Bridge" : s < marks[12]! ? "Old Town" : s < marks[20]! ? "Civic Heights" : s < total - 460 ? "Financial District" : "Mega Park";
export const crossings=[64,208,348,508,652];
export class Trip {
  s = 0;
  speed = 0;
  elapsed = 0;
  advance(dt: number) {
    if (this.s >= total)
      return;
    const { part } = sample(this.s);
    const left = part.start + part.length - this.s;
    const next = segments[segments.indexOf(part) + 1];
    const turn = next ? Math.acos(Math.cos(next.yaw - part.yaw)) : 0;
    const exit = next ? Math.min(next.speed, turn > .5 ? 6 : turn > .26 ? 9 : 14) : 0;
    // Braking distance to the next corner at 1.8 m/s².
    const crossing=crossings.find(at=>at+3>this.s);
    const approach=crossing===undefined?Infinity:Math.sqrt(3.6**2+3.6*Math.max(0,crossing-3-this.s));
    const target = Math.min(part.speed, approach, Math.sqrt(exit * exit + 3.6 * left));
    const old = this.speed;
    this.speed += Math.max(-2.6 * dt, Math.min(1.85 * dt, target - old));
    this.s = Math.min(total, this.s + dt * (old + this.speed) / 2);
    if (this.s >= total)
      this.speed = 0;
    this.elapsed += dt;
  }
}
