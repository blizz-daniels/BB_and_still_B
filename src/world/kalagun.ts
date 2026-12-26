import { SeededRandom } from "../engine/tyron/random";
import { margin } from "./kalagun-surface";
import { havenSites } from "./emergency";
import expansion from "./haven-block.json";
import layout from "./kalagun.json";

export type XZ = { x: number; z: number };
export type Place = XZ & { yaw: number };
export const { seed } = layout;
export const places = {
  ...layout.places,
  works: { ...layout.places.works, x: 352, z: 481 },
};
export { roads } from "./kalagun-surface";
export const greens = expansion.greens.filter((p) => margin(p.x, p.z) > 0.8);
export const plots = expansion.plots.map((b) => ({
  ...b,
  name: havenSites.get(b.id)?.name ?? b.name,
}));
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
export const shop = {
  ...placed(places.shop, 5.375, 4),
  yaw: places.shop.yaw + Math.PI,
};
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
// The expressway arrives at grade. Broad hills lead down to the original level
// compound, motor park and workshop. All heights are in local metres.
function smooth(t: number) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}
function land(x: number, z: number) {
  const north = 6.4 * smooth((355 - z) / 135) + 6.8 * smooth((208 - z) / 194);
  const west = 3.8 * smooth((216 - x) / 111) * smooth((490 - z) / 95);
  const east = 5.1 * smooth((x - 334) / 133) * smooth((468 - z) / 108);
  const southern = 5.3 * smooth((z - 489) / 156);
  const hills = smooth((x - 400) / 226) * (5 + 3.5 * Math.sin(x / 82 + z / 147) + 1.7 * Math.cos(z / 64));
  const crown = 0.36 * smooth(1 - Math.abs(x - 272) / 14) * smooth((z - 340) / 25) * smooth((455 - z) / 25);
  return (
    north * smooth(Math.hypot(x, z - 314) / 125) + smooth(x / 106) * (west + east + southern + hills + crown)
  );
}
// Fade each foundation into the grade on its own apron. A weighted blend
// avoids the step caused by switching between two equally near pads.
const pads = new Map<number, typeof plots>();
for (const b of plots)
  for (let i = Math.floor(b.x - b.w / 2 - 5); i <= b.x + b.w / 2 + 5; i++) {
    const group = pads.get(i) ?? [];
    group.push(b);
    pads.set(i, group);
  }
export function elevation(x: number, z: number) {
  const ground = land(x, z);
  let sum = 0,
    weight = 0,
    blend = 0;
  for (const b of pads.get(Math.floor(x)) ?? []) {
    const gap = Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.d / 2);
    if (gap >= 5) continue;
    const h = land(b.x, b.z);
    if (gap <= 0) return h;
    const w = smooth(1 - gap / 5) * smooth(margin(x, z) / Math.min(2.4, gap));
    sum += (h * w) / gap;
    weight += w / gap;
    blend = Math.max(blend, w);
  }
  if (!weight) return ground;
  return ground + (sum / weight - ground) * blend;
}
export function roadSurface(p: XZ) {
  return margin(p.x, p.z) <= 1;
}

// Clusters outside the built neighbourhood follow the same clearances as the atlas.
export function countryside() {
  const random = new SeededRandom(seed + 811);
  const trees = [];
  for (let i = 0; i < 465; i++) {
    const a = random.range(6, 994),
      b = random.range(7, 653);
    if (Math.cos(a / 52) + Math.sin(b / 59) < -0.55) continue;
    for (let n = 0; n < 8; n++) {
      const x = a + random.range(-23, 23),
        z = b + random.range(-24, 24);
      if (x < 5 || x > 995 || z < 5 || z > 655 || (x > 98 && x < 461 && z > 219 && z < 527)) continue;
      if (margin(x, z) < 5.2) continue;
      trees.push({ x, z, y: elevation(x, z), h: random.range(3.7, 9.4), species: random.integer(0, 5) });
    }
  }
  return trees;
}
