import {havenSites} from "./emergency";
import expansion from "./haven-block.json";
import layout from "./kalagun.json";

export type XZ = { x: number; z: number };
export type Place = XZ & { yaw: number };
export const { seed } = layout;
export const places = { ...layout.places, works: { ...layout.places.works, x: 352, z: 481 } };
export const roads = [...layout.roads, ...expansion.roads];
export const { greens } = expansion;
export const plots=expansion.plots.map(b=>({...b,name:havenSites.get(b.id)?.name??b.name}));
export function placed(site: Place, x: number, z: number) {
  const c = Math.cos(site.yaw),
    s = Math.sin(site.yaw);
  return { x: site.x + x * c + z * s, z: site.z + z * c - x * s };
}
export function local(site: Place, p: XZ) {
  return placed({ x: 0, z: 0, yaw: -site.yaw }, p.x - site.x, p.z - site.z);
}
export const distance = (a: XZ, b: XZ) => Math.hypot(a.x - b.x, a.z - b.z);
export const home = { ...placed(places.home, -6, -5.5), yaw: places.home.yaw };
// The grocer is authored with its front at +Z. Turn the storefront toward Road 8.
export const shop = { ...placed(places.shop, 5.375, 4), yaw: places.shop.yaw + Math.PI };
export const works = { ...placed(places.works, 0, -1), yaw: places.works.yaw };
export const atHome = (x: number, z: number) => placed(home, x, z);
export const inShop = (x: number, z: number) => placed(shop, x, z);
export const sites = {
  door: atHome(6.25, 8.5),
  gate: atHome(7.58, 12.48),
  pad: atHome(3.9, 10.8),
  lamp: atHome(5.05, 8.1),
  chair: atHome(0.68, 6.2),
  stairs: atHome(8, 7.7),
  room: atHome(5.2, 6.1),
  store: inShop(1.8, 8),
  mommy: inShop(2.9, 5.6),
  repair: placed(works, 0, -4),
  sodiq: placed(works, 1, -1),
  dispatch: placed(places.park, -1, 0),
  stop: { x: 228, z: 400 },
  park: { x: 313, z: 361 },
  car: { x: 250, z: 382 },
  street: { x: 244, z: 391 },
};
export const districtBounds = { west: 138, east: 400, north: 267, south: 510 };
export function inside(site: Place, p: XZ, w: number, d: number) {
  const q = local(site, p);
  return q.x > 0 && q.x < w && q.z > 0 && q.z < d;
}
export const atFlat = (p: XZ & { y: number }) => p.y < 2 && inside(home, p, 12, 8.5);
export function inYard(p: XZ) {
  const q = local(home, p);
  return q.x > -2.9 && q.x < 14.9 && q.z > -1.9 && q.z < 12.5;
}
// Crown on the east approach, flat pads at both ends. Chunk vertices sample the same field.
const land = (x: number, z: number) => {
  const n = Math.max(0, 348 - z),
    w = Math.max(0, 212 - x),
    e = Math.max(0, x - 334);
  return (
    n * 0.046 +
    (w * 0.024 + e * 0.017) * Math.min(1, Math.max(0, (459 - z) / 25)) +
    Math.max(0, 1 - Math.abs(x - 272) / 12) * 0.36
  );
};
// Cache the nearest foundations by metre band. A short skirt blends each level lot into the hillside.
const pads = new Map<number, typeof plots>();
for (const b of plots)
  for (let x = Math.floor(b.x - b.w / 2 - 4); x <= b.x + b.w / 2 + 4; x++) {
    const list = pads.get(x) ?? [];
    list.push(b);
    pads.set(x, list);
  }
export function elevation(x: number, z: number) {
  const base = land(x, z);
  let edge = 3.8,
    h = base;
  for (const b of pads.get(Math.floor(x)) ?? []) {
    const gap = Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2, 0);
    if (gap < edge) {
      edge = gap;
      h = land(b.x, b.z);
    }
  }
  return h + (base - h) * Math.max(0, (edge - 0.9) / 2.9);
}
export function roadSurface(p: XZ) {
  return roads.some((road) =>
    road.points.some(([x = 0, z = 0], i) => {
      if (!i) return false;
      const [a = 0, b = 0] = road.points[i - 1]!,
        dx = x - a,
        dz = z - b;
      const u = Math.max(0, Math.min(1, ((p.x - a) * dx + (p.z - b) * dz) / (dx * dx + dz * dz)));
      return Math.hypot(p.x - a - u * dx, p.z - b - u * dz) <= road.width / 2 + 1;
    }),
  );
}
