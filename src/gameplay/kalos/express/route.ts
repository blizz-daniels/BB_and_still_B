import { distance, spline, type XY } from '../roads.ts';
import { streets as banking } from '../finance/route.ts';
import { streets as estates } from '../estates/route.ts';
import plan from '../route.json' with { type: 'json' };
import haven from '../../../world/kalagun.json' with { type: 'json' };
import block from '../../../world/haven-block.json' with { type: 'json' };

export const X = plan.kalagunOrigin[0]!,
  Z = plan.kalagunOrigin[2]!;
export const local = (x: number, z: number): XY => [x + X, z + Z];
const departure = banking.find((r) => r.name === 'Departure Road')!.v;
const park = banking.find((r) => r.name === 'Mega Park Approach')!.v;
const east = banking.find((r) => r.name === 'Eastern Ring')!.v;
const turn = departure.at(-1)!;
const avenue = haven.roads[0]!.points;
const main = avenue.map(([x, z]) => local(x!, z!));
const roll = plan.expressway as XY[];
// Preserve every surveyed anchor. Ease the bend out of the ring and the join into Kalagun.
export const highway = spline([east.at(-2)!, ...roll, main[1]!], 2, false, 1);
const trunk = highway.v.slice(highway.indices[1], highway.indices.at(-2)! + 1);
const start: XY = [7211, 1520];
const exit: XY = [7740, park.reduce((a, b) => (Math.abs(a[0] - 7740) < Math.abs(b[0] - 7740) ? a : b))[1]];
export const path: XY[] = [start];
function line(p: XY) {
  const a = path.at(-1)!,
    n = Math.ceil(distance(a, p) / 1.25);
  for (let i = 1; i <= n; i++)
    path.push(i === n ? p : [a[0] + ((p[0] - a[0]) * i) / n, a[1] + ((p[1] - a[1]) * i) / n]);
}
function bend(b: XY, c: XY, d: XY, n = 30) {
  const a = path.at(-1)!;
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      u = 1 - t;
    const at = (j: 0 | 1) => u ** 3 * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * c[j] + t ** 3 * d[j];
    path.push([at(0), at(1)]);
  }
}
function corner(a: XY, b: XY, c: XY, r: number) {
  const along = (v: XY, l: number): XY => [
    b[0] + ((v[0] - b[0]) * l) / distance(b, v),
    b[1] + ((v[1] - b[1]) * l) / distance(b, v),
  ];
  line(along(a, r));
  bend(along(a, r * 0.448), along(c, r * 0.448), along(c, r));
}
const knots: XY[] = [
  start,
  [7240, 1520],
  [7240, 1700],
  [7470, 1700],
  [7470, 3310],
  [7740, 3310],
  exit,
  [7920, 4000],
];
for (let i = 1; i <= 6; i++) corner(knots[i - 1]!, knots[i]!, knots[i + 1]!, [0, 13, 14, 14, 17, 17, 14][i]!);
for (const p of park) if (p[0] > 7755) line(p);
for (const p of departure) if (distance(p, turn) > 19) line(p);
bend([turn[0] - 1, turn[1] - 7], [turn[0] + 10, turn[1] - 1.25], [turn[0] + 21, turn[1] - 2.7]);
for (const p of east) if (p[0] > turn[0] + 22) line(p);
for (const p of trunk.slice(1)) line(p);
corner(main[0]!, main[1]!, main[2]!, 16);
corner(main[1]!, main[2]!, local(210, 399), 9);
corner(main[2]!, local(210, 399), local(292, 390), 7);
line(local(235, 396.256));
// Leave Road 8 on the same alignment as the gate. Stop one car length outside.
const house = haven.places.home;
export const gate = local(
  house.x + 1.58 * Math.cos(house.yaw) + 6.98 * Math.sin(house.yaw),
  house.z + 6.98 * Math.cos(house.yaw) - 1.58 * Math.sin(house.yaw),
);
export function forecourt(d: number): XY {
  return [gate[0] + d * Math.sin(house.yaw), gate[1] + d * Math.cos(house.yaw)];
}
bend(local(241.8, 395.51), forecourt(16), forecourt(10), 26);
line(forecourt(5));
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
    a = point(s - 1.55),
    b = point(s + 1.55);
  return { ...p, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
export function offset(s: number, d: number) {
  const p = sample(s);
  return { x: p.x + Math.cos(p.yaw) * d, z: p.z - Math.sin(p.yaw) * d, yaw: p.yaw };
}

function near(x: number, z: number) {
  return lengths[path.indexOf(path.reduce((a, b) => (distance(a, [x, z]) < distance(b, [x, z]) ? a : b)))]!;
}
export const entry = near(...roll[0]!),
  town = near(...main[0]!),
  exitTown = near(...main[2]!);
export const hold = near(8784, 4258);
export const pauseName = 'Toll barrier',
  destination = '12 Road 8';
export const river = near(9830, 4190);
export const zones = [entry, town, exitTown, near(7470, 2770), near(7920, 4000), near(...turn)];
export const delta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const ease = (s: number, a: number, b: number) => {
  const k = Math.max(0, Math.min(1, (s - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export function width(s: number) {
  if (s >= town) return s >= exitTown ? 2.5 : 6.5;
  if (s >= entry) return 7 + ease(s, entry, entry + 84) * 3.5 - ease(s, town - 127, town) * 4;
  return s < 436 ? 6 : s < 1500 ? 7 : s < 2320 ? 9 : 6;
}
export const lane = (s: number) =>
  2.08 +
  0.62 * ease(s, 420, 480) -
  0.62 * ease(s, 2180, 2250) +
  4.45 * ease(s, entry, entry + 100) +
  0.5 * (ease(s, hold - 91, hold - 26) - ease(s, hold + 31, hold + 90)) -
  3.85 * ease(s, town - 147, town - 14) -
  1.72 * ease(s, exitTown - 45, exitTown - 10) -
  0.96 * ease(s, total - 37, total - 21);
export const pose = (s: number) => offset(s, -lane(s));
export const trafficLane = (s: number, i: number, reverse: boolean) =>
  -1.8 +
  lane(s) +
  (reverse ? 1 : -1) *
    (lane(s) -
      (i % 3 === 0 ? 3.46 : 0) * ease(s, entry + 60, entry + 145) * (1 - ease(s, town - 225, town - 133)));
export const districtName = (s: number) =>
  s < zones[3]!
    ? 'The Estates'
    : s < entry
      ? 'Financial District'
      : s < town
        ? 'Kalos Expressway'
        : 'Kalagun';
export const label = (s: number) =>
  s < 420
    ? 'Lake Road'
    : s < zones[3]!
      ? 'East Link North'
      : s < 2100
        ? 'East Link'
        : s < zones[4]!
          ? 'Park Lane'
          : s < entry
            ? 'Eastern Ring'
            : s < hold + 65
              ? 'Kalos East'
              : s < river - 115
                ? 'Forest Reserve'
                : s < river + 115
                  ? 'River Crossing'
                  : s < river + 476
                    ? 'Forest Reserve'
                    : s < town
                      ? 'New Haven Approach'
                      : s < exitTown
                        ? 'New Haven'
                        : 'Road 8';
const names: [string, number][] = [
  ['Lake Club', 0],
  ['Lake Road', near(7240, 1632)],
  ['East Link', near(7470, 1920)],
  ['Bond Street', near(7470, 2720)],
  ['Skyline East', near(7470, 3270)],
  ['Park Lane', near(7740, 3740)],
  ['Mega Park', near(7860, 4009)],
  ['Departure Road', near(8190, 4038)],
  ['Eastern Ring', near(8420, 4274)],
  ['Kalos East Toll', hold - 74],
  ['Forest Reserve', entry + 438],
  ['Ranger Post', entry + 732],
  ['Palm Bend', entry + 968],
  ['River Bridge', river - 93],
  ['Forest Cutting', river + 252],
  ['Wayside Stop', river + 487],
  ['Kalagun Gateway', town - 81],
  ['New Haven', town + 44],
  ['Road 8', total - 54],
  ['12 Road 8', total - 14],
];
export const stops = names.map(([name, s]) => ({ name, s, at: 0 }));
export const stopFor = (s: number) => stops.reduce((a, b) => (s >= b.s - 1e-5 ? b : a));
const speeds = lengths.map((s, i) => {
  const k = Math.abs(delta(pose(s + 3).yaw, pose(s - 3).yaw)) / 6;
  const max =
    s > exitTown - 20
      ? s > total - 25
        ? 2.8
        : 5.6
      : s > town - 110
        ? 10
        : s > town - 240
          ? 16
          : s > hold + 50
            ? 26.4
            : s > hold - 66
              ? 6
              : s >= entry
                ? 15
                : s < 420
                  ? 8.6
                  : 14.6;
  return !i || s === hold || s === total ? 0 : Math.min(max, Math.sqrt(1.92 / Math.max(0.0001, k)));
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
for (const p of stops) {
  const i = lengths.findIndex((u) => u >= p.s);
  p.at = times[i]!;
}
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
export const urban = [...estates.filter((r) => !r.existing), ...banking].filter((r) =>
  r.v.some(([x, z]) => x > 6780 && z < 4700),
);
export const localRoads = [...haven.roads, ...block.roads].map((r) => ({
  name: r.id,
  w: r.width,
  v: r.points.map(([x, z]) => local(x!, z!)),
}));
export const roads = [...urban, ...localRoads, { name: 'Kalos Expressway', w: 21, v: trunk }];
export const nearJunction = (x: number, z: number, extra = 0) =>
  (x > 8540 && x < X) ||
  [...knots, turn, ...main, local(210, 399)].some(([a, b]) => Math.hypot(x - a, z - b) < 14 + extra);
