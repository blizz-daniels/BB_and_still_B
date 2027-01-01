import { allParcels, gatePoint, worldPoint, type Point } from "./parcelPlan";
import { elevation } from "../roads";

type Space = Point & { id: string; yaw: number };
export type DrivePoint = Point & { y: number; heading?: number; pace?: number };
const parcels = new Map(
  allParcels.flatMap((p) => p.bays.map((b) => [b.id, p] as const)),
);
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const mix = (a: Point, b: Point, t: number) => ({
  x: a.x + (b.x - a.x) * t,
  z: a.z + (b.z - a.z) * t,
});
const ground = (p: Point): DrivePoint => ({
  x: p.x,
  z: p.z,
  y: elevation(p.x, p.z),
});
const yaw = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// Sample from the street through the middle of the opening. Keep the nose
// aligned through the piers, then finish parallel to the marked stall.
export function driveway(bay: Space) {
  const parcel = parcels.get(bay.id);
  if (!parcel) return [];
  const { building, front } = parcel;
  const gate = gatePoint(parcel),
    outside = worldPoint(building, 0, front + 3.4);
  const side =
    (bay.x - building.x) * Math.cos(building.r) -
    (bay.z - building.z) * Math.sin(building.r);
  const depth =
    front -
    (bay.x - building.x) * Math.sin(building.r) -
    (bay.z - building.z) * Math.cos(building.r);
  const cross = Math.abs(Math.cos(bay.yaw - building.r)) < 0.5;
  const first = worldPoint(building, 0, front - Math.min(depth * 0.48, 4.5));
  const last = cross
    ? worldPoint({ ...bay, r: building.r }, -side * 0.6, 0)
    : worldPoint({ ...bay, r: building.r }, 0, Math.min(depth * 0.46, 4));
  const reverse = Math.cos(yaw(last, bay) - bay.yaw) > 0;
  const result = [outside, gate];
  for (let i = 1; i <= 24; i++) {
    const t = i / 24,
      middle = mix(first, last, t);
    result.push(
      mix(
        mix(mix(gate, first, t), middle, t),
        mix(middle, mix(last, bay, t), t),
        t,
      ),
    );
  }
  return result.map((point, i) => {
    const ahead = result[Math.min(i + 1, result.length - 1)]!;
    const behind = result[Math.max(0, i - 1)]!;
    const heading =
      i === result.length - 1
        ? bay.yaw + Math.PI
        : yaw(behind, ahead) + (reverse ? Math.PI : 0);
    return {
      ...ground(point),
      heading,
      pace: Math.min(
        reverse ? 1.65 : 2.3,
        Math.sqrt(0.06 + 2.4 * dist(point, bay)),
      ),
    };
  });
}

// Preserve the GPS corridor, rounding street corners and removing repeated
// graph nodes. Each endpoint gets its own gate and stall, in both directions.
export function drivePath(
  raw: Point[],
  start: Space | undefined,
  end: Space | undefined,
) {
  const from = start ? driveway(start).reverse() : [],
    to = end ? driveway(end) : [];
  const path = raw
    .slice(from.length ? 1 : 0, to.length ? -1 : undefined)
    .filter((p, i, list) => !i || dist(p, list[i - 1]!) > 0.02);
  if (from.length && path.length && dist(path[0]!, from.at(-2)!) < 0.1)
    path.shift();
  if (to.length && path.length && dist(path.at(-1)!, to[1]!) < 0.1) path.pop();
  const points: Point[] = [...from.slice(-1), ...path, ...to.slice(0, 1)];
  const road: DrivePoint[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i]!,
      c = points[i + 1];
    if (!a || !c) {
      if ((!i && !from.length) || (i && !to.length)) road.push(ground(b));
      continue;
    }
    const turn = Math.abs(angle(yaw(b, c) - yaw(a, b)));
    if (turn < 0.12) {
      road.push(ground(b));
      continue;
    }
    const r = Math.min(5, dist(a, b) * 0.48, dist(b, c) * 0.48);
    const entry = mix(b, a, r / dist(a, b)),
      exit = mix(b, c, r / dist(b, c));
    for (let j = 0; j <= 8; j++) {
      const t = j / 8;
      road.push({
        ...ground(mix(mix(entry, b, t), mix(b, exit, t), t)),
        pace: Math.max(1.5, Math.sqrt((3 * r) / turn)),
      });
    }
  }
  return [...from, ...road, ...to];
}

export function driveTime(a: DrivePoint, b: DrivePoint, cruise: number) {
  return (
    dist(a, b) / Math.min(cruise, ((a.pace ?? cruise) + (b.pace ?? cruise)) / 2)
  );
}
export function driveHeading(
  a: DrivePoint,
  b: DrivePoint,
  t: number,
  back = false,
) {
  const course = yaw(a, b) + (back ? Math.PI : 0);
  const first = a.heading ?? course,
    last = b.heading ?? course;
  return first + angle(last - first) * t;
}
