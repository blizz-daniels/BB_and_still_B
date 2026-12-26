import { distance, type XY } from '../roads.ts';
import type { Street } from '../civic/route.ts';
import { streets as banks } from '../finance/route.ts';
import { streets as civic } from '../civic/route.ts';
export const streets: Street[] = [];
function road(name: string, w: number, nodes: XY[], existing = false) {
  const v: XY[] = [nodes[0]!];
  for (let j = 1; j < nodes.length; j++) {
    const [x, z] = nodes[j - 1]!,
      p = nodes[j]!,
      n = Math.ceil(distance([x, z], p) / 3);
    for (let i = 1; i <= n; i++) v.push(i === n ? p : [x + ((p[0] - x) * i) / n, z + ((p[1] - z) * i) / n]);
  }
  streets.push({ name, w, v, existing });
}
// Reuse the exact neighbouring intersections, including the southern half of Bankers Way.
for (const r of banks)
  if (
    [
      'Bond Street',
      'Clearing House Lane',
      'Bankers Way',
      'Meridian Road',
      'Trading Street',
      'East Link',
      'Park Lane',
    ].includes(r.name)
  ) {
    const slice = r.v.filter(([x, z]) => x >= 6190 && x <= 7740 && z <= 3240);
    if (slice.length > 1) road(r.name, r.w, slice, true);
  }
for (const r of civic)
  if (
    ['Commission Drive', 'Palm Terrace', 'Chancery Row', 'Museum Drive', 'Consulate Crescent'].includes(
      r.name,
    )
  ) {
    const slice = r.v.filter(([x, z]) => x >= 5600 && z <= 2510);
    if (slice.length > 1) road(r.name, r.w, slice, true);
  }
export const circle: XY = [7030, 1980];
const ring = (t: number): XY => [7030 + 36 * Math.cos(t), 1980 + 36 * Math.sin(t)];
const points = Array.from({ length: 96 }, (_, i) => ring((i * Math.PI) / 48));
road('Crown Circle', 13, [...points, points[0]!]);
road('Bankers Way North', 18, [[7030, 2770], points[24]!]);
road('Crown Road', 13, [points[72]!, [7030, 1700]]);
road('Chancery Gardens', 15, [[5970, 1980], points[48]!]);
road('Sunrise Drive', 13, [points[0]!, [7470, 1980]]);
road('Palm Terrace East', 13, [
  [5970, 1700],
  [7470, 1700],
]);
road('Meridian Link', 14, [
  [7240, 2770],
  [7240, 1700],
]);
road('East Link North', 14, [
  [7470, 2770],
  [7470, 1700],
]);
road('Museum Gardens', 13, [
  [5970, 2190],
  [7470, 2190],
]);
road('Flats Road', 12, [
  [6150, 2440],
  [7470, 2440],
]);
road('Courtyard Street', 10, [
  [6150, 2310],
  [6850, 2310],
]);
road('Garden Way', 14, [
  [6320, 2440],
  [6320, 960],
]);
road('School Lane', 11, [
  [6150, 2440],
  [6150, 1700],
]);
road('Community Avenue', 12, [
  [6580, 2440],
  [6580, 1700],
]);
road('Market Street', 11, [
  [6850, 2440],
  [6850, 1700],
]);
road('Cassia Lane', 11, [
  [6435, 2190],
  [6435, 1700],
]);
road('Jacaranda Row', 10, [
  [6150, 1840],
  [6850, 1840],
]);
road('Court Lane', 10, [
  [6660, 2085],
  [6850, 2085],
]);
road('Bakers Row', 10, [
  [6660, 2085],
  [6660, 2190],
]);
road('Amara Crescent', 12, [
  [6070, 1180],
  [6910, 1180],
  [6910, 1520],
  [7240, 1520],
]);
road('The Promenade', 11, [
  [6070, 1520],
  [6910, 1520],
]);
road('Acacia Street', 11, [
  [6070, 1520],
  [6070, 960],
  [6910, 960],
  [6910, 1180],
]);
road('North Close', 10, [
  [6190, 1180],
  [6190, 960],
]);
road('Bower Drive', 11, [
  [6500, 960],
  [6500, 1520],
]);
road('Laurel Close', 10, [
  [6690, 960],
  [6690, 1180],
]);
road('Olive Walk', 10, [
  [6070, 1350],
  [6500, 1350],
]);
road('Oriel Close', 10, [
  [6760, 1180],
  [6760, 1520],
]);
road('The Canopy', 10, [
  [6500, 1360],
  [6760, 1360],
]);
road('Lake Road', 11, [
  [7240, 1520],
  [7240, 1700],
]);
road('Sunrise Close', 10, [
  [7240, 1850],
  [7470, 1850],
]);
road('Ash Court', 11, [
  [6800, 2770],
  [6800, 2440],
]);
road('Terminal Row', 11, [
  [6800, 2590],
  [7470, 2590],
]);

// The car follows the counterclockwise ring. Smooth approach and exit curves
// join each straight and the surveyed carriageway with matching tangents.
export const path: XY[] = [[7030, 3030]];
function line(x: number, z: number) {
  const [a, b] = path.at(-1)!,
    n = Math.ceil(Math.hypot(x - a, z - b) / 1.8);
  for (let i = 1; i <= n; i++) path.push([a + ((x - a) * i) / n, b + ((z - b) * i) / n]);
}
function curve(x: number, z: number, a: number, b: number, u: number, v: number, n = 22) {
  const [s, t] = path.at(-1)!;
  for (let i = 1; i <= n; i++) {
    const m = i / n,
      r = 1 - m;
    path.push([
      r ** 3 * s + 3 * r * r * m * x + 3 * r * m * m * a + m ** 3 * u,
      r ** 3 * t + 3 * r * r * m * z + 3 * r * m * m * b + m ** 3 * v,
    ]);
  }
}
line(7030, 2046);
const [rx, rz] = ring(Math.PI / 4);
curve(7030, 2017, rx - 13, rz + 13, rx, rz, 36);
for (let i = 1; i <= 72; i++) path.push(ring(Math.PI / 4 - (i * Math.PI) / 72));
const [ex, ez] = path.at(-1)!;
curve(ex - 13, ez + 13, 6993, 1980, 6964, 1980, 36);
line(6336, 1980);
curve(6327.16, 1980, 6320, 1972.84, 6320, 1964);
line(6320, 1195);
curve(6320, 1186.72, 6326.72, 1180, 6335, 1180);
line(6895, 1180);
curve(6903.28, 1180, 6910, 1186.72, 6910, 1195);
line(6910, 1505);
curve(6910, 1513.28, 6916.72, 1520, 6925, 1520);
line(7211, 1520);
const lengths = [0];
for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1]! + distance(path[i - 1]!, path[i]!));
export const total = lengths.at(-1)!;
function point(s: number) {
  let a = 0,
    b = path.length - 1;
  while (b - a > 1) {
    let i = (a + b) >> 1;
    if (lengths[i]! <= s) a = i;
    else b = i;
  }
  const t = (s - lengths[a]!) / (lengths[b]! - lengths[a]!),
    u = path[a]!,
    v = path[b]!;
  return { x: u[0] + (v[0] - u[0]) * t, z: u[1] + (v[1] - u[1]) * t };
}
export function sample(s: number) {
  const p = point(s),
    a = point(s - 6),
    b = point(s + 6);
  return { ...p, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
export function offset(s: number, d: number) {
  const p = sample(s);
  return { x: p.x + Math.cos(p.yaw) * d, z: p.z - Math.sin(p.yaw) * d, yaw: p.yaw };
}

function near(x: number, z: number) {
  return lengths[path.indexOf(path.reduce((a, b) => (distance(a, [x, z]) < distance(b, [x, z]) ? a : b)))]!;
}
const gate = near(7030, 2713),
  ringStart = near(7030, 2046),
  ringEnd = near(6964, 1980),
  garden = near(6320, 1980),
  amara = near(6320, 1180),
  lake = near(6910, 1520);
export const width = (s: number) =>
  s < gate - 57 ? 9.5 : s < ringStart ? 9 : s < ringEnd ? 6.5 : s < garden ? 7.5 : s < amara ? 7 : 6;
const lane = (s: number) => 2.08 + 0.62 * Math.max(0, Math.min(1, (ringStart - 20 - s) / 45));
export const pose = (s: number) => offset(s, -lane(s));
export function trafficLane(s: number, _i: number, reverse: boolean) {
  return reverse ? 2 * lane(s) - 1.8 : -1.8;
}
export const onCircle = (s: number) => s > ringStart - 15 && s < ringEnd + 15;
export const districtName = (s: number) => (s < gate ? 'Financial District' : 'The Estates');
export const label = (s: number) =>
  s < gate
    ? 'Bankers Way'
    : s < ringStart
      ? 'Bankers Way North'
      : s < ringEnd
        ? 'Crown Circle'
        : s < garden
          ? 'Chancery Gardens'
          : s < amara
            ? 'Garden Way'
            : s < lake
              ? 'Amara Crescent'
              : 'Lake Road';
const places: [string, number, number][] = [
  ['Bankers Way', 7030, 3030],
  ['The Estates', 7030, 2713],
  ['Palm Court Flats', 7030, 2530],
  ['Hospital', 7030, 2360],
  ['Fire Station', 7030, 2287],
  ['Crown Circle', 7030, 2044],
  ['Market Arcade', 6830, 1980],
  ['Community Park', 6620, 1980],
  ['Primary School', 6427, 1980],
  ['Garden Way', 6355, 1980],
  ['Palm Terrace', 6320, 1742],
  ['Amara Gate', 6320, 1630],
  ['The Duplexes', 6320, 1430],
  ['Amara Crescent', 6320, 1225],
  ['Oriel Close', 6680, 1180],
  ['Lake Villas', 6910, 1248],
  ['The Promenade', 6910, 1460],
  ['Lake Club', 7148, 1520],
];
export const stops = places.map(([name, x, z]) => ({ name, s: near(x, z), at: 0 }));
export const stopFor = (s: number) => stops.reduce((a, b) => (s >= b.s ? b : a));
export const hold = near(6320, 1607),
  pauseName = 'Residents’ gate',
  destination = 'Lake Club';
export const delta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const speeds = lengths.map((s, i) => {
  const k = Math.abs(delta(pose(s + 6).yaw, pose(s - 6).yaw)) / 12;
  const max = s < ringStart ? 11.8 : s < garden ? 9.4 : s < hold ? 8.7 : 7.5;
  return i === 0 || s === hold || s === total
    ? 0
    : Math.min(
        max,
        Math.sqrt(1.55 / Math.max(0.001, k)),
        Math.abs(s - hold) < 86 || total - s < 85 ? 4.1 : 12,
      );
});
for (let i = path.length - 2; i >= 0; i--)
  speeds[i] = Math.min(speeds[i]!, Math.sqrt(speeds[i + 1]! ** 2 + 3.5 * (lengths[i + 1]! - lengths[i]!)));
const times = [0];
for (let i = 1; i < path.length; i++) {
  const ds = lengths[i]! - lengths[i - 1]!;
  speeds[i] = Math.min(speeds[i]!, Math.sqrt(speeds[i - 1]! ** 2 + 2.5 * ds));
  times.push(times[i - 1]! + (2 * ds) / (speeds[i]! + speeds[i - 1]!) + (lengths[i - 1] === hold ? 6 : 0));
}
export const pauseAt = times[lengths.indexOf(hold)]!,
  duration = times.at(-1)!;
for (const p of stops) p.at = times[lengths.indexOf(p.s)]!;
export function drive(t: number) {
  if (t >= duration) return { s: total, v: 0, a: 0 };
  let i = 0,
    j = path.length - 1;
  while (j - i > 1) {
    const k = (i + j) >> 1;
    if (times[k]! <= t) i = k;
    else j = k;
  }
  const start = times[i]! + (lengths[i] === hold ? 6 : 0),
    dt = Math.max(0, t - start),
    a = (speeds[j]! - speeds[i]!) / (times[j]! - start),
    v = speeds[i]! + a * dt;
  return { s: lengths[i]! + (dt * (v + speeds[i]!)) / 2, v, a: dt ? a : 0 };
}
