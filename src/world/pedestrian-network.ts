import type { Point, WorldBlueprint } from "./world-blueprint";

interface WalkEdge {
  start: Point;
  end: Point;
  length: number;
}

export interface WalkingRoute {
  approach: number;
  distance: number;
  points: readonly Point[];
}

export function distanceBetween(a: Point, b: Point) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function projectOnto(point: Point, edge: WalkEdge): Point {
  const dx = edge.end[0] - edge.start[0];
  const dz = edge.end[1] - edge.start[1];
  const ratio = ((point[0] - edge.start[0]) * dx + (point[1] - edge.start[1]) * dz) / edge.length ** 2;
  const t = Math.max(0, Math.min(1, ratio));
  return [edge.start[0] + t * dx, edge.start[1] + t * dz];
}

const key = (point: Point) => point.join(",");

/** Edges join at authored endpoints. Crossings must share an endpoint to be walkable connections. */
export function createPedestrianNetwork(routes: WorldBlueprint["routes"]) {
  const graph = new Map<string, { point: Point; neighbors: { node: string; length: number }[] }>();
  const edges: WalkEdge[] = [];

  function connect(from: Point, to: Point, length: number) {
    const node = key(from);
    const entry = graph.get(node) ?? { point: from, neighbors: [] };
    entry.neighbors.push({ node: key(to), length });
    graph.set(node, entry);
  }

  for (const { kind, start, end } of routes) {
    if (kind !== "Pedestrian") continue;
    const length = distanceBetween(start, end);
    if (length === 0) continue;
    edges.push({ start, end, length });
    connect(start, end, length);
    connect(end, start, length);
  }

  function guideTo(destination: Point) {
    const target = key(destination);
    if (!graph.has(target)) return undefined;
    const distances = new Map<string, number>([[target, 0]]);
    const next = new Map<string, string>();
    const pending = new Set([target]);
    while (pending.size) {
      let nearest: string | undefined;
      let distance = Infinity;
      for (const node of pending) {
        const value = distances.get(node)!;
        if (value < distance) {
          nearest = node;
          distance = value;
        }
      }
      pending.delete(nearest!);
      for (const neighbor of graph.get(nearest!)!.neighbors) {
        const candidate = distance + neighbor.length;
        if (candidate >= (distances.get(neighbor.node) ?? Infinity)) continue;
        distances.set(neighbor.node, candidate);
        next.set(neighbor.node, nearest!);
        pending.add(neighbor.node);
      }
    }

    return function routeFrom(position: Point): WalkingRoute | undefined {
      let closest: { edge: WalkEdge; point: Point; approach: number } | undefined;
      for (const edge of edges) {
        const point = projectOnto(position, edge);
        const approach = distanceBetween(position, point);
        if (!closest || approach < closest.approach) closest = { edge, point, approach };
      }
      if (!closest) return undefined;
      const { edge, point, approach } = closest;
      const first = key(edge.start);
      const last = key(edge.end);
      const forward = (distances.get(last) ?? Infinity) + distanceBetween(point, edge.end);
      const backward = (distances.get(first) ?? Infinity) + distanceBetween(point, edge.start);
      const distance = Math.min(forward, backward);
      if (!Number.isFinite(distance)) return undefined;
      const points: Point[] = [point];
      let node: string | undefined = forward < backward ? last : first;
      while (node) {
        const waypoint = graph.get(node)!.point;
        if (distanceBetween(points[points.length - 1]!, waypoint) > 0.001) points.push(waypoint);
        node = next.get(node);
      }
      return { approach, distance: approach + distance, points };
    };
  }

  return { edges, guideTo };
}
