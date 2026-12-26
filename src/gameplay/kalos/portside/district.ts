import {exterior} from '../models/facades';
import {parked} from '../models/creator';
import {station} from '../rescue';
import {inApron} from '../../../world/emergency';
import * as T from 'three';
import { batch, building, plant, cube, disc, pole, stone, type Batch } from '../street';
import { lots } from '../blocks';
import { terrain } from '../terrain';
import { harbour, container } from './harbour';
import { sample, offset, total, hold } from './route';
import { nearJunction } from './junctions';
import { clear, plots, width, shore } from './land';

const navy = '#173944',
  cream = '#ffedc8',
  glass = '#365760',
  green = '#08745c',
  gold = '#ffb923',
  red = '#b9452a';
function stall(b: Batch, i: number) {
  const { add } = b,
    c = [green, red, navy, '#d29422', '#317ba5'][i % 5]!;
  for (const x of [-1.7, 1.7]) for (const z of [-1, 1]) add(x, 1.4, z, 0.09, 2.8, 0.09, '#704635');
  for (let j = 0; j < 8; j++) {
    add((j - 3.5) * 0.5, 2.78, 0, 0.5, 0.16, 3.3, j % 2 ? cream : c);
    add((j - 3.5) * 0.5, 2.56, 1.58, 0.5, 0.37, 0.12, j % 2 ? cream : c);
  }
  add(0, 0.56, 0.7, 3.4, 1, 1.3, '#895130');
  for (let j = -1; j <= 1; j++) {
    add(j * 1.07, 1.14, 0.7, 0.96, 0.28, 1.05, c);
    for (let k = 0; k < 6; k++)
      add(
        j * 1.07 - 0.3 + (k % 3) * 0.29,
        1.32,
        0.55 + Math.floor(k / 3) * 0.37,
        0.27,
        0.21,
        0.47,
        [gold, '#c7d1cf', red][(i + j + 4) % 3]!,
        stone,
      );
  }
}
function truck(b: Batch, k: number) {
  b.attach(parked(12,k%2?red:cream,{length:5.6,width:2.4,height:2.9}),0,0,5.4);
  b.add(0, 1, -2.83, 2.55, 0.46, 12.1, navy);
  container(b, 0, 1.28, -2.94, k);
  for (const side of [-1, 1]) {
    for (const z of [-7.4,-6,0,1.4]) {
      b.add(side * 1.15, 0.63, z, 1.28, 0.48, 1.28, '#20232b', disc, 0, Math.PI / 2);
      b.add(side * 1.41, 0.63, z, 0.68, 0.06, 0.68, '#b8ad9b', disc, 0, Math.PI / 2);
    }
  }
}
function factory(b: Batch, w: number, d: number, label: string, k: number) {
  const { add } = b,
    h = 8 + (k % 5),
    c = [green, '#336994', red, navy][k % 4]!;
  exterior(b,w,d,h,k,'port');
  add(0, h / 2 - 0.1, 0, w, h + 0.2, d, '#dacbb4');
  add(0, h, 0, w + 1, 0.56, d + 1, c);
  for (const side of [-1, 1]) {
    add((side * w) / 2, h * 0.72, 0, 0.14, 1.42, d * 0.9, glass);
    add((side * w) / 4, h + 1.26, 0, w * 0.53, 0.31, d + 0.8, '#9aa4a5', cube, 0, -side * 0.146);
  }
  for (let i = -2; i <= 2; i++) {
    add(i * 6, 2.8, d / 2, 5.26, 5.6, 0.22, '#617176');
    add(i * 6, 5.8, d / 2, 5.7, 0.44, 0.6, c);
    add(i * 6, 3.4, d / 2 + 0.2, 4.83, 0.37, 0.08, navy);
    add(i * 6 - 2.8, 1, d / 2 + 0.6, 0.34, 2, 0.38, gold, pole);
  }
  if (label) b.sign(label, 0, h - 1.42, d / 2 + 0.15, 16, 2.32, c);
}
export function district(scene: T.Scene) {
  const base = new T.Group();
  scene.add(base);
  terrain(base);
  const cells = new Map<number, { x: number; z: number; root: T.Group; b: Batch }>();
  function tile(x: number, z: number, yaw: number, follow = false) {
    const u = Math.floor(x / 160),
      v = Math.floor(z / 160),
      key = u * 1000 + v;
    if (!cells.has(key)) {
      const root = new T.Group();
      scene.add(root);
      cells.set(key, { x: u * 160 + 80, z: v * 160 + 80, root, b: batch(root) });
    }
    const b = cells.get(key)!.b;
    b.set(x, z, yaw, follow);
    return b;
  }
  function place(s: number, d = 0, turn = 0, follow = false) {
    const p = offset(s, d);
    return tile(p.x, p.z, p.yaw + turn, follow);
  }
  for (const l of lots) {
    if (l.z < 4130 || l.x < 2600 || l.x > 3310) continue;
    const b = tile(l.x, l.z, l.r);
    building(b, l.id, '', [l.w, l.l, Math.max(1, Math.round(l.h / 3.3))]);
  }
  plots.forEach(({ x, z, w, d, yaw, label, type, floors, industrial }, i) => {
    const b = tile(x, z, yaw);
    if(station(b,x,z))return;
    if (industrial) {
      b.add(0, -0.095, 5, w + 5, 0.086, d + 18, '#a69882');
      factory(b, w, d, label, i);
    } else if (label) {
      b.add(0, -0.083, d / 2 + 3, w + 0.5, 0.1, 10, '#bca78b');
      building(b, type, label, [w, d, floors], false);
    } else {
      b.add(0, floors * 1.6, 0, w, floors * 3.2, d, ['#e7c5a3', '#c27e58', '#d4b682'][i % 3]!);
      for (let j = 1; j <= floors; j++) b.add(0, j * 3.2 - 1.5, 0, w + 0.1, 1.35, d + 0.1, glass);
      b.add(0, floors * 3.2, 0, w + 0.8, 0.56, d + 0.8, i % 2 ? red : navy);
    }
  });
  // Street markings, continuous footways, storm drains and lamp standards.
  for (let s = 0; s < total; s += 4) {
    const b = place(s, 0, 0, true),
      w = width(s);
    const mid = sample(s);
    if (nearJunction(mid.x, mid.z)) continue;
    for (const side of [-1, 1]) {
      if (mid.z < 4820) b.add(side * (w - 1), 0.021, 0, 0.13, 0.021, 4.07, '#e9dfa9');
      const p = offset(s, side * (w + 1.5));
      if (inApron(p.x,p.z,3)||!clear(p.x, p.z, 0.2)) continue;
      if (mid.z < 4820) b.add(side * (w + 0.8), 0.033, 0, 1.58, 0.15, 4.12, '#bda98e');
      if (mid.z < 4820) b.add(side * (w + 0.08), 0.105, 0, 0.24, 0.19, 4.1, s % 8 === 0 ? cream : '#35383a');
      if (s % 52 === 0) {
        const x = side * (w + 1.4);
        b.add(x, 4.6, 0, 0.19, 9.2, 0.19, navy, pole);
        b.add(x - side, 9.32, 0, 2.36, 0.14, 0.15, navy, cube, 0, side * -0.27);
        b.add(x - 2.2 * side, 9.56, 0, 1.16, 0.16, 0.43, cream);
        if (s > 410 && s < 960) {
          b.add(x, 5, 0, 1.2, 3, 0.11, green);
          b.add(x, 4, 0, 1.24, 0.34, 0.13, gold);
        }
      }
      if (s % 20 === 0 && s > 275 && !(s > 1720 && s < 2340) && !(s > 3060 && s < 3770)) {
        const q = offset(s, side * (w + 4.8));
        if (clear(q.x, q.z, 1.6))
          plant(b, side * (w + 4.8), 0, 1.1 + 0.1 * (s % 7), s < 1680 || s > 3820 || s % 60 === 0);
      }
    }
  }
  function open(s: number, extra = 0) {
    const p = sample(s);
    return !nearJunction(p.x, p.z, extra);
  }
  for (let i = 0; i < 105; i++) {
    const s = 12 + i * 13;
    if (!open(s) || (s > 185 && s < 865) || (s > 946 && s < 998)) continue;
    for (const side of [-1, 1]) {
      const p = offset(s, side * (width(s) + 5));
      if (!inApron(p.x,p.z,2)&&clear(p.x, p.z, 2.4)) stall(place(s, side * (width(s) + 5), (-side * Math.PI) / 2), i);
    }
  }
  for (let i = 0; i < 13; i++) if (open(1472 + 17 * i)) stall(place(1472 + 17 * i, 12, -Math.PI / 2), i);
  for (let s = 2570; s < 2940; s += 31) if (open(s)) stall(place(s, 12, -Math.PI / 2), s);
  for (let i = 0; i < 8; i++) {
    const s = 3080 + 33 * i,
      side = i % 2 ? 1 : -1;
    const q=offset(s,side*12);if (!inApron(q.x,q.z,6)&&open(s, 8)) truck(place(s, side * 12, side < 0 ? 0 : Math.PI), i);
  }
  for (let i = 0; i < 5; i++) if (open(1980 + i * 38, 8)) truck(place(1980 + i * 38, 13, Math.PI), i);
  for (let i = 0; i < 8; i++) if (open(3670 + i * 25, 8)) truck(place(3670 + i * 25, 14, Math.PI), i + 3);
  for (const [s, title, sub, c] of [
    [95, 'PORTSIDE   ↑', 'PORT ROAD    •    700 m', green],
    [813, 'PORTSIDE', 'KALOS  •  HARBOUR AUTHORITY', navy],
    [1318, 'FISH MARKET', 'FRESH CATCH    •    JETTY  01', green],
    [1920, 'CONTAINER QUAY', 'BERTHS  01 – 04', navy],
    [2543, 'DOCKWORKERS', 'COOPERATIVE ESTATE', green],
    [hold - 28, 'CUSTOMS', 'STOP   •   SECURITY CHECK', red],
    [4270, 'HARBOUR LOOKOUT', 'PUBLIC QUAY', navy],
  ] as const) {
    const b = place(s, 0, Math.PI),
      w = width(s);
    for (const side of [-1, 1]) {
      b.add(side * w, 3.4, 0, 0.49, 7.4, 0.52, c);
      for (let i = 0; i < 4; i++) b.add(side * w, 0.34 + i * 0.48, 0, 0.53, 0.26, 0.55, gold);
    }
    b.add(0, 7.55, 0, w * 2 + 0.6, 2.82, 0.56, c);
    b.add(0, 9, 0, w * 2 + 0.91, 0.19, 0.75, gold);
    b.sign(title, 0, 7.97, 0.31, Math.min(w * 2, 12), 1.62, c);
    b.sign(sub, 0, 6.75, 0.32, Math.min(w * 2, 10), 0.84, c);
  }
  for (const s of [128, 514, 1217, 1530, 2600, 2810, hold - 13]) {
    const b = place(s, 0, 0, true);
    const n = Math.floor((width(s) - 0.68) / 0.74);
    for (let j = -n; j <= n; j++) b.add(j * 0.74, 0.035, 0, 0.39, 0.018, 3.6, cream);
  }
  // Passenger landing, ticket roof, timber steps and mooring bollards.
  const dock = tile(2110, 5560, 0);
  dock.add(-4, -0.29, 0, 58, 0.52, 31, '#96694b');
  for (let i = -3; i <= 3; i++) for (const z of [-8, 8]) dock.add(i * 4, 2.5, z, 0.33, 5, 0.33, cream, pole);
  dock.add(0, 5, 0, 31, 0.5, 20, green);
  dock.add(0, 5.41, 0, 28, 0.4, 16, '#449389');
  const board = tile(2126, 5560, Math.PI / 2);
  board.sign('KALOS   •   FERRY', 0, 4.2, 0, 17, 2, green);
  for (let i = 0; i < 18; i++) {
    const x = 2250 + i * 18;
    if (!clear(x, 6320, 9)) continue;
    const b = tile(x, 6320, 0);
    b.add(0, 1, 0, 0.23, 2, 0.23, navy);
    b.add(0, 1, 0, 18, 1.4, 0.16, green);
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 8; i++) plant(place(total - 14 - i * 12, side * 13), 0, 0, 1.45, true);
  // A public apron with railings and a palm-lined bus lay-by on the lagoon.
  for (let i = 0; i < 19; i++) {
    const b = place(4260 + i * 8, -11, 0, true);
    b.add(0, -0.083, 0, 5.2, 0.12, 8.2, '#cdaf88');
    b.add(0, 0.55, 0, 0.17, 1.25, 0.17, navy, pole);
    for (const y of [0.36, 1.09]) b.add(0, y, 0, 0.12, 0.12, 8.22, navy);
  }
  for (let i = 0; i < 14; i++) if (open(4270 + i * 9)) stall(place(4270 + i * 9, 13, -Math.PI / 2), i);
  // Five-a-side pitch at the recreation ground behind the food kiosks.
  const pitch = tile(2140, 6362, 0);
  pitch.add(0, -0.08, 0, 91, 0.14, 59, '#ae8966');
  for (let i = 0; i < 12; i++)
    pitch.add((i - 5.5) * 6, 0.004, 0, 6, 0.035, 44, i % 2 ? '#669747' : '#719e52');
  for (const d of [-1, 1]) {
    pitch.add(0, 0.041, 21 * d, 69, 0.04, 0.18, cream);
    pitch.add(34 * d, 0.041, 0, 0.18, 0.04, 42, cream);
    pitch.add(25 * d, 0.041, 0, 0.18, 0.04, 24, cream);
    for (const j of [-1, 1]) {
      pitch.add(29.5 * d, 0.041, 12 * j, 9, 0.04, 0.18, cream);
      pitch.add(34 * d, 1.3, j * 3.35, 0.18, 2.6, 0.18, cream);
    }
    pitch.add(34 * d, 2.6, 0, 0.18, 0.18, 6.9, cream);
    for (let k = 0; k < 4; k++)
      pitch.add(0, 0.22 + k * 0.48, d * (24 + k * 1.2), 53, 0.5, 1.2, k % 2 ? cream : green);
  }
  pitch.add(0, 0.04, 0, 0.18, 0.04, 42, cream);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    pitch.add(6 * Math.sin(a), 0.041, 6 * Math.cos(a), 1.63, 0.04, 0.18, cream, cube, a);
  }
  for (const x of [2070, 2210])
    for (let i = 0; i < 6; i++) {
      const b = tile(x, 6334 + i * 18, Math.PI / 2);
      building(b, 105 + i, '', [14, 13, 2 + (i % 2)]);
    }
  const landing = tile(2117, 6240, 0);
  landing.add(0, -0.123, 0, 135, 0.12, 77, '#c0ae91');
  for (let k = 0; k < 5; k++) {
    const b = tile(2075 + k * 22, 6230, 0);
    exterior(b,18,13,4,k,'port');
    b.add(0, 2, 0, 18, 4.3, 13, cream);
    b.add(0, 2.3, 6.51, 17, 1.62, 0.15, glass);
    b.add(0, 4.3, 1, 20, 0.46, 17, k % 2 ? red : green);
    for (const d of [-1, 1]) b.add(8 * d, 2, 8, 0.28, 4, 0.28, navy);
    plant(b, 5, 17, 1.45, true);
  }
  for (let k = 14; k < 35; k++) {
    const b = tile(1950 + k * 7, 6206, 0);
    b.add(0, 0.5, 0, 0.2, 1, 0.2, navy);
    b.add(0, 1, 0, 7, 0.12, 0.12, navy);
  }
  for (let i = 0; i < 23; i++) {
    const b = tile(1815 + i * 8, 6345 + Math.sin(i * 0.6) * 8, 0);
    plant(b, 0, 0, 1.2 + (i % 5) * 0.15, true);
    if (i % 2 === 0) plant(b, 4, 6, 1.6, false);
  }
  for (let i = 0; i < 7; i++) {
    const b = tile(1945 - i * 16, 6285 + i * 5, 1.93);
    stall(b, i);
    plant(b, 0, 6, 1.5, true);
  }

  for (let i = 0; i < 38; i++) {
    const z = 5490 + i * 7.4,
      x = shore(z) + 12;
    const b = tile(x, z, 0.27);
    b.add(2, -0.09, 0, 23, 0.12, 7.95, '#c4a67e');
    b.add(-11, 0.42, 0, 0.25, 0.95, 0.25, navy);
    b.add(-11, 0.77, 0, 0.12, 0.15, 7.9, navy);
    if (i > 7 && i < 13) continue;
    if (i % 4 === 0) plant(b, 0, 0, 1.4, true);
    else if (i % 4 === 2) stall(tile(x + 4, z, Math.PI / 2), i);
    else {
      for (let j = 0; j < 3; j++) b.add(j * 1.3, 0.38, 0, 1.18, 0.73, 1.3, j % 2 ? '#9c6446' : '#ab7a4e');
    }
  }
  // Paved links to the fish landing and the ferry canopy.
  for (let i = 0; i < 6; i++) {
    const z = 5494 + i * 46,
      x = shore(z);
    const b = tile(x, z, 0.27);
    b.add(24, -0.065, 0, 48, 0.09, 5.1, '#bf9b73');
    if (i === 2 || i === 4) {
      b.add(28, 1.68, 7, 13, 3.65, 8, '#b6663e');
      b.add(28, 3.6, 7, 14, 0.54, 9, navy);
      for (let j = -2; j <= 2; j++) b.add(28 + j * 2.3, 4.8, 7, 0.94, 2.15, 0.94, navy, pole);
    }
  }
  // Keep stacks behind a security fence. Break it at the loading apron.
  for (let s = 1760; s < 2200; s += 5) {
    if (!open(s) || (s > 1900 && s < 1950)) continue;
    const b = place(s, -11);
    b.add(0, 1.18, 0, 0.19, 2.52, 0.19, navy);
    b.add(0, 0.35, 0, 0.23, 0.74, 5.12, '#978574');
    for (const y of [1.1, 2.36]) b.add(0, y, 0, 0.13, 0.14, 5.11, navy);
    for (let j = 0; j < 7; j++) b.add(0, 1.47, -2.5 + j * 0.72, 0.063, 1.8, 0.063, navy);
  }
  for (let s = 1780; s <= 2170; s += 57) {
    const b = place(s, -14);
    b.add(0, 10, 0, 0.5, 20, 0.5, navy, pole);
    b.add(0, 20, 0, 0.62, 2, 6, navy);
    for (let j = -2; j <= 2; j++) b.add(0.35, 20, j * 1.15, 0.12, 1.29, 0.9, cream);
  }
  for (let i = 0; i < 6; i++) truck(tile(2245, 5937 + 20 * i, 0), i + 2);
  for (let i = 0; i < 4; i++) truck(tile(2266, 5940 + 16 * i, Math.PI), i + 1);
  for (let i = 0; i < 14; i++) {
    const b = tile(2236, 5925 + i * 13, 0);
    b.add(4, 0.012, 0, 6, 0.044, 0.19, gold);
    b.add(3, 0.013, 0, 0.14, 0.04, 13, gold);
  }

  const last = place(total + 6, 0, Math.PI);
  last.add(0, -0.27, 0, 48, 0.49, 37, '#b4a68b');
  for (const d of [-1, 1]) {
    last.add(d * 8, 2, 0, 1.44, 4, 1.44, navy);
    last.add(d * 8, 4.4, 0, 2, 0.42, 2, gold);
  }
  last.sign('KALOS   •   PORTSIDE', 0, 2.48, 0, 16, 2.7, green);
  last.add(0, 2.48, -0.2, 16, 2.7, 0.37, green);
  for (const { b } of cells.values()) b.finish();
  const barrier = harbour(scene);
  return (s: number, t: number) => {
    const p = sample(s);
    barrier(t);
    for (const cell of cells.values())
      cell.root.visible = (cell.x - p.x) ** 2 + (cell.z - p.z) ** 2 < 525 ** 2;
  };
}
