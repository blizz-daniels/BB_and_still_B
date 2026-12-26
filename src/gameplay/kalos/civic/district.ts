import {station} from '../rescue';
import {inApron} from '../../../world/emergency';
import * as T from 'three';
import { batch, plant, pole, disc, cube, stone, type Batch } from '../street';
import { nearJunction, plots, trees, rng, free } from './land';
import { sample, offset, width, total, hold, pauseAt } from './route';
import { ground } from './ground';
import { gardens, frontage } from './gardens';
import { architecture, flag } from './architecture';
import data from './curbs.json';

const green = '#124d48',
  gold = '#ffbb45',
  ivory = '#fff0cb',
  dark = '#2d393f',
  red = '#c44236';
function canopy(b: Batch, gate: boolean) {
  const { add, sign } = b,
    w = gate ? 12 : 10;
  for (const side of [-1, 1]) {
    const x = side * w;
    add(x, 4, 0, 1.34, 8.1, 1.31, green);
    for (const y of [0.4, 6.2, 8]) add(x, y, 0, 1.73, 0.47, 1.77, gold);
    for (let j = 0; j < 4; j++) add(x, 1.56 + j * 1.11, 0.68, 0.72, 0.72, 0.08, ivory, cube, 0, 0.785);
    if (gate) flag(b, x + side * 3, 1, 11);
  }
  add(0, 7.7, 0, 2 * w + 2, 3.8, 1.2, green);
  add(0, 9.65, 0, 2 * w + 2.6, 0.23, 1.59, gold);
  add(0, 5.79, 0, 2 * w + 2, 0.19, 1.31, gold);
  sign(
    gate ? 'C I V I C   H E I G H T S' : 'A S S E M B L Y   •   V I S I T O R S',
    0,
    8.13,
    0.62,
    2 * w - 4,
    2.28,
    green,
  );
  sign(
    gate ? 'K A L O S     •     C A P I T A L' : 'S E C U R I T Y    C H E C K',
    0,
    6.51,
    0.63,
    11,
    1,
    green,
  );
  for (const s of [-1, 1]) {
    add(s * (w - 1.35), 7.78, 0.68, 1.62, 1.62, 0.15, gold, cube, 0, 0.785);
    add(s * (w - 1.35), 7.78, 0.8, 0.99, 0.99, 0.15, green, cube, 0, 0.785);
  }
}
function lamp(b: Batch, sign: number, banner: boolean) {
  const { add } = b;
  add(0, 4, 0, 0.19, 8.5, 0.19, dark, pole);
  add(0, 0.66, 0, 0.34, 1.56, 0.34, green, pole);
  add(-sign * 1.44, 8.6, 0, 3.18, 0.14, 0.18, dark, cube, 0, -sign * 0.23);
  add(-sign * 3.13, 8.94, 0, 1.36, 0.21, 0.54, '#e8d5ab');
  if (banner) {
    add(sign * 0.72, 5.73, 0, 1.36, 3.23, 0.08, green);
    add(sign * 0.72, 4.17, 0, 1.36, 0.22, 0.11, gold);
    for (let i = -1; i <= 1; i++)
      add(sign * 0.72, 5.76 + i * 0.76, 0, 0.49, 0.49, 0.15, i ? ivory : gold, cube, 0, 0.785);
  }
}
function bench(b: Batch) {
  for (let i = 0; i < 4; i++) b.add(0, 0.47, -0.28 + i * 0.16, 2.4, 0.1, 0.13, '#995e35');
  for (const x of [-0.9, 0.9]) b.add(x, 0.24, 0, 0.16, 0.48, 0.43, dark);
  for (const y of [0.76, 1]) b.add(0, y, -0.37, 2.4, 0.16, 0.12, '#995e35');
}
export function district(scene: T.Scene) {
  ground(scene);
  const cells = new Map<number, { x: number; z: number; group: T.Group; b: Batch }>(),
    r = rng(32);
  function tile(x: number, z: number, yaw = 0, follow = false) {
    const i = Math.floor(x / 102),
      j = Math.floor(z / 102),
      key = i * 1000 + j;
    if (!cells.has(key)) {
      const group = new T.Group();
      scene.add(group);
      cells.set(key, { x: i * 102 + 51, z: j * 102 + 51, b: batch(group), group });
    }
    const b = cells.get(key)!.b;
    b.set(x, z, yaw, follow);
    return b;
  }
  function place(s: number, d: number, a = 0, follow = false) {
    const p = offset(s, d);
    return tile(p.x, p.z, p.yaw + a, follow);
  }
  for (const p of plots) {
    const b = tile(p.x, p.z, p.yaw);
    if(station(b,p.x,p.z))continue;
    architecture(b, p);
    frontage(b, p);
  }
  gardens(tile);
  for (const t of trees) if(!inApron(t.x,t.z,2))plant(tile(t.x, t.z), 0, 0, t.size, t.palm);
  canopy(place(606, 0, Math.PI, true), true);
  canopy(tile(4992, 2141, Math.PI), false);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const z = 2016 + i * 24;
      for (const d of [28, 52]) plant(tile(4992 + side * d, z), 0, 0, 1.54, true);
      const b = tile(4992 + side * 40, z);
      b.add(0, 0.33, 0, 14, 0.76, 9, '#478041');
      for (let j = -2; j <= 2; j++) b.add(j * 2, 0.97, 0, 2, 0.81, 4, j % 2 ? red : gold, stone);
    }
    for (let i = 0; i < 6; i++) {
      const z = 2211 + i * 21;
      flag(tile(4992 + side * 16, z), 0, 0, 12);
      const b = tile(4992 + side * 38, z);
      b.add(0, 0.27, 0, 32, 0.7, 15, '#397245');
      b.add(0, 0.67, 0, 29, 0.21, 12, '#d1814f');
      b.add(0, 0.8, 0, 26, 0.19, 10, '#70c6c8');
    }
    const b = tile(4992 + side * 13.5, 2134, Math.PI);
    b.add(0, 1.58, 0, 4.7, 3.3, 6.3, ivory);
    b.add(0, 2, 0, 4.85, 1.45, 6.4, '#275364');
    b.add(0, 3.5, 0, 5.6, 0.57, 7.1, green);
    b.sign('GUARD', 0, 3.47, 3.56, 3.68, 0.53, green);
    for (let j = -1; j <= 1; j++) b.add(j * 1.37, 0.5, 4, 0.5, 1.25, 0.5, gold, disc);
  }
  // A short, counterweighted arm rotates out of the inbound lane before departure.
  const arm = new T.Group();
  scene.add(arm);
  arm.position.set(4984.6, 1.04, 2136);
  const paint = batch(arm);
  for (let j = 0; j < 12; j++) paint.add(0.3 + j * 0.55, 0, 0, 0.56, 0.19, 0.17, j % 2 ? ivory : red);
  paint.finish();
  tile(4984.6, 2136).add(0, 0.65, 0, 0.44, 1.36, 0.45, dark);
  for (const [x, z, yaw, h] of data.bars as [number, number, number, number][]) {
    const dx = -h - 1.95;
    const b = tile(x + dx * Math.cos(yaw), z - dx * Math.sin(yaw), yaw + Math.PI);
    b.add(0, 1.55, 0, 0.1, 3.2, 0.1, dark, pole);
    b.add(0, 2.49, 0, 0.97, 0.97, 0.14, red, cube, 0, Math.PI / 4);
    b.add(0, 2.49, 0.08, 0.71, 0.71, 0.08, ivory, cube, 0, Math.PI / 4);
  }
  for (let u = 22, i = 0; u < total - 16; u += 14, i++) {
    const p = sample(u);
    if (nearJunction(p.x, p.z, 4) || Math.abs(u - 606) < 17 || Math.abs(u - hold) < 30) continue;
    for (const side of [-1, 1]) {
      const d = side * (width(u) + 2.94);
      const front=offset(u,d);if(inApron(front.x,front.z,6))continue;
      if (i % 3 === 0) lamp(place(u, d), side, (u > 400 && u < 2400) || u > 3760);
      else if (i % 4 === 1 && u > 360) bench(place(u, d, (-side * Math.PI) / 2));
      const q = offset(u, side * (width(u) + 5.5));
      if (!free(q.x, q.z, 1.7) || [188, 1007, 1402, 2698, 3144, 3550, 3834].some((t) => Math.abs(u - t) < 10))
        continue;
      if (u > 380 && u < 4400) plant(tile(q.x, q.z), 0, 0, 1.12 + r() * 0.55, u < 3100 || u > 3740);
      if (u < 410 || u > 4170) continue;
      const b = tile(q.x, q.z, q.yaw, true);
      b.add(0, 0.22, 0, 1.65, 0.51, 12.6, '#40743b');
      for (let j = -2; j <= 2; j++)
        b.add(0, 0.59, j * 2.3, 1.6, 0.51, 2.18, i % 3 ? '#7c9b34' : '#cf6551', stone);
    }
  }
  for (const [u, msg] of [
    [790, 'University Hill   ↖'],
    [940, 'Ministry Row  ↑'],
    [1180, 'High Court   →'],
    [1574, 'Assembly Square  ↑'],
    [2336, 'Diplomatic Way  ↰'],
    [3027, 'Palm Terrace  ↰'],
    [3598, 'Grand Assembly   ↰'],
  ] as const) {
    const b = place(u, -width(u) - 3, Math.PI);
    b.add(0, 1.81, 0, 0.12, 3.8, 0.13, dark, pole);
    b.add(0, 3.35, 0, 6.88, 1.54, 0.19, ivory);
    b.sign(msg, 0, 3.35, 0.104, 6.73, 1.39, green);
  }
  // Turn arrows remain upstream of the median nose and crossing bars.
  for (const s of [831, 1093, 1357, 1827, 2306, 2407, 3208, 4031, 4234, 4354]) {
    const w = width(s);
    for (const side of [-1, 1]) {
      const b = place(s, -(w * 0.24 + 0.36) * side, side > 0 ? 0 : Math.PI, true);
      b.add(0, 0.041, 0, 0.18, 0.022, 3.12, ivory);
      for (const k of [-1, 1]) b.add(k * 0.34, 0.041, 0.95, 0.2, 0.022, 1.55, ivory, cube, -k * 0.49);
    }
  }
  for (const { b } of cells.values()) b.finish();
  return (s: number, t = 0) => {
    const p = sample(s);
    arm.rotation.z = Math.min(1, Math.max(0, (t - pauseAt - 3) / 2)) * 1.52;
    for (const c of cells.values()) c.group.visible = (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 470 ** 2;
  };
}
