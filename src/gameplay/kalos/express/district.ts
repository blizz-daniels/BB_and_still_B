import {exterior} from '../models/facades';
import * as T from 'three';
import { batch, plant, pole, cube, stone, disc } from '../street';
import { paveNetwork } from '../kerbs';
import { plots as finance, trees as avenues } from '../finance/land';
import { towers } from '../finance/glass';
import { architecture } from '../finance/architecture';
import { sedan } from '../finance/bridges';
import { lake, plots, trees } from '../estates/land';
import { home, silhouette, green, ivory, night, brass } from '../estates/homes';
import { entry, gate, urban, X, Z, path, sample, town, nearJunction } from './route';
import { paintStreets } from '../../../world/kalagun-surface';
import { elevation, plots as homes, atHome, home as base, inShop, shop } from '../../../world/kalagun';
import { sign } from '../../kalagun/geometry';
import { forest, place, seeded, type Tile } from './forest';
import data from './kerbs.json';
import capture from './arrival.json';
import type { XY } from '../roads';

// Paint both surveyed approaches once, then use independent world tiles for visibility.
function surface(
  scene: T.Scene,
  left: number,
  top: number,
  w: number,
  d: number,
  compact: boolean,
  local = false,
) {
  const canvas = document.createElement('canvas'),
    rand = seeded(top);
  const scale = local ? (compact ? 2 : 3) : compact ? 0.65 : 1.25;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(d * scale);
  const c = canvas.getContext('2d')!;
  c.scale(canvas.width / w, canvas.height / d);
  c.translate(-left, -top);
  c.fillStyle = local ? '#a08b52' : '#84915b';
  c.fillRect(left, top, w, d);
  for (let i = 0; i < 7900; i++) {
    c.beginPath();
    c.fillStyle = i % 2 ? '#33582727' : '#e8bd7733';
    c.arc(left + rand() * w, top + rand() * d, rand() ** 2 * (local ? 9 : 36) + 1, 0, Math.PI * 2);
    c.fill();
  }
  if (!local) {
    c.beginPath();
    for (const [x, z] of lake) c.lineTo(x, z);
    c.closePath();
    c.lineWidth = 7;
    c.strokeStyle = '#dab378';
    c.stroke();
    c.fillStyle = '#2a9294';
    c.fill();
    for (const p of [...plots, ...finance]) {
      c.save();
      c.translate(p.x, p.z);
      c.rotate(-p.yaw);
      c.fillStyle = p.kind === 'villa' ? '#8ba365' : '#b4a38d';
      c.fillRect(-p.w / 2 - 4, -p.d / 2 - 4, p.w + 8, p.d + 8);
      c.restore();
    }
  } else {
    c.fillStyle = '#bf9869';
    c.fillRect(X + 208, Z + 358, 68, 65);
    c.fillStyle = '#c7a574';
    c.fillRect(X + 218, Z + 380, 44, 18);
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (!local)
    for (const edge of [true, false])
      for (const r of urban) {
        c.lineWidth = r.w + (edge ? 5.9 : 0.39);
        c.strokeStyle = edge ? (local ? '#c09760' : '#c2b398') : '#525559';
        c.beginPath();
        for (const [x, z] of r.v) c.lineTo(x, z);
        c.stroke();
      }
  if (local) {
    c.save();
    c.translate(X, Z);
    paintStreets(c);
    c.restore();
    c.fillStyle = '#c39f74';
    c.fillRect(gate[0] - 7, gate[1] - 0.2, 12, 17);
    for (let i = 0; i < 600; i++) {
      c.fillStyle = i % 2 ? '#7d664a4f' : '#e2bf9333';
      c.beginPath();
      c.ellipse(
        X + rand() * 292,
        Z + 380 + rand() * 25,
        0.23 + rand(),
        0.08 + rand() * 0.32,
        0,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 2;
  const material = new T.MeshLambertMaterial({ map });
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const n = local ? (compact ? 12 : 20) : 1;
      const g = new T.PlaneGeometry(w / 8, d / 8, n, n);
      g.rotateX(-Math.PI / 2);
      g.translate(left + ((i + 0.5) * w) / 8, -0.016, top + ((j + 0.5) * d) / 8);
      const uv = g.attributes.uv!;
      const position = g.attributes.position!;
      for (let k = 0; k < uv.count; k++) {
        uv.setXY(k, (i + uv.getX(k)) / 8, 1 - (j + 1 - uv.getY(k)) / 8);
        if (local) position.setY(k, elevation(position.getX(k) - X, position.getZ(k) - Z) - 0.016);
      }
      if (local) g.computeVertexNormals();
      const obj = new T.Mesh(g, material);
      obj.receiveShadow = true;
      scene.add(obj);
    }
}
// Unpack the campaign compound and shop in local metres. The camera, road survey and
// meshes use the same Kalagun origin, with no duplicate walls, doors or physics bodies.
function arrival(scene: T.Scene) {
  const bytes = Uint8Array.from(atob(capture), (s) => s.charCodeAt(0)),
    v = new DataView(bytes.buffer);
  const n = v.getUint32(0, true),
    first = 4 + n * 9,
    count = (bytes.length - first) / 2;
  const position = new Float32Array(count * 3),
    rgb = new Float32Array(count * 3),
    color = new T.Color();
  for (let i = 0; i < count; i++) {
    const off = 4 + v.getUint16(first + 2 * i, true) * 9;
    position[i * 3] = v.getInt16(off, true) / 1000;
    position[i * 3 + 1] = v.getInt16(off + 2, true) / 1000;
    position[i * 3 + 2] = v.getInt16(off + 4, true) / 500;
    color.setHex(v.getUint32(off + 5) & 0xffffff).toArray(rgb, 3 * i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(position, 3));
  g.setAttribute('color', new T.BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  const obj = new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  obj.position.set(X + 240, 0, Z + 395);
  obj.castShadow = obj.receiveShadow = true;
  scene.add(obj);
  const p = atHome(4.48, 12.7),
    market = inShop(2.73, 9.8);
  sign(scene, 'NEW HAVEN', '12    /    ROAD 8', X + p.x, 1.25, Z + p.z, 2.5, base.yaw);
  sign(scene, 'MOMMY TWINS', 'PROVISIONS   •   7 AM – 8 PM', X + market.x, 3.48, Z + market.z, 5.6, shop.yaw);
}
function neighbourhood(tile: Tile) {
  const rand = seeded(4567);
  for (const p of homes) {
    if (p.x > 388) continue;
    const b = tile(X + p.x, Z + p.z, p.side === 1 ? 0 : Math.PI),
      h = p.n * 3.15,
      c = ['#f0bb80', '#bd6946', '#ead7ac', '#bdc886', '#b0c9be', '#d3a681'][p.template % 6]!;
    exterior(b,p.w,p.d,h,p.template,'haven');
    b.add(0, h / 2, 0, p.w, h, p.d, c);
    b.add(0, h + 0.19, 0, p.w + 0.94, 0.38, p.d + 0.8, p.template % 2 ? '#704037' : '#56696b');
    const f = p.d / 2;
    for (let j = 0; j < p.n; j++) {
      b.add(0, 3.15 * j + 3, 0, p.w + 0.23, 0.23, p.d + 0.21, ivory);
      for (const i of [-1, 1]) {
        b.add(i * p.w * 0.28, 1.58 + 3.15 * j, f + 0.1, 1.62, 1.34, 0.23, night);
        b.add(i * (p.w * 0.5 + 0.02), 1.7 + 3.15 * j, 0, 0.14, 1.33, p.d * 0.48, night);
        for (let m = -2; m <= 2; m++)
          b.add(i * p.w * 0.28 + m * 0.28, 1.58 + 3.15 * j, f + 0.24, 0.044, 1.35, 0.07, ivory);
      }
    }
    b.add(0, 1.17, f + 0.08, 1.5, 2.34, 0.19, '#553a26');
    if (Math.abs(p.z - 378) < 60 && p.x < 285) {
      const color = p.template % 2 ? green : '#953c25';
      b.add(0, 2.8, f + 0.8, p.w + 0.31, 0.25, 1.93, color);
      b.sign(p.name, 0, 2.84, f + 1.8, Math.min(8, p.w), 1.12, color);
      for (const i of [-1, 1]) b.add(i * (p.w * 0.5 - 0.22), 1.41, f + 1.51, 0.09, 2.82, 0.1, night);
    }
    if (rand() > 0.52) b.add(0, h + 1, 0, 1.86, 1.8, 1.86, '#212b2c', disc);
  }
  // Old compounds and market stalls before the dense New Haven grid.
  for (let j = 0; j < 7; j++) {
    const x = 18 + j * 14.6,
      z = 314 + x / 18;
    for (const side of [1, -1]) {
      const b = tile(X + x, Z + z + side * (19 + rand() * 5), side > 0 ? Math.PI - 0.055 : -0.055);
      exterior(b,11.2,12,4.1,j,'haven');
      b.add(0, 2.05, 0, 11.2, 4.1, 12, j % 2 ? '#d48c54' : '#d9be94');
      b.add(0, 4.38, 0, 12, 0.65, 13, '#87442c');
      b.add(0, 1.45, 6.12, 8.91, 2.86, 0.4, night);
      for (let k = 0; k < 8; k++)
        b.add(-4.35 + k * 1.23, 3.23, 7.23, 1.24, 0.22, 2.85, k % 2 ? ivory : green);
      if (j % 2 === 0) plant(b, -5, 8, 1.66, true);
    }
  }
  for (const [x, z] of [
    [230, 372],
    [257, 380],
    [235, 360],
    [212, 374],
    [232, 409],
    [225, 387],
    [168, 343],
    [202, 370],
    [267, 357],
    [175, 302],
  ] as XY[])
    plant(tile(X + x, Z + z), 0, 0, 1.3 + rand() * 0.45, x % 2 === 0);
  for (const [x, z] of [
    [216, 389],
    [230, 391],
    [258, 390],
  ] as XY[]) {
    const b = tile(X + x, Z + z);
    b.add(0, 3.31, 0, 0.17, 6.62, 0.17, '#725437', pole);
    b.add(0, 6.33, 0, 1.7, 0.13, 0.12, night);
  }
  for (let j = 0; j < 3; j++) {
    const b = tile(X + 256 + j * 0.53, Z + 383);
    b.add(0, 0.48, 0, 0.49, 0.96, 0.48, j % 2 ? green : '#b9822f', disc);
  }
  // Road 8 compound frontage and overhead service wires.
  for (const [x, z] of [
    [232, 381],
    [258, 379],
    [246, 357],
    [221, 369],
    [276, 363],
    [184, 345],
    [157, 380],
    [159, 302],
    [131, 348],
  ] as XY[]) {
    const b = tile(X + x, Z + z);
    plant(b, 0, 0, 1.25 + rand() * 0.6, x === 232 || x === 258);
    for (let j = 0; j < 4; j++)
      b.add(-1.6 + j, 0.55, 0.7, 2.2, 1.9, 2.32, j % 2 ? '#60823c' : '#537039', stone, j);
  }
  for (const k of [0, 1, 2])
    for (let j = 0; j < 14; j++) {
      const f = (j + 0.5) / 14,
        b = tile(X + 230 + f * 28, Z + 391 - f + k * 0.41);
      b.add(
        0,
        6.32 - 1.28 * f * (1 - f),
        0,
        2.06,
        0.036,
        0.036,
        '#302e22',
        cube,
        0.036,
        (1.28 * (2 * f - 1)) / 28,
      );
    }
  for (const x of [229, 255]) {
    const b = tile(X + x, Z + 378);
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.add(i * 1.1, 2.4, j * 1.1, 0.13, 4.8, 0.13, night);
    b.add(0, 4.85, 0, 2.72, 0.21, 2.72, night);
    b.add(0, 5.97, 0, 2.19, 2.23, 2.19, '#1a333b', disc);
    for (let i = 0; i < 6; i++) b.add(0, 5.16 + i * 0.32, 0, 2.23, 0.058, 2.23, '#354445', disc);
  }
  for (let i = 0; i < 7; i++) {
    const q = tile(X + 157 + 4.18 * i, Z + 340);
    exterior(q,3,3,2.7,i,'owu',0,0,true);
    q.add(0, 1.37, 0, 3, 2.7, 3, '#cf9163');
    q.add(0, 2.9, 0, 3.8, 0.32, 4, i % 2 ? green : '#953c25');
  }
  for (const side of [1, -1])
    for (let j = 0; j < 4; j++) {
      const q = tile(X + 25 + j * 25, Z + 314 + (25 + j * 25) / 18 + side * 10.58, Math.PI / 2 - 0.055);
      if (j === 2) sedan(q, 0, 0, 0, side === 1 ? 0 : 3);
      else {
        q.add(0, 1.36, 0, 0.11, 2.71, 0.11, '#6a4d30', pole);
        q.add(0, 2.81, 0, 3.4, 0.66, 3.4, j % 2 ? green : '#b8502e', disc);
        q.add(0, 0.68, 0, 1.19, 1.17, 2.1, '#a36634');
        for (let k = 0; k < 5; k++)
          q.add(0, 1.36, -0.85 + k * 0.38, 0.86, 0.38, 0.49, k % 2 ? '#ce8e19' : '#7d9831', stone);
      }
    }
  const b = tile(X + 214, Z + 395.2, Math.PI);
  b.add(0, 1.58, 0, 0.11, 3.16, 0.11, night, pole);
  b.sign('ROAD 8', 0, 2.95, 0.09, 3.3, 0.84, green);
  sedan(tile(X + 250, Z + 382, -0.42), 0, 0, 0, 4);
}
export function district(scene: T.Scene, compact = false, software = false) {
  surface(scene, 6480, 950, 2080, 1900, compact);
  surface(scene, 6480, 2850, 2080, 1900, compact);
  surface(scene, X, 3930, 670, 690, compact, true);
  paveNetwork(scene, data.city, true);

  const cells = new Map<number, { group: T.Group; b: ReturnType<typeof batch>; x: number; z: number }>();
  const tile: Tile = (x, z, a = 0) => {
    const i = Math.floor(x / 96),
      j = Math.floor(z / 96),
      id = i * 100 + j;
    if (!cells.has(id)) {
      const group = new T.Group();
      scene.add(group);
      cells.set(id, { group, b: batch(group), x: i * 96 + 48, z: j * 96 + 48 });
    }
    const b = cells.get(id)!.b;
    b.set(x, z, a, false, x >= X ? elevation(x - X, z - Z) : undefined);
    return b;
  };
  const corridor = path.filter((_, i) => i % 9 === 0);
  const near = (x: number, z: number, d: number) =>
    corridor.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < d * d);
  const glass = towers(scene);
  for (const p of finance) {
    if (!near(p.x, p.z, software ? 154 : compact ? 213 : 300)) continue;
    const b = tile(p.x, p.z, p.yaw);
    if (!p.name && !near(p.x, p.z, compact ? 64 : 110)) silhouette(b, p);
    else architecture(p, b, glass);
  }
  glass.finish();
  for (const p of plots) {
    if (!near(p.x, p.z, compact ? 174 : 250)) continue;
    const b = tile(p.x, p.z, p.yaw);
    if (!p.name && !near(p.x, p.z, compact ? 56 : 106)) silhouette(b, p);
    else home(b, p);
  }
  for (const p of [...avenues, ...trees])
    if (near(p.x, p.z, compact ? 94 : 174)) plant(tile(p.x, p.z), 0, 0, p.size, p.palm);
  for (let i = 0; i < 17; i++) {
    const b = tile(7106 + i * 8.1, 1454);
    if (i % 4 === 1) plant(b, 0, 0, 1.58, true);
  }
  for (let s = 16; s < entry; s += 31) {
    const p = sample(s);
    if (
      nearJunction(p.x, p.z) ||
      urban.some((r) =>
        r.v.some(
          ([x, z], i) =>
            i % 3 === 0 &&
            Math.hypot(p.x - x, p.z - z) < 13 &&
            Math.abs(Math.sin(p.yaw - Math.atan2(x - r.v[0]![0], z - r.v[0]![1]))) > 0.45,
        ),
      )
    )
      continue;
    for (const side of [-1, 1]) {
      const q = place(tile, s, (s < 420 ? 8 : s < 1480 ? 9 : s < 2290 ? 11 : 8.7) * side);
      q.add(0, 3.47, 0, 0.16, 6.94, 0.16, night, pole);
      q.add(-1.26 * side, 6.91, 0, 2.58, 0.16, 0.18, night);
      q.add(-2.14 * side, 6.81, 0, 1.01, 0.19, 0.41, ivory);
    }
  }
  for (const [s, text] of [
    [362, 'KALAGUN    →'],
    [1950, 'MEGA PARK    ←'],
    [2981, 'EASTERN RING    ←'],
    [3566, 'KALAGUN    ↑'],
  ] as const) {
    const q = place(tile, s, -10, Math.PI);
    q.add(0, 3.88, 0, 0.29, 7.76, 0.32, night, pole);
    q.add(-4.85, 7.7, 0, 10.28, 0.29, 0.42, night);
    q.sign(text, -5.46, 7.15, 0.32, 10.5, 2.11, green);
  }
  const arch = place(tile, town - 14, 0, Math.PI);
  for (const side of [-1, 1]) {
    arch.add(side * 9.4, 4.2, 0, 2.5, 8.4, 3.21, '#984729');
    arch.add(side * 9.4, 4, 1.74, 1.8, 8.21, 0.3, ivory);
    for (let j = 0; j < 4; j++)
      arch.add(side * 9.4, 1.35 + j * 1.64, 1.93, 0.81, 0.81, 0.22, j % 2 ? green : brass, cube, 0, 0.785);
    arch.add(side * 9.4, 9, 0, 3.32, 1.16, 3.62, green);
    arch.add(side * 9.4, 10.31, 0, 1.88, 1.88, 1.88, brass, stone);
    for (let i = 1; i <= 5; i++) plant(arch, side * (11 + i * 5), -1, 1.67 + i * 0.084, true);
  }
  arch.add(0, 7.7, 0, 18, 3.47, 1.21, green);
  arch.add(0, 9.45, 0, 18, 0.27, 1.72, brass);
  arch.sign('W E L C O M E    T O', 0, 8.79, 0.64, 8, 0.83, green);
  arch.sign('K A L A G U N', 0, 7.21, 0.65, 14.2, 2.12, green);
  neighbourhood(tile);
  arrival(scene);
  const animate = forest(scene, tile, compact, software);
  const chunks = Array.from(cells.values(), ({ b, x, z, group }) => {
    b.finish();
    return { x, z, group };
  });
  cells.clear();
  return (s: number, t: number) => {
    const p = sample(s);
    animate(t);
    const view = software ? 237 : compact ? 335 : 450;
    for (const c of chunks) c.group.visible = (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < view * view;
  };
}
