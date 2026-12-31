import { beachDestinations } from "./beachPlan";
import { contains, gatePoint, parcelForPoint, propertyByKey, grandParcel, worldPoint, localLanes, localLinks, publicSpaces } from "./parcelPlan";
import {
  districtBounds,
  roads,
  places as haven,
  plots,
  sites,
} from "../../../world/kalagun";
import { networks, westShore, type XY } from "../roads";
import { segments, marks } from "../trip";
import { directory, range, type Point } from "./places";
import { grandX, grandZ } from "./grand";
import { markets } from "./economy";
import { stops } from "./flow";
import { havenDirectory, westStop } from "./newHaven";

export type Destination = {
  code: string;
  name: string;
  category: string;
  door: Point;
};
export type Site = Point & {
  w: number;
  d: number;
  h: number;
  r: number;
  address: Destination;
};
function landmark(
  code: string,
  name: string,
  door: Point,
  category = "Landmarks",
): Destination {
  return { code, name, door, category };
}
export const hotel: Site = {
  x: grandX,
  z: grandZ,
  w: 42,
  d: 26,
  h: 21,
  r: 0,
  address: landmark("grand", "Kalos Grand", { x: grandX, z: grandZ + 13 }),
};
export const westBlocks: Site[] = [
  hotel,
  ...directory.map((p) => ({
    x: p.x,
    z: p.z,
    w: p.w,
    d: p.l,
    h: p.h,
    r: p.r,
    address: p,
  })),
];
export const marketBlocks: Site[] = [
  ...plots.map((p) => ({
    x: p.x,
    z: p.z,
    w: p.w,
    d: p.d,
    h: p.n * 3.2,
    r: 0,
    address: landmark(
      p.id,
      p.name,
      { x: p.x, z: p.z + (p.side * p.d) / 2 },
      "Buildings",
    ),
  })),
  {
    ...haven.home,
    w: 12,
    d: 8.5,
    h: 7,
    r: haven.home.yaw,
    address: landmark("home", "Charles’s home", sites.door),
  },
  {
    ...haven.shop,
    w: 10.75,
    d: 8,
    h: 4,
    r: haven.shop.yaw,
    address: havenDirectory[4]!,
  },
  {
    ...haven.works,
    w: 16,
    d: 11,
    h: 5,
    r: haven.works.yaw,
    address: havenDirectory[3]!,
  },
];
export const westPoints = [
  ...beachDestinations,
  hotel.address,
  ...publicSpaces.map(s=>landmark(s.code,s.name,s.door,s.kind==="sports"||s.kind==="court"?"Sports":"Parks & gardens")),
  landmark("west-express", "Kalagun express", westStop),
  ...stops.map((s) =>
    landmark("bus-" + s.id, s.name + " stop", s, "Bus stops"),
  ),
  ...markets.map((m) =>
    landmark("stand-" + m.id, m.name + " · " + m.product, m.customer, "Stalls"),
  ),
];
export const addresses: Destination[][] = [
  [...directory, ...westPoints],
  [...havenDirectory, ...marketBlocks.slice(0, -2).map((b) => b.address)],
];
export const districts = [
  westShore,
  (() => {
    const { west: a, east: b, north: c, south: d } = districtBounds;
    return [
      [a, c],
      [b, c],
      [b, d],
      [a, d],
      [a, c],
    ] as XY[];
  })(),
];
export function playable(p: Point, market: boolean) {
  const loop = districts[+market]!;
  let inside = false;
  for (let i = 1; i < loop.length; i++) {
    const [x, z] = loop[i - 1]!,
      [u, v] = loop[i]!;
    if (z > p.z !== v > p.z && p.x < x + ((u - x) * (p.z - z)) / (v - z))
      inside = !inside;
  }
  return inside;
}
export const westRoads = networks
  .filter((r) => r.district === "west")
  .map((r) => ({ points: r.v, width: r.w }));
westRoads.push(...[...localLanes,...localLinks].map(l=>({width:l.width,points:l.points.map(p=>[p.x,p.z] as XY)})));
westRoads.push({
  width: 14,
  points: segments
    .filter((s) => s.start <= marks[2]!)
    .map(({ a }) => [a.x, a.z]),
});

type Node = Point & { id: number; links: Map<Node, number> };
type Edge = { a: Node; b: Node; road: number; length: number };
type Snap = { edge: Edge; point: Point; distance: number };
const mix = (a: Point, b: Point, t: number) => ({
  x: a.x + t * (b.x - a.x),
  z: a.z + t * (b.z - a.z),
});
function closest(p: Point, e: Edge) {
  const { a, b, length } = e;
  const t =
    ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (length * length);
  return mix(a, b, Math.min(1, Math.max(0, t)));
}

// Sample the exact street centre lines. Adjacent streets can exchange
// traffic only where their paved surfaces meet inside the playable district.
function graph(market: boolean) {
  const nodes: Node[] = [],
    edges: Edge[] = [];
  const bins = new Map<number, Node[]>();
  const streets = market ? roads : westRoads;
  const tile = (i: number, j: number) => i * 10000 + j;
  function connect(a: Node, b: Node, road: number) {
    const length = range(a, b);
    a.links.set(b, length);
    b.links.set(a, length);
    if (road >= 0 && length > 0.001) edges.push({ a, b, road, length });
  }
  const street: number[] = [];
  for (const [road, r] of streets.entries()) {
    let last: Node | undefined;
    for (let i = 0; i < r.points.length; i++) {
      const [u, v] = r.points[i]!,
        [x, z] = r.points[Math.max(0, i - 1)]!;
      const a = { x: x!, z: z! },
        b = { x: u!, z: v! };
      const count = Math.max(1, Math.ceil(range(a, b) / 3));
      for (let s = 1; s <= count; s++) {
        const p = mix(a, b, s / count);
        if (!playable(p, market)) {
          last = undefined;
          continue;
        }
        const n: Node = { ...p, id: nodes.length, links: new Map() };
        nodes.push(n);
        street.push(road);
        if (last) connect(last, n, road);
        const ix = Math.floor(p.x / 8),
          iz = Math.floor(p.z / 8);
        for (let i = ix - 1; i <= ix + 1; i++)
          for (let j = iz - 1; j <= iz + 1; j++) {
            for (const other of bins.get(tile(i, j)) ?? []) {
              const prev = street[other.id]!;
              if (road === prev && n.id - other.id < 5) continue;
              const d = range(other, n);
              if (
                d <
                (road === prev
                  ? 0.1
                  : Math.min(5, (streets[prev]!.width + r.width) * 0.42))
              )
                connect(other, n, -1);
            }
          }
        const id = tile(ix, iz),
          row = bins.get(id) ?? [];
        row.push(n);
        bins.set(id, row);
        last = n;
      }
    }
  }
  return { nodes, edges };
}
const cache = new Map<boolean, ReturnType<typeof graph>>();

// Reverse shortest paths so updating a moving player only requires snapping
// to the local street and following the already computed next edges.
function solve(nodes: Node[], target: Snap) {
  const costs = new Float64Array(nodes.length).fill(Infinity);
  const next: (Node | undefined)[] = new Array(nodes.length);
  const heap: { node: Node; cost: number }[] = [];
  function relax(node: Node, cost: number, parent?: Node) {
    if (cost >= costs[node.id]!) return;
    costs[node.id] = cost;
    next[node.id] = parent;
    let i = heap.length;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (heap[j]!.cost <= cost) break;
      heap[i] = heap[j]!;
      i = j;
    }
    heap[i] = { node, cost };
  }
  for (const v of [target.edge.a, target.edge.b])
    relax(v, range(target.point, v));
  while (heap.length) {
    const { node, cost } = heap[0]!,
      tail = heap.pop()!;
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let j = i * 2 + 1;
        if (j + 1 < heap.length && heap[j + 1]!.cost < heap[j]!.cost) j++;
        if (heap[j]!.cost >= tail.cost) break;
        heap[i] = heap[j]!;
        i = j;
      }
      heap[i] = tail;
    }
    if (cost === costs[node.id])
      for (const [v, d] of node.links) relax(v, cost + d, node);
  }
  return { costs, next };
}

function crosses(a: Point, b: Point, block: Site) {
  const c = Math.cos(block.r),
    s = Math.sin(block.r);
  const x = (a.x - block.x) * c - (a.z - block.z) * s,
    z = (a.x - block.x) * s + (a.z - block.z) * c;
  const dx = (b.x - a.x) * c - (b.z - a.z) * s,
    dz = (b.x - a.x) * s + (b.z - a.z) * c;
  const w = block.w / 2 - 0.08,
    d = block.d / 2 - 0.08;
  if (
    (Math.abs(x) < w && Math.abs(z) < d) ||
    (Math.abs(x + dx) < w && Math.abs(z + dz) < d)
  )
    return false;
  let lo = 0,
    hi = 1;
  for (const [q, v, r] of [
    [x, dx, w],
    [z, dz, d],
  ] as const) {
    if (Math.abs(v) < 1e-8) {
      if (Math.abs(q) >= r) return false;
      continue;
    }
    const t = (-r - q) / v,
      u = (r - q) / v;
    lo = Math.max(lo, Math.min(t, u));
    hi = Math.min(hi, Math.max(t, u));
  }
  return lo < hi;
}
function clear(a: Point, b: Point, sites: Site[]) {
  return !sites.some(
    (p) =>
      Math.abs(p.x - a.x) < Math.abs(b.x - a.x) + p.w + p.d &&
      Math.abs(p.z - a.z) < Math.abs(b.z - a.z) + p.w + p.d &&
      crosses(a, b, p),
  );
}
function snap(p: Point, edges: Edge[], sites: Site[], preferred?: number) {
  // Search the nearest streets first. In most frames only one line of sight
  // check is needed. A small bias keeps the active road stable at junctions.
  const candidates: Snap[] = [];
  const score = (s: Snap) => s.distance - (s.edge.road === preferred ? 1.8 : 0);
  for (const radius of [12, 45, 160, Infinity]) {
    candidates.length = 0;
    for (const edge of edges) {
      if (
        Math.abs(edge.a.x - p.x) > radius + 3 ||
        Math.abs(edge.a.z - p.z) > radius + 3
      )
        continue;
      const point = closest(p, edge),
        distance = range(p, point);
      if (distance <= radius) candidates.push({ edge, point, distance });
    }
    candidates.sort((a, b) => score(a) - score(b));
    const result = candidates.find((c) => clear(p, c.point, sites));
    if (result) return result;
  }
}
export type Trip = {
  points: Point[];
  meters: number;
  instruction: string;
  arrived: boolean;
};
export function meters(n: number) {
  return n >= 1000 ? (n / 1000).toFixed(2) + " km" : Math.round(n) + " m";
}
function describe(points: Point[], start: number, end: number): Trip {
  const d = [0];
  for (let i = 1; i < points.length; i++)
    d.push(d[i - 1]! + range(points[i - 1]!, points[i]!));
  const total = d.at(-1)!;
  const arrived = total <= 2.6;
  let instruction = arrived ? "Arrived" : "Ahead";
  if (!arrived && start < end) {
    instruction = start > 0 && d[start]! > 10 ? "Join road" : "Continue";
    for (let i = start + 1; i < end; i++) {
      let j = i - 1,
        k = i + 1;
      while (j > start && d[i]! - d[j]! < 9) j--;
      while (k < end && d[k]! - d[i]! < 9) k++;
      const a = points[j]!,
        b = points[i]!,
        c = points[k]!;
      const angle = Math.atan2(
        (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x),
        (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z),
      );
      if (Math.abs(angle) < 0.75 || d[i]! < 2) continue;
      instruction =
        (Math.abs(angle) > 2.6 ? "U-turn" : angle > 0 ? "Right" : "Left") +
        " in " +
        meters(d[i]!);
      break;
    }
  }
  return { points, meters: total, instruction, arrived };
}
export function navigatorFor(market: boolean, door: Point) {
  const sites = market ? marketBlocks : westBlocks;
  const g = cache.get(market) ?? graph(market);
  cache.set(market, g);
  const targetSite = market ? undefined : sites.find(s=>range(s.address.door,door)<.05);
  const targetParcel=targetSite ? propertyByKey.get(targetSite.address.code) : undefined;
  const targetPark=!market?publicSpaces.find(s=>range(s.door,door)<.05):undefined;
  const targetGate=targetPark?targetPark.connector:targetParcel?.fenced ? gatePoint(targetParcel) : targetSite && targetSite.address.code==='grand'?worldPoint(grandParcel,0,grandParcel.front+1):door;
  const target = snap(targetGate, g.edges, sites);
  const tree = target && solve(g.nodes, target);
  let road: number | undefined;
  return (origin: Point): Trip | undefined => {
    const direct = range(origin, door);
    if (direct <= 2.6) return describe([origin, door], 0, 0);
    const inside = sites.find((b) => {
      const dx = origin.x - b.x,
        dz = origin.z - b.z,
        c = Math.cos(b.r),
        s = Math.sin(b.r);
      return (
        Math.abs(dx * c - dz * s) < b.w / 2 - 0.15 &&
        Math.abs(dx * s + dz * c) < b.d / 2 - 0.15
      );
    });
    const sourceParcel=!market?parcelForPoint(origin):undefined;
    const exit = inside?.address.door ?? origin;
    const withinGrand=!market&&contains({...worldPoint(grandParcel,0,(grandParcel.front+grandParcel.rear)/2),r:0,w:grandParcel.half*2,d:grandParcel.front-grandParcel.rear},origin);
    const exitGate=sourceParcel && sourceParcel!==targetParcel ? gatePoint(sourceParcel):withinGrand&&targetSite?.address.code!=="grand"?worldPoint(grandParcel,0,grandParcel.front+1):exit;
    const entryPoints=exitGate!==exit?[origin,...(inside?[exit]:[]),exitGate]:inside?[origin,exit]:[origin];
    const endPoints=targetGate!==door?[targetGate,door]:[door];
    if (exitGate===exit && (targetGate===door || sourceParcel===targetParcel) && range(exit, door) < (market ? 15 : 22) && clear(exit, door, sites))
      return describe(inside ? [origin, exit, door] : [origin, door], 0, 0);
    if (!tree || !target) return;
    const start = snap(exitGate, g.edges, sites, road);
    if (!start) return;
    road = start.edge.road;
    if (
      direct <= start.distance + target.distance + 2 &&
      clear(origin, door, sites) &&
      !inside && exitGate===exit && targetGate===door
    )
      return describe([origin, door], 0, 0);
    const points = [...entryPoints,start.point];
    if (start.edge !== target.edge) {
      const cost = (v: Node) => tree.costs[v.id]! + range(start.point, v);
      let n: Node | undefined =
        cost(start.edge.a) < cost(start.edge.b) ? start.edge.a : start.edge.b;
      if (!isFinite(cost(n))) return;
      while (n) {
        points.push(n);
        n = tree.next[n.id];
      }
    }
    points.push(target.point,...endPoints);
    const result = describe(points, entryPoints.length, points.length - 2);
    if (inside) result.instruction = "Exit building";
    return result;
  };
}

// Share the GPS graph. A cost field gives each possible turn a remaining
// distance, without assigning an itinerary or moving a car along a spline.
export function drivingSurface() {
  const g = cache.get(false) ?? graph(false);
  cache.set(false, g);
  const bins = new Map<number, Edge[]>(),
    key = (x: number, z: number) => x * 10000 + z;
  for (const e of g.edges) {
    const k = key(Math.floor(e.a.x / 16), Math.floor(e.a.z / 16));
    if (!bins.has(k)) bins.set(k, []);
    bins.get(k)!.push(e);
  }
  function nearest(p: Point) {
    let best: Snap | undefined;
    const x = Math.floor(p.x / 16),
      z = Math.floor(p.z / 16);
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = z - 1; j <= z + 1; j++)
        for (const edge of bins.get(key(i, j)) ?? []) {
          const point = closest(p, edge),
            distance = range(p, point);
          if (!best || distance < best.distance)
            best = { edge, point, distance };
        }
    return best;
  }
  const fields = new Map<string, Float64Array>();
  return (p: Point, goal?: Point) => {
    const s = nearest(p);
    if (!s) return;
    const { a, b, road } = s.edge;
    let cost = 0;
    if (goal) {
      const id = goal.x + "/" + goal.z;
      let costs = fields.get(id);
      if (!costs) {
        const target = nearest(goal);
        if (target) {
          costs = solve(g.nodes, target).costs;
          fields.set(id, costs);
        }
      }
      if (costs)
        cost = Math.min(
          costs[a.id]! + range(s.point, a),
          costs[b.id]! + range(s.point, b),
        );
      if (!Number.isFinite(cost) || !costs) cost = range(p, goal);
    }
    return {
      offset: s.distance,
      width: westRoads[road]!.width,
      cost,
      point: s.point,
    };
  };
}
