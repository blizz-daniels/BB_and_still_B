import * as T from 'three';
import { batch, cube, crown, stone, disc, pole, type Batch } from '../street';
import { plots, trees, nearJunction, random } from './land';
import { sample, offset, width, total, roadAt } from './route';
import { ground, farms } from './ground';
import { house, market } from './homes';

const wood = '#66432d',
  green = '#13564b',
  cream = '#fff1cb',
  red = '#a74a26',
  gold = '#e7a839',
  black = '#242828';
function monument(b: Batch) {
  const { add } = b,
    bronze = '#735039',
    patina = '#507164';
  for (let i = 0; i < 5; i++)
    add(0, 0.17 + i * 0.29, 0, 7 - i, 0.31, 7 - i, i % 2 ? '#a7572c' : '#e0b274', disc);
  add(0, 2, 0, 2.65, 1.22, 2.65, green);
  add(0, 2.64, 0, 3, 0.18, 3, cream);
  b.sign('THE FIRST TRADER', 0, 2, 1.34, 2.48, 0.63, green);
  add(0, 3.97, 0, 1.65, 2.5, 1.55, patina, pole);
  add(0, 5.51, 0, 1.42, 1.67, 1.03, bronze, crown);
  add(0, 6.43, 0, 0.6, 0.68, 0.6, bronze, disc);
  add(0, 7.01, 0.1, 1.05, 1.32, 1.13, bronze, crown);
  add(0, 7.44, -0.07, 1.35, 0.79, 1.24, patina, crown);
  for (const s of [-1, 1]) {
    add(s * 1.02, 6.06, 0, 0.36, 1.41, 0.42, bronze, pole, 0, -s * 0.92);
    add(s * 1.38, 7.21, 0, 0.31, 1.86, 0.35, bronze, pole, 0, s * 0.22);
    add(s * 1.21, 8.02, 0, 0.39, 0.61, 0.36, bronze, crown);
  }
  for (let i = 0; i < 6; i++)
    add(0, 7.79 + i * 0.14, 0, 1.92 + i * 0.24, 0.19, 1.92 + i * 0.24, i % 2 ? gold : bronze, disc);
  for (let i = 0; i < 16; i++)
    add(
      Math.cos(i * 2.4) * 1.05,
      8.67 + 0.18 * Math.sin(i),
      Math.sin(i * 2.4) * 1.05,
      0.59,
      0.65,
      0.59,
      patina,
      stone,
    );
}
function keke(b: Batch, k: number) {
  const { add } = b,
    yellow = k % 2 ? '#efad24' : '#d99b0e';
  add(0, 0.57, 0, 1.49, 0.28, 2.53, yellow);
  add(0, 1.21, -1.04, 1.55, 1.21, 0.28, yellow);
  add(0, 1.03, 0.91, 1.32, 0.89, 0.42, yellow);
  add(0, 1.58, 0.89, 1.33, 0.61, 0.14, '#37606a');
  add(0, 2, 0, 1.68, 0.23, 2.43, black);
  add(0, 0.96, -0.47, 1.3, 0.17, 0.7, black);
  for (let i of [-1, 0, 1]) {
    add(i * 0.66, 0.36, i === 0 ? 1.15 : -0.78, 0.65, 0.23, 0.65, black, disc, 0, Math.PI / 2);
    if (i) {
      add(i * 0.71, 1.47, 0.31, 0.09, 1.07, 0.07, black);
      add(i * 0.42, 1.06, 1.13, 0.18, 0.18, 0.05, cream);
    }
  }
}
function canopy(b: Batch, h: number, palm: boolean, k: number, low = false) {
  const { add } = b;
  add(0, h * 0.31, 0, h * 0.046, h * 0.67, h * 0.046, wood, pole);
  if (palm) {
    for (let i = 0; i < (low ? 4 : 9); i++) {
      const a = i * 2.4;
      add(
        Math.cos(a) * h * 0.17,
        h * 0.7,
        -Math.sin(a) * h * 0.17,
        h * 0.54,
        h * 0.063,
        h * 0.125,
        i % 2 ? '#719330' : '#427035',
        stone,
        a,
        (i % 3) * 0.32 - 0.4,
      );
    }
    return;
  }
  const leaf = ['#426f30', '#547b36', '#38613b', '#648636', '#7b902e', '#395929'][k % 6]!;
  for (let i = 0; i < (low ? 1 : 6); i++) {
    const a = i * 2.4,
      t = i ? 1 : 0,
      s = h * (low ? 0.97 : 0.62);
    add(
      Math.cos(a) * h * 0.24 * t,
      h * (0.69 - t * 0.17),
      Math.sin(a) * h * 0.24 * t,
      s,
      s * 0.92,
      s,
      i % 2 ? '#477231' : leaf,
      low ? stone : crown,
      a,
    );
  }
}
export function district(scene: T.Scene) {
  ground(scene);
  const cells = new Map<number, { x: number; z: number; group: T.Group; b: Batch }>(),
    r = random(710);
  function tile(x: number, z: number, a = 0) {
    const i = Math.floor(x / 86),
      j = Math.floor(z / 86),
      key = i * 1000 + j;
    if (!cells.has(key)) {
      const group = new T.Group();
      scene.add(group);
      cells.set(key, { x: i * 86 + 43, z: j * 86 + 43, group, b: batch(group) });
    }
    const b = cells.get(key)!.b;
    b.set(x, z, a);
    return b;
  }
  function place(s: number, d: number, turn = 0) {
    const p = offset(s, d);
    return tile(p.x, p.z, p.yaw + turn);
  }
  for (let i = 0; i < trees.length; i++) {
    const p = trees[i]!;
    canopy(tile(p.x, p.z), p.size, p.palm, i, i % 5 !== 0 && p.size < 9.6);
  }
  for (const p of plots) house(tile(p.x, p.z, p.yaw), p);
  // Bamboo fences follow the farm verges, with gaps at entrances.
  for (let s = 1712; s < 2160; s += 3) {
    const d = s < 1935 ? -1 : 1,
      p = offset(s, d * 6.15);
    if (nearJunction(p.x, p.z, 5) || s % 66 < 9) continue;
    const { add } = tile(p.x, p.z, p.yaw);
    add(0, 0.71, 0, 0.14, 1.51, 0.14, wood, pole);
    for (const y of [0.51, 1.11]) add(0, y, 0, 0.094, 0.089, 3.12, '#996b3a');
  }
  for (let i = 0; i < farms.length; i++) {
    const p = farms[i]!,
      { add } = tile(p.x, p.z, p.yaw);
    for (let x = -17; x <= 17; x += 1.65)
      for (let z = -10; z <= 10; z += 2) {
        add(x, 0.23, z, 0.57, 0.64, 0.71, '#638034', stone);
        add(x - 0.14, 0.49, z, 0.91, 0.38, 0.56, i % 3 ? '#799f30' : '#477831', stone, 0.6, 0.53);
      }
    for (let j = -5; j <= 5; j++) add(-18, 0.68, j * 2, 0.135, 1.4, 0.13, wood, pole);
    add(-18, 0.86, 0, 0.1, 0.074, 21, wood);
  }
  // Gateway and local bus stop
  const arch = place(340, 0, Math.PI);
  for (let side of [-1, 1]) {
    arch.add(side * 7, 3.3, 0, 1.19, 6.6, 1.32, red);
    for (let i = 0; i < 6; i++)
      arch.add(side * 7, i + 0.42, 0.67, 0.67, 0.67, 0.11, i % 2 ? cream : gold, cube, 0, 0.785);
    arch.add(side * 7, 6.7, 0, 1.78, 0.37, 1.85, cream);
    arch.add(side * 7, 7.27, 0, 1.15, 1.3, 1.15, green, crown);
  }
  arch.add(0, 6.14, 0, 13.54, 1.76, 0.55, green);
  arch.add(0, 7.16, 0, 14.1, 0.25, 1, red);
  arch.sign('OWU', 0, 6.45, 0.3, 4.1, 1.06, green);
  arch.sign('ANCIENT VILLAGE OF OLD', 0, 5.62, 0.3, 7.91, 0.5, green);
  for (const [s, d] of [
    [532, 8],
    [539, 8],
    [546, 8],
    [748, -8],
    [2540, -7],
  ] as const)
    keke(place(s, d, 0.22), s);
  for (let i = 0; i < 10; i++) market(tile(4622 + i * 8.2, 5938, 0), i);
  for (let i = 0; i < 6; i++) {
    market(tile(4671 + i * 4.8, 6002, Math.PI), i + 1);
    market(tile(4634 + i * 4.7, 5971, 0), i + 3);
  }
  for (let i = 0; i < 5; i++) {
    const b = tile(4673 + 4 * i, 5981),
      { add } = b;
    add(0, 0.5, 0, 2.8, 0.98, 1.4, wood);
    for (let j = 0; j < 4; j++)
      add(j * 0.58 - 0.86, 1.2, 0, 0.54, 0.57, 0.64, i % 2 ? '#de9020' : '#688936', stone);
    add(0, 1.6, 0, 0.1, 3.16, 0.11, wood, pole);
    add(0, 2.85, 0, 3.8, 0.63, 3.8, [green, red, gold][i % 3]!, crown);
  }
  // Covered stop, water point and a football pitch beside the school.
  for (let s of [539, 2510]) {
    const b = place(s, -width(s) - 4, Math.PI / 2),
      { add } = b;
    for (let j of [-1, 1]) {
      add(j * 3, 1.62, -0.48, 0.15, 3.24, 0.15, green);
      add(j * 2, 0.33, 0.06, 0.16, 0.65, 0.54, wood);
    }
    add(0, 0.65, 0.06, 5, 0.14, 0.7, wood);
    add(0, 3.22, 0, 7.1, 0.24, 3.2, green);
    add(0, 2.74, 1.37, 6.3, 0.84, 0.14, green);
    b.sign(s === 539 ? 'OWU JUNCTION' : 'NEW OWU', 0, 2.74, 1.45, 6, 0.79, green);
  }
  for (let i of [-1, 1]) {
    let { add } = tile(4428 + i * 16, 6053);
    for (let a of [-1, 1]) add(0, 1.03, a * 2.62, 0.105, 2.04, 0.105, cream);
    add(0, 2.1, 0, 0.12, 0.12, 5.37, cream);
  }
  tile(4426, 6053).add(0, 0.18, 0, 0.33, 0.33, 0.33, cream, crown);
  const tank = tile(4400, 6085);
  for (let i of [-1, 1]) for (let j of [-1, 1]) tank.add(i * 1.54, 3, j * 1.54, 0.21, 6, 0.21, black);
  tank.add(0, 6, 0, 3.8, 0.34, 3.8, wood);
  tank.add(0, 7.68, 0, 3.38, 3, 3.38, black, disc);
  for (let i = 0; i < 6; i++) tank.add(0, 6.4 + i * 0.52, 0, 3.45, 0.08, 3.45, '#464b46', disc);
  monument(tile(4660, 5990));
  canopy(tile(4643, 5990), 16, false, 2);
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9,
      { add } = tile(4643, 5990, a);
    add(2.1, 5.7, 0, 0.39, 5.6, 0.4, wood, pole, 0, -0.86);
    add(5.7, 8.8 + 1.6 * Math.cos(i * 3), 0, 5.7, 4.5, 5.3, i % 2 ? '#568236' : '#3c662a', crown);
    add(0.63, 0.71, 0, 0.41, 2, 0.45, wood, pole, 0, 0.8);
  }
  canopy(tile(4682, 5986), 13, false, 3);
  for (let j = 0; j < 10; j++) {
    const a = j * 0.628,
      { add } = tile(4643 + 6 * Math.sin(a), 5990 + 6 * Math.cos(a), a);
    add(0, 0.61, 0, 3.5, 0.17, 0.57, wood);
    for (let x of [-1, 1]) add(x, 0.34, 0, 0.22, 0.61, 0.45, red);
  }
  for (let i = 0; i < 29; i++) {
    const { add } = tile(4621 + 2.8 * i, 5947);
    add(0, 5.1 - Math.abs(Math.sin((i * Math.PI) / 14)) * 0.91, 0, 2.93, 0.045, 0.045, wood);
    add(
      0,
      4.8 - Math.abs(Math.sin((i * Math.PI) / 14)) * 0.91,
      0,
      0.63,
      0.59,
      0.055,
      [red, gold, green, cream][i % 4]!,
      cube,
      0,
      0.785,
    );
    if (i % 14 === 0) add(0, 2.65, 0, 0.145, 5.3, 0.145, wood, pole);
  }
  // Open channels and short driveway bridges along the serviced streets.
  for (let d of [-1, 1])
    for (let s = 12; s < total; s += 3) {
      const paved = roadAt(s).surface;
      if ((paved !== 'tar' && paved !== 'worn') || (s > 565 && s < 850)) continue;
      const p = sample(s);
      if (nearJunction(p.x, p.z, 4)) continue;
      const { add } = place(s, (width(s) + 1.78) * d);
      add(0, 0.048, 0, 0.78, 0.05, 3.1, '#422f21');
      for (let j of [-1, 1]) add(j * 0.46, 0.14, 0, 0.16, 0.26, 3.14, '#967f64');
      if (plots.some((q) => Math.abs(q.s - s) < 1.51)) add(0, 0.305, 0, 1.62, 0.085, 2.92, '#c2ab90');
    }
  for (let start of [50, 365, 949, 1340, 2220, 2670]) {
    let last: ReturnType<typeof offset> | undefined;
    for (let s = start; s < start + (start === 949 ? 105 : 220); s += 28) {
      const p = offset(s, -width(s) - 2.7);
      if (nearJunction(p.x, p.z, 2)) continue;
      const { add } = tile(p.x, p.z, p.yaw);
      add(0, 4, 0, 0.22, 8, 0.22, '#8e795e', pole);
      add(0, 7.45, 0, 1.81, 0.12, 0.12, wood);
      if (last) {
        const prev = last;
        for (let i = 0; i < 6; i++) {
          const t = (i + 0.5) / 6,
            x = p.x + (prev.x - p.x) * t,
            z = p.z + (prev.z - p.z) * t;
          const yaw = Math.atan2(p.x - prev.x, p.z - prev.z);
          const m = tile(x, z, yaw - Math.PI / 2),
            l = Math.hypot(prev.x - p.x, prev.z - p.z) / 6;
          for (const side of [-0.63, 0.63])
            m.add(
              0,
              7.54 - 0.68 * Math.sin(t * Math.PI),
              side,
              l + 0.07,
              0.048,
              0.048,
              black,
              cube,
              0,
              (0.68 * Math.PI * Math.cos(t * Math.PI)) / (6 * l),
            );
        }
      }
      last = p;
    }
  }
  // Stones, grass tufts, short reeds and rain pools at the verge.
  for (let s = 30; s < total - 4; s += 0.78) {
    const q = sample(s);
    if (nearJunction(q.x, q.z)) continue;
    for (const d of [-1, 1]) {
      const p = place(s, d * (width(s) + r() * 1.3 + 0.18));
      p.add(
        0,
        0.052,
        0,
        0.08 + r() * 0.21,
        0.05 + r() * 0.19,
        0.11 + r() * 0.22,
        r() < 0.5 ? '#96603e' : '#cd9e6b',
        stone,
        r() * 3,
      );
      if (r() < 0.54)
        for (let i = -1; i < 2; i++)
          p.add(
            i * 0.12,
            0.17,
            d * 0.5,
            0.16,
            0.44 + r() * 0.35,
            0.11,
            i ? '#9b983e' : '#5b702e',
            stone,
            0,
            -i * 0.48,
          );
    }
  }
  for (let s of [646, 985, 1453, 1632, 1812, 2146, 2286, 2595, 2730, 2788, 2901]) {
    const { add } = place(s, width(s) - 0.43);
    add(0, 0.037, 0, 1.41, 0.02, 3.3, '#815133', disc, 0.08);
    add(0, 0.051, 0, 1.07, 0.014, 2.8, '#948776', disc, 0.12);
    add(0, 0.062, 0.31, 0.37, 0.01, 1.22, '#c9bca1', disc, 0.23);
  }
  for (let s = 357; s < total - 55; s += 4.5) {
    if ((s > 600 && s < 850) || (s > 1080 && s < 1270)) continue;
    const side = r() < 0.5 ? -1 : 1,
      q = offset(s, (width(s) + 3 + r() * 3) * side);
    if (nearJunction(q.x, q.z)) continue;
    const { add } = tile(q.x, q.z, q.yaw);
    for (let i = 0; i < 5; i++)
      add(
        r() * 1.2,
        0.29,
        r() * 3,
        0.62 + r(),
        0.41 + r() * 0.91,
        1.5,
        i % 2 ? '#74862f' : '#536e36',
        stone,
        r() * 3,
      );
  }
  for (const { b } of cells.values()) b.finish();
  return (s: number) => {
    const p = sample(s);
    for (const c of cells.values()) c.group.visible = (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 325 ** 2;
  };
}
