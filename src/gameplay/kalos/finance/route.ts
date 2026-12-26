import { distance, spline, links, type XY } from '../roads.ts';
import { knots, points } from '../trip.ts';
import { streets as civic, type Street } from '../civic/route.ts';
export const streets: Street[] = [];
function road(name: string, w: number, v: XY[], existing = false) {
  streets.push({ name, w, v, existing });
  return v;
}
function local(name: string, w: number, ...nodes: XY[]) {
  return road(name, w, spline(nodes, 3).v);
}
const route = (a: number, b: number) => points.slice(knots[a], knots[b]! + 1).map(({ x, z }): XY => [x, z]);
const approach = road('Civic Boulevard', 21, route(16, 20), true);
const main = road('Finance Avenue', 18, route(20, 24));
const park = road('Mega Park Approach', 12, route(24, 26));
function closest(v: XY[], x: number, z: number) {
  const target: XY = [x, z];
  return v.reduce((a, b) => (distance(a, target) < distance(b, target) ? a : b));
}
for (const r of civic) {
  if (
    [
      'Diplomatic Way',
      'Consulate Crescent',
      'Commission Drive',
      'East Parade',
      'Ministry Link',
      'Visitors Road',
    ].includes(r.name)
  ) {
    const v = r.v.filter(([x, z]) => x >= 5200 && z >= 2300);
    road(r.name, r.w, v, true);
  }
}
const ring = road(
  'Eastern Ring',
  14,
  links[4]!.v.filter((p) => p[0] > 5300),
  true,
);
const cross = road(
  'Market Connector',
  14,
  links[5]!.v.filter((p) => p[0] > 5350),
);
const mid = closest(main, 6380, 3650),
  west = closest(cross, 5950, 3745),
  rejoin = closest(main, 7030, 3990);
const arcade = local('Arcade Street', 15, [5630, 3650], [5950, 3650], [6180, 3650], mid);
const luxury = local('Silk Row', 14, [5950, 3160], [5950, 3310], [5950, 3490], [5950, 3650], west);
const climb = local('Skyline Drive', 18, [5630, 3310], [5780, 3310], [5950, 3310], [6090, 3310]);
const descent = local(
  'Skyline East',
  18,
  [6670, 3310],
  [6800, 3310],
  [7030, 3310],
  [7240, 3310],
  [7470, 3310],
  [7740, 3310],
  [8030, 3310],
);
const banking = local(
  'Bankers Way',
  19,
  [7030, 2770],
  [7030, 3030],
  [7030, 3310],
  [7030, 3520],
  [7030, 3770],
  rejoin,
  closest(ring, 7030, 4460),
);
local(
  'Exchange Road',
  14,
  closest(main, 6370, 3456),
  [6570, 3490],
  [6800, 3520],
  [7030, 3520],
  [7240, 3520],
  [7470, 3520],
  [7740, 3520],
  [8030, 3520],
);
local('Capital Close', 12, [6570, 3490], [6570, 3650], closest(main, 6570, 3905));
local('Mint Lane', 13, [6180, 3650], closest(cross, 6180, 3765), [6180, 4120], closest(ring, 6180, 4528));
local(
  'Trading Street',
  13,
  [6800, 2770],
  [6800, 3030],
  [6800, 3310],
  [6800, 3520],
  [6800, 3770],
  closest(main, 6800, 4000),
  closest(ring, 6800, 4480),
);
local('Foundry Square', 12, [6570, 3650], [6660, 3730], [6800, 3770], [7030, 3770], [7240, 3770]);
local(
  'Meridian Road',
  14,
  [7240, 2770],
  [7240, 3030],
  [7240, 3310],
  [7240, 3520],
  [7240, 3770],
  closest(main, 7240, 3920),
  closest(ring, 7240, 4430),
);
local(
  'Bond Street',
  14,
  closest(approach, 6190, 2980),
  [6190, 2770],
  [6430, 2770],
  [6610, 2770],
  [6800, 2770],
  [7030, 2770],
  [7240, 2770],
  [7470, 2770],
  [7740, 2770],
);
local(
  'Clearing House Lane',
  13,
  closest(main, 6423, 3030),
  [6610, 3030],
  [6800, 3030],
  [7030, 3030],
  [7240, 3030],
  [7470, 3030],
  [7740, 3030],
  [8030, 3030],
);
local('Mint North', 12, [6610, 2770], [6610, 3030], [6610, 3180], [6800, 3180]);
local('Galleria Lane', 12, [5780, 3310], [5780, 3490], [5950, 3490], [6180, 3490], [6180, 3650]);
local('Mint Gardens', 12, [5780, 3490], closest(cross, 5780, 3768), [5780, 4120], closest(ring, 5780, 4490));
local('South Bank Drive', 14, [5780, 4120], [6180, 4120], [6520, 4160], [6799, 4230]);
local('East Link', 18, [7470, 2770], [7470, 3030], [7470, 3310], [7470, 3520], [7470, 3690]);
const foot = closest(ring, 7470, 4402);
local('Ring Approach', 18, [7470, 4300], [7470, 4350], foot);
local(
  'Park Lane',
  14,
  [7740, 2770],
  [7740, 3030],
  [7740, 3310],
  [7740, 3520],
  [7740, 3770],
  [7740, 3870],
  closest(park, 7740, 4030),
  closest(ring, 7740, 4367),
);
local(
  'Terminal Road',
  14,
  [8030, 3030],
  [8030, 3310],
  [8030, 3520],
  [8030, 3770],
  [8030, 4000],
  [8030, 4210],
  closest(ring, 8030, 4325),
);
local('Garage Service', 11, [7740, 3870], [7890, 3840], [8030, 3770]);
local(
  'Departure Road',
  12,
  [7920, 4000],
  [7970, 3998],
  [8030, 4000],
  [8200, 4040],
  [8330, 4170],
  closest(ring, 8360, 4278),
);
// The four slip roads pair with a through deck. Their ends meet the actual sampled carriageways.
const left = closest(park, 7355, 3940),
  right = closest(park, 7610, 4045);
local('West Exit', 9, [7470, 3620], [7423, 3720], [7368, 3800], left);
local('East Exit', 9, [7470, 3620], [7520, 3710], [7595, 3830], right);
local('West Entry', 9, left, [7358, 4090], [7412, 4220], [7470, 4340]);
local('East Entry', 9, right, [7598, 4150], [7540, 4220], [7470, 4340]);
export const bridges = [
  { name: 'Skyline Flyover', x: 6090, z: 3310, length: 580, axis: 0, rise: 11.6 },
  { name: 'Eastern Flyover', x: 7470, z: 3690, length: 610, axis: 1, rise: 12.4 },
];
export type Bridge = (typeof bridges)[number];
export function level(b: Bridge, u: number) {
  const t = Math.max(0, Math.min(1, Math.min(u, b.length - u) / (b.length / 2 - 48)));
  return b.rise * t * t * (3 - 2 * t);
}
export function deckPosition(b: Bridge, u: number, d = 0): XY {
  return b.axis ? [b.x + d, b.z + u] : [b.x + u, b.z - d];
}
const sky = bridges[0]!;
const viaduct = Array.from({ length: 291 }, (_, i) => deckPosition(sky, i * 2));
const segment = (v: XY[], a: XY, b: XY) => v.slice(v.indexOf(a), v.indexOf(b) + 1);
const parts = [
  approach.slice(approach.indexOf(closest(approach, 5465, 2556))),
  main.slice(0, main.indexOf(mid) + 1),
  arcade.slice(arcade.indexOf(closest(arcade, 5950, 3650))).reverse(),
  segment(luxury, closest(luxury, 5950, 3310), closest(luxury, 5950, 3650)).reverse(),
  [
    ...climb.slice(climb.indexOf(closest(climb, 5950, 3310))),
    ...viaduct.slice(1),
    ...descent.slice(1, descent.indexOf(closest(descent, 7030, 3310)) + 1),
  ],
  segment(banking, closest(banking, 7030, 3310), closest(banking, ...rejoin)),
  [...main.slice(main.indexOf(rejoin)), ...park.slice(1)],
];
// Quadratic fillets keep the chauffeur on the paved junction rather than pivoting at a knot.
export const path: XY[] = [];
for (const [i, v] of parts.entries()) {
  const start = i < 2 ? 0 : 7,
    end = i === parts.length - 1 ? v.length : v.length - 7;
  if (i === 1) path.pop();
  if (i >= 2) {
    const a = path.at(-1)!,
      b = v[0]!,
      c = v[start]!;
    for (let j = 1; j < 18; j++) {
      const t = j / 18,
        q = 1 - t;
      path.push([
        q * q * a[0] + 2 * t * q * b[0] + t * t * c[0],
        q * q * a[1] + 2 * t * q * b[1] + t * t * c[1],
      ]);
    }
  }
  path.push(...v.slice(start, i === 0 ? v.length : end));
}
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

const join = near(6110, 2990),
  arc = near(...mid),
  silk = near(5950, 3650),
  ramp = near(5950, 3310),
  bank = near(7030, 3310),
  exit = near(...rejoin),
  gate = near(7280, 3920);
const skyStart = near(sky.x, sky.z);
export const height = (s: number) => level(sky, s - skyStart);
export const offsetHeight = (s: number) => Math.atan2(height(s + 1) - height(s - 1), 2);
export const districtName = (s: number) => (s < join ? 'Civic Heights' : 'Financial District');
export const label = (s: number) =>
  s < join
    ? 'Civic Boulevard'
    : s < arc
      ? 'Finance Avenue'
      : s < silk
        ? 'Arcade Street'
        : s < ramp
          ? 'Silk Row'
          : s < bank
            ? 'Skyline Drive'
            : s < exit
              ? 'Bankers Way'
              : s < gate
                ? 'Finance Avenue'
                : 'Mega Park Approach';
export const width = (s: number) =>
  s < join
    ? 10.5
    : s < arc
      ? 9
      : s < silk
        ? 7.5
        : s < ramp
          ? 7
          : s < bank
            ? 9
            : s < exit
              ? 9.5
              : s < gate
                ? 9
                : 6;
export const pose = (s: number) => offset(s, -2.52);
export function trafficLane(s: number, i: number, reverse: boolean) {
  const outer = i % 2 === 0 ? 3.95 * Math.max(0, Math.min(1, (s - ramp - 58) / 48, (bank - s - 70) / 48)) : 0;
  return reverse ? 3.24 + outer : -1.8 - outer;
}
export const stops = (
  [
    ['Civic Boulevard', 0],
    ['Financial District', join],
    ['Finance Avenue', near(6408, 3000)],
    ['Skyline Underpass', near(6402, 3226)],
    ['Kalos Stock Exchange', near(6368, 3475)],
    ['Arcade Street', arc - 49],
    ['The Galleria', near(6100, 3650)],
    ['Silk Row', silk + 41],
    ['Skyline Flyover', skyStart],
    ['Skyline Crest', skyStart + 290],
    ['Bankers Way', bank - 46],
    ['Crown Plaza', near(7030, 3540)],
    ['Exchange Junction', exit - 61],
    ['Eastern Interchange', near(7325, 3930)],
    ['Park Lane', near(7650, 4043)],
    ['Mega Park', near(7810, 4018)],
  ] as [string, number][]
).map(([name, s]) => ({
  name,
  s: lengths.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a)),
  at: 0,
}));
export const stopFor = (s: number) => stops.reduce((a, b) => (b.s <= s ? b : a));
export const hold = near(6369, 3521),
  pauseName = 'Trading floor entrance',
  destination = 'Mega Park';
export const delta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const speeds = lengths.map((s, i) => {
  const k = Math.abs(delta(pose(s + 6).yaw, pose(s - 6).yaw)) / 12;
  const max =
    s < join ? 11 : s < arc ? 10.5 : s < ramp ? 8 : s < bank ? 15 : s < exit ? 9.3 : s < gate ? 11 : 7;
  return i === 0 || s === hold || s === total
    ? 0
    : Math.min(
        max,
        Math.sqrt(1.55 / Math.max(0.001, k)),
        Math.abs(s - hold) < 86 || total - s < 85 ? 4.3 : 15,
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
