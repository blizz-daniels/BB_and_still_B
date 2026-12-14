import { distanceBetween } from "../../world/pedestrian-network";
import type { WalkingRoute } from "../../world/pedestrian-network";
import type { Point } from "../../world/world-blueprint";

export const dayMinutes = 24 * 60;
export const minutesPerSecond = 1.35;
export const morning = 8 * 60 + 10;

export type SimulationLevel = "active" | "nearby" | "distant";

export interface WalkAnchor {
  at: Point;
  node: Point;
  facing: number;
}

export interface ScheduledActivity {
  minute: number;
  anchor: WalkAnchor;
  activity: string;
}

export interface RouteSample {
  at: Point;
  facing: number;
}

export interface CitizenPose extends RouteSample {
  pace: number;
  activity: string;
}

interface PathSegment {
  start: Point;
  end: Point;
  offset: number;
  length: number;
}

export function makePath(points: readonly Point[]) {
  const segments: PathSegment[] = [];
  let length = 0;
  for (let index = 1; index < points.length; index++) {
    const start = points[index - 1]!;
    const end = points[index]!;
    const segmentLength = distanceBetween(start, end);
    if (segmentLength < 0.001) continue;
    segments.push({ start, end, offset: length, length: segmentLength });
    length += segmentLength;
  }
  return {
    length,
    at(distance: number): RouteSample {
      const clamped = Math.max(0, Math.min(length, distance));
      const segment = segments.find((item) => clamped < item.offset + item.length) ?? segments.at(-1);
      if (!segment) return { at: points[0]!, facing: 0 };
      const t = (clamped - segment.offset) / segment.length;
      const dx = segment.end[0] - segment.start[0];
      const dz = segment.end[1] - segment.start[1];
      return {
        at: [segment.start[0] + dx * t, segment.start[1] + dz * t],
        facing: Math.atan2(-dx, -dz),
      };
    },
  };
}

export function planRoutine(rows: readonly ScheduledActivity[], pace: number,
  findWalk: (from: Point, to: Point) => WalkingRoute | undefined) {
  const legs = rows.map((next, index) => {
    const previous = rows[(index + rows.length - 1) % rows.length]!;
    const from = previous.anchor;
    const to = next.anchor;
    if (from === to) return { next, path: makePath([to.at]) };
    const route = findWalk(from.node, to.node);
    if (!route) throw new Error(`Disconnected pedestrian routine at ${to.node.join(", ")}.`);
    return { next, path: makePath([from.at, from.node, ...route.points, to.node, to.at]) };
  });
  return {
    legs,
    at(minute: number): CitizenPose {
      const localMinute = ((minute % dayMinutes) + dayMinutes) % dayMinutes;
      const upcoming = legs.findIndex(({ next }) => next.minute > localMinute);
      const leg = legs[upcoming - 1] ?? legs.at(-1)!;
      const since = (localMinute - leg.next.minute + dayMinutes) % dayMinutes;
      const traveled = since / minutesPerSecond * pace;
      if (traveled < leg.path.length) return { ...leg.path.at(traveled), pace, activity: "Walking" };
      return { at: leg.next.anchor.at, facing: leg.next.anchor.facing, pace: 0, activity: leg.next.activity };
    },
  };
}

export function levelAt(distance: number, current: SimulationLevel): SimulationLevel {
  if (distance <= (current === "active" ? 15 : 13)) return "active";
  if (distance <= (current === "distant" ? 29 : 33)) return "nearby";
  return "distant";
}

export function clockLabel(minute: number) {
  const normalized = Math.max(0, Math.floor(minute));
  const day = Math.floor(normalized / dayMinutes) + 1;
  const hours = Math.floor(normalized % dayMinutes / 60);
  const minutes = normalized % 60;
  return `Day ${day} · ${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}
