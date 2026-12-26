import { streets, offset } from './route.ts';
import type { XY } from '../roads.ts';
import curbs from './curbs.json' with { type: 'json' };

export function nearJunction(x: number, z: number, extra = 0) {
  return (curbs.zones as [number, number, number][]).some(
    ([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < (r + extra) ** 2,
  );
}
export function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
const rand = rng(435);
export type Plot = {
  x: number;
  z: number;
  yaw: number;
  w: number;
  d: number;
  floors: number;
  kind: string;
  name: string;
  k: number;
};
export const plots: Plot[] = [],
  trees: { x: number; z: number; palm: boolean; size: number }[] = [];
const keep: { x: number; z: number; r: number }[] = [];
const tiles = new Map<number, [number, number, number][]>();
function key(x: number, z: number) {
  return Math.floor(x / 40) * 1000 + Math.floor(z / 40);
}
for (const r of streets)
  for (const [x, z] of r.v) {
    const id = key(x, z);
    if (!tiles.has(id)) tiles.set(id, []);
    tiles.get(id)!.push([x, z, r.w * 0.5]);
  }
export function free(x: number, z: number, r: number) {
  const k = key(x, z);
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      if (tiles.get(k + i * 1000 + j)?.some(([a, b, h]) => (x - a) ** 2 + (z - b) ** 2 < (r + h + 0.6) ** 2))
        return false;
  return !keep.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (r + p.r) ** 2);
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
  buffer = Math.hypot(w, d) * 0.5 + 3,
) {
  plots.push({ kind, name, x, z, yaw, w, d, floors, k: plots.length });
  keep.push({ x, z, r: buffer });
}
function facing(
  s: number,
  side: number,
  kind: string,
  name: string,
  w: number,
  d: number,
  f: number,
  back: number,
) {
  const p = offset(s, side * back);
  reserve(kind, name, p.x, p.z, p.yaw - (side * Math.PI) / 2, w, d, f);
}
facing(1050, 1, 'ministry', 'Ministry of Works', 68, 31, 8, 55);
facing(1098, -1, 'ministry', 'Civil Service', 64, 32, 6, 58);
facing(1209, 1, 'ministry', 'Ministry of Lands', 61, 28, 9, 52);
facing(1304, -1, 'court', 'High Court of Kalos', 86, 40, 5, 67);
facing(1310, 1, 'ministry', 'The Secretariat', 81, 34, 12, 66);
facing(1488, -1, 'ministry', 'Treasury', 56, 32, 7, 60);
reserve('assembly', 'Grand Assembly of Kalos', 4992, 2474, Math.PI, 164, 69, 8, 114);
reserve('memorial', 'Unity Gardens', 4877, 2511, 0, 43, 48, 6, 60);
reserve('fountain', 'Civic Fountain', 5120, 2496, 0, 55, 55, 3, 56);
reserve('museum', 'Kalos Heritage Museum', 5060, 1912, -Math.PI / 2, 87, 38, 4, 58);
reserve('archive', 'National Archives', 4927, 1910, Math.PI / 2, 74, 34, 5, 54);
reserve('embassy', 'Embassy of Nairu', 5384, 2076, Math.PI / 2, 62, 32, 3, 52);
reserve('embassy', 'Republic of Evara', 5518, 2088, -Math.PI / 2, 64, 32, 3, 54);
reserve('embassy', 'High Commission of Temba', 5390, 2274, Math.PI / 2, 59, 26, 3, 49);
reserve('embassy', 'Kavora House', 5518, 1818, -Math.PI / 2, 62, 32, 3, 56);
reserve('ministry', 'Foreign Affairs', 5514, 2477, -Math.PI / 2, 59, 32, 9, 48);
reserve('ministry', 'Council Offices', 5327, 2509, 0.04, 70, 30, 6, 43);
function lawn(x: number, z: number) {
  return (
    (x > 4780 && x < 5220 && z > 2315 && z < 2630) ||
    (x > 4905 && x < 5075 && z > 2000 && z < 2410) ||
    (x > 5100 && x < 5350 && z > 2185 && z < 2420)
  );
}
for (const r of streets) {
  let step = 0;
  for (let j = 1; j < r.v.length; j++) {
    const [x, z] = r.v[j]!,
      [a, b] = r.v[j - 1]!;
    step += Math.hypot(x - a, z - b);
    if (step < 29) continue;
    step = 0;
    for (const sign of [-1, 1]) {
      const yaw = Math.atan2(x - a, z - b) - (sign * Math.PI) / 2;
      const old = x < 3980,
        villa = z < 1840,
        embassy = z < 2380 && !villa;
      const w = old ? 13 + rand() * 6 : villa ? 19 + rand() * 5 : 23 + rand() * 12;
      const d = old ? 11 + rand() * 5 : villa ? 16 + rand() * 4 : 18 + rand() * 8;
      const radius = Math.hypot(w, d) * 0.5;
      const setback = radius + r.w / 2 + (old ? 4 : 9) + rand() * 5;
      const X = x - Math.sin(yaw) * setback,
        Z = z - Math.cos(yaw) * setback;
      if (X < 3370 || X > 6230 || Z > 3510 || (X < 4060 && Z < 2430) || lawn(X, Z) || !free(X, Z, radius + 2))
        continue;
      const towers = X > 4140 && Z > 2390;
      const h = old
        ? 1 + Math.floor(rand() * 3)
        : villa
          ? 2
          : embassy
            ? 3
            : 3 + Math.floor(rand() * (towers ? 8 : 4));
      reserve(
        old ? 'old' : villa ? 'villa' : embassy ? 'residence' : 'office',
        '',
        X,
        Z,
        yaw,
        w,
        d,
        h,
        radius + 1,
      );
    }
  }
}
for (let i = 0; i < 6100; i++) {
  const x = 3450 + rand() * 2700,
    z = 1280 + rand() * 2220;
  if ((x < 4000 && z < 2440) || lawn(x, z) || !free(x, z, 5)) continue;
  trees.push({ x, z, palm: rand() < 0.13, size: 1 + rand() * 0.9 });
}
export const zones = curbs.zones as [number, number, number][];
export const edges = curbs.edges as XY[][];

// Clear only the new public approaches after sampling, preserving every other plot and seed.
const approach=(x:number,z:number,r:number)=>x > 5970 && x < 6250 && [1700,1980,2190].some(a=>Math.abs(a-z)<r+10);
for (let i=plots.length-1;i>=0;i--){
  const p=plots[i]!;
  if(approach(p.x,p.z,Math.hypot(p.w,p.d)/2)) plots.splice(i,1);
}
for(let i=trees.length-1;i>=0;i--){
  const p=trees[i]!;
  if(approach(p.x,p.z,4))trees.splice(i,1);
}
