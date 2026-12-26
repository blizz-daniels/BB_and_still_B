import {exterior} from '../models/facades';
import * as T from 'three';
import { type Batch, pole, stone, plant, disc } from '../street';
import type { Plot } from '../civic/land';
import { sedan } from '../finance/bridges';
import { station } from '../rescue';

export const ivory = '#fff2d4',
  night = '#1b3939',
  green = '#176250',
  brass = '#edac42',
  glass = '#285062',
  tile = '#b55236';
const plaster = ['#ffe1b1', '#ecc7aa', '#ffeccf', '#d2e4d0', '#f7dfaf', '#f3f2d9'];
const roofs = ['#9c4231', '#3e5356', '#764035', '#bf6b38', '#5e6977'];
// A long ridge with sloping end faces. Keep the eaves clear of balconies.
const hip = new T.BufferGeometry();
const v: number[] = [];
for (const s of [-1, 1]) {
  v.push(-0.5, 0, 0.5 * s, 0.5, 0, 0.5 * s, 0.26, 1, 0, -0.5, 0, 0.5 * s, 0.26, 1, 0, -0.26, 1, 0);
  v.push(0.5 * s, 0, -0.5, 0.5 * s, 0, 0.5, 0.26 * s, 1, 0);
}
hip.setAttribute('position', new T.Float32BufferAttribute(v, 3));
hip.computeVertexNormals();
const dome = new T.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);

function yard(b: Batch, p: Plot) {
  const { w, d, k, kind } = p,
    { add } = b;
  const edge = d / 2 + 7,
    inside = d / 2 + 3.7;
  const fence = kind === 'villa' || kind === 'duplex',
    gate = 4.4;
  add(0, 0.045, 1, w + 0.8, 0.09, d + 3, '#c1ad8c');
  add(0, 0.064, inside, 5, 0.12, 8, '#d9bf94');
  if (fence) {
    for (const s of [-1, 1]) {
      const length = (w - gate) / 2;
      add((s * (w - length)) / 2, 0.77, edge, length, 1.5, 0.26, ivory);
      add((s * (w - length)) / 2, 1.61, edge, length, 0.16, 0.41, night);
      add((s * w) / 2, 0.88, 3, 0.26, 1.75, d + 8, plaster[k % 6]!);
      for (const end of [w / 2, gate / 2]) {
        add(end * s, 1.1, edge, 0.52, 2.2, 0.53, night);
        add(end * s, 2.3, edge, 0.41, 0.41, 0.41, ivory, disc);
      }
      for (let j = 0; j < 5; j++)
        add(s * (gate / 2 + (length * (j + 0.5)) / 5), 1.83, edge, 0.09, 0.42, 0.09, night);
    }
    if (k % 3) {
      add(0, 1, edge, gate, 1.87, 0.17, night);
      for (let j = 0; j < 8; j++)
        add(0, 0.26 + j * 0.21, edge + 0.1, gate - 0.24, 0.13, 0.05, k % 2 ? '#9f5d36' : '#4b6366');
    }
    if (k % 2) sedan(b, 0.1, 0.11, inside, k);
    plant(b, -w * 0.31, inside, 0.92, k % 4 !== 0);
    for (let j = 0; j < 5; j++)
      add(0.29 * w + (j - 2) * 1.05, 0.56, edge + 0.64, 1.34, 1.09, 1, '#588343', stone, j);
  } else {
    for (const s of [-1, 1]) {
      if (k % 4 !== 0) sedan(b, s * w * 0.31, 0.04, inside, k + (s === 1 ? 9 : 1));
      add(s * (w * 0.5 - 0.5), 0.28, inside, 0.9, 0.58, 5.4, ivory);
      for (let j = 0; j < 4; j++)
        add(s * (w * 0.5 - 0.5), 0.8, inside - 2 + j * 1.3, 1.44, 1.32, 1.65, '#497641', stone);
    }
  }
}
function residence(b: Batch, p: Plot) {
  const { w, d, k, kind, floors: n, name } = p,
    { add, sign } = b;
  const f = d * 0.5,
    h = n * 3.32,
    flats = kind === 'flats',
    villa = kind === 'villa',
    terrace = kind === 'terrace';
  exterior(b,w,d,h,k,'estate');
  const paint = plaster[k % 6]!,
    roof = roofs[k % 5]!,
    trim = flats ? ['#b96a45', '#3c777b', '#da952f', '#9e574a'][k % 4]! : roof;
  const bays = flats ? 6 : terrace ? 5 : 4;
  yard(b, p);
  add(0, h / 2, 0, w, h, d, paint);
  add(0, 0.36, 0, w + 0.16, 0.58, d + 0.21, '#938171');
  const fascia = flats ? 3.6 : 2.84;
  add(0, h * 0.5 + 0.48, f + 0.41, fascia, h + 0.96, 1.14, trim);
  for (let j = 0; j < n; j++) {
    const y = j * 3.32;
    add(0, y + 3.2, 0, w + 0.68, 0.26, d + 0.68, ivory);
    add(0, y + 1.62, f + 1.02, j ? 1.47 : 2.12, j ? 2.28 : 2.84, 0.12, j ? glass : night);
    add(0, y + 2.99, f + 1.2, fascia + 0.46, 0.19, 1.46, ivory);
    for (const s of [-1, 1]) {
      for (const a of [-0.28, 0.18]) add(s * (w * 0.5 + 0.04), y + 1.81, d * a, 0.09, 1.67, 2.09, glass);
      add(s * w * 0.26, y + 1.82, -f - 0.03, w * 0.24, 1.76, 0.11, glass);
    }
    for (let i = 0; i < bays; i++) {
      if (terrace && i === 2) continue;
      const x = w * ((i + 0.5) / bays - 0.5),
        span = (w / bays) * 0.68;
      const porch = i === 0 || i === bays - 1 || (flats && i === 3);
      add(x, y + 1.79, f + 0.065, span, 1.89, 0.14, glass);
      add(x, y + 1.76, f + 0.17, 0.11, 1.94, 0.1, ivory);
      add(x, y + 2.86, f + 0.22, span + 0.38, 0.16, 0.6, trim);
      if (porch) {
        add(x, y + 0.17, f + 0.84, span + 1.25, 0.25, 1.93, ivory);
        add(x, y + 0.77, f + 1.78, span + 1.18, 0.86, 0.09, flats ? trim : '#558282');
        add(x, y + 1.28, f + 1.78, span + 1.22, 0.1, 0.13, night);
        for (const s of [-1, 1]) add(x + s * (span / 2 + 0.48), y + 1.69, f + 1.59, 0.26, 3.34, 0.33, ivory);
        if (flats && (i + j + k) % 3 === 1)
          for (let t = 0; t < 3; t++)
            add(
              x + (t - 1) * 0.88,
              y + 1.99,
              f + 1.65,
              0.69,
              0.88 + t * 0.1,
              0.09,
              [ivory, '#e58042', '#7db3c2'][t]!,
            );
        else if (j && i === 0) add(x + 0.66, y + 1.32, f + 1.43, 1.28, 1.14, 0.96, '#62863e', stone);
      } else if (flats || j > 0) {
        add(x - 0.7, y + 0.64, f + 0.34, 1.12, 0.63, 0.51, ivory);
        add(x - 0.76, y + 0.65, f + 0.62, 0.51, 0.09, 0.51, '#535b57', disc, 0, 0);
        for (let t = 0; t < 3; t++) add(x - 0.77, y + 0.48 + t * 0.14, f + 0.62, 0.86, 0.052, 0.05, night);
      }
    }
  }
  if ((villa && k % 2) || (flats && k % 3 === 1)) {
    add(0, h + 0.21, 0, w + 0.71, 0.47, d + 0.73, ivory);
    add(-w * 0.24, h + 1.04, 0, w * 0.4, 2.02, d * 0.86, trim);
    add(-w * 0.24, h + 2, 0, w * 0.44, 0.21, d, ivory);
    for (let j = 0; j < 4; j++) add(w * 0.23, h + 0.55, j * 1.33 - 2, w * 0.27, 0.12, 1.24, '#244559');
  } else {
    add(0, h + 0.12, 0, w + 0.99, 0.23, d + 0.8, roof);
    add(0, h + 0.19, 0, w + 1, 2.42, d + 1.02, roof, hip);
    add(0, h + 2.65, 0, w * 0.53, 0.19, 0.29, roof);
  }
  if (flats || k % 4 === 0) {
    const X = w * 0.32;
    add(X, h + 1.12, -2, 2.1, 2.3, 2.1, trim);
    add(X, h + 3.06, -2, 1.89, 1.99, 1.89, '#28383a', disc);
    for (let a = 0; a < 4; a++) add(X, h + 2.54 + a * 0.4, -2, 1.96, 0.07, 1.96, night, disc);
  }
  if (name) sign(name, 0, 3.63, f + 1.64, 8.7, 1.16, green);
}

// Distant homes retain their footprint, roof palette and floor count.
export function silhouette(b: Batch, p: Plot) {
  const { w, d, k, kind, floors: n } = p;
  const h = n * 3.32,
    f = d / 2,
    roof = roofs[k % 5]!;
  exterior(b,w,d,h,k,'estate');
  b.add(0, h / 2, 0, w, h, d, plaster[k % 6]!);
  if (kind === 'flats') b.add(0, h, 0, w + 0.6, 0.5, d + 0.6, ivory);
  else b.add(0, h + 1, 0, w + 1.2, 2.2, d + 1.2, roof, hip);
  for (let i = 0; i < n; i++) {
    b.add(0, i * 3.32 + 1.76, f + 0.04, w * 0.86, 1.55, 0.16, glass);
    b.add(0, i * 3.32 + 3, f + 0.2, w, 0.22, 0.7, ivory);
  }
  b.add(0, h * 0.5, f + 0.33, 2.7, h, 0.55, roof);
}

export function home(b: Batch, p: Plot) {
  const { kind, name, w, d, floors } = p,
    { add, sign } = b;
  if (station(b, p.x, p.z)) return;
  if (!name || kind === 'villa' || kind === 'flats') return residence(b, p);
  const f = d * 0.5,
    h = 3.85 * floors,
    club = kind === 'club',
    school = kind === 'school',
    shops = kind === 'shops';
  exterior(b,w,d,h,p.k,'estate');
  const col = club ? green : school ? '#c3662a' : shops ? '#8e4331' : green;
  add(0, h / 2, 0, w, h, d, ivory);
  add(0, 0.075, f + 5, w, 0.15, 11, '#d9c596');
  const count = Math.floor(w / 5.8);
  for (let i = 0; i < count; i++) {
    const x = w * ((i + 0.5) / count - 0.5),
      span = w / count;
    for (let j = 0; j < floors; j++) {
      add(x, j * 3.85 + 1.74, f + 0.06, span - 0.62, 3.22, 0.15, glass);
      add(x, j * 3.85 + 1.73, f + 0.17, 0.13, 3.32, 0.19, ivory);
      add(x - span / 2, j * 3.85 + 1.9, f + 2.43, 0.49, 3.8, 0.52, club ? night : col);
      if (j) add(x, j * 3.85 + 0.58, f + 2.51, span, 1.07, 0.18, green);
      add(x, j * 3.85 + 3.77, f + 1.36, span, 0.24, 3.55, ivory);
    }
    if (shops) {
      const paint = [green, '#c0602c', '#356579', '#ba4443'][i % 4]!;
      sign(
        [
          'Fruit & Veg',
          'Bakes',
          'Salon',
          'Pharmacy',
          'Suya',
          'Laundry',
          'Provisions',
          'Print',
          'Tailor',
          'Couriers',
          'Cafe',
          'Barber',
        ][i % 12]!,
        x,
        3.28,
        f + 3.36,
        span - 0.22,
        1.15,
        paint,
      );
      for (const j of [-1, 0, 1]) {
        add(x + j * 1.36, 0.48, f + 4.77, 1.24, 0.95, 1.14, '#895029');
        add(x + j * 1.36, 1.03, f + 4.77, 1.2, 0.36, 1.05, [brass, '#739452', '#c94332'][j + 1]!, stone);
      }
    } else if (i % 2 === 0) plant(b, x, f + 6.39, 1.21, club);
  }
  add(0, h + 0.37, 0, w + 2, 0.6, d + 4, night);
  add(0, h + 0.65, 0, w + 2, 3.49, d + 4, club ? green : tile, hip);
  add(0, h + 0.59, f + 2.44, Math.min(24, w - 0.56), 2.14, 0.46, col);
  sign(name, 0, h + 0.59, f + 2.69, Math.min(23, w - 0.75), 2.02, col);
  if (club) {
    add(0, 7, f + 4, 19, 1.07, 7, ivory);
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) add((7 + i * 0.84) * s, 3.48, f + 6, 0.57, 6.93, 0.67, night);
    for (let j = 0; j < 5; j++) add(0, 0.11 + j * 0.15, f + 10 - j * 0.67, 12, 0.2, 0.73, '#cda979');
  }
  if (kind === 'mosque') {
    add(0, h + 2, 0, 13, 13, 13, green, dome);
    add(-14, 8, 0, 2.69, 16, 2.69, ivory, disc);
    add(-14, 16, 0, 3.1, 4, 3.1, brass, dome);
  }
  if (kind === 'chapel') {
    add(0, 12, 0, 0.56, 7.7, 0.56, ivory);
    add(0, 13, 0, 3.71, 0.57, 0.56, ivory);
  }
  if (school) {
    for (let i = -3; i < 4; i++) {
      add(i * 7, 1.02, f + 9, 0.41, 2.1, 0.41, ivory);
      if (i !== 0 && i !== -1) add(i * 7 + 3.5, 0.73, f + 9, 7, 1.51, 0.22, green);
    }
    add(0, 4, f + 5, 0.11, 8, 0.11, night, pole);
    for (let i = 0; i < 3; i++) add(0.42 + 0.83 * i, 7.14, f + 5, 0.84, 1.44, 0.08, i === 1 ? ivory : green);
  }
}
