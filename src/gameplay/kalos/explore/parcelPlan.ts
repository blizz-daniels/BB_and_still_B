import { blocksRoad, lots, type Lot } from "../blocks";
import { capitalTypes } from "../capital-types";
import { elevation, networks, westShore } from "../roads";
import { markets } from "./economy";
import { routes, stops } from "./flow";
import { stationAt } from "../../../world/emergency";

export type Point = { x: number; z: number };
export type Rectangle = Point & { r: number; w: number; d: number };
export type Bay = Point & {
  id: string;
  yaw: number;
  width: number;
  length: number;
  occupied: boolean;
  kind: "property" | "roadside" | "hotel";
};
export type Parcel = {
  key: string;
  building: Lot;
  plot: Rectangle;
  half: number;
  rear: number;
  front: number;
  fenced: boolean;
  gate: number;
  setback: number;
  bays: Bay[];
};
export const worldPoint = (p: Point & { r: number }, x = 0, z = 0): Point => ({
  x: p.x + Math.cos(p.r) * x + Math.sin(p.r) * z,
  z: p.z - Math.sin(p.r) * x + Math.cos(p.r) * z,
});
export const stableCode = (p: Point) =>
  "WI-" + Math.round(p.x) + "-" + Math.round(p.z);
const hash = (s: string) =>
  [...s].reduce(
    (n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0,
    2166136261,
  );
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const local = (a: Point & { r: number }, p: Point) => ({
  x: (p.x - a.x) * Math.cos(a.r) - (p.z - a.z) * Math.sin(a.r),
  z: (p.x - a.x) * Math.sin(a.r) + (p.z - a.z) * Math.cos(a.r),
});
export function contains(a: Rectangle, p: Point, pad = 0) {
  const q = local(a, p);
  return Math.abs(q.x) < a.w / 2 + pad && Math.abs(q.z) < a.d / 2 + pad;
}
export function intersects(a: Rectangle, b: Rectangle, pad = 0) {
  if (distance(a, b) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2 + pad)
    return false;
  for (const r of [a.r, a.r + Math.PI / 2, b.r, b.r + Math.PI / 2]) {
    const t = Math.abs((a.x - b.x) * Math.cos(r) - (a.z - b.z) * Math.sin(r));
    const radius = (q: Rectangle) =>
      (Math.abs(Math.cos(q.r - r)) * q.w) / 2 +
      (Math.abs(Math.sin(q.r - r)) * q.d) / 2;
    if (t >= radius(a) + radius(b) + pad) return false;
  }
  return true;
}
export function onWest(p: Point) {
  let inside = false;
  for (let i = 1; i < westShore.length; i++) {
    const [x, z] = westShore[i - 1]!,
      [u, v] = westShore[i]!;
    if (z > p.z !== v > p.z && p.x < x + ((u - x) * (p.z - z)) / (v - z))
      inside = !inside;
  }
  return inside;
}
function clearGround(rect: Rectangle, edge = 2.9) {
  // Sample the complete footprint so a curved road cannot cross between corners.
  const nx = Math.ceil(rect.w / 2.5),
    nz = Math.ceil(rect.d / 2.5);
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const p = worldPoint(
        rect,
        rect.w * (i / nx - 0.5),
        rect.d * (j / nz - 0.5),
      );
      if (!onWest(p) || blocksRoad(p.x, p.z, edge)) return false;
    }
  return true;
}
const westLots = lots.filter((l) => l.x < 1710);
// Reserve the existing buildings and their public access ramps even before their
// own new parcel has been surveyed, and preserve the emergency yard addresses.
const buildingRect = (p: Lot): Rectangle => ({
  ...worldPoint(p, 0, 2.8),
  r: p.r,
  w: p.w + 0.65,
  d: p.l + 5.6,
});
const reservations = new Map(westLots.map((p) => [p, buildingRect(p)]));
const hotelReserve: Rectangle = { x: 928, z: 4104, r: 0, w: 63, d: 66 };
const palmCircus: Rectangle = { x: 880, z: 3368, r: 0, w: 54, d: 54 };
const accepted: Rectangle[] = [hotelReserve, palmCircus];
const protectedLots = new Set(westLots.filter((p) => stationAt(p.x, p.z)));
const gatedFamilies = new Set([
  "Housing",
  "Hospitality",
  "Workplaces",
  "Corporate",
  "Care",
  "Education",
  "Civic",
]);
export const parcels = new Map<Lot, Parcel>();
export const propertyBays: Bay[] = [];
for (const original of [...westLots].sort(
  (a, b) => Number(protectedLots.has(b)) - Number(protectedLots.has(a)),
)) {
  const key = stableCode(original),
    family = capitalTypes[original.id]!.family;
  const emergency = protectedLots.has(original);
  const fenced = gatedFamilies.has(family) || emergency;
  let chosen: Parcel | undefined;
  // Protect existing emergency stations and their vehicle aprons. On tight
  // commercial parcels prefer an open forecourt to an obstructive enclosure.
  for (const setback of emergency ? [0] : fenced ? [6, 4, 2, 0] : [0, 2, 4]) {
    if (chosen) break;
    const moved = { ...original, ...worldPoint(original, 0, -setback) };
    const f = moved.l / 2,
      half = moved.w / 2 + (emergency ? 0.85 : fenced ? 1.9 : 0.65),
      rear = -f - (emergency ? 0.85 : fenced ? 1.6 : 0.6);
    for (const depth of emergency ? [6.1, 5.6] : [15.2, 12.6, 10.2, 8.2, 6.1]) {
      if (depth < 8.2 && fenced && !emergency) continue;
      const front = f + depth,
        plot = {
          ...worldPoint(moved, 0, (front + rear) / 2),
          r: moved.r,
          w: half * 2,
          d: front - rear,
        };
      if (!clearGround(plot, 2.65)) continue;
      if (accepted.some((p) => intersects(plot, p, 0.8))) continue;
      if (
        [...reservations].some(
          ([p, b]) => p !== original && intersects(plot, b, 1),
        )
      )
        continue;
      const ramp = worldPoint(moved, 0, f + 5.2),
        grade =
          (elevation(moved.x, moved.z) - elevation(ramp.x, ramp.z) + 0.25) /
          5.2;
      if (Math.abs(grade) > 0.37) continue;
      const gate = emergency
        ? moved.w - 0.1
        : fenced
          ? Math.min(9, Math.max(5.8, moved.w * 0.37))
          : moved.w;
      const bays: Bay[] = [];
      // Clear pedestrian approaches and emergency vehicle maneuvers. Perpendicular
      // bays require a full turning aisle, otherwise use parallel frontage bays.
      if (!emergency && depth >= 10.2) {
        const perpendicular = depth >= 15.2;
        for (const side of [-1, 1]) {
          const start = perpendicular ? 5.6 : 7.6,
            step = perpendicular ? 2.85 : 6.15;
          for (
            let x = start;
            x + (perpendicular ? 1.5 : 2.9) < half - 0.6;
            x += step
          ) {
            const centre = worldPoint(
              moved,
              side * x,
              f + (perpendicular ? 7.0 : 6.6),
            );
            const id = key + "-B" + bays.length;
            const yaw =
              moved.r + (perpendicular ? Math.PI : (side * Math.PI) / 2);
            bays.push({
              ...centre,
              id,
              yaw,
              width: 2.8,
              length: perpendicular ? 5.35 : 5.8,
              occupied: hash(id) % 5 < 2,
              kind: "property",
            });
          }
        }
      }
      chosen = {
        key,
        building: moved,
        plot,
        half,
        rear,
        front,
        fenced,
        gate,
        setback,
        bays,
      };
      break;
    }
  }
  if (chosen) {
    parcels.set(original, chosen);
    accepted.push(chosen.plot);
    propertyBays.push(...chosen.bays);
    reservations.set(original, buildingRect(chosen.building));
  }
}
export const allParcels = [...parcels.values()];
export const parcelAt = (original: Lot) => parcels.get(original);
export const propertyByKey = new Map(allParcels.map((p) => [p.key, p]));
// Existing Grand architecture, lift, scene markers and hotel drop-off remain
// at their authored coordinates. The estate uses the available setback.
export const grandParcel = {
  x: 928,
  z: 4088,
  r: 0,
  half: 30.4,
  rear: -17.5,
  front: 43.6,
  gate: 22,
};
export const hotelBays: Bay[] = [];
// Use the outer rows, not the existing pickup slots or NPC walking aisles.
for (const side of [-1, 1])
  for (let i = 0; i < 3; i++) {
    const id = `grand-guest-${side}-${i}`,
      x = 928 + side * 26.7,
      z = 4107 + i * 6.15;
    hotelBays.push({
      id,
      x,
      z,
      yaw: 0,
      width: 2.8,
      length: 5.6,
      occupied: i !== 1,
      kind: "hotel",
    });
  }
const transit = stops.map((s) => routes[s.route]!.pose(s.s, 1, -s.curb - 2.85));
const roadside: Bay[] = [];
for (const road of networks.filter((r) => r.district === "west" && !r.exit)) {
  let since = 0;
  for (let i = 1; i < road.v.length; i++) {
    const [x, z] = road.v[i]!,
      [u, v] = road.v[i - 1]!;
    since += Math.hypot(x - u, z - v);
    if (since < 56) continue;
    since = 0;
    const yaw = Math.atan2(x - u, z - v);
    for (const side of [-1, 1]) {
      const p = worldPoint({ x, z, r: yaw }, side * (road.w / 2 + 6.2), 0),
        id = `curb-${road.name}-${i}-${side}`;
      if (
        hash(id) % 3 === 0 ||
        transit.some((a) => distance(a, p) < 12) ||
        markets.some((a) => distance(a, p) < 10)
      )
        continue;
      const rect = { ...p, r: yaw, w: 3.1, d: 6.4 };
      if (
        !clearGround(rect, 3.3) ||
        accepted.some((a) => intersects(a, rect, 1.8)) ||
        [...reservations.values()].some((a) => intersects(a, rect, 2)) ||
        roadside.some((a) => distance(a, p) < 10)
      )
        continue;
      // Tangent and slope checks prevent bays on tight bends and road junctions.
      const a = road.v[Math.max(0, i - 2)]!,
        b = road.v[Math.min(road.v.length - 1, i + 2)]!;
      if (
        Math.cos(yaw - Math.atan2(b[0] - a[0], b[1] - a[1])) < 0.97 ||
        Math.abs(elevation(x, z) - elevation(p.x, p.z)) > 0.55
      )
        continue;
      roadside.push({
        ...p,
        id,
        yaw: side === 1 ? yaw : yaw + Math.PI,
        width: 2.9,
        length: 6.2,
        occupied: hash(id) % 4 < 3,
        kind: "roadside",
      });
    }
  }
}
export const roadsideBays = roadside;
export const forecourtRects: Rectangle[] = [
  ...allParcels.map((a) => ({
    ...worldPoint(a.building, 0, (a.building.l / 2 + a.front) / 2),
    r: a.building.r,
    w: a.half * 2 - 0.5,
    d: a.front - a.building.l / 2,
  })),
  ...hotelBays.map((b) => ({
    ...b,
    r: b.yaw,
    w: b.width + 0.45,
    d: b.length + 0.6,
  })),
  ...roadsideBays.map((b) => ({
    ...b,
    r: b.yaw,
    w: b.width + 0.45,
    d: b.length + 0.6,
  })),
];
export const approachRects: Rectangle[] = [];
for (const a of allParcels) {
  const p = a.building;
  let length = 0;
  for (let d = 0.25; d < 13; d += 0.25) {
    const q = worldPoint(p, 0, a.front + d);
    if (!onWest(q) || blocksRoad(q.x, q.z, 0.15)) {
      length = d;
      break;
    }
  }
  if (length > 0.4)
    approachRects.push({
      ...worldPoint(p, 0, a.front + length / 2),
      r: p.r,
      w: Math.min(4.8, a.gate - 0.75),
      d: length + 0.18,
    });
}
for (const b of roadsideBays)
  for (const side of [-1, 1])
    approachRects.push({
      ...worldPoint({ ...b, r: b.yaw }, -3.6, side * 2.1),
      r: b.yaw,
      w: 4.25,
      d: 2.2,
    });

// Rear-land survey. All new sites are subordinate to the existing city grid:
// no relocation of established plots, no waterfront reclamation and no new
// addresses whose walks cross another property's fence.
export type LocalLane = {
  id: string;
  name: string;
  anchor: Point;
  r: number;
  length: number;
  width: number;
  points: Point[];
  road: Rectangle;
  head: Rectangle;
  reserve: Rectangle[];
  housing: Parcel[];
  spaces: PublicSpace[];
};
export type SpaceKind =
  "fountain" | "sculpture" | "garden" | "pergola" | "play" | "court" | "sports";
export type PublicSpace = {
  code: string;
  name: string;
  kind: SpaceKind;
  rect: Rectangle;
  door: Point;
  path: Rectangle;
  connector: Point;
  seed: number;
};
export const localLanes: LocalLane[] = [];
export type LocalLink = {
  id: string;
  name: string;
  width: number;
  points: Point[];
  road: Rectangle;
  reserve: Rectangle;
};
export const localLinks: LocalLink[] = [];
export const infillLots: Lot[] = [];
export const publicSpaces: PublicSpace[] = [];
export const localPavement: Rectangle[] = [];
export const greenReserves: Rectangle[] = [];
export const infillNames = new Map<Lot, string>();

const reservedGrid = new Map<string, Rectangle[]>();
function reserve(a: Rectangle) {
  const radius = Math.hypot(a.w, a.d) / 2 + 3;
  for (
    let x = Math.floor((a.x - radius) / 64);
    x <= Math.floor((a.x + radius) / 64);
    x++
  )
    for (
      let z = Math.floor((a.z - radius) / 64);
      z <= Math.floor((a.z + radius) / 64);
      z++
    ) {
      const k = x + "/" + z,
        row = reservedGrid.get(k) ?? [];
      row.push(a);
      reservedGrid.set(k, row);
    }
}
for (const a of [
  ...accepted,
  ...reservations.values(),
  ...approachRects,
  ...roadsideBays.map((b) => ({
    ...b,
    r: b.yaw,
    w: b.width + 1,
    d: b.length + 1,
  })),
  ...markets.map((p) => ({ ...p, r: 0, w: 12, d: 12 })),
  ...transit.map((p) => ({ ...p, r: 0, w: 11, d: 11 })),
])
  reserve(a);
const vacant = (a: Rectangle, gap = 0.8, ignore?: Set<Rectangle>) => {
  const radius = Math.hypot(a.w, a.d) / 2 + gap;
  const seen = new Set<Rectangle>();
  for (
    let x = Math.floor((a.x - radius) / 64);
    x <= Math.floor((a.x + radius) / 64);
    x++
  )
    for (
      let z = Math.floor((a.z - radius) / 64);
      z <= Math.floor((a.z + radius) / 64);
      z++
    )
      for (const q of reservedGrid.get(x + "/" + z) ?? []) {
        if (seen.has(q) || ignore?.has(q)) continue;
        seen.add(q);
        if (intersects(a, q, gap)) return false;
      }
  return true;
};
function band(a: Point, b: Point, w: number): Rectangle {
  return {
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    r: Math.atan2(b.x - a.x, b.z - a.z),
    w,
    d: distance(a, b),
  };
}
function firm(a: Rectangle, road = true, margin = 1.3) {
  const nx = Math.ceil(a.w / 3.5),
    nz = Math.ceil(a.d / 3.5);
  const h = elevation(a.x, a.z);
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      const p = worldPoint(a, a.w * (i / nx - 0.5), a.d * (j / nz - 0.5));
      if (
        !onWest(p) ||
        (road && blocksRoad(p.x, p.z, margin)) ||
        Math.abs(elevation(p.x, p.z) - h) > 2.7
      )
        return false;
    }
  return true;
}
const spaceKinds: SpaceKind[] = [
  "fountain",
  "sculpture",
  "garden",
  "pergola",
  "play",
  "court",
];
const spaceLabels: Record<SpaceKind, string> = {
  fountain: "Fountain Court",
  sculpture: "Sculpture Garden",
  garden: "Community Garden",
  pergola: "Shade Garden",
  play: "Play Green",
  court: "Basketball Half Court",
  sports: "Sports Centre",
};
function makeSpace(
  rect: Rectangle,
  connector: Point,
  code: string,
  seed: number,
  kind: SpaceKind,
): PublicSpace {
  const entry = worldPoint(rect, 0, rect.d / 2);
  const door = worldPoint(rect, 0, rect.d / 2 - 2.5);
  return {
    rect,
    code,
    seed,
    kind,
    name:
      spaceLabels[kind] +
      " · " +
      Math.round(rect.x / 100) +
      "-" +
      Math.round(rect.z / 100),
    door,
    connector,
    path: band(connector, entry, 2.4),
  };
}
function housePlan(
  anchor: Point & { r: number },
  side: number,
  at: number,
  seed: number,
): Parcel {
  const w = 13.5 + (seed % 3) * 0.5,
    l = 11 + (seed % 2),
    half = w / 2 + 1.9,
    front = l / 2 + 8.6,
    rear = -l / 2 - 1.9;
  const q = worldPoint(anchor, side * (5.5 + front), at);
  const id = 100 + (seed % 25),
    k = capitalTypes[id]!;
  const p: Lot = {
    ...q,
    r: anchor.r - (side * Math.PI) / 2,
    upper: false,
    campus: false,
    id,
    at: -1,
    w,
    l,
    h: seed % 4 === 0 ? 9.9 : 6.6,
    paint: k.paint,
    trim: k.trim,
  };
  const key = "WI-H-" + Math.round(q.x) + "-" + Math.round(q.z);
  const plot = {
    ...worldPoint(p, 0, (front + rear) / 2),
    r: p.r,
    w: half * 2,
    d: front - rear,
  };
  const bays: Bay[] = [
    {
      ...worldPoint(p, seed % 2 ? 5.25 : -5.25, l / 2 + 4.8),
      id: key + "-B0",
      yaw: p.r,
      width: 2.65,
      length: 5.1,
      occupied: seed % 5 < 2,
      kind: "property",
    },
  ];
  return {
    key,
    building: p,
    plot,
    half,
    front,
    rear,
    fenced: true,
    gate: 6.5,
    setback: 0,
    bays,
  };
}
type Candidate = {
  road: string;
  w: number;
  anchor: Point & { r: number };
  seed: number;
};
const candidates: Candidate[] = [];
for (const road of networks.filter((r) => r.district === "west" && !r.exit)) {
  for (let i = 4; i < road.v.length - 4; i += 3) {
    const [x, z] = road.v[i]!,
      [u, v] = road.v[i - 2]!,
      [a, b] = road.v[i + 2]!;
    const tangent = Math.atan2(a - u, b - v);
    for (const side of [-1, 1]) {
      const anchor = { x, z, r: tangent + (side * Math.PI) / 2 };
      const seed = hash(road.name + "/" + i + "/" + side);
      if (
        distance(anchor, { x: 928, z: 4109 }) < 85 ||
        distance(anchor, { x: 880, z: 3368 }) < 62
      )
        continue;
      candidates.push({ road: road.name, w: road.w, anchor, seed });
    }
  }
}
// Seeded ordering avoids privileging the first road in the survey; capacity
// is bounded so the district remains viable on lower-memory devices.
candidates.sort((a, b) => a.seed - b.seed);
for (const c of candidates) {
  if (localLanes.length >= 78) break;
  const a = c.anchor;
  if (localLanes.some((l) => distance(l.anchor, a) < 29)) continue;
  for (const length of [90, 72, 54, 39]) {
    const end = worldPoint(a, 0, length);
    const road = { ...band(a, end, 6.4), d: length + 0.5 };
    const reserveBand = { ...road, w: 9.4 };
    const head = { ...end, r: a.r, w: 13.4, d: 13.4 };
    const entryEnd = worldPoint(a, 0, c.w / 2 + 7);
    const away = band(entryEnd, end, 9.4);
    if (
      !vacant(reserveBand, 0.65) ||
      !vacant(head, 0.9) ||
      !firm(reserveBand, false) ||
      !firm(away) ||
      !firm(head) ||
      !(away.d > 9)
    )
      continue;
    const housing: Parcel[] = [],
      spaces: PublicSpace[] = [];
    const features: Rectangle[] = [];
    for (let at = Math.max(24, c.w / 2 + 15); at < length - 6; at += 20.5)
      for (const side of [-1, 1]) {
        const seed = hash(c.seed + "/" + at + "/" + side);
        const home = housePlan(a, side, at, seed);
        const rect: Rectangle = {
          ...worldPoint(a, side * 14.9, at),
          r: home.building.r,
          w: 17.8,
          d: 18.2,
        };
        const connector = worldPoint(a, side * 4.6, at);
        const kind = spaceKinds[(seed >>> 4) % spaceKinds.length]!;
        const park = makeSpace(
          rect,
          connector,
          "WI-G-" + Math.round(rect.x) + "-" + Math.round(rect.z),
          seed,
          kind,
        );
        const fit = (r: Rectangle) =>
          vacant(r, 1) &&
          firm(r) &&
          !intersects(r, head, 0.7) &&
          !features.some((q) => intersects(r, q, 0.9));
        const preferPark = seed % 3 === 0 || housing.length > 2;
        if (!preferPark && fit(home.plot) && firm(home.plot, true, 2.65)) {
          housing.push(home);
          features.push(home.plot);
        } else if (fit(rect) && vacant(park.path, 0.2) && firm(park.path)) {
          spaces.push(park);
          features.push(rect);
        } else if (fit(home.plot) && firm(home.plot, true, 2.65)) {
          housing.push(home);
          features.push(home.plot);
        }
      }
    if (housing.length + spaces.length < (length >= 54 ? 2 : 1)) continue;
    const id = "WI-L-" + Math.round(a.x) + "-" + Math.round(a.z);
    const names = [
      "Acacia",
      "Cedar",
      "Coral",
      "Mango",
      "Palm",
      "Jasmine",
      "Iroko",
      "Olive",
      "Lagoon",
      "Garden",
      "Almond",
      "Hibiscus",
    ];
    const name =
      names[c.seed % names.length] +
      " " +
      ["Mews", "Close", "Court", "Lane"][(c.seed >>> 8) % 4] +
      " " +
      Math.round(a.x / 100) +
      "-" +
      Math.round(a.z / 100);
    const points = [{ x: a.x, z: a.z }];
    for (let d = 5; d < length; d += 5) points.push(worldPoint(a, 0, d));
    points.push(end);
    localLanes.push({
      id,
      name,
      anchor: a,
      r: a.r,
      length,
      width: 6.4,
      points,
      road,
      head,
      reserve: [reserveBand, head],
      housing,
      spaces,
    });
    for (const r of [reserveBand, head, ...features]) reserve(r);
    greenReserves.push(reserveBand, head, ...features);
    localPavement.push(road, head);
    for (const home of housing) {
      const p = home.building;
      infillLots.push(p);
      parcels.set(p, home);
      allParcels.push(home);
      // Stable identifiers remain the same across survey runs and map views.
      propertyByKey.set(home.key, home);
      infillNames.set(p, name + " · Residence " + (housing.indexOf(home) + 1));
      propertyBays.push(...home.bays);
      forecourtRects.push({
        ...worldPoint(p, 0, (p.l / 2 + home.front) / 2),
        r: p.r,
        w: home.half * 2 - 0.5,
        d: home.front - p.l / 2,
      });
      const approach = {
        ...worldPoint(p, 0, home.front + 1.25),
        r: p.r,
        w: 5.2,
        d: 2.9,
      };
      approachRects.push(approach);
      reserve(approach);
    }
    for (const space of spaces) {
      publicSpaces.push(space);
      reserve(space.path);
      greenReserves.push(space.path);
    }
    break;
  }
}
// Where two rear roads approach one another through a genuinely open strip,
// connect their turning heads. Preserve short closes elsewhere instead of
// cutting a shortcut through an existing residence, public garden or reserve.
const linked = new Set<LocalLane>();
const pairs = localLanes
  .flatMap((a, i) =>
    localLanes
      .slice(i + 1)
      .map((b) => ({ a, b, d: distance(a.points.at(-1)!, b.points.at(-1)!) })),
  )
  .filter((p) => p.d > 17 && p.d < 110)
  .sort((a, b) => a.d - b.d);
for (const { a, b, d } of pairs) {
  if (localLinks.length >= 22) break;
  if (linked.has(a) || linked.has(b)) continue;
  const u = a.points.at(-1)!,
    v = b.points.at(-1)!;
  const road = { ...band(u, v, 6.4), d: d + 0.55 },
    corridor = { ...road, w: 9.2 };
  // Both heads already have a continuous turning surface. Only those two
  // road reservations may overlap; their houses and parks remain protected.
  if (
    !vacant(corridor, 0.85, new Set([...a.reserve, ...b.reserve])) ||
    !firm(corridor)
  )
    continue;
  const points = Array.from({ length: Math.ceil(d / 5) + 1 }, (_, i) => {
    const t = i / Math.ceil(d / 5);
    return { x: u.x + (v.x - u.x) * t, z: u.z + (v.z - u.z) * t };
  });
  localLinks.push({
    id: a.id + "-" + b.id,
    name: a.name + " Link",
    width: 6.4,
    points,
    road,
    reserve: corridor,
  });
  linked.add(a);
  linked.add(b);
  reserve(corridor);
  greenReserves.push(corridor);
  localPavement.push(road);
}
// In remaining smaller spaces, keep the open land usable as a pedestrian
// garden, not a new street that could cut through the existing frontage.
for (const c of candidates) {
  if (publicSpaces.length >= 145) break;
  const a = c.anchor;
  if (
    publicSpaces.some((s) => distance(s.rect, a) < 36) ||
    localLanes.some((l) => distance(l.anchor, a) < 13)
  )
    continue;
  for (const d of [34, 26, 43]) {
    const rect = { ...worldPoint(a, 0, d), r: a.r + Math.PI, w: 15.8, d: 16.8 };
    const connector = worldPoint(a, 0, c.w / 2 + 0.5);
    const seed = hash("pocket/" + c.seed + "/" + d);
    const park = makeSpace(
      rect,
      connector,
      "WI-G-" + Math.round(rect.x) + "-" + Math.round(rect.z),
      seed,
      spaceKinds[seed % spaceKinds.length]!,
    );
    if (
      !vacant(rect, 1) ||
      !firm(rect) ||
      !vacant(park.path, 0.45) ||
      !firm(park.path, false)
    )
      continue;
    if (publicSpaces.some((s) => distance(s.rect, rect) < 27)) continue;
    publicSpaces.push(park);
    reserve(rect);
    reserve(park.path);
    greenReserves.push(rect, park.path);
    break;
  }
}
// Start from real pavement so every centre has a continuous walk to a road.
export const sportsCentres:PublicSpace[]=[];
// Author the surveyed sites once to avoid repeating the full parcel search
// each time the game loads. Recheck each footprint against current world data.
const sportsSites=[[407.6561831541554,3973.6724633513804,4.536159573986751,348.29012492323415,3963.1007496718075],[1022.3875390344135,4974.856008899665,3.394003147935017,1007.3282896272689,4916.466720435997],[306.15701320961466,3606.0779653539257,7.744905171544593,366.0986538337991,3612.6422413445525],[877.4713517166975,3908.6401427294427,4.599139979981608,817.557622497291,3901.8258158350504],[647.9026176511912,4194.148020064085,2.8885052963321884,663.3769763808133,4134.316722051198],[1451.929803227932,4412.583448105033,3.791792175725165,1415.4274858572167,4364.586877117435],[1491.438115063303,3904.0299946439636,2.851474398377862,1509.4030310027924,3843.8544032859463],[1068.739959935292,4494.866572390413,1.1183631229314877,1125.6710986752416,4522.538497545209],[1095.2895273462868,3029.3975812758395,5.9064567966835995,1073.1063408356192,3085.4689307890526],[1182.1055564203202,4147.153539384474,0.668666758425934,1221.3477844874537,4196.821814332645],[943.6193887596578,4307.052516171798,5.433088412008569,896.8106357052403,4348.164930811303],[251.69535514785957,4173.242111451561,1.6772686587811876,311.65388673680644,4166.833953393486],[789.7749717227647,4992.337789097201,3.079787674009383,793.4994397793672,4932.15292108459],[1240.7588049221179,4706.899885481183,4.238572937709865,1187.1018408069256,4679.385885373222]] as const;
for(const [x,z,r,u,v] of sportsSites){
 const rect={x,z,r,w:35,d:38},code="WI-S-"+Math.round(x)+"-"+Math.round(z);
 const s=makeSpace(rect,{x:u,z:v},code,hash(code),"sports");
 if(!vacant(rect,1.5)||!vacant(s.path,.2)||!firm(rect,true,3)||!firm(s.path,true,.3))continue;
 sportsCentres.push(s); publicSpaces.push(s);
 for(const q of [rect,s.path]){reserve(q);greenReserves.push(q)}
}
// Broader coherent green belts fill residual back-land beyond the new
// residential blocks. Leave an open mown passage through each grove: no
// walls or invented properties, and existing shore and road access stays open.
export type Woodland={rect:Rectangle;seed:number;trees:(Point&{scale:number;palm:boolean})[]};
export const woodlands:Woodland[]=[];
const woodlandCandidates: (Point&{seed:number})[]=[];
for(let x=265;x<1650;x+=24)for(let z=2960;z<5045;z+=24){
  const seed=hash("woodland/"+x+"/"+z);
  woodlandCandidates.push({x:x+(seed%9)-4,z:z+((seed>>>4)%9)-4,seed});
}
woodlandCandidates.sort((a,b)=>a.seed-b.seed);
for(const p of woodlandCandidates){
  if(woodlands.length>=170)break;
  if(woodlands.some(w=>distance(w.rect,p)<29))continue;
  for(const size of [32,26,20]){
    const rect={...p,r:(p.seed%12)*Math.PI/12,w:size,d:size*.88};
    if(!vacant(rect,1.8)||!firm(rect,true,3.2))continue;
    const trees:Woodland["trees"]=[];
    for(const side of [-1,1])for(let j=0;j<4;j++){
      const q=worldPoint(rect,side*(size*.29+((p.seed>>>(j+2))%4-1.5)),size*.22*(j-1.5)+((p.seed>>>j)%3-1));
      if(trees.some(t=>distance(t,q)<4.2))continue;
      trees.push({...q,scale:.83+((p.seed>>>(j+side+2))%8)*.095,palm:(p.seed+j+side)%6===0});
    }
    if(trees.length<6)continue;
    woodlands.push({rect,seed:p.seed,trees});
    reserve(rect);greenReserves.push(rect);
    break;
  }
}
export const allBays = [...propertyBays, ...hotelBays, ...roadsideBays];

export const pavedRects = [
  ...forecourtRects,
  ...approachRects,
  ...localPavement,
];
const pavedGrid = new Map<string, Rectangle[]>();
for (const a of pavedRects) {
  const d = Math.hypot(a.w, a.d) / 2;
  for (let x = Math.floor((a.x - d) / 64); x <= Math.floor((a.x + d) / 64); x++)
    for (
      let z = Math.floor((a.z - d) / 64);
      z <= Math.floor((a.z + d) / 64);
      z++
    ) {
      const key = x + "/" + z,
        rows = pavedGrid.get(key) ?? [];
      rows.push(a);
      pavedGrid.set(key, rows);
    }
}
export function parcelSurface(p: Point) {
  return (
    pavedGrid
      .get(Math.floor(p.x / 64) + "/" + Math.floor(p.z / 64))
      ?.some((a) => contains(a, p)) ?? false
  );
}
export function gatePoint(a: Parcel) {
  return worldPoint(a.building, 0, a.front + 0.9);
}
export function parcelForPoint(q: Point) {
  return allParcels.find((a) => a.fenced && contains(a.plot, q));
}
export function inLandscape(p: Point, pad = 0) {
  return !vacant({...p,r:0,w:.015,d:.015},pad) ||
    roadsideBays.some((a) => distance(a,p)<4.7+pad);
}

// Natural groups of palms and shade trees occupy surveyed residual land, not
// the access ramps, compounds, shoreline road shoulders or market pitches.
export type Grove = Point & {
  seed: number;
  trees: (Point & { scale: number; palm: boolean })[];
  pocket: boolean;
};
export const groves: Grove[] = [];
const freeGreen = (p: Point, pad: number) =>
  onWest(p) &&
  !blocksRoad(p.x, p.z, pad + 4) &&
  !inLandscape(p, pad + 1) &&
  !transit.some((q) => distance(q, p) < pad + 8) &&
  !markets.some((q) => distance(q, p) < pad + 8);
for (let x = 270; x < 1650; x += 31)
  for (let z = 2965; z < 5030; z += 31) {
    const seed = hash(x + "/" + z),
      p = { x: x + ((seed % 17) - 8), z: z + (((seed >>> 5) % 17) - 8) };
    if (
      seed % 4 > 1 ||
      !freeGreen(p, 7) ||
      groves.some((g) => distance(p, g) < 28)
    )
      continue;
    const trees: Grove["trees"] = [];
    const count = 3 + (seed % 3);
    for (let i = 0; i < count; i++) {
      const a = ((seed % 360) * Math.PI) / 180 + i * 2.39996,
        r = 4.2 + i * 1.3,
        t = { x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r };
      if (!freeGreen(t, 3) || trees.some((q) => distance(t, q) < 4.5)) continue;
      trees.push({
        ...t,
        scale: 0.7 + ((seed >>> i) % 8) * 0.085,
        palm: (seed + i) % 4 < 2,
      });
    }
    if (trees.length >= 2)
      groves.push({
        ...p,
        seed,
        trees,
        pocket: seed % 7 === 0 && freeGreen(p, 9),
      });
  }

// Low shrubs and ornamental grasses occupy irregular residual pockets, while
// leaving open lawns and the actual coastal edge intact.
export const meadows: (Point & { seed: number })[] = [];
for (let x = 284; x < 1640; x += 27)
  for (let z = 2980; z < 5030; z += 27) {
    const seed = hash("meadow/" + x + "/" + z);
    const p = { x: x + (seed % 13) - 6, z: z + ((seed >>> 4) % 13) - 6 };
    if (
      seed % 3 === 0 &&
      freeGreen(p, 10) &&
      !groves.some((g) => distance(g, p) < 12)
    )
      meadows.push({ ...p, seed });
  }

// Jittered secondary canopy in leftover clearings. Keep a continuous buffer
// around buildings, pedestrian paths, the shoreline and all vehicle routes.
export const canopyTrees:(Point & {scale:number;seed:number})[]=[];
const planted=new Map<number,Point[]>();
function indexTree(p:Point){
 const k=Math.floor(p.x/8)*1024+Math.floor(p.z/8);
 const row=planted.get(k)??[];row.push(p);planted.set(k,row);
}
for(const g of groves){for(const q of g.trees)indexTree(q);if(g.pocket)indexTree(g)}
for(let x=208;x<1670;x+=8)for(let z=2910;z<5050;z+=8){
 const seed=hash("canopy/"+x+"/"+z);
 const q={x:x+(seed%61)/10-3,z:z+((seed>>>8)%61)/10-3};
 if(!onWest(q)||blocksRoad(q.x,q.z,6.5)||!vacant({...q,r:0,w:7.2,d:7.2},.1))continue;
 if(![-4,4].every(dx=>[-4,4].every(dz=>onWest({x:q.x+dx,z:q.z+dz}))))continue;
 let clear=true;
 const ix=Math.floor(q.x/8),iz=Math.floor(q.z/8);
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
   if(planted.get((ix+i)*1024+iz+j)?.some(t=>distance(q,t)<5.6))clear=false;
 if(!clear)continue;
 indexTree(q);canopyTrees.push({...q,seed,scale:.85+((seed>>>18)%80)/100});
}
