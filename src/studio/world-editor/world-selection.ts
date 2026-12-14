import type { CompiledWorld, ResolvedPlacement } from "../../world/compile-world";
import type { District, Layout, Point, Road, WorldBlueprint, WorldMarker, WorldRoute } from "../../world/world-blueprint";

export type Feature =
  | { kind: "placement"; item: ResolvedPlacement }
  | { kind: "layout"; item: Layout }
  | { kind: "road"; item: Road }
  | { kind: "district"; item: District }
  | { kind: "marker"; item: WorldMarker }
  | { kind: "route"; item: WorldRoute };

export function features(world: WorldBlueprint, compiled: CompiledWorld): Feature[] {
  return [
    ...world.districts.map((item) => ({ kind: "district" as const, item })),
    ...world.roads.map((item) => ({ kind: "road" as const, item })),
    ...world.layouts.map((item) => ({ kind: "layout" as const, item })),
    ...compiled.placements.map((item) => ({ kind: "placement" as const, item })),
    ...world.markers.map((item) => ({ kind: "marker" as const, item })),
    ...world.routes.map((item) => ({ kind: "route" as const, item })),
  ];
}

export function featurePosition(feature: Feature | undefined): Point | undefined {
  if (!feature) return undefined;
  const item = feature.item;
  if ("at" in item) return item.at;
  if ("origin" in item) return item.origin;
  return [(item.start[0] + item.end[0]) / 2, (item.start[1] + item.end[1]) / 2];
}

function segmentDistance([x, z]: Point, [ax, az]: Point, [bx, bz]: Point): number {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

export function pickFeature(world: WorldBlueprint, at: Point, planning: boolean, districts: boolean): string | undefined {
  if (planning) {
    const marker = world.markers.find((entry) => Math.hypot(at[0] - entry.at[0], at[1] - entry.at[1]) < 1.6);
    if (marker) return marker.id;
    const route = world.routes.find((entry) => segmentDistance(at, entry.start, entry.end) < 0.8);
    if (route) return route.id;
  }
  const road = world.roads.find((entry) => segmentDistance(at, entry.start, entry.end) < (entry.width + 1.9) / 2);
  if (road) return road.id;
  if (!districts) return undefined;
  return world.districts.find((entry) => at[0] >= entry.start[0] && at[0] <= entry.end[0] &&
    at[1] >= entry.start[1] && at[1] <= entry.end[1])?.id;
}
