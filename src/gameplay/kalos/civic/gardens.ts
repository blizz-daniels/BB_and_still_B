import { type Batch, plant, pole, disc, crown, stone, cube } from '../street';
import { offset } from './route';
import type { Plot } from './land';

type Tile = (x: number, z: number, yaw?: number, follow?: boolean) => Batch;
const gold = '#ebb348',
  white = '#fff0cc',
  ink = '#203c42',
  green = '#347449';

function bed(b: Batch, x: number, z: number, width: number, color: string) {
  b.add(x, 0.22, z, width, 0.58, 3.6, '#c6ae82');
  b.add(x, 0.68, z, width - 0.4, 0.68, 3.1, green);
  for (let j = 1; j < width / 2; j++) b.add(x - width / 2 + j * 2, 1.1, z, 1.95, 0.67, 2.35, color, stone, j);
}
export function frontage(b: Batch, p: Plot) {
  const { w, d, k, name } = p;
  if (['assembly', 'fountain', 'memorial'].includes(p.kind)) return;
  const gate = p.kind === 'embassy';
  const v = d / 2 + (gate ? 19 : 10);
  if (gate || p.kind === 'villa' || p.kind === 'residence') {
    for (const s of [-1, 1]) {
      const edge = w * 0.5 + 2;
      b.add(s * edge, 0.66, 0, 0.43, 1.8, d + 7, '#d2bc94');
      b.add(s * edge, 1.65, 0, 0.49, 0.2, d + 7, ink);
      if (!gate) continue;
      const wing = (w - 9) * 0.5;
      b.add(s * (wing / 2 + 4.5), 0.45, v, wing, 1.1, 0.44, white);
      b.add(s * (wing / 2 + 4.5), 2.44, v, wing, 0.16, 0.19, ink);
      for (let j = 0; j < wing; j += 0.7) b.add(s * (4.5 + j), 1.72, v, 0.087, 1.71, 0.09, ink);
      for (let j = 0; j <= 4; j++) {
        const x = s * (4.5 + (j * wing) / 4);
        b.add(x, 1.3, v, 0.67, 2.82, 0.68, white);
        b.add(x, 2.81, v, 0.94, 0.37, 0.94, gold);
      }
      bed(b, s * 18, v + 2.4, 21, k % 2 ? gold : '#ae5148');
    }
  }
  if (!name) return;
  if (!gate) {
    for (const s of [-1, 1]) {
      const x = s * (w / 2 - 8);
      bed(b, x, v + 3, 15, k % 2 ? gold : '#d35e4a');
      for (let i = 0; i < 3; i++) {
        const u = s * (7 + i * 3);
        b.add(u, 0.48, v, 0.28, 0.99, 0.28, ink, pole);
        b.add(u, 0.89, v, 0.31, 0.18, 0.31, gold, pole);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 2; i++) plant(b, s * (w * 0.32 - i * 6), v - 2, 1.24 + i * 0.3, true);
  }
}

// Public gardens, shade shelters, and stop-line details sit outside the vehicle envelope.
export function gardens(tile: Tile) {
  for (const [x, z, rad] of [
    [4877, 2511, 38],
    [5120, 2496, 41],
  ] as const) {
    const b = tile(x, z);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        dx = rad * Math.sin(a),
        dz = rad * Math.cos(a);
      if (i % 6 === 0) continue;
      b.add(dx, 0.48, dz, 8, 0.86, 2.8, green, cube, a);
      for (const u of [-2.7, 0, 2.7])
        b.add(
          dx + u * Math.cos(a),
          1,
          dz - u * Math.sin(a),
          2.8,
          0.83,
          2.55,
          i % 3 ? gold : '#c64346',
          stone,
          a,
        );
      if (i % 3 === 1) {
        b.add(dx, 3, dz, 0.17, 6, 0.17, ink, pole);
        b.add(dx, 6, dz, 0.86, 1, 0.86, white, crown);
      }
    }
  }
  for (const side of [-1, 1]) {
    const b = tile(4992, 2474, Math.PI);
    for (let j = 0; j < 6; j++) {
      const x = side * (16 + j * 12);
      b.add(x, 0.73, 54, 1.09, 1.32, 1.09, ink, disc);
      b.add(x, 1.43, 54, 1.1, 0.25, 1.1, gold, disc);
      if (j > 0) b.add(x, 0.53, 57, 10, 0.99, 2.36, green);
    }
    for (let j = 0; j < 9; j++) {
      const x = side * (22 + 8 * j);
      plant(tile(4992 + x, 2395), 0, 0, j % 2 ? 1.32 : 1.68, true);
      const q = tile(4992 + x, 2382);
      bed(q, 0, 0, 7, j % 2 ? '#d66142' : gold);
    }
    for (let j = 0; j < 5; j++) {
      const x = side * (34 + 11 * j);
      for (let i = 0; i < 7; i++) {
        const q = (i - 3) * 0.26;
        b.add(x + q, 1.5 + (1 - q * q) * 1.2, 46, 0.32, 0.76, 0.36, '#a3ebe3', stone, 0, -q);
      }
    }
  }
  // Civic park east of Museum Drive.
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 5; j++) {
      const x = 5240 + i * 15,
        z = 2216 + j * 25,
        b = tile(x, z);
      if (i === 3 || j === 2) {
        b.add(0, 0.02, 0, 15, 0.07, 25, '#cfb792');
        continue;
      }
      plant(b, 0, 0, 1.24 + ((i + j) % 3) * 0.36, i % 3 === 0);
      bed(b, 0, 6, 11, j % 2 ? '#d85e56' : gold);
    }
  for (const [s, side] of [
    [188, -1],
    [1007, -1],
    [1402, 1],
    [2698, -1],
    [3144, 1],
    [3550, -1],
    [3834, 1],
  ] as const) {
    const p = offset(s, side * (s < 380 ? 9 : s < 2400 ? 14.6 : s < 3200 ? 12 : s < 3700 ? 11 : 13));
    const b = tile(p.x, p.z, p.yaw - (side * Math.PI) / 2, true);
    for (const x of [-3.7, 3.7]) {
      b.add(x, 1.54, -0.82, 0.19, 3.2, 0.19, ink);
      b.add(x * 0.55, 0.37, 0, 0.23, 0.8, 0.45, ink);
    }
    b.add(0, 1.54, -0.95, 7.57, 2.58, 0.18, '#437171');
    b.add(0, 0.64, 0, 6.35, 0.16, 0.78, '#a96439');
    b.add(0, 3.19, 0.23, 8.4, 0.23, 2.9, green);
    b.add(0, 3.29, 1.68, 8.5, 0.69, 0.15, gold);
    b.sign('KALOS  •  CITY BUS', 0, 3.29, 1.77, 6, 0.62, ink);
  }
}
