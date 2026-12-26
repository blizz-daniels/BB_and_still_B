import { coast, streets, path, offset, total } from './route';
import { links, networks, type XY } from '../roads';
import { lots } from '../blocks';
export function shore(z: number) {
  const j = coast.findIndex((p) => p[1] >= z);
  if (j < 1) return 0;
  const [x0, z0] = coast[j - 1]!,
    [x1, z1] = coast[j]!;
  return x0 + ((x1 - x0) * (z - z0)) / (z1 - z0);
}
export function width(s: number) {
  return s < 233 ? 4 : s < 975 ? 7 : s < 1930 ? 6.5 : s < 3430 ? 7 : s < 4100 ? 8.5 : 6;
}
type Plot = {
  x: number;
  z: number;
  yaw: number;
  w: number;
  d: number;
  floors: number;
  type: number;
  label: string;
  industrial: boolean;
};
export const plots: Plot[] = [];
const signs = [
  'EKO TYRES',
  'CHIDI MOTORS',
  'OBA SPARES',
  'MUSA ELECTRICAL',
  'TOOL MART',
  'KALA AUTO',
  'BABA T FIXES',
  'TYRE CLINIC',
  'ALHAJA STORES',
  'NEW DAY PHARMACY',
  'POS • TRANSFER',
  'GOODLUCK PARTS',
];
const trading = [
  'BOLA FREIGHT',
  'COASTAL BANK',
  'ANCHOR HOUSE',
  'AUNTY BUKA',
  'LAGOON EXPRESS',
  'MAMA T KITCHEN',
  'KALA MARITIME',
  'PORT AGENTS',
  'MAY SHIPPING',
  'UNITY CLINIC',
  'LIGHTHOUSE HOTEL',
  'FISH TRADERS',
];
const homes = [
  'ADE COURT',
  'AMAKA STORES',
  'BAY VIEW',
  'GOOD SHEPHERD',
  'PORT BARBERS',
  'BETTER DAYS',
  'MAMA SEUN',
  'ISLAND PHARMACY',
  'SUNSET FLATS',
  'CHOP & GO',
  'TIDE HOUSE',
  'KINGS COURT',
];
const warehouses = [
  'KALA LOGISTICS',
  'BONDED STORE',
  'PORT COLD CHAIN',
  'YARD 06',
  'DOCK SERVICES',
  'LION CARGO',
  'LAGOON DEPOT',
  'KALOS STEEL',
];
const bins = new Map<number, { x: number; z: number; r: number }[]>();
function reserve(x: number, z: number, r: number) {
  const id = Math.floor(x / 64) * 1000 + Math.floor(z / 64);
  if (!bins.has(id)) bins.set(id, []);
  bins.get(id)!.push({ x, z, r });
}
export function clear(x: number, z: number, r: number) {
  const id = Math.floor(x / 64) * 1000 + Math.floor(z / 64);
  for (let u = -1; u <= 1; u++)
    for (let v = -1; v <= 1; v++)
      if (bins.get(id + 1000 * u + v)?.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (r + p.r) ** 2))
        return false;
  return true;
}
for (const { v, w } of [...networks, ...links, ...streets, { v: path, w: 9 }])
  for (const [x, z] of v) if (z > 4320) reserve(x, z, w / 2 + 1);
for (const l of lots) if (l.z > 4380) reserve(l.x, l.z, Math.hypot(l.l, l.w) * 0.48);
function add(x: number, z: number, yaw: number, k: number, sector: number, far: boolean) {
  const industrial = sector === 3,
    w = industrial ? 32 : 16 + (k % 4),
    d = industrial ? 26 : 13 + (k % 3);
  const r = Math.hypot(w, d) / 2;
  if (x < shore(z) + r + 8 || !clear(x, z, r) || (x < 2330 && z > 5770 && z < 6250)) return;
  const pool = [signs, trading, homes, warehouses][sector]!;
  const label = far ? '' : pool[k % pool.length]!;
  const floors = industrial ? 1 : sector === 0 ? 1 + (k % 3) : sector === 1 ? 2 + ((k * 7) % 5) : 2 + (k % 3);
  plots.push({
    x,
    z,
    yaw,
    w,
    d,
    floors,
    type: [k % 24, 25 + (k % 22), 100 + (k % 24), 225 + (k % 24)][sector]!,
    label,
    industrial,
  });
  reserve(x, z, r);
}
for (const side of [-1, 1]) {
  for (let k = 0, s = 8; s < total; k++, s += s > 3020 ? 46 : 27) {
    if ((s > 1400 && s < 2380 && side < 0) || s > 3910 || (s > 1710 && s < 2260) || (s > 3460 && s < 3780))
      continue;
    const sector = s < 735 ? 0 : s < 1710 ? 1 : s < 2360 ? 3 : s < 3020 ? 2 : 3;
    const p = offset(s, side * (width(s) + (sector === 3 ? 25 : 17)));
    add(p.x, p.z, p.yaw - (side * Math.PI) / 2, k + (side + 2) * 17, sector, false);
  }
}
for (const road of streets) {
  for (let j = 2; j < road.v.length - 2; j += 4) {
    const [x, z] = road.v[j]!,
      [x1, z1] = road.v[j + 1]!,
      yaw = Math.atan2(x1 - x, z1 - z);
    if (x < 2370 || z < 5100) continue;
    for (const side of [-1, 1])
      for (const d of [35, 79, 123]) {
        const a = x + side * d * Math.cos(yaw),
          b = z - side * d * Math.sin(yaw);
        if (a < 2380 || (a < 2870 && b < 5660) || (a < 2700 && b < 6300) || b > 6810) continue;
        add(
          a,
          b,
          yaw - (side * Math.PI) / 2,
          plots.length,
          b > 6340 && a < 2910 ? 2 : b < 5460 ? 1 : 3,
          true,
        );
      }
  }
}
export const quay: XY[] = [
  [2164, 5770],
  [2164, 6200],
  [2229, 6200],
  [2229, 5770],
];
