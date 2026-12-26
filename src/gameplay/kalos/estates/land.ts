import { stations, inApron } from '../../../world/emergency.ts';
import { plots as banks } from '../finance/land.ts';
import { plots as civic } from '../civic/land.ts';
import { streets } from './route.ts';
import data from './curbs.json' with { type: 'json' };
import type { Plot } from '../civic/land.ts';
import type { XY } from '../roads.ts';
export const edges = data.edges as XY[][];
export const zones = data.zones as [number, number, number][];
export function nearJunction(x: number, z: number, extra = 0) {
  return zones.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + extra) ** 2);
}
let seed = 82547;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const plots: Plot[] = [],
  trees: { x: number; z: number; palm: boolean; size: number }[] = [];
const blocks = new Map<number, [number, number, number][]>();
function key(x: number, z: number) {
  return Math.floor(x / 80) * 1000 + Math.floor(z / 80);
}
function mark(x: number, z: number, r: number) {
  const i = key(x, z);
  if (!blocks.has(i)) blocks.set(i, []);
  blocks.get(i)!.push([x, z, r]);
}
for (const r of streets) for (const [x, z] of r.v) mark(x, z, r.w / 2 + 1);
export function clear(x: number, z: number, r: number) {
  const n = key(x, z);
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++)
      if (blocks.get(n + i * 1000 + j)?.some(([a, b, k]) => (a - x) ** 2 + (b - z) ** 2 < (r + k) ** 2))
        return false;
  return true;
}
function reserve(
  kind: string,
  name: string,
  x: number,
  z: number,
  yaw: number,
  w: number,
  d: number,
  floors: number,
  pad = 4,
) {
  plots.push({ kind, name, x, z, yaw, w, d, floors, k: plots.length });
  mark(x, z, Math.hypot(w, d) / 2 + pad);
}
export const neighbours = [
  ...banks.filter((p) => p.z > 2700 && p.z < 3250 && p.x > 6350 && p.x < 7700),
  ...civic.filter((p) => p.x > 5600 && p.x < 6030 && p.z < 2430),
];
for (const p of neighbours) mark(p.x, p.z, Math.hypot(p.w, p.d) / 2 + 1);
for (const s of stations)
  if (s.area === 8) reserve('service', s.name, s.x, s.z, s.yaw, s.w, s.d, s.kind === 'fire' ? 2 : 4);
const east = Math.PI / 2;
reserve('club', 'Alero Lake Club', 7152, 1484, 0, 62, 28, 2);
reserve('school', 'Garden Way Primary', 6395, 1945, 0, 52, 19, 2);
reserve('shops', 'The Market Arcade', 6791, 1947, 0, 73, 21, 2);
reserve('shops', 'Palm Court Pharmacy', 7061, 2506, -east, 50, 18, 2);
reserve('flats', 'Palm Court', 6997, 2510, east, 56, 17, 5);
reserve('chapel', 'All Saints Chapel', 6188, 2100, east, 32, 28, 2);
reserve('mosque', 'Crescent Mosque', 7310, 2155, 0, 34, 28, 2);
reserve('shops', 'Neighbourhood Centre', 6195, 1740, Math.PI, 48, 15, 1);
reserve('villa', '15 Amara Gardens', 6288, 1430, east, 24, 17, 2);
reserve('villa', 'Oriel House', 6875, 1272, east, 30, 20, 2);
export const lake: XY[] = Array.from({ length: 96 }, (_, i) => {
  const t = (i * Math.PI) / 48,
    r = 1 + 0.052 * Math.sin(3 * t) + 0.08 * Math.cos(5 * t);
  return [7184 + 207 * r * Math.cos(t), 1262 + 147 * r * Math.sin(t)];
});
function special(x: number, z: number) {
  return (
    (x > 6920 && z < 1510) ||
    Math.hypot(x - 7030, z - 1980) < 72 ||
    (x > 6438 && x < 6590 && z > 1844 && z < 1978) ||
    (x > 6275 && x < 6365 && z > 1550 && z < 1654) ||
    (Math.abs(z - 2675) < 26 && Math.abs(x - 7030) < 45) ||
    (x > 7100 && x < 7235 && z > 1485 && z < 1570)
  );
}
// Alternate rows of paired homes and small courts with staggered setbacks.
for (const r of streets) {
  if (r.existing || r.name === 'Crown Circle') continue;
  let m = 0;
  for (let i = 1; i < r.v.length; i++) {
    const [a, b] = r.v[i - 1]!,
      [x, z] = r.v[i]!;
    m += Math.hypot(x - a, z - b);
    if (m < 6) continue;
    m = 0;
    if (nearJunction(x, z, 5)) continue;
    for (const sign of [-1, 1]) {
      const yaw = Math.atan2(x - a, z - b) - sign * east;
      const flats = z > 2175 || (z > 1700 && x > 7070);
      const big = z < 1500 && (x > 6670 || z < 1130);
      const kind = flats ? 'flats' : big ? 'villa' : z > 1700 ? 'terrace' : rand() < 0.3 ? 'villa' : 'duplex';
      const w = flats ? 25 + rand() * 10 : big ? 23 + rand() * 6 : kind === 'terrace' ? 28 : 17 + rand() * 4;
      const d = flats ? 15 : big ? 17 : 13;
      const back = r.w / 2 + d / 2 + (flats ? 14 : big ? 15 : 11) + rand() * 2;
      const X = x - Math.sin(yaw) * back,
        Z = z - Math.cos(yaw) * back;
      if (
        X < 6020 ||
        X > 7550 ||
        Z < 900 ||
        Z > 2710 ||
        special(X, Z) ||
        !clear(X, Z, Math.hypot(w, d) / 2 + 2.2)
      )
        continue;
      reserve(
        kind,
        '',
        X,
        Z,
        yaw,
        w,
        d,
        flats ? 3 + Math.floor(rand() * 4) : kind === 'villa' && rand() > 0.65 ? 3 : 2,
        1.3,
      );
    }
  }
}
for (let i = 0; i < 4200; i++) {
  const x = 5950 + rand() * 1680,
    z = 856 + rand() * 1872;
  if (special(x, z) || inApron(x, z, 3) || !clear(x, z, 4)) continue;
  trees.push({ x, z, palm: rand() < 0.18, size: 1.16 + rand() * 1.05 });
}
