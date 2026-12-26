import { distance, spline, links, networks, type XY } from '../roads.ts';
import { points, knots } from '../trip.ts';

export type Street = { name: string; w: number; v: XY[]; existing: boolean };
export const streets: Street[] = [];
function road(name: string, w: number, v: XY[], existing = false) {
  streets.push({ name, w, v, existing });
  return v;
}
const trunk = points.slice(knots[9], knots[20]! + 1).map(({ x, z }): XY => [x, z]);
const split = knots[10]! - knots[9]!;
road('Old Town Rise', 10.8, trunk.slice(0, split + 1), true);
road('Civic Boulevard', 21, trunk.slice(split));
function onMain(x: number, from = 0) {
  return trunk.slice(from).reduce((a, b) => (Math.abs(a[0] - x) < Math.abs(b[0] - x) ? a : b));
}
const east = onMain(5450);
const local = (n: string, w: number, ...v: XY[]) => road(n, w, spline(v, 3).v);
const embassy = local(
  'Diplomatic Way',
  16,
  east,
  [5450, 2390],
  [5450, 2190],
  [5450, 1980],
  [5450, 1700],
  [5450, 1440],
);
const estates = local(
  'Palm Terrace',
  13,
  [4200, 1700],
  [4410, 1700],
  [4650, 1700],
  [4992, 1700],
  [5220, 1700],
  [5450, 1700],
  [5750, 1700],
  [5970, 1700],
);
const assembly = local(
  'Assembly Avenue',
  18,
  [4992, 1440],
  [4992, 1700],
  [4992, 1980],
  [4992, 2190],
  [4992, 2352],
  [4992, 2405],
);
local(
  'Chancery Row',
  13,
  [4200, 1980],
  [4410, 1980],
  [4650, 1980],
  [4992, 1980],
  [5220, 1980],
  [5450, 1980],
  [5750, 1980],
  [5970, 1980],
);
local(
  'Museum Drive',
  14,
  [4200, 2190],
  [4410, 2190],
  [4650, 2190],
  [4992, 2190],
  [5220, 2190],
  [5450, 2190],
  [5750, 2190],
  [5970, 2190],
);
local('Upper Gardens', 13, [4200, 1700], [4200, 1980], [4200, 2190], onMain(4200));
local(
  'Registry Street',
  12,
  [4410, 1440],
  [4410, 1700],
  [4410, 1980],
  [4410, 2190],
  onMain(4410),
  [4410, 2820],
  [4410, 3160],
  [4410, 3420],
);
local(
  'Justice Way',
  14,
  [4650, 1440],
  [4650, 1700],
  [4650, 1980],
  [4650, 2190],
  onMain(4650),
  [4650, 2820],
  [4650, 3160],
  [4650, 3420],
);
local('Independence Walk', 11, [5220, 1440], [5220, 1700], [5220, 1980], [5220, 2190]);
local(
  'Consulate Crescent',
  12,
  [5750, 1440],
  [5750, 1700],
  [5750, 1980],
  [5750, 2190],
  [5750, 2460],
  [5770, 2660],
  onMain(5790),
);
local(
  'Commission Drive',
  12,
  [5970, 1700],
  [5970, 1980],
  [5970, 2190],
  [6000, 2500],
  [6012, 2740],
  onMain(6012),
  [6012, 3160],
);
local('Palisades', 13, [4410, 1440], [4650, 1440], [4992, 1440], [5220, 1440], [5450, 1440], [5750, 1440]);
local(
  'Banyan Lane',
  10,
  [4410, 1565],
  [4560, 1530],
  [4650, 1565],
  [4830, 1610],
  [4992, 1565],
  [5220, 1565],
  [5450, 1565],
  [5570, 1540],
  [5750, 1565],
);
local('Visitors Road', 12, [5450, 2390], [5600, 2390], [5750, 2460], [6000, 2500]);
local(
  'Ministry Link',
  14,
  [4172, 3160],
  [4410, 3160],
  [4650, 3160],
  [4992, 3160],
  [5340, 3160],
  [5630, 3160],
  [6012, 3160],
);
local('Records Lane', 12, [4410, 2820], [4650, 2820], [4992, 2820], [5340, 2820], [5630, 2820]);
local('Treasury Lane', 12, onMain(5340), [5340, 2820], [5340, 3160], [5340, 3420]);
local('Botanic Drive', 12, [4992, 2650], [4992, 2820], [4992, 3160], [4992, 3420]);
local('East Parade', 12, [5630, 2820], [5630, 3160], [5630, 3420]);
local('South Gardens', 12, [4410, 3420], [4650, 3420], [4992, 3420], [5340, 3420], [5630, 3420]);
for (const name of ['East Gate Road', 'Masons Lane', 'East Wall', 'Upper Bank']) {
  const r = networks.find((r) => r.name === name)!;
  road(name, r.w, r.v.slice(0, 68), true);
}
road('Eastern Approach', 14, links[3]!.v.slice(0, 102), true);
road(
  'Bank Road',
  10.8,
  points.slice(knots[9]! - 90, knots[9]! + 1).map(({ x, z }) => [x, z]),
  true,
);

// Tangent turns use the same approaches as the kerb survey. No straight diagonal cuts.
const pathHead = trunk.slice(0, trunk.indexOf(east) - 8);
const first = pathHead.at(-1)!;
const turn = spline([first, [east[0] - 12, east[1] + 1], [5446, 2548], [5450, 2532], [5450, 2515]], 2).v;
const north = embassy.filter((p) => p[1] < 2515 && p[1] >= 1720);
const west = estates.filter((p) => p[0] <= 5430 && p[0] >= 5012).reverse();
const south = assembly.filter((p) => p[1] >= 1720 && p[1] <= 2392);
const arc = (x: number, sign: number): XY[] =>
  Array.from({ length: 20 }, (_, i) => {
    const a = ((i + 1) * Math.PI) / 42;
    return [x + sign * 20 * Math.cos(a), 1720 - 20 * Math.sin(a)];
  });
export const path = [
  ...pathHead,
  ...turn.slice(1),
  ...north,
  ...arc(5430, 1),
  ...west,
  ...arc(5012, -1).reverse(),
  ...south,
];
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

// Move laterally over the approach instead of snapping lanes as the width changes.
function blend(s: number, at: number, d = 40) {
  const u = Math.max(0, Math.min(1, (s - at + d) / (d * 2)));
  return u * u * (3 - 2 * u);
}
function lane(s: number) {
  return (
    2.19 +
    0.65 * blend(s, join) -
    0.6 * blend(s, northAt) +
    0.62 * blend(s, westAt) -
    0.38 * blend(s, southAt)
  );
}
export const pose = (s: number) => offset(s, -lane(s));
// Vehicle.place applies an offset relative to the base preview's 1.8 m driving line.
export function trafficLane(s: number, i: number, reverse: boolean) {
  const outer = i % 2 === 0 ? 4.34 * (blend(s, join + 80, 56) - blend(s, northAt - 96, 68)) : 0;
  return reverse ? 2 * lane(s) - 1.8 + outer : -1.8 - outer;
}
function near(x: number, z: number) {
  return lengths[path.indexOf(path.reduce((a, b) => (distance(a, [x, z]) < distance(b, [x, z]) ? a : b)))]!;
}

const places: [string, number][] = [
  ['Upper Bank', 0],
  ['East Wall', near(3805, 3028)],
  ['Civic Heights', near(3963, 2852)],
  ['University Junction', near(4073, 2615)],
  ['Ministry Row', near(4242, 2543)],
  ['High Court', near(4470, 2559)],
  ['Unity Gardens', near(4783, 2550)],
  ['Assembly Square', near(4930, 2362)],
  ['Civic Fountain', near(5180, 2440)],
  ['Diplomatic Way', near(5390, 2565)],
  ['Embassy Quarter', near(5450, 2100)],
  ['Palm Terrace', near(5450, 1760)],
  ['Assembly Avenue', near(5040, 1700)],
  ['Heritage Museum', near(4992, 1860)],
  ['Guard Post', near(4992, 2075)],
  ['Grand Assembly', near(4992, 2210)],
];
export const stops = places.map(([name, s]) => ({ name, s, at: 0 }));
export const stopFor = (s: number) => stops.reduce((a, b) => (b.s <= s ? b : a));
export const hold = near(4992, 2126),
  pauseName = 'Security check',
  destination = 'Grand Assembly';
const join = near(3880, 3000),
  northAt = near(5440, 2558),
  westAt = near(5448, 1715),
  southAt = near(4999, 1708);
export const districtName = (s: number) => (s < join ? 'Old Town' : 'Civic Heights');
export const label = (s: number) =>
  s < join
    ? 'Old Town Rise'
    : s < northAt
      ? 'Civic Boulevard'
      : s < westAt
        ? 'Diplomatic Way'
        : s < southAt
          ? 'The Estates'
          : 'Assembly Avenue';
export const width = (s: number) =>
  s < join ? 5.4 : s < northAt ? 10.5 : s < westAt ? 8 : s < southAt ? 6.5 : 9;
export const delta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const speeds = lengths.map((s, i) => {
  const k = Math.abs(delta(pose(s + 6).yaw, pose(s - 6).yaw)) / 12;
  const max = s < join ? 8.7 : s < northAt ? 12.6 : s < westAt ? 10 : s < southAt ? 8.2 : 9;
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
