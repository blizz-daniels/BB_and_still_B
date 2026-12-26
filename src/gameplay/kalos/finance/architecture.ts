import {exterior} from '../models/facades';
import { type Batch, plant, pole, disc, cube, stone } from '../street';
import type { Plot } from '../civic/land';
import type { towers } from './glass';
import { sedan } from './bridges';
const gold = '#e6aa4a',
  ivory = '#f6e5c6',
  dark = '#182e39',
  blue = '#14495b',
  mint = '#71d7b4',
  orange = '#dd6136';
const stones = ['#d5c5ac', '#e7d9b5', '#647582', '#a55e49', '#59908b', '#c99c72'];
const panes = ['#285566', '#347d80', '#1d475f', '#525072', '#8a6651', '#436f88', '#173c45'];
const shops = [
  'SELA  /  STUDIO',
  'IVORY & INK',
  'The Palm Room',
  'AMEYA',
  'Vela  Coffee',
  'HOUSE OF ONA',
  'Nori Kitchen',
  'Ayo  /  Watches',
  'The Atelier',
  'PALM & PEPPER',
  'ZERA',
  'Indigo Lounge',
];
// Six open decks, separate entry and exit, ticket kiosk and striped barriers.
function park(b: Batch) {
  const { add, sign } = b;
  add(0, 0.054, 12, 93, 0.106, 62, '#666568');
  for (let j = 0; j < 6; j++) {
    const y = j * 3.94;
    add(0, y + 3.68, 0, 94, 0.55, 56, '#b4afa1');
    add(0, y + 3.68, 28.07, 94, 0.48, 0.18, j % 2 ? ivory : orange);
    add(0, y + 3.03, -4, 85, 0.15, 1, ivory);
    for (let i = -5; i <= 5; i++) {
      const x = i * 9;
      for (const z of [-25, 0, 26]) {
        add(x, y + 1.78, z, 0.86, 3.63, 1.04, '#adad9f');
        add(x, y + 1.28, z, 0.91, 0.41, 1.09, orange);
      }
      if (i === 5 || (!j && Math.abs(i + 0.5) < 1.5)) continue;
      add(x + 4.5, y + 0.53, 27.6, 8.86, 1, 0.37, '#e1d8c2');
      add(x + 4.5, y + 1.16, 27.6, 8.86, 0.12, 0.35, dark);
      if ((i + j) % 3 !== 0) sedan(b, x + 2.2, y + 0.09, 23, (i + 8) * 3 + j);
      if ((i - j) % 4 !== 0) sedan(b, x + 6.1, y + 0.09, 23, i + 6 + j);
    }
    if (j < 5) add(0, y + 2, -13, 32, 0.37, 7, '#938c7f', cube, 0, (j % 2 ? 1 : -1) * 0.123);
    sign('P   0' + (j + 1), -35, y + 1.8, 28.7, 5.9, 2.45, blue);
  }
  for (const x of [-40, 35]) {
    add(x, 12.4, 27.8, 5.2, 25, 3.2, orange);
    for (let j = 0; j < 6; j++) add(x, j * 3.94 + 2, 29.5, 3.6, 2.21, 0.4, dark);
  }
  add(0, 21.7, 28.7, 44, 6.3, 1.7, dark);
  sign('M E G A    P A R K', 0, 21.78, 29.58, 41, 5.78, dark);
  add(0, 18.54, 29.57, 44, 0.3, 0.34, orange);
  add(0, 4, 32, 22, 0.74, 9, orange);
  for (const s of [-1, 1]) {
    sign(s > 0 ? 'IN   ↓' : 'EXIT   ↑', s * 4.9, 4.18, 36.6, 7.9, 1.42, s > 0 ? '#137a68' : '#aa432d');
    add(s * 9, 2.05, 35, 0.62, 4.1, 0.62, dark);
    for (let j = 0; j < 7; j++) add(s * (2.29 + j * 0.75), 1, 33, 0.75, 0.24, 0.17, j % 2 ? ivory : orange);
    for (let j = 0; j < 5; j++) add(s * 8, 0.13, 31 + j * 3, 0.2, 0.02, 1.5, ivory);
  }
  add(0, 1.35, 33, 2.7, 2.7, 4, ivory);
  add(0, 1.84, 33, 2.81, 1.05, 4.16, blue);
  for (const x of [-29, -18, 18, 29]) plant(b, x, 35, 1.6, true);
}
function exchange(b: Batch) {
  const { add, sign } = b;
  for (let i = 0; i < 6; i++) add(0, i * 0.18 + 0.09, 26, 78 - i * 1.3, 0.2, 16 - i * 2, ivory);
  for (const s of [-1, 1]) {
    add(s * 39, 17.7, 18, 14, 35, 12, '#d3bc94');
    for (let i = -2; i <= 2; i++) add(s * 39 + i * 2.3, 18, 24.2, 1.03, 34, 1, ivory);
    for (let i = 0; i < 5; i++) add(s * (15 + i * 3.5), 10.6, 26, 1.39, 21, 1.3, ivory, pole);
    for (let i = 0; i < 3; i++) plant(b, s * (23 + i * 9), 39, 1.56, true);
    add(s * 9, 11, 24.26, 1, 21, 0.89, gold);
    add(s * 10.2, 4, 26, 0.58, 7, 0.72, ivory);
    add(s * 32, 1.66, 36, 19, 1.04, 2.47, '#468453', stone);
  }
  add(0, 21, 25, 67, 4.65, 4, dark);
  sign('KALOS  STOCK  EXCHANGE', 0, 21, 27.05, 50, 4.24, dark);
  add(0, 23.43, 25, 70, 0.49, 5, gold);
  add(0, 18.03, 25, 62, 1.65, 3, dark);
  for (const [i, t] of ['AUR  84.13 ▲', 'KLU  69.80 ▼', 'ZNR  41.32 ▲', 'EQT  97.52 ▲'].entries())
    sign(t, (i - 1.5) * 15.4, 18.03, 26.56, 15.24, 1.58, i === 1 ? '#8e3343' : '#026456');
  for (let i = -1; i <= 1; i++) add(i * 3.9, 28.1 + i * 1.2, 24, 2.6, 7 + i * 2, 1, gold);
  add(0, 35.3, 0, 94, 1.15, 49, ivory);
  for (let i = -2; i <= 2; i++) add(i * 4, 3, 24, 3.76, 5.9, 1.4, blue);
  add(0, 7.63, 27, 25, 0.74, 10, gold);
  sign('K S E    /    TRADING HALL', 0, 7.73, 32.1, 18, 1.51, dark);
  for (let i = -6; i <= 6; i++) add(i * 2.48, 0.65, 37, 0.42, 1.3, 0.42, dark, disc);
}
function tables(b: Batch, x: number, z: number, c: string) {
  const { add } = b;
  add(x, 1.54, z, 0.12, 3, 0.12, dark, pole);
  add(x, 2.92, z, 4.3, 0.33, 4.3, c, disc);
  add(x, 3.14, z, 2, 0.42, 2, c, disc);
  add(x, 0.85, z, 1.8, 0.14, 1.8, ivory, disc);
  for (const s of [-1, 1]) {
    add(x + s * 1.26, 0.32, z, 0.66, 0.62, 0.69, dark);
    add(x + s * 1.54, 0.86, z, 0.12, 0.57, 0.68, c);
  }
}
export function architecture(p: Plot, b: Batch, glass: ReturnType<typeof towers>) {
  const { k, kind, w, d, floors, name } = p,
    { add, sign } = b;
  if (kind === 'park') {
    park(b);
    return;
  }
  exterior(b,w,d,6.62,k,'glass');
  if (kind === 'exchange') {
    glass.add(p, 0, 35, w, d, blue);
    exchange(b);
    return;
  }
  const spire = kind === 'spire',
    hotel = kind === 'hotel',
    shop = kind === 'boutique' || kind === 'galleria';
  const h = floors * 3.85,
    F = d / 2,
    trim = hotel || spire ? gold : stones[k % 6]!,
    clad = panes[(k * 3) % 7]!;
  const pad = shop ? 1 : 2;
  add(0, 3.31, 0, w, 6.62, d, dark);
  for (const side of [-1, 1]) {
    add(side * w * 0.5, 3.3, 0, 0.14, 4.86, d - 0.84, '#335363');
    for (let i = -2; i <= 2; i++) add(side * w * 0.5, 3.36, i * d * 0.2, 0.46, 6.64, 0.37, trim);
    add(side * w * 0.5, 5.8, 0, 0.36, 0.17, d, ivory);
  }
  add(0, 6.58, 0, w + 0.9, 0.63, d + 0.92, trim);
  const tiers = spire ? 4 : hotel || floors > 19 ? 2 : 1;
  for (let i = 0; i < tiers; i++) {
    const base = 6.8 + ((h - 6.8) * i) / tiers,
      rise = (h - 6.8) / tiers,
      x = w - pad - i * w * 0.14,
      z = d - pad - i * d * 0.13;
    glass.add(p, base, rise, x, z, clad);
    add(0, base + rise, 0, x + 0.5, 0.66, z + 0.52, trim);
    for (const side of [-1, 1]) {
      add(side * (x * 0.5 - 0.72), base + rise / 2, 0, 1.21, rise, z - 0.32, trim);
      for (const end of [-1, 1])
        add(side * x * 0.5, base + rise * 0.5, end * z * 0.498, 0.62, rise, 0.71, ivory);
      if (k % 3 === 2 || name)
        for (const end of [-1, 1]) add(side * x * 0.32, base + rise / 2, end * z * 0.5, 0.57, rise, 1, trim);
    }
    if (hotel || shop || k % 4 === 0)
      for (let y = base + 3.84; y < base + rise; y += hotel || shop ? 3.85 : 11.55)
        add(0, y, 0, x + 1.21, 0.49, z + 1.78, ivory);
  }
  if (spire) {
    add(0, h + 4, 0, w * 0.37, 9, d * 0.42, dark);
    add(0, h + 8.45, 0, w * 0.39, 1, d * 0.44, gold);
    add(0, h + 16, 0, 1.04, 20, 1.04, ivory, pole);
    add(0, h + 26, 0, 1.29, 1.31, 1.29, orange, disc);
  } else add(0, h + 1.65, -d * 0.13, w * 0.35, 3.4, d * 0.4, trim);
  if (name && !shop) {
    sign(name, 0, h - 3, d * (1 - 0.13 * (tiers - 1)) * 0.5, Math.min(32, w * 0.57), 4.82, dark);
    add(0, 4.8, F + 3, Math.min(27, w * 0.8), 0.67, 7, trim);
    sign(name, 0, 5.12, F + 6.55, Math.min(22, w * 0.68), 2.13, dark);
    for (const s of [-1, 1]) {
      add(s * 10, 2.5, F + 5.76, 0.57, 5, 0.57, ivory, pole);
      plant(b, s * w * 0.37, F + 6, 1.39, true);
    }
    if (hotel) {
      for (let i = 0; i < 5; i++) add((i - 2) * 1.22, 7.5, F + 0.28, 0.8, 0.8, 0.22, gold, cube, 0, 0.78);
    }
  }
  const count = Math.floor(w / (shop ? 10 : 6));
  for (let i = 0; i < count; i++) {
    const x = w * ((i + 0.5) / count - 0.5),
      bay = w / count;
    add(x, 2.59, F + 0.1, bay - 0.53, 4.62, 0.23, '#345968');
    add(x, 2.29, F + 0.28, 0.15, 4.6, 0.17, ivory);
    add(x - bay * 0.5, 3.25, F + 0.27, 0.56, 6.46, 0.78, trim);
    if (shop) {
      const color = [dark, '#8c3b3b', '#0c6458', '#ad5732'][(i + k) % 4]!;
      add(x, 3.65, F + 1.42, bay - 0.32, 0.42, 3, color);
      sign(shops[(i + k) % shops.length]!, x, 4.99, F + 0.49, bay - 0.4, 1.77, color);
      if (i % 2 === 0) tables(b, x, F + 5.3, color);
    } else if (i % 3 === 0) add(x, 4.39, F + 0.69, bay - 0.48, 0.21, 1.54, trim);
  }
  if (!name && !shop && k % 4 === 0)
    sign(['Kalos Trust', 'KORA', 'First Mint', 'Arden'][(k % 5) % 4]!, 0, 5.56, F + 0.76, 11, 1.52, dark);
  if (shop && name) {
    add(0, h - 3, F + 0.4, 39, 5.7, 0.9, dark);
    sign('T H E    G A L L E R I A', 0, h - 3, F + 0.93, 37, 5, dark);
    add(0, h - 5.9, F + 0.93, 39, 0.34, 0.45, mint);
  }
}
