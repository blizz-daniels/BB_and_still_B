import {exterior} from '../models/facades';
import * as T from 'three';
import { type Batch, disc, cube, pole, stone, crown, plant } from '../street';
import type { Plot } from './land';

const limestone = '#f4dfb4',
  white = '#fff4da',
  agate = '#125251',
  brass = '#e6aa44',
  slate = '#283c46',
  glass = '#245163',
  marble = '#bca283';
const dome = new T.SphereGeometry(0.5, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2);
const drum = new T.CylinderGeometry(0.5, 0.5, 1, 44);
const pediment = new T.CylinderGeometry(0.5, 0.5, 1, 3, 1, false, 0).rotateX(-Math.PI / 2);
const cone = new T.CylinderGeometry(0.06, 0.5, 1, 8);
export function flag(b: Batch, x: number, z: number, h: number, ink = agate) {
  b.add(x, h * 0.49, z, 0.12, h, 0.12, slate, pole);
  b.add(x, h, z, 0.34, 0.34, 0.34, brass, crown);
  for (let i = 0; i < 6; i++) {
    const k = Math.sin(i * 1.15);
    b.add(
      x + 0.35 + i * 0.66,
      h - 1.6 + k * 0.15,
      z + k * 0.26,
      0.76,
      2.3,
      0.09,
      i === 2 || i === 3 ? brass : ink,
      cube,
      -0.35 * Math.cos(i * 1.15),
      k * 0.05,
    );
  }
}
function steps(b: Batch, w: number, d: number) {
  for (let i = 0; i < 10; i++)
    b.add(0, i * 0.19 + 0.04, d / 2 + 10 - i * 0.65, w - i * 0.26, 0.29, 1.3, i % 2 ? limestone : marble);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      b.add(sign * (w * 0.5 + 0.6), 0.1 + i * 0.092, d / 2 + 10 - i * 0.65, 1.6, 1.25 + i * 0.19, 1, marble);
    flag(b, sign * (w * 0.5 + 4), d / 2 + 7, 14);
  }
}
function parliament(b: Batch) {
  const { add, sign } = b;
  add(0, 0.11, 0, 204, 0.25, 114, '#cbaf89');
  add(0, 0.25, 0, 163, 0.27, 81, marble);
  add(0, 1, 0, 148, 2.1, 73, limestone);
  for (let side of [-1, 1]) {
    const x = side * 55;
    add(x, 10, 0, 58, 19, 45, limestone);
    for (let z of [-1, 1]) {
      add(x, 11, z * 22.8, 55, 13, 0.7, glass);
      for (let i = -6; i <= 6; i++) {
        const u = x + i * 4.25;
        add(u, 11, z * 24, 1.05, 16, 2, white);
        add(u, 3.05, z * 24, 1.75, 1.15, 2.2, marble);
        add(u, 18, z * 24, 1.88, 1, 2.3, brass);
      }
      for (let i = 0; i < 3; i++) add(x, 6 + i * 4.4, z * 23.1, 55, 0.38, 0.21, brass);
    }
    for (const i of [-1, 1])
      for (let j = 0; j < 3; j++) add(x + 29.1 * i, 6 + j * 4.8, 0, 0.35, 3.1, 41, glass);
    add(x, 19.6, 0, 60, 1, 53, agate);
    add(x, 20.5, 0, 61, 0.9, 54, brass);
    add(x, 21.7, 0, 55, 1.6, 46, limestone);
    add(x, 24, 0, 31, 4, 25, agate);
    add(x, 26.2, 0, 33, 0.6, 27, brass);
    for (let j = 0; j < 5; j++) plant(b, side * (34 + j * 12), 37, 1.3, true);
    add(x, 0.72, 46, 53, 0.8, 10, agate);
    add(x, 1.16, 46, 51, 0.12, 8, '#55cbd6');
  }
  exterior(b,63,62,27,2,'civic');
  add(0, 14, 0, 63, 26, 62, limestone);
  add(0, 14, 31.5, 55, 21, 1, glass);
  for (let i = -13; i <= 13; i++) add(i * 2, 13, 32.06, 0.093, 20, 0.14, brass);
  for (let j = 0; j < 4; j++) add(0, 8 + j * 4.3, 32.1, 55, 0.14, 0.18, brass);
  for (let j = 0; j < 2; j++)
    add(0, 15, 32.28, 5.7 - j * 1.54, 5.7 - j * 1.54, 0.22 + j * 0.2, j ? agate : brass, cube, 0, 0.785);
  add(0, 15, 32.71, 2.95, 2.95, 0.21, brass, crown);
  for (let j = -4; j <= 4; j++)
    if (j) {
      for (const [y, r, h, col] of [
        [2.6, 3, 1.2, marble],
        [13, 1.9, 20, white],
        [23.4, 3.1, 1.5, brass],
        [24.4, 3.6, 0.75, white],
      ] as const)
        add(j * 6, y, 36, r, h, r, col, disc);
    }
  add(0, 26, 35, 60, 4, 11, agate);
  add(0, 28.45, 35, 62, 1, 12, brass);
  sign('G R A N D   A S S E M B L Y   •   K A L O S', 0, 26, 40.55, 48, 3.3, agate);
  add(0, 28.9, 0, 62, 2, 63, limestone);
  add(0, 32, 0, 52, 6, 52, glass, drum);
  for (let i = 0; i < 36; i++) {
    const a = (i * Math.PI) / 18;
    add(26 * Math.sin(a), 32, 26 * Math.cos(a), 1.45, 6.5, 1.4, limestone, disc);
  }
  add(0, 35.5, 0, 56, 1.8, 56, brass, drum);
  add(0, 36.1, 0, 54, 42, 54, '#218276', dome);
  for (let i = 0; i < 3; i++) add(0, 36.8 + i * 1.3, 0, 54.2 - i * 0.3, 0.42, 54.2 - i * 0.3, brass, drum);
  add(0, 57.3, 0, 6, 2.2, 6, brass, disc);
  add(0, 61.5, 0, 2.5, 8, 2.5, brass, cone);
  add(0, 66, 0, 2.35, 2.35, 2.35, brass, crown);
  steps(b, 40, 67);
  for (let i = -2; i <= 2; i++) add(i * 2.08, 5, 32.1, 1.9, 6, 0.29, '#976443');
}
function court(b: Batch, w: number, d: number) {
  const { add, sign } = b;
  add(0, 0.02, 0, w + 21, 0.3, d + 37, '#c9ad87');
  exterior(b,w,d,18,3,'civic');
  add(0, 9, 0, w, 18, d, '#dcb888');
  for (let i = -8; i <= 8; i++)
    for (let j = 0; j < 3; j++) {
      add(i * 4.8, 4.6 + j * 4.5, d / 2, 3.3, 3.4, 0.35, glass);
      add(i * 4.8, 4.6 + j * 4.5, d / 2 + 0.18, 0.17, 3.6, 0.24, marble);
    }
  for (let j = -4; j <= 4; j++)
    if (j !== 0) {
      add(j * 5.15, 9, 25, 1.8, 15, 1.8, white, disc);
      for (const y of [2, 16]) add(j * 5.15, y, 25, 2.8, 1.2, 2.8, limestone);
    }
  add(0, 17.5, 22, 48, 2.6, 11, slate);
  sign('H I G H   C O U R T   O F   K A L O S', 0, 17.6, 27.57, 36, 2, slate);
  add(0, 20.7, 22, 56, 10, 11.4, white, pediment);
  add(0, 20.85, 22, 50, 7, 11.6, '#c7834b', pediment);
  add(0, 21.4, 28, 3, 3, 0.45, brass, crown);
  add(0, 18.3, 0, w + 2, 0.95, d + 2, slate);
  steps(b, 40, d + 4);
}
function monument(b: Batch) {
  const { add } = b;
  add(0, 0.05, 0, 86, 0.2, 86, '#d2b481', drum);
  for (let i = 0; i < 6; i++) add(0, 0.18 + i * 0.32, 0, 26 - i * 2, 0.36, 26 - i * 2, marble, drum);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    add(Math.sin(a) * 4, 16, Math.cos(a) * 4, 4.9, 30, 4.9, i === 1 ? agate : brass, cone, a);
  }
  add(0, 31, 0, 11, 11, 11, '#e6a439', crown);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    flag(b, Math.sin(a) * 27, Math.cos(a) * 27, 10);
  }
  b.sign('U N I T Y   G A R D E N S', 0, 2, 13, 18, 2, agate);
}
function fountain(b: Batch) {
  const { add } = b;
  add(0, 0.025, 0, 96, 0.14, 96, '#dac599', drum);
  for (let i = 0; i < 3; i++) {
    const w = [53, 17, 8][i]!,
      y = i * 3;
    add(0, y + 0.5, 0, w, 1.1, w, limestone, drum);
    add(0, y + 1.1, 0, w - 2, 0.3, w - 2, '#49bfc7', drum);
    add(0, y + 1.8, 0, 4, 3.7, 4, agate, disc);
  }
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    for (let j = 0; j < 14; j++) {
      const t = j / 14,
        r = 21 - 13 * t;
      add(
        r * Math.sin(a),
        1.3 + 4 * t + Math.sin(t * Math.PI) * 6,
        r * Math.cos(a),
        0.47,
        1.85,
        0.5,
        '#b9f5ec',
        stone,
        a + Math.PI / 2,
        Math.atan2(-13, 4 + 18 * Math.cos(t * Math.PI)),
      );
    }
    if (i % 2 === 0) plant(b, 36 * Math.sin(a), 36 * Math.cos(a), 1.4, true);
  }
  add(0, 11, 0, 2.6, 7, 2.6, '#c7ffff', cone);
}
function residence(b: Batch, p: Plot) {
  const { add } = b,
    { w, d, k } = p;
  const special = p.kind === 'embassy',
    h = special ? 11 : 7.7,
    col = ['#954733', '#365668', '#b26842', agate][k % 4]!;
  add(0, 0.02, 0, w + 5, 0.18, d + 12, '#c2ae83');
  exterior(b,w,d,h,k,'estate');
  add(0, h * 0.45, 0, w, h + 1, d, white);
  for (let i = 0; i < (special ? 3 : 2); i++) {
    add(0, 2.4 + i * 3.41, d / 2, w * 0.92, 2.3, 0.21, glass);
    add(0, 1.25 + i * 3.41, d / 2 + 0.56, w * 0.94, 0.53, 1.4, marble);
    for (const s of [-1, 1]) add((s * w) / 2, 2.4 + i * 3.41, 0, 0.2, 2.1, d * 0.84, glass);
  }
  for (let i = -3; i <= 3; i++) add((w * i) / 6.55, h / 2, d / 2 + 0.68, 1, h, 1.8, limestone);
  add(-w * 0.26, h * 0.45, d / 2 + 1, w * 0.32, h, 3.4, col);
  add(-w * 0.26, h * 0.54, d / 2 + 2.72, w * 0.21, h * 0.67, 0.15, glass);
  add(0, h + 0.08, 0, w + 1, 0.48, d + 2, col);
  if (k % 3 === 1 || special)
    for (const s of [-1, 1]) add(w * s * 0.25, h + 1.32, 0, w * 0.53, 0.39, d + 2.2, col, cube, 0, -s * 0.19);
  else add(w * 0.16, h + 1.5, 0, w * 0.38, 3, d * 0.62, limestone);
  for (const s of [-1, 1]) {
    add(s * (w / 4 + 1.5), 0.8, d / 2 + 5, w * 0.5 - 3, 1.9, 0.42, marble);
    add(s * (w / 4 + 1.5), 1.82, d / 2 + 5, w * 0.5 - 3, 0.16, 0.52, white);
    add(s * 3.1, 1.2, d / 2 + 5, 0.68, 2.7, 0.74, col);
    if (special) flag(b, s * 12, d / 2 + 5, 12, k % 2 ? '#ab4535' : '#225a93');
  }
  add(0, 1.05, d / 2 + 5, 5.6, 2.1, 0.28, slate);
  if (special) b.sign(p.name, 0, 3.6, d / 2 + 5.3, 17, 2, agate);
}
export function architecture(b: Batch, p: Plot) {
  const { name, kind, w, d, k, floors } = p,
    { add } = b;
  if (kind === 'assembly') return parliament(b);
  if (kind === 'court') return court(b, w, d);
  if (kind === 'memorial') return monument(b);
  if (kind === 'fountain') return fountain(b);
  if (kind === 'villa' || kind === 'residence' || kind === 'embassy') return residence(b, p);
  const h = floors * 3.65,
    front = d / 2;
  const color = kind === 'museum' ? '#b85735' : [limestone, white, '#db9a6a', '#c8b89e', '#f6d4af'][k % 5]!,
    trim = [agate, '#a44e29', '#b2753e', '#385165'][k % 4]!;
  exterior(b,w,d,h,k,'civic');
  add(0, h / 2 - 1, 0, w, h + 2, d, color);
  const special = !!name;
  for (let i = 0; i < floors; i++) {
    const y = 2.1 + i * 3.65;
    add(0, y, front, w - 0.91, 2.53, 0.24, glass);
    add(0, y + 1.25, front + 0.23, w + 0.65, 0.31, 0.83, special ? white : trim);
    for (const side of [-1, 1]) add((side * w) / 2, y, 0, 0.19, 2.38, d - 2, glass);
  }
  const n = special ? Math.ceil(w / 3) : 6;
  for (let i = 0; i < n; i++)
    add(
      ((i + 0.5) / n - 0.5) * w,
      h / 2,
      front + 0.42,
      special ? 0.59 : 0.36,
      h,
      special ? 1.53 : 0.88,
      special ? limestone : color,
    );
  add(0, h + 0.31, 0, w + 1.6, 0.79, d + 1.8, trim);
  add(w * 0.16, h + 1.71, 0, w * 0.44, 2.3, d * 0.51, color);
  add(0, 1.62, front + 0.92, 4.35, 3.3, 0.33, glass);
  for (const sign of [-1, 1]) {
    add(sign * 2.1, 1.73, front + 1.95, 0.29, 3.6, 0.36, trim);
    add(sign * 0.21, 1.29, front + 1.15, 0.11, 1, 0.15, brass);
  }
  add(0, 3.74, front + 1.53, w * 0.54, 0.48, 4.4, trim);
  if (special) {
    add(-w * 0.31, h / 2, front + 1, w * 0.17, h + 1, 3, trim);
    for (let i = 0; i < floors; i++) add(-w * 0.31, i * 3.65 + 2, front + 2.55, w * 0.11, 1.4, 0.23, glass);
    add(0, 6, front + 2, w * 0.52, 3, 1, agate);
    b.sign(name, 0, 6, front + 2.55, w * 0.51, 2.9, agate);
    for (const s of [-1, 1]) flag(b, s * w * 0.32, front + 5, 12);
    if (kind === 'museum') {
      for (let i = -6; i <= 6; i++)
        if (Math.abs(i) > 2)
          add(i * 6, h * 0.54, front + 3, 2, h + 3, 2.3, '#d38248', cube, 0, i % 2 ? 0.18 : -0.18);
    }
  }
}
