import { localLanes, localLinks } from "./parcelPlan";
import { networks } from "../roads";
import { points } from "../trip";
import type { Point } from "./places";

export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export const facing = (a: Point, b: Point) => Math.atan2(a.x - b.x, a.z - b.z);
type Node = Point & { edges: Node[]; next?: Node; cost: number };
export function graph() {
  const nodes = new Map<string, Node>();
  function add(line: Point[]) {
    let previous: Node | undefined;
    for (const { x, z } of line) {
      const id = x.toFixed(1) + "/" + z.toFixed(1);
      let p = nodes.get(id);
      if (!p) {
        p = { x, z, edges: [], cost: Infinity };
        nodes.set(id, p);
      }
      if (previous && previous !== p) {
        p.edges.push(previous);
        previous.edges.push(p);
      }
      previous = p;
    }
  }
  for (const r of networks)
    if (r.district === "west" && !r.exit) add(r.v.map(([x, z]) => ({ x, z })));
  for(const l of [...localLanes,...localLinks])add(l.points);
  add(points.filter((p) => p.x < 1660));
  return Array.from(nodes.values());
}
// One reverse shortest path tree for all responding cars. Rebuild only when
// dispatch receives a materially different last sighting.
export class PatrolRoads {
  private nodes = graph();
  private last?: Point;
  private nearest(p: Point) {
    let best = this.nodes[0]!,
      d = Infinity;
    for (const n of this.nodes) {
      const delta = (p.x - n.x) ** 2 + (p.z - n.z) ** 2;
      if (delta < d) {
        best = n;
        d = delta;
      }
    }
    return best;
  }
  route(p: Point) {
    if (this.last && distance(this.last, p) < 7) return;
    this.last = { x: p.x, z: p.z };
    for (const n of this.nodes) {
      n.next = undefined;
      n.cost = Infinity;
    }
    const root = this.nearest(p);
    root.cost = 0;
    const queue = [root];
    for (let i = 0; i < queue.length; i++) {
      const a = queue[i]!;
      for (const n of a.edges) {
        const cost = a.cost + distance(n, a);
        if (cost >= n.cost) continue;
        n.cost = cost;
        n.next = a;
        queue.push(n);
      }
    }
  }
  dispatch(p: Point, open: (n: Point) => boolean, others: Point[]) {
    this.route(p);
    let best: Node | undefined,
      score = Infinity;
    for (const n of this.nodes) {
      if (!n.next || n.cost > 145) continue;
      const d = distance(n, p);
      if (d < 55 || d > 118) continue;
      const candidate =
        n.cost +
        Math.abs(65 - d) +
        (others.some((q) => distance(n, q) < 58) ? 70 : 0);
      if (candidate < score && open(n)) {
        score = candidate;
        best = n;
      }
    }
    return best?.next
      ? { x: best.x, z: best.z, yaw: facing(best, best.next) }
      : undefined;
  }
  // Sweep different road branches near the last sighting. No live player
  // position is consulted when a patrol loses sight.
  search(last: Point, slot: number) {
    const start = this.nearest(last);
    let node = start,
      previous: Node | undefined;
    for (let i = 0; i < 12; i++) {
      const options = node.edges.filter((n) => n !== previous);
      if (!options.length) break;
      previous = node;
      node = options[slot % options.length]!;
    }
    return { x: node.x, z: node.z };
  }
  aim(from: Point, to: Point, speed: number, visible: boolean) {
    if (visible && distance(from, to) < 32) return to;
    let node = this.nearest(from);
    const look = Math.min(23, 9 + speed * 0.65);
    while (node.next && distance(from, node) < look) node = node.next;
    return { x: node.x, z: node.z };
  }
}

export function pursuitInput(
  p: Point,
  yaw: number,
  speed: number,
  aim: Point,
  range: number,
  closing: number,
  reverse: boolean,
  pace?: number,
) {
  const delta = facing(p, aim) - yaw;
  const error = Math.atan2(Math.sin(delta), Math.cos(delta));
  const strafe = Math.max(-1, Math.min(1, -error * 1.6));
  if (reverse) return { forward: -1, strafe: -strafe, brake: speed > 3 };
  if (pace !== undefined) {
    const target = Math.min(pace, 36 / (1 + Math.abs(error) * 1.95));
    return {
      forward: speed < target ? 1 : 0,
      strafe,
      brake: speed > target + 0.85 || target < 0.5,
    };
  }
  const target = Math.min(
    24 / (1 + Math.abs(error) * 3),
    Math.sqrt(Math.max(0, range - 7) * 11),
  );
  const brake =
    range < 7 || speed > target + 1 || closing > Math.max(3, (range - 6) * 1.5);
  return { forward: !brake && speed < target ? 1 : 0, strafe, brake };
}
