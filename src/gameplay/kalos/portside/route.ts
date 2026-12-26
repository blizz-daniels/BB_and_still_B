import { networks, links, spline, distance, type XY } from '../roads.ts';
import city from '../city.json' with { type: 'json' };

// Keep all street joins in the capital's metre grid. Reuse the sampled southern
// ring and eastern approach so both the map and the pavement meet precisely.
const named = (name: string) => networks.find((r) => r.name === name)!.v;
const south = links[2]!.v,
  east = links[3]!.v;
const at = (v: XY[], z: number) => v.reduce((a, p) => (Math.abs(p[1] - z) < Math.abs(a[1] - z) ? p : a));
const port = named('Port Road'),
  alley = named('Repair Alley');
export const easternGate = at(east, 6000),
  junction: XY = [3112, 7080];
export const start = at(alley, 4480);
const fish: XY[] = [
  port.at(-1)!,
  [2500, 5413],
  [2340, 5435],
  [2210, 5452],
  [2160, 5470],
  [2156, 5510],
  [2200, 5680],
  [2249, 5850],
  [2260, 5907],
  [2284, 5938],
  at(south, 5960),
];
const quarter: XY[] = [
  at(south, 6425),
  [2350, 6447],
  [2390, 6474],
  [2585, 6510],
  [2725, 6502],
  [2850, 6455],
  [2920, 6395],
  [2998, 6190],
  [3033, 6073],
];
const freight: XY[] = [
  easternGate,
  [3450, 5940],
  [3210, 5962],
  [3033, 6073],
  [2870, 6150],
  [2650, 6240],
  [2520, 6272],
  [2390, 6276],
];
const warehouse: XY[] = [
  [2340, 5435],
  [2400, 5560],
  [2540, 5650],
  [2710, 5660],
  [2840, 5610],
  [3030, 5600],
  [3210, 5962],
];
const lookout: XY[] = [[2390, 6276], at(south, 6290), [2140, 6300], [2055, 6290], [2012, 6272], [1980, 6248]];
const avenues: [string, number, XY[]][] = [
  ['Wharf Road', 13, fish],
  ['Dockworkers Crescent', 14, quarter],
  ['Freight Avenue', 17, freight],
  ['Netmakers Road', 12, warehouse],
  ['Foundry Lane', 13, [at(port, 5070), [3030, 5210], [3190, 5330], [3410, 5400], at(east, 5420)]],
  [
    'Exchange Street',
    11,
    [
      [3030, 5210],
      [3030, 5600],
      [3020, 5870],
      [3033, 6073],
    ],
  ],
  ['Depot Road', 13, [[3410, 5400], [3380, 5720], [3450, 5940], [3420, 6200], at(east, 6430)]],
  [
    'Harbour Way',
    12,
    [[2540, 5650], [2580, 5890], [2650, 6240], [2585, 6510], [2670, 6700], at(south, 6910)],
  ],
  ['Dry Dock Lane', 12, lookout],
  [
    'Palm Row',
    10,
    [
      [2390, 6474],
      [2440, 6385],
      [2520, 6272],
    ],
  ],
  ['Shuttle Row', 10, [[2850, 6455], [2940, 6605], [3160, 6530], at(east, 6650)]],
  [
    'Anchor Street',
    11,
    [
      [2710, 5660],
      [2740, 5920],
      [2870, 6150],
      [2920, 6395],
    ],
  ],
  ['Oil Mill Lane', 12, [[2840, 5610], [2860, 5390], at(port, 5250)]],
  [
    'Basin Road',
    12,
    [
      [3210, 5962],
      [3220, 6180],
      [3420, 6200],
    ],
  ],
  ['Southern Gate', 15, [[2670, 6700], [2940, 6605], [3020, 6770], junction]],
  [
    'Tin Roof Close',
    9,
    [
      [2585, 6510],
      [2640, 6360],
      [2725, 6320],
      [2850, 6455],
    ],
  ],
  [
    'Customs Row',
    10,
    [
      [2580, 5890],
      [2740, 5920],
      [3020, 5870],
    ],
  ],
  ['Slipway', 10, [[2200, 5680], at(south, 5780)]],
  ['Cold Store Lane', 11, [[3450, 5940], [3590, 5830], at(east, 5750)]],
];
export const streets = avenues.map(([name, w, nodes]) => ({ name, w, v: spline(nodes, 5).v }));
// Reinforced quay replaces the narrow point that crossed the old shore.
export const coast: XY[] = (city.coast as XY[]).flatMap<XY>((p) =>
  p[1] === 6120
    ? [
        [2164, 5770],
        [2164, 6200],
        [2042, 6200],
      ]
    : [p],
);
const part = (v: XY[], a: number, b: number) => v.filter((p) => p[1] >= a && p[1] <= b);
const raw: XY[] = [
  ...part(alley, start[1], 4694),
  [2939, 4715],
  ...part(port, 4738, 5320),
  [2608, 5356],
  [2585, 5378],
  ...streets[0]!.v.filter((p) => p[0] < 2550 && p[1] < 5925),
  [2283, 5937],
  [2296, 5948],
  [2302, 5956],
  [2305, 5965],
  ...part(south, 5978, 6400),
  [2299, 6410],
  [2310, 6423],
  [2325, 6433],
  [2341, 6441],
  ...streets[1]!.v.filter((p) => p[0] > 2360 && p[1] > 6109),
  [3024, 6097],
  [3025, 6089],
  [3020, 6082],
  [3011, 6081],
  [2996, 6090],
  ...streets[2]!.v.filter((p) => p[0] < 2980),
  ...streets[8]!.v.slice(1),
];
// Smooth curvature across the cut points at road joins.
const control: XY[] = [raw[0]!];
for (const p of raw.slice(1, -1)) if (distance(control.at(-1)!, p) > 8) control.push(p);
if (distance(control.at(-1)!, raw.at(-1)!) < 4) control.pop();
control.push(raw.at(-1)!);
export const path = spline(control, 2, false, 0.99).v;
const lengths = [0];
for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1]! + distance(path[i - 1]!, path[i]!));
export const total = lengths.at(-1)!;
function point(s: number) {
  let i = 0,
    j = lengths.length - 1;
  while (j - i > 1) {
    const k = (i + j) >> 1;
    if (lengths[k]! <= s) i = k;
    else j = k;
  }
  const u = (s - lengths[i]!) / (lengths[j]! - lengths[i]!),
    a = path[i]!,
    b = path[j]!;
  return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u };
}
export function sample(s: number) {
  const p = point(s),
    a = point(s - 4),
    b = point(s + 4);
  return { ...p, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
export function offset(s: number, x: number) {
  const p = sample(s);
  return { x: p.x + Math.cos(p.yaw) * x, z: p.z - Math.sin(p.yaw) * x, yaw: p.yaw };
}
export const pose = (s: number) => offset(s, -1.8);
const near = (x: number, z: number) =>
  lengths[path.indexOf(path.reduce((a, b) => (distance(a, [x, z]) < distance(b, [x, z]) ? a : b)))]!;
export const stops = [
  ['Repair Alley', 0],
  ['Port Road', near(2870, 4890)],
  ['Portside Gate', near(2720, 5180)],
  ['Fish Market', near(2280, 5440)],
  ['Fisherman’s Wharf', near(2160, 5515)],
  ['Container Quay', near(2250, 5860)],
  ['Dockworkers’ Quarter', near(2390, 6474)],
  ['Industrial Belt', near(2920, 6400)],
  ['Customs', near(2930, 6120)],
  ['Harbour Lookout', near(2275, 6288)],
].map(([name, s]) => ({ name: String(name), s: Number(s), at: 0 }));
export const marks = stops.map((p) => p.s);
export const hold = marks[8]! + 98;
export const stopFor = (s: number) => stops.reduce((a, p) => (p.s <= s ? p : a));
export const delta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
// Speed envelope from curvature and forward/backward acceleration limits.
// Precompute a clock for repeatable scrubbing including the customs barrier.
const speeds = lengths.map((s, i) => {
  const bend = Math.abs(delta(sample(s + 5).yaw, sample(s - 5).yaw)) / 10;
  const limit =
    s < marks[1]!
      ? 8
      : s < marks[3]!
        ? 12
        : s < marks[5]!
          ? 6.9
          : s < marks[6]!
            ? 10.5
            : s < marks[8]!
              ? 8.8
              : 7;
  return i === 0 || i === path.length - 1 ? 0 : Math.min(limit, Math.sqrt(1.95 / Math.max(bend, 0.0001)));
});
const checkpoint = lengths.findIndex((s) => s >= hold);
speeds[checkpoint] = 0;
for (let i = speeds.length - 2; i >= 0; i--)
  speeds[i] = Math.min(speeds[i]!, Math.sqrt(speeds[i + 1]! ** 2 + 4 * (lengths[i + 1]! - lengths[i]!)));
const times = [0];
export let pauseAt = 0;
for (let i = 1; i < path.length; i++) {
  const ds = lengths[i]! - lengths[i - 1]!;
  speeds[i] = Math.min(speeds[i]!, Math.sqrt(speeds[i - 1]! ** 2 + 3.2 * ds));
  times.push(times[i - 1]! + (2 * ds) / (speeds[i - 1]! + speeds[i]!) + (i === checkpoint + 1 ? 6 : 0));
  if (i === checkpoint) pauseAt = times[i]!;
}
export const duration = times.at(-1)!;
for (const stop of stops) stop.at = times[lengths.indexOf(stop.s)]!;
export function drive(t: number) {
  if (t >= duration) return { s: total, v: 0, a: 0 };
  let i = 0,
    j = times.length - 1;
  while (j - i > 1) {
    const k = (i + j) >> 1;
    if (times[k]! <= t) i = k;
    else j = k;
  }
  const startTime = times[i]! + (i === checkpoint ? 6 : 0),
    dt = Math.max(0, t - startTime);
  const a = (speeds[j]! - speeds[i]!) / (times[j]! - startTime),
    v = speeds[i]! + a * dt;
  return { s: lengths[i]! + (dt * (speeds[i]! + v)) / 2, v, a: dt === 0 ? 0 : a };
}
