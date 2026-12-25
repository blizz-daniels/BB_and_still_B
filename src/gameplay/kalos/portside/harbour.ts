import * as T from 'three';
import { batch, cube, disc, pole, type Batch } from '../street';
import { sample, hold, pauseAt } from './route';

const paint = ['#b9472e', '#15928c', '#34577a', '#e29231', '#8e3430', '#35838e', '#e4ddc8', '#294351'];
const yellow = '#ffad24',
  red = '#c3442b',
  ink = '#253944',
  white = '#ffefd2',
  navy = '#123744';
export function container(b: Batch, x: number, y: number, z: number, i: number, detail = true) {
  const col = paint[Math.abs(i) % paint.length]!;
  b.add(x, y + 1.29, z, 2.46, 2.58, 12, col);
  if (!detail) return;
  for (const d of [-1, 1]) {
    for (let j = -5; j <= 5; j++) b.add(x + d * 1.24, y + 1.27, z + j, 0.09, 2.4, 0.15, col);
    for (const u of [-1, 1]) b.add(x + u * 0.72, y + 1.32, z + d * 6.04, 0.068, 2.52, 0.09, '#95a6a2');
    b.add(x, y + 2.4, z + d * 6.06, 2.42, 0.16, 0.09, white);
  }
}

function gantry(b: Batch, x: number, z: number, i: number) {
  b.set(x, z, 0);
  const { add } = b;
  // A-frame legs, braced truss, trolley and two pairs of stays over the water.
  function beam(x1: number, y1: number, x2: number, y2: number, d: number, r: number, col = yellow) {
    add(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      d,
      Math.hypot(y2 - y1, x2 - x1),
      r,
      r,
      col,
      cube,
      0,
      Math.atan2(y2 - y1, x2 - x1),
    );
  }
  for (const side of [-1, 1]) {
    const d = side * 7;
    for (const u of [-1, 1]) {
      add(u * 13, 1.4, d, 4.6, 2.8, 6, ink);
      beam(u * 13, 1, u * 6, 29, d, 1.72);
      beam(u * 6, 30, -3, 52, d, 1.22, red);
      beam(-3, 52, u < 0 ? -54 : 24, 31, d, 0.3, ink);
      beam(-3, 52, u < 0 ? -34 : 12, 31, d, 0.24, ink);
    }
    for (const y of [27, 31]) add(-14, y, d, 94, 1, 0.92, yellow);
    for (let k = -60; k < 31; k += 5) beam(k, k % 2 ? 27 : 31, k + 5, k % 2 ? 31 : 27, d, 0.45);
    add(-3, 52, d, 1.7, 2, 1.7, white);
    add(24, 29, d, 14, 5, 2, red);
  }
  for (const u of [-1, 1]) add(u * 12, 8, 0, 1.5, 2, 16, yellow);
  add(-3, 52, 0, 2, 1, 15, red);
  add(21, 29, 0, 11, 4, 14, red);
  add(-8, 26, 0, 6, 2, 15, ink);
  add(-9, 24, 0, 4, 3, 4, white);
  add(-9, 24, 0, 4.1, 1.72, 4.1, '#346479');
  for (const side of [-1, 1]) for (const d of [-1, 1]) add(-8 + side * 1, 21, d * 5, 0.105, 10, 0.105, ink);
  container(b, -8, 13.45, 0, i + 1);
  add(13, 9, 0, 0.8, 3, 9, ink);
  b.set(x + 13.5, z, Math.PI / 2);
  b.sign('KC  •  0' + (i + 1), 0, 9, 0, 8, 2.6, navy);
}
function vessel(b: Batch, x: number, z: number) {
  b.set(x, z, 0);
  const { add } = b;
  // Taper the bow in horizontal slices and rake the stem above the waterline.
  for (let j = 0; j < 8; j++) {
    const w = 24 + j * 0.65;
    add(0, j * 0.93 - 0.5, 0, w, 0.96, 154 + j, j < 2 ? red : navy);
    for (let k = 0; k < 10; k++)
      add(0, j * 0.93 - 0.5, 77 + j * 0.5 + k * 2.6, w * (1 - k * 0.094), 0.97, 3.4, j < 2 ? red : navy);
  }
  add(0, 6.7, 0, 29, 0.36, 162, white);
  for (let k = -4; k <= 4; k++)
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 2 + ((i + Math.abs(k) * 3) % 3); j++)
        container(b, k * 2.7, 7 + j * 2.62, -43 + i * 12.22, i * 7 + j * 9 + k * 3, false);
  for (let j = 0; j < 5; j++) {
    add(0, 8 + j * 3, -64, 21, 3, 13, white);
    add(0, 8.5 + j * 3, -64, 21.1, 1.1, 13.1, ink);
    add(0, 10 + j * 3, -64, 23, 0.29, 15, white);
  }
  add(0, 23, -64, 27, 3.2, 12, white);
  add(0, 23.5, -64, 27.2, 1.55, 12.2, '#2d6272');
  add(0, 29, -64, 0.36, 10, 0.36, ink);
  add(0, 32, -64, 8, 0.35, 0.4, white);
  add(0, 15, -75, 6, 17, 6, red);
  add(0, 23, -75, 6.2, 2.8, 6.2, ink);
  for (let k = 0; k < 9; k++) add(13, 7.2, k * 17 - 67, 0.16, 1.27, 0.18, white);
  b.set(x + 14.5, z, Math.PI / 2);
  b.sign('KALA   •   ATLANTIC', 0, 3.6, 0, 29, 3, navy);
}
function fishingBoat(b: Batch, i: number) {
  const color = paint[i % paint.length]!;
  for (let k = -6; k <= 6; k++) {
    const u = k / 6;
    b.add(0, 0.04 + 0.4 * u * u, k * 0.85, 2.8 * (1 - 0.88 * u * u), 0.91, 0.94, color);
    b.add(0, 0.53 + 0.4 * u * u, k * 0.85, 2.94 * (1 - 0.88 * u * u), 0.145, 0.95, white);
  }
  b.add(0, 0.72, 0, 2.2, 0.22, 6, '#885239');
  for (const u of [-1, 1]) for (const v of [-1, 1]) b.add(u, 1.47, v * 1.7, 0.1, 2, 0.1, ink);
  b.add(0, 2.45, 0, 3, 0.26, 4.6, i % 2 ? yellow : '#007673');
  b.add(0, 1.2, -4.7, 0.73, 1, 0.65, ink);
  b.add(0.94, 2.2, 3.6, 0.08, 3.6, 0.08, white);
  b.add(1.42, 3.35, 3.6, 1, 0.6, 0.07, red);
}
export function harbour(scene: T.Scene) {
  const root = new T.Group();
  scene.add(root);
  const b = batch(root),
    { set, add } = b;
  set(2197, 5985, 0);
  add(0, -0.53, 0, 67, 0.98, 430, '#989183');
  add(81, -0.12, 0, 98, 0.115, 429, '#a89b89');
  add(79, -0.088, 190, 97, 0.091, 49, '#998879');
  for (let i = 0; i < 25; i++) {
    add(32, -0.042, -202 + i * 17, 60, 0.024, 0.24, '#e9cb84');
    add(42, -0.041, -202 + i * 17, 0.27, 0.023, 16, '#fff0b3');
  }

  for (const x of [-26, 0]) add(x, 0.015, 0, 0.3, 0.1, 424, ink);
  for (let k = -20; k <= 20; k++) {
    add(-33, 0.06, k * 10, 1, 0.52, 10, k % 2 ? ink : yellow);
    add(-31, 0.57, k * 10, 1.25, 1.3, 1.25, ink, pole);
    add(-34, -0.26, k * 10, 1.1, 1.5, 4, ink);
  }
  vessel(b, 2138, 6039);
  for (let k = 0; k < 4; k++) gantry(b, 2187, 5906 + k * 68, k);
  for (let k = 0; k < 30; k++)
    for (let j = 0; j < 2 + (k % 4); j++) {
      const x = 2210 + (k % 4) * 3.1,
        z = 5830 + Math.floor(k / 4) * 48;
      set(x, z, 0);
      container(b, 0, 2.62 * j, 0, 7 * k + j, k % 4 === 3);
    }
  // Cargo apron and storage stacks along the inland edge.
  set(2410, 6000, 0);
  add(0, -0.084, 0, 222, 0.12, 346, '#9e9282');
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 19; j++)
      for (let h = 0; h < 1 + ((i * 7 + j * 3) % 5); h++) {
        set(2322 + i * 19, 5860 + j * 16, Math.PI / 2);
        container(b, 0, h * 2.62, 0, 3 * i + 7 * j + h, false);
      }
  for (let i = 0; i < 6; i++) {
    set(2370 + i * 21, 6150, 0);
    add(0, 13, 0, 16, 26, 16, '#d8d0b0', disc);
    for (const y of [1, 21, 26]) add(0, y, 0, 16.35, 1, 16.35, i % 2 ? red : '#388b89', disc);
    add(0, 28, 0, 0.66, 6, 0.66, ink, pole);
  }
  for (let k = 0; k < 6; k++) {
    const z = 5494 + k * 46,
      x = 2106 + (z - 5500) * 0.28;
    set(x - 21, z, 0);
    add(0, -0.05, 0, 63, 0.5, 5, '#885537');
    for (let i = -13; i < 15; i++) {
      add(2 * i, 0.23, 0, 1.93, 0.12, 5.15, '#ba8051');
      if (i % 3 === 0) for (const d of [-1, 1]) add(2 * i, 0.05, d * 2.4, 0.46, 2.55, 0.48, ink, pole);
    }
    for (let i = 0; i < 5; i++) {
      set(x - 9 - i * 9, z + (i % 2 ? -10 : 10), 0.12 * i);
      fishingBoat(b, 5 * k + i);
    }
  }
  // Two berths south of the yard are visible from the final approach.
  for (let i = 0; i < 6; i++) {
    set(2020 - i * 27, 6195 + i * 8, -1.15);
    fishingBoat(b, i);
  }
  b.finish();
  const boom = new T.Group(),
    p = sample(hold + 7);
  const base = new T.Group();
  scene.add(base);
  base.position.set(p.x, 0, p.z);
  base.rotation.y = p.yaw;
  const booth = batch(base);
  booth.add(0, 1, 0, 0.55, 2, 0.7, yellow);
  booth.add(-6.9, 1.3, 0, 2.8, 2.6, 4, white);
  booth.add(-6.9, 1.85, 0, 2.9, 1.13, 4.1, ink);
  booth.add(-6.9, 2.85, 0, 3.9, 0.36, 5, red);
  booth.finish();
  const arm = batch(boom);
  for (let i = 0; i < 10; i++) arm.add(-0.25 - i * 0.5, 0, 0, 0.5, 0.23, 0.14, i % 2 ? red : white);
  arm.finish();
  boom.position.y = 1.24;
  base.add(boom);
  return (t: number) => {
    const u = T.MathUtils.clamp((t - pauseAt - 2.5) / 2.7, 0, 1);
    boom.rotation.z = -1.53 * u * u * (3 - 2 * u);
  };
}
