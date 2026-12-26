import { bridges, deckPosition, streets, offset } from './route.ts';
import data from './curbs.json' with { type: 'json' };
import type { Plot } from '../civic/land.ts';
import type { XY } from '../roads.ts';
export const edges = data.edges as XY[][];
export const zones = data.zones as [number, number, number][];
export function nearJunction(x: number, z: number, extra = 0) {
  return zones.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + extra) ** 2);
}
let seed = 62581;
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
for (const b of bridges) for (let i = 0; i <= b.length; i += 4) mark(...deckPosition(b, i), 16);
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
function facing(
  s: number,
  side: number,
  name: string,
  w: number,
  d: number,
  floors: number,
  back: number,
  kind = 'bank',
) {
  const p = offset(s, side * back);
  reserve(kind, name, p.x, p.z, p.yaw - (side * Math.PI) / 2, w, d, floors);
}
const east = Math.PI / 2;
reserve('park', 'Mega Park', 7920, 3944, 0, 94, 56, 6, 26);
reserve('exchange', 'Kalos Stock Exchange', 6440, 3548, -east, 92, 46, 9, 13);
reserve('spire', 'Aureon Bank', 6289, 3501, east, 58, 54, 55);
reserve('galleria', 'The Galleria', 6084, 3589, 0, 112, 49, 5);
reserve('hotel', 'The Orison', 6012, 3425, -east, 65, 43, 26);
reserve('bank', 'Sterling House', 6200, 3233, 0, 53, 41, 29);
reserve('spire', 'Kalos Union', 6555, 3399, -east, 56, 59, 43);
reserve('bank', 'Meridian Capital', 6754, 3239, 0, 56, 41, 31);
reserve('hotel', 'Crown Grand', 7106, 3638, -east, 88, 57, 34);
reserve('spire', 'Zenara Tower', 6958, 3626, east, 61, 57, 62);
reserve('bank', 'Trust Plaza', 6956, 3426, east, 62, 47, 22);
reserve('bank', 'Ledger House', 7100, 3852, -east, 59, 44, 29);
reserve('bank', 'Orchid Suites', 7316, 3430, Math.PI, 55, 44, 24);
reserve('bank', 'Kalos Securities', 6862, 3854, 0, 58, 44, 39);
reserve('hotel', 'The Terrace', 7830, 4106, Math.PI, 69, 42, 15);
facing(1030, 1, 'Equator Bank', 66, 42, 20, 56);
facing(1130, -1, 'Lion Trust', 53, 36, 17, 57);
facing(1304, 1, 'The Mint', 56, 45, 32, 62);
facing(1455, -1, 'Cobalt Finance', 64, 35, 19, 64);
for (const r of streets) {
  let run = 0;
  for (let j = 1; j < r.v.length; j++) {
    const [x, z] = r.v[j]!,
      [a, b] = r.v[j - 1]!;
    run += Math.hypot(x - a, z - b);
    if (run < 29) continue;
    run = 0;
    for (const side of [-1, 1]) {
      const yaw = Math.atan2(x - a, z - b) - side * east,
        high = x > 6130 && x < 7300 && z < 4020;
      const w = high ? 25 + rand() * 21 : 18 + rand() * 14,
        d = high ? 22 + rand() * 16 : 15 + rand() * 12;
      const radius = Math.hypot(w, d) * 0.5,
        back = radius + r.w / 2 + (high ? 6 : 4) + rand() * 4;
      const X = x - Math.sin(yaw) * back,
        Z = z - Math.cos(yaw) * back;
      if (X > 8350 || X < 5290 || Z > 4520 || Z < 2380 || !clear(X, Z, radius + 2.5)) continue;
      if ((X > 7320 && X < 7650 && Z > 3560 && Z < 4350) || (X > 7790 && Z > 3850 && Z < 4010)) continue;
      const fashion = X < 6200 && Z > 3250 && Z < 3750;
      const height = high
        ? 6 + Math.floor(rand() ** 1.8 * 27)
        : fashion
          ? 2 + Math.floor(rand() * 4)
          : 3 + Math.floor(rand() * 9);
      reserve(fashion ? 'boutique' : height > 10 ? 'tower' : 'office', '', X, Z, yaw, w, d, height, 1);
    }
  }
}
for (let i = 0; i < 4700; i++) {
  const x = 5290 + rand() * 3040,
    z = 2520 + rand() * 1990;
  if (!clear(x, z, 6)) continue;
  trees.push({ x, z, palm: rand() < 0.32, size: 0.95 + rand() * 0.84 });
}

// Clear only the new public approaches after sampling, preserving every other plot and seed.
const approach=(x:number,z:number,r:number)=>z < 2770 && z > 2510 && [6800,7030,7240,7470].some(a=>Math.abs(a-x)<r+11);
for (let i=plots.length-1;i>=0;i--){
  const p=plots[i]!;
  if(approach(p.x,p.z,Math.hypot(p.w,p.d)/2)) plots.splice(i,1);
}
for(let i=trees.length-1;i>=0;i--){
  const p=trees[i]!;
  if(approach(p.x,p.z,4))trees.splice(i,1);
}
