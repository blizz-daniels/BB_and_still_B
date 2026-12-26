import { villageName } from './identity.ts';
import { spline, distance, links, type XY } from '../roads.ts';
import { streets as port, easternGate } from '../portside/route.ts';
import city from '../route.json' with { type: 'json' };

// Canonical metres. Freight Avenue and the eastern approach meet at the same point.
export type Surface = 'tar' | 'worn' | 'laterite' | 'sand' | 'footpath';
export type Street = { name: string; v: XY[]; w: number; surface: Surface };
export const streets: Street[] = [];
function street(name: string, w: number, surface: Surface, nodes: XY[], sampled = false) {
  const v = sampled ? nodes : spline(nodes, 2, false, 0.89).v;
  streets.push({ name, w, surface, v });
  return v;
}
const gate = easternGate,
  junction: XY = [4060, 5970],
  cross: XY = [4294, 5980],
  fork: XY = [4580, 5990],
  green: XY = [4740, 5992];
const east: XY = [4800, 6200],
  farm: XY = [4500, 6520],
  newTown: XY = [4170, 6360],
  turn: XY = [4210, 6170],
  school: XY = [4420, 6110],
  home: XY = [4660, 6023];
const arterial = street('Freight Avenue', 16, 'tar', port[2]!.v.slice(0, 46).reverse(), true);
street('Eastern Approach', 14, 'tar', links[3]!.v, true);
const entrance = street(villageName + ' Road', 12, 'tar', [
  gate,
  [3820, 6003],
  [3910, 5988],
  [4000, 5966],
  junction,
]);
const market = street('Market Road', 10, 'worn', [
  junction,
  [4140, 5984],
  [4190, 5998],
  [4240, 5996],
  cross,
  [4346, 5971],
  [4410, 5978],
]);
const red = street('Founders Road', 9, 'laterite', [market.at(-1)!, [4480, 5990], [4535, 5990], fork]);
const upper = street('Hall Crescent', 8, 'laterite', [
  fork,
  [4606, 5979],
  [4628, 5962],
  [4660, 5955],
  [4694, 5959],
  [4720, 5976],
  green,
]);
const old = street('Courtyard Lane', 7.6, 'sand', [
  green,
  [4762, 6019],
  [4770, 6060],
  [4750, 6114],
  [4760, 6150],
  east,
  [4808, 6247],
  [4789, 6290],
  [4760, 6328],
  [4720, 6370],
]);
const fields = street('Farm Track', 6.8, 'laterite', [
  old.at(-1)!,
  [4660, 6420],
  [4600, 6452],
  [4574, 6488],
  farm,
  [4410, 6522],
  [4300, 6480],
  [4210, 6425],
  newTown,
]);
const build = street('New Owu Road', 9, 'worn', [newTown, [4152, 6300], [4170, 6240], turn, [4248, 6148]]);
const back = street('School Lane', 7.2, 'sand', [
  build.at(-1)!,
  [4300, 6135],
  [4360, 6110],
  school,
  [4490, 6119],
  [4545, 6100],
  [4590, 6050],
  [4620, 6031],
  home,
]);
street('Market Square', 8, 'laterite', [fork, [4590, 6006], [4620, 6031]]);
street('South Arcade', 8, 'laterite', [home, [4698, 6018], [4720, 6006], green]);
street('Old Market Road', 10, 'laterite', [green, [4820, 5932], ...(city.oldMarket.slice(0, 3) as XY[])]);
street('Palm Lane', 6, 'sand', [
  junction,
  [4064, 6040],
  [4030, 6130],
  [4038, 6214],
  [4090, 6260],
  [4152, 6300],
]);
street('Well Street', 6.6, 'sand', [cross, [4286, 5924], [4230, 5868], [4136, 5830], [4070, 5890], junction]);
street('North Road', 8, 'worn', [
  [4294, 5980],
  [4332, 6030],
  [4360, 6110],
]);
street('Tappers Road', 6.4, 'sand', [
  [4230, 5868],
  [4340, 5780],
  [4430, 5792],
  [4540, 5828],
  [4628, 5962],
]);
street('Mill Lane', 6, 'sand', [
  [4430, 5792],
  [4510, 5690],
  [4620, 5710],
  [4730, 5790],
  [4820, 5932],
]);
street('Potters Close', 5.8, 'sand', [
  [4480, 5990],
  [4456, 5914],
  [4430, 5792],
]);
street('Orchard Lane', 6.5, 'laterite', [school, [4448, 6220], [4525, 6330], [4600, 6452]]);
street('Queens Walk', 4.8, 'sand', [
  [4545, 6100],
  [4630, 6144],
  [4702, 6110],
  [4750, 6114],
]);
street('Garden Lane', 6, 'sand', [
  [4170, 6240],
  [4280, 6260],
  [4350, 6240],
  [4448, 6220],
]);
street('Brickfield Road', 8, 'laterite', [[3900, 5989], [3890, 6160], [3940, 6315], [4080, 6380], newTown]);
street('Cocoa Lane', 6, 'sand', [
  [4789, 6290],
  [4845, 6320],
  [4940, 6340],
  [4960, 6456],
]);
street('River Path', 2, 'footpath', [farm, [4512, 6620], [4420, 6700], [4272, 6660], [4300, 6480]]);
street('Farm Path', 1.6, 'footpath', [
  [4210, 6425],
  [4320, 6375],
  [4430, 6400],
  [4525, 6330],
]);
street('School Path', 2.2, 'footpath', [
  [4350, 6240],
  [4324, 6188],
  [4300, 6135],
]);
street('Water Path', 1.9, 'footpath', [
  [4620, 5710],
  [4632, 5822],
  [4694, 5959],
]);

const segments = [arterial, entrance, market, red, upper, old, fields, build, back];
export const path = segments.flatMap((v, i) => (i ? v.slice(1) : v));
const lengths = [0];
for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1]! + distance(path[i - 1]!, path[i]!));
export const total = lengths.at(-1)!;
const breaks = segments.map((v) => lengths[path.indexOf(v.at(-1)!)]!);
export function roadAt(s: number) {
  const i = breaks.findIndex((k) => s <= k);
  return streets[i < 0 ? 9 : i + (i > 0 ? 1 : 0)]!;
}
export const width = (s: number) => roadAt(s).w / 2;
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
export const lane = (s: number) => 1.48 - 0.91 * Math.min(1, Math.max(0, (s - breaks[4]! + 32) / 52));
export function pose(s: number) {
  const q = (u: number) => offset(u, -lane(u)),
    p = q(s),
    a = q(s - 4),
    b = q(s + 4);
  return { ...p, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}
function near(x: number, z: number) {
  return lengths[path.indexOf(path.reduce((a, b) => (distance(a, [x, z]) < distance(b, [x, z]) ? a : b)))]!;
}
const places: [string, number][] = [
  ['Freight Avenue', 0],
  [villageName + ' Gateway', near(3815, 6003)],
  ['Owu Junction', near(4030, 5966)],
  ['Market Row', near(4240, 5996)],
  ['Red Earth Road', near(4450, 5985)],
  ['Founders’ Square', near(4631, 5960)],
  ['Old Owu', near(4768, 6044)],
  ['The Potters’ Yard', near(4800, 6200)],
  ['Owu Farmlands', near(4710, 6380)],
  ['Palm Grove', near(4410, 6522)],
  ['New Owu', near(4170, 6360)],
  ['School Lane', near(4290, 6140)],
  ['The Old Assembly', near(4610, 6035)],
];
export const stops = places.map(([name, s]) => ({ name, s, at: 0 }));
export const marks = stops.map((p) => p.s);
export const stopFor = (s: number) => stops.reduce((a, b) => (b.s <= s ? b : a));
export const hold = near(4644, 5957),
  pauseName = 'Market day',
  destination = 'Founders’ Square';
export const districtName = (s: number) => (s < breaks[0]! ? 'Portside' : villageName);
export const label = (s: number) =>
  ({
    tar: 'Paved road',
    worn: 'Worn asphalt',
    sand: 'Sandy lane',
    laterite: 'Red earth',
    footpath: 'Footpath',
  })[roadAt(s).surface];
export const delta = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const speeds = lengths.map((s, i) => {
  const k = Math.abs(delta(pose(s + 6).yaw, pose(s - 6).yaw)) / 12;
  const max = { tar: 11.2, worn: 7.4, sand: 4.8, laterite: 6.8, footpath: 0 }[roadAt(s).surface];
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
