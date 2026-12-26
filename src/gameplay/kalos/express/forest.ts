import * as T from 'three';
import { batch, disc, pole, stone, cube, plant, type Batch } from '../street';
import { sedan } from '../finance/bridges';
import { entry, hold, pauseAt, river, town, offset, width, sample } from './route';
export type Tile = (x: number, z: number, a?: number) => Batch;
const gold = '#ffbb42',
  pine = '#105547',
  cream = '#fff0c7',
  dark = '#253b40',
  steel = '#a3aa9e';
export function seeded(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function place(tile: Tile, s: number, d: number, angle = 0) {
  const p = offset(s, d);
  return tile(p.x, p.z, p.yaw + angle);
}
function bank(s: number, d: number) {
  const l = Math.abs(d),
    side = Math.sign(d);
  const hill = Math.max(0, Math.min(1, (l - 21) / 48));
  const ridge =
    4.7 +
    3.2 * Math.sin(s * 0.022 + side) +
    3.1 * Math.sin(0.07 * l + s * 0.013) +
    14 * Math.exp(-(((s - river - 250) / 110) ** 2));
  const channel = Math.max(0, Math.min(1, (103 - Math.abs(s - river)) / 36));
  return -0.16 + hill * ridge - channel * (11 + hill * ridge);
}
// Independent strips share the same cross-section samples, including the two bridge abutments.
function roadbed(scene: T.Scene) {
  const step = 4,
    sections = Math.ceil((town - entry) / step);
  for (let start = 0; start < sections; start += 32) {
    const xyz: number[] = [],
      rgb: number[] = [];
    const tint = new T.Color();
    function ribbon(
      s: number,
      t: number,
      l: number,
      r: number,
      y: number,
      col: string,
      terrain = false,
      edge = false,
    ) {
      tint.set(col);
      for (const [u, d0] of [
        [s, l],
        [s, r],
        [t, r],
        [s, l],
        [t, r],
        [t, l],
      ] as [number, number][]) {
        const d = edge ? (d0 * width(u)) / 10.5 : d0,
          p = offset(u, d);
        xyz.push(p.x, terrain ? bank(u, d) : y, p.z);
        rgb.push(tint.r, tint.g, tint.b);
      }
    }
    for (let j = start; j < Math.min(start + 32, sections); j++) {
      const s = entry + j * step,
        t = Math.min(town, s + step);
      const bridge = Math.abs((s + t) / 2 - river) < 91;
      ribbon(s, t, -10.5, 10.5, 0, '#494e50', false, true);
      for (const side of [-1, 1]) {
        const d = (v: number) => v * side;
        ribbon(s, t, d(8.4), d(10.5), 0.004, '#626465', false, true);
        ribbon(s, t, d(8.25), d(8.44), 0.012, cream, false, true);
        if (s > entry + 65 && s < town - 90) {
          ribbon(s, t, d(1.22), d(1.41), 0.011, gold, false, true);
          if (j % 3 === 0) ribbon(s, t, d(4.76), d(4.95), 0.012, cream, false, true);
        } else if (j % 3 === 0) ribbon(s, t, -0.085, 0.085, 0.01, cream);
        if (!bridge) ribbon(s, t, 0, d(16), -0.09, Math.abs(s - river - 250) < 105 ? '#b67e4f' : '#a87e4e');
        const profile = [0, 16, 22, 36, 56, 82, 119, 168, 234, 311];
        for (let k = 1; k < profile.length; k++) {
          ribbon(
            s,
            t,
            d(profile[k - 1]!),
            d(profile[k]!),
            0,
            k <= 2
              ? '#76803f'
              : k <= 4 && s > river + 140 && s < river + 350
                ? '#ae6541'
                : k < 6
                  ? '#63813e'
                  : '#46673b',
            true,
          );
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
}
function gate(tile: Tile, scene: T.Scene) {
  const s = hold + 5,
    b = place(tile, s, 0, Math.PI);
  for (const side of [-1, 1]) {
    for (const d of [0, 4.46, 9.56]) {
      if (!d && side === 1) continue;
      const x = d * side;
      b.add(x, 0.18, 0, 1.16, 0.36, 18, cream);
      for (let i = -4; i <= 4; i++) b.add(x, 0.36, 1.87 * i, 1.19, 0.18, 1.73, i % 2 ? dark : gold);
      b.add(x, 1.54, 0, 1.47, 2.42, 3.47, pine);
      b.add(x, 2.11, 0, 1.5, 1.04, 3.5, '#324852');
      for (const z of [-1, 1]) b.add(x, 3.61, z * 1.69, 0.29, 6.6, 0.26, cream);
      b.add(x, 2.98, 0, 1.8, 0.42, 3.9, gold);
      b.add(x, 3.56, 1.98, 0.62, 0.68, 0.21, dark);
      b.add(x, 3.56, 2.12, 0.32, 0.32, 0.11, '#68fabe', stone);
    }
  }
  b.add(0, 6.9, 0, 25, 0.8, 11, pine);
  b.add(0, 7.4, 0, 25.5, 0.23, 11.45, gold);
  for (let i = -4; i <= 4; i++) b.add(i * 2.5, 6.39, 0, 0.19, 0.19, 10.1, cream);
  b.add(0, 7.78, 5.29, 20, 2.31, 0.52, pine);
  b.sign('KALOS EAST   •   TOLL PLAZA', 0, 7.82, 5.59, 19.8, 2.19, pine);
  for (let i = 0; i < 4; i++) {
    b.add(i * 4.5 - 6.75, 5.82, 5.6, 2.63, 1.05, 0.13, dark);
    b.sign(i < 2 ? '↓' : '0' + (i - 1) + '  ↓', i * 4.5 - 6.75, 5.82, 5.69, 2.6, 0.99, dark);
  }
  const p = offset(s - 0.8, -8.84),
    arm = new T.Group(),
    root = new T.Group();
  root.position.set(p.x, 1.13, p.z);
  root.rotation.y = p.yaw;
  root.add(arm);
  scene.add(root);
  const boom = batch(arm);
  boom.add(2.02, 0, 0, 4.05, 0.19, 0.14, cream);
  for (let i = 0; i < 5; i++) boom.add(0.56 + i * 0.74, 0, 0, 0.32, 0.201, 0.16, '#e54b35');
  boom.finish();
  return (t: number) => {
    const k = Math.max(0, Math.min(1, (t - pauseAt - 1.45) / 2.55));
    arm.rotation.z = k * k * (3 - 2 * k) * 1.52;
  };
}
function rest(tile: Tile, s: number, stop: boolean) {
  const b = place(tile, s, -29, Math.PI / 2);
  b.add(0, 0.014, 0, 92, 0.04, 39, '#bc8b5f');
  const roof = stop ? '#ae4728' : pine;
  b.add(0, 2.01, -4, 23, 4, 9, cream);
  b.add(0, 0.68, -4, 23.2, 1.4, 9.15, roof);
  b.add(0, 4.43, -4, 26, 0.81, 12, roof);
  b.add(0, 2.94, 1.9, 25, 0.34, 4.8, roof);
  for (let i = -2; i <= 2; i++) {
    b.add(i * 4.4, 1.63, 0.6, 3.34, 2.41, 0.17, dark);
    b.add(i * 4.4, 1.16, 2.31, 3.56, 0.82, 1.11, stop ? gold : pine);
    b.add(i * 4.4 - 1.97, 1.5, 3.96, 0.19, 3, 0.19, cream);
    if (stop)
      for (let j = -4; j <= 4; j++)
        b.add(
          i * 4.4 + 0.36 * j,
          1.74,
          2.31,
          0.43,
          0.38,
          0.5,
          ['#947a15', '#eda53a', '#568940'][Math.abs(j) % 3]!,
          stone,
        );
  }
  b.sign(stop ? 'PALM BEND   •   FRUIT & SUYA' : 'FOREST RANGERS', 0, 3.96, 2.33, 21.8, 1.63, roof);
  for (const x of [-21, 19, 25]) sedan(b, x, 0, 6, stop ? 0 : 3);
  if (!stop) {
    for (let i = 0; i < 4; i++) b.add(-15 + (i % 2) * 4, 7, -4 + Math.floor(i / 2) * 4, 0.34, 14, 0.34, dark);
    b.add(-13, 12, -2, 6, 0.58, 6, cream);
    b.add(-13, 13.41, -2, 4.9, 2.4, 4.9, pine);
    b.add(-13, 14.12, -2, 4.94, 1.36, 4.94, '#385864');
    b.add(-13, 15.2, -2, 6.23, 0.71, 6.23, gold);
    b.add(-13, 18, -2, 0.12, 6, 0.12, steel, pole);
  } else
    for (let i = 0; i < 4; i++) {
      b.add(-10 + i * 6, 1.43, 8, 0.12, 2.86, 0.12, dark, pole);
      b.add(-10 + i * 6, 2.89, 8, 4.78, 0.66, 4.78, i % 2 ? gold : pine, disc);
    }
}
export function forest(scene: T.Scene, tile: Tile, compact: boolean, software: boolean) {
  roadbed(scene);
  const rand = seeded(576),
    move = gate(tile, scene);
  const forestColors = [
    '#2f683a',
    '#407936',
    '#5b8639',
    '#50833d',
    '#316840',
    '#265939',
    '#75933a',
    '#4d7728',
  ];
  const soil = ['#7d8d38', '#8d9e3e', '#5c802c', '#64873c', '#5b752a'];
  const restA = entry + 790,
    restB = river + 554;
  rest(tile, restA, false);
  rest(tile, restB, true);
  const bend = sample(river);
  // The water and both banks sit below the continuous bridge deck.
  const water = tile(bend.x, bend.z, bend.yaw);
  // Smaller water panels keep the haze continuous on the software path.
  for (let i = -13; i <= 13; i++)
    for (let j = -4; j <= 4; j++) water.add(i * 22, -7.91, j * 21, 22.04, 0.45, 21.04, '#297f81');
  for (let i = 0; i < 510; i++)
    water.add(
      (rand() - 0.5) * 432,
      -7.66,
      (rand() - 0.5) * 145,
      rand() * 9 + 0.6,
      0.052,
      0.4 + rand() * 0.5,
      i % 3 ? '#57a7a0' : '#a0cead',
    );
  for (let i = 0; i < 4; i++) {
    const x = (i % 2 ? 1 : -1) * (39 + rand() * 55),
      z = rand() * 78 - 39;
    water.add(x, -7.36, z, 8.8, 0.8, 1.91, i % 2 ? '#d07136' : gold, disc);
    water.add(x, -6.94, z, 6.89, 0.18, 1.44, dark, disc);
    water.add(x, -6.51, z, 2.7, 1.35, 1.39, cream);
    water.add(x, -5.77, z, 3.22, 0.22, 1.82, pine);
  }
  for (let s = entry + 1.5; s < town; s += 3) {
    const q = place(tile, s, 0);
    const onBridge = Math.abs(s - river) < 92;
    if (s > entry + 72 && s < town - 103) {
      q.add(0, 0.39, 0, 1.23, 0.78, 3.08, '#beb9a4');
      q.add(0, 0.86, 0, 0.75, 0.23, 3.09, '#eee2c3');
      if (Math.floor(s / 3) % 3 === 0) q.add(0, 0.73, 0, 1.3, 0.13, 0.52, gold);
    }
    if (onBridge) {
      q.add(0, -0.74, 0, 22.6, 1.4, 3.12, '#6b766e');
      if (Math.floor(s / 3) % 6 === 0) {
        q.add(0, -1.84, 0, 22.4, 1.5, 2.14, '#cdc5a9');
        for (const side of [-1, 1]) q.add(side * 7, -5.3, 0, 2.75, 8, 2.75, '#aaa395', pole);
      }
    }
    for (const side of [-1, 1]) {
      if (side < 0 && (Math.abs(s - restA) < 53 || Math.abs(s - restB) < 53)) continue;
      const x = side * (width(s) - 0.15);
      q.add(x, 0.49, 0, 0.15, 0.94, 0.18, steel);
      q.add(x, 0.71, 0, 0.18, 0.32, 3.11, onBridge ? gold : steel);
      if (onBridge) q.add(x, 1.16, 0, 0.17, 0.18, 3.11, cream);
      if (Math.floor(s / 3) % 3 === 1)
        q.add(x, 0.96, 0, 0.21, 0.18, 0.12, side === 1 ? '#e74d2a' : '#ffffca');
    }
  }
  for (let s = entry + 84; s < town - 108; s += 61) {
    if (Math.abs(s - hold) < 30) continue;
    const q = place(tile, s, 0);
    q.add(0, 5.6, 0, 0.19, 11.2, 0.19, dark, pole);
    q.add(0, 11.15, 0, 7.6, 0.19, 0.21, dark);
    for (const side of [-1, 1]) q.add(side * 3.64, 11, 0, 1.73, 0.23, 0.84, cream);
  }
  // A layered verge of red soil, flowering shrubs and broadleaf crowns.
  for (const side of [-1, 1]) {
    for (let layer = 0; layer < 6; layer++) {
      let s = entry - 26;
      while (s < town + 24) {
        const step = [1.7, 5.1, 6.6, 9.8, 13, 19][layer]!;
        s += step * (0.55 + rand() * 0.94);
        const d = side * ([13, 19, 29, 43, 67, 103][layer]! + rand() * (layer === 0 ? 3 : layer * 3 + 4));
        if (
          Math.abs(s - river) < 100 ||
          (side < 0 && Math.min(Math.abs(s - restA), Math.abs(s - restB)) < 50 && Math.abs(d) < 53)
        )
          continue;
        if (Math.abs(s - hold) < 18 && layer < 2) continue;
        const v = rand(),
          size = rand(),
          shade = forestColors[Math.floor(rand() * forestColors.length)]!;
        if ((software || compact) && layer === 0 && v < 0.4) continue;
        const q = place(tile, s, d),
          y = bank(s, d) - 0.44;
        if (!layer) {
          const h = size * 1.57 + 0.72;
          q.add(0, y + 0.49, 0, h * 1.96, h * 1.67, h * 2.78, soil[Math.floor(v * 5)]!, stone, v * 6);
          if (v < 0.24)
            q.add(0.36, y + h * 0.73, 0, 0.72, 0.68, 0.82, v < 0.08 ? '#ecac34' : '#cf532f', stone);
          if (v > 0.83)
            for (let i = 0; i < 4; i++)
              q.add(0, y + 0.78, i * 0.23, 0.097, 2.38, 0.18, '#b8af49', cube, i * 0.38, i * 0.19 - 0.32);
        } else {
          const h = 7 + size * 10 + layer * 1.77,
            w = 5.85 + size * 5 + layer * 1.25;
          if (layer === 1 && v < 0.26) {
            plant(q, 0, 0, 1.64 + size * 1.23, true);
            continue;
          }
          q.add(
            0,
            y + h * 0.47,
            0,
            0.37 + size * 0.39,
            h,
            0.4 + size * 0.34,
            '#59412a',
            layer < 3 ? pole : cube,
            0,
            (v - 0.5) * 0.11,
          );
          if (layer < 3) {
            for (const k of [-1, 1]) {
              q.add(k * 1.21, y + h * 0.73, 0, 0.3, h * 0.39, 0.29, '#68472d', pole, 0, -k * 0.46);
              q.add(
                k * 2.15,
                y + h * 0.85,
                -1,
                w * 0.87,
                w * 0.68,
                w * 0.9,
                k === 1 ? shade : '#33622f',
                stone,
                v * 4,
              );
            }
            if (v < 0.57) q.add(0, y + 1.17, 0, 6, 5, 7, '#385b25', stone, v);
          }
          q.add(0, y + h, 0, w * 1.29, w, w * 1.32, shade, stone, v * 5);
          if (layer < 5)
            q.add(
              -1.6,
              y + h + 1.34,
              2,
              w * 0.89,
              w * 0.68,
              w,
              v > 0.54 ? '#699937' : '#508034',
              stone,
              v * 2,
            );
          if (layer === 1) {
            q.add(-side * 1.82, 0.026, 0, 10, 0.047, 12, '#687039', stone, v);
            q.add(-side * 2, 2.15, 0, 6, 5.62, 6.8, '#345527', stone, v);
            if (size > 0.43) {
              q.add(-side * 4.15, h * 0.74, 0, 9.9, 7.24, 9.38, v > 0.63 ? '#2b5436' : '#466c27', stone, v);
              q.add(-side * 2.9, h * 0.68, 0, 0.39, 7.55, 0.48, '#58462e', pole, 0, side * 0.86);
            }
          }
        }
      }
    }
  }
  // Low undergrowth closes gaps below the tall trees. Keep the river and lay-bys open.
  for (const k of [-1, 1])
    for (let s = entry + 5; s < town; s += 4 + rand() * 5) {
      if (Math.abs(s - river) < 91 || (k < 0 && Math.min(Math.abs(s - restA), Math.abs(s - restB)) < 54))
        continue;
      const d = k * (18 + rand() * 12),
        b = place(tile, s, d);
      b.add(0, 2.6, 0, 11.5, 7 + rand() * 7, 13, rand() < 0.5 ? '#315627' : '#386934', stone, rand() * 5);
      if (rand() < 0.42) {
        for (let j = -1; j < 2; j++)
          b.add(-k * 5, 2.2, j * 2, 3.62, 5 + rand() * 2, 4.4, j ? '#507c39' : '#69913a', stone, j);
      }
    }
  // Riparian groves follow the top of the sloped banks on both shores.
  for (const side of [-1, 1])
    for (let i = -19; i <= 19; i++) {
      if (Math.abs(i) < 2) continue;
      const d = i * 9,
        s = river + side * (108 + rand() * 11);
      const b = place(tile, s, d);
      b.add(0, bank(s, d) + 3, 0, 16, 10, 19, '#417032', stone, i);
      b.add(0, bank(s, d) + 10, 0, 12, 14, 14, '#34663a', stone, i);
    }
  // Departure and welcome signs face approaching traffic.
  for (const [s, text] of [
    [entry + 106, 'KALAGUN    ↑'],
    [entry + 405, 'FOREST RESERVE'],
    [river - 108, 'RIVER CROSSING'],
    [town - 153, 'NEW HAVEN    ↑'],
  ] as const) {
    const q = place(tile, s, 0, Math.PI);
    q.add(11.85, 4.27, 0, 0.39, 8.54, 0.39, dark, pole);
    q.add(5.8, 8.26, 0, 12.52, 0.33, 0.35, dark);
    q.add(5.38, 7.57, 0.25, 10.64, 2.36, 0.29, pine);
    q.sign(text, 5.38, 7.57, 0.44, 10.56, 2.12, pine);
  }
  for (let s = entry + 347; s < town - 182; s += 192) {
    const q = place(tile, s, -12.04, Math.PI);
    q.add(0, 1.74, 0, 0.12, 3.48, 0.12, steel, pole);
    q.add(0, 3.02, 0, 1.66, 1.66, 0.16, '#ab3928');
    q.sign(s > town - 400 ? '50' : '100', 0, 3.02, 0.1, 1.51, 1.42, '#a33827');
  }
  return move;
}
