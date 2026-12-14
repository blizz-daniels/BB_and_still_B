import { distanceBetween } from "./pedestrian-network";
import type { Point, Road } from "./world-blueprint";

export interface StreetCrossing {
  across: "x" | "z";
  at: Point;
  width: number;
}

export interface TrafficLane {
  id: string;
  start: Point;
  direction: Point;
  length: number;
  heading: number;
  crossings: ReadonlyArray<{ along: number; crossing: StreetCrossing }>;
}

export interface LaneProgress { distance: number; yielding: boolean }

export function makeLane(road: Road, direction: "forward" | "reverse", crossings: readonly StreetCrossing[]): TrafficLane {
  const a = direction === "forward" ? road.start : road.end;
  const b = direction === "forward" ? road.end : road.start;
  const length = distanceBetween(a, b);
  if (!length) throw new Error(`Traffic lane ${road.id} has zero length.`);
  const dx = (b[0] - a[0]) / length;
  const dz = (b[1] - a[1]) / length;
  const side = road.width / 4;
  const outside = 7;
  const start: Point = [a[0] - dz * side - dx * outside, a[1] + dx * side - dz * outside];
  const axis = Math.abs(dx) > Math.abs(dz) ? "z" : "x";
  const stops = crossings.flatMap((crossing) => {
    if (crossing.across !== axis) return [];
    const x = crossing.at[0] - a[0];
    const z = crossing.at[1] - a[1];
    const along = x * dx + z * dz;
    return Math.abs(x * dz - z * dx) < 0.2 && along >= 0 && along <= length
      ? [{ along: along + outside, crossing }] : [];
  });
  return {
    id: `${road.id}:${direction}`, start, direction: [dx, dz], length: length + outside * 2,
    heading: Math.atan2(-dx, -dz), crossings: stops,
  };
}

export function lanePosition(lane: TrafficLane, distance: number): Point {
  return [lane.start[0] + lane.direction[0] * distance, lane.start[1] + lane.direction[1] * distance];
}

function onCrossing(point: Point, { across, at, width }: StreetCrossing) {
  const along = across === "z" ? Math.abs(point[0] - at[0]) : Math.abs(point[1] - at[1]);
  const cross = across === "z" ? Math.abs(point[1] - at[1]) : Math.abs(point[0] - at[0]);
  return along < 1.35 && cross < width / 2 + 0.25;
}

/** Stops a lane follower ahead of an occupied zebra crossing, including mid-step crossings. */
export function advanceLane(lane: TrafficLane, progress: LaneProgress, seconds: number, speed: number,
  walkers: readonly Point[], vehicleLength: number): LaneProgress {
  const current = progress.distance;
  let next = current + Math.max(0, seconds) * speed;
  let yielding = false;
  for (const { along, crossing } of lane.crossings) {
    const stopAt = along - vehicleLength / 2 - 1.5;
    if (current > along || stopAt >= next || !walkers.some((at) => onCrossing(at, crossing))) continue;
    next = Math.max(current, stopAt);
    yielding = true;
  }
  return { distance: next % lane.length, yielding };
}
