import * as T from 'three';
import { batch, plant, disc, stone, cube, pole, type Batch } from '../street';
import { ground } from '../civic/ground';
import { architecture as bank } from '../finance/architecture';
import { architecture as consulate } from '../civic/architecture';
import { towers } from '../finance/glass';
import { inApron } from '../../../world/emergency';
import { plots, edges, trees, neighbours, nearJunction, lake } from './land';
import { path, offset, sample, width, total, pauseAt } from './route';
import { silhouette, home, green, night, ivory, brass } from './homes';
import data from './curbs.json';

function finish(g: CanvasRenderingContext2D) {
  g.fillStyle = '#568645';
  g.fillRect(6456, 1859, 112, 103);
  for (let j = 0; j < 8; j++) {
    g.fillStyle = j % 2 ? '#77a44c' : '#659945';
    g.fillRect(6466 + j * 11, 1884, 11, 49);
  }
  g.strokeStyle = '#fff2cd';
  g.lineWidth = 0.45;
  g.strokeRect(6466, 1884, 88, 49);
  g.strokeRect(6466, 1897, 10, 23);
  g.strokeRect(6544, 1897, 10, 23);
  g.beginPath();
  g.arc(6510, 1908.5, 7, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = ivory;
  g.fillRect(6509.75, 1884, 0.5, 49);
  g.beginPath();
  for (const [x, z] of lake) g.lineTo(x, z);
  g.closePath();
  g.lineWidth = 12;
  g.strokeStyle = '#cba876';
  g.stroke();
  g.lineWidth = 4;
  g.strokeStyle = '#adc47a';
  g.stroke();
  const blue = g.createRadialGradient(7184, 1262, 37, 7184, 1262, 214);
  blue.addColorStop(0, '#197d88');
  blue.addColorStop(0.8, '#419f9c');
  blue.addColorStop(1, '#70c8b9');
  g.fillStyle = blue;
  g.fill();
  g.save();
  g.clip();
  g.fillStyle = '#cbffff51';
  for (let i = 0; i < 1600; i++)
    g.fillRect(7184 + 225 * Math.sin(i * 52), 1262 + 165 * Math.cos(i * 7), 2 + (i % 9), 0.55);
  g.restore();
  // Entry apron, turning court and the paved walk from the clubhouse to the water.
  g.fillStyle = '#ccb295';
  g.fillRect(7101, 1458, 94, 55);
  g.fillRect(7144, 1392, 15, 66);
  for (const z of [1664, 1732]) {
    const x = 6320;
    g.fillStyle = ivory;
    for (let i = 0; i < 13; i++) g.fillRect(x - 6.44 + i, z, 0.51, 3.8);
  }
  for (const x of [6370, 6540, 6810]) {
    g.fillStyle = ivory;
    for (let i = 0; i < 14; i++) g.fillRect(x, 1973 + i, 4, 0.46);
  }
}
const newRoof = new T.CylinderGeometry(0.08, 0.5, 1, 6);
const circle = new T.CylinderGeometry(0.5, 0.5, 1, 64);
type Tile = (x: number, z: number, yaw?: number) => Batch;
function commons(tile: Tile) {
  // Raised crown fountain inside the roundabout. The road remains outside the planting.
  const b = tile(7030, 1980),
    { add } = b;
  add(0, 0.21, 0, 52, 0.42, 52, '#538447', circle);
  add(0, 0.68, 0, 32, 1.04, 32, ivory, circle);
  add(0, 1.22, 0, 30, 0.16, 30, '#229d9c', circle);
  add(0, 2.06, 0, 8, 2.62, 8, night, circle);
  add(0, 3.68, 0, 9, 0.64, 9, brass, circle);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const x = Math.sin(a),
      z = Math.cos(a);
    add(x * 4, 7, z * 4, 1.48, i % 2 ? 7 : 10, 1.49, brass, pole);
    add(x * 4, i % 2 ? 10.57 : 12, z * 4, 1.52, 1.52, 1.52, '#ffda74', stone);
    add(x * 11, 2, z * 11, 0.16, 2.42, 0.16, '#9ae9f1', pole);
    for (let j = 0; j < 3; j++)
      add(
        x * (18.4 + j * 1.4),
        0.91,
        z * (18.4 + j * 1.4),
        3.22,
        1.51,
        3.78,
        j === 2 ? '#e38538' : '#80aa41',
        stone,
      );
  }
  add(0, 6, 0, 9.44, 0.65, 9.44, brass, circle);
  for (const x of [6466, 6554]) {
    const q = tile(x, 1908.5);
    for (const side of [-1, 1]) q.add(0, 1.3, side * 3.68, 0.16, 2.6, 0.16, ivory);
    q.add(0, 2.6, 0, 0.16, 0.15, 7.5, ivory);
    for (let z = -3.5; z <= 3.5; z += 0.5) q.add(x === 6466 ? -1 : 1, 1.27, z, 0.052, 2.56, 0.05, ivory);
  }
  for (let j = 0; j < 12; j++) {
    const x = 6457 + j * 9;
    const q = tile(x, 1957);
    plant(q, 0, -3, 1.65, j % 2 === 1);
    q.add(0, 0.64, 1, 4, 0.21, 1, '#955635');
    q.add(0, 1.08, 0.61, 4, 0.82, 0.12, '#955635');
    for (const s of [-1, 1]) q.add(s * 1.6, 0.35, 1, 0.19, 0.63, 0.91, night);
  }
  for (let j = 0; j < 10; j++) {
    const q = tile(6458 + j * 12, 1970);
    q.add(0, 1.28, 0, 0.49, 2.56, 0.49, ivory);
    if (j !== 4) {
      q.add(6, 0.39, 0, 12, 0.78, 0.29, green);
      for (let k = 0; k < 22; k++) q.add(0.5 + 0.51 * k, 1.28, 0, 0.09, 1.5, 0.08, night);
    }
  }
  const park = tile(6512, 1970);
  park.add(0, 3.2, 0, 13, 1.51, 0.49, green);
  park.sign('COMMUNITY PARK', 0, 3.24, 0.26, 12.6, 1.4, green);
  const boat = tile(7151, 1405);
  for (let i = 0; i < 42; i++) boat.add(0, 0.38, -i * 0.85, 6, 0.44, 0.8, '#a47246');
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) boat.add(2.9 * s, 0.75, -i * 6, 0.41, 1.54, 0.41, night, pole);
  for (let j = 0; j < 36; j++) {
    const [x, z] = lake[Math.floor((j * 96) / 36)]!;
    if (z > 1355 && x > 7080 && x < 7220) continue;
    plant(tile(x, z), 0, 0, 1.25 + (j % 3) * 0.23, j % 4 !== 0);
  }
  for (let i = 0; i < 4; i++) {
    const q = tile(7112 + i * 28, 1435);
    q.add(0, 1.29, 0, 0.13, 2.58, 0.13, night, pole);
    q.add(0, 2.61, 0, 4.8, 0.72, 4.8, i % 2 ? green : '#d37635', pole);
    q.add(0, 0.71, 0, 2, 0.16, 2, ivory, disc);
  }
}
function gate(tile: Tile) {
  const a = tile(7030, 2675);
  for (const s of [-1, 1]) {
    a.add(s * 11, 4.73, 0, 2.24, 9.46, 2, ivory);
    a.add(s * 11, 5, 1.04, 1.47, 8.82, 0.24, green);
    for (let j = 0; j < 4; j++) a.add(s * 11, 2.32 + j * 1.52, 1.23, 0.78, 0.78, 0.22, brass, cube, 0, 0.785);
    plant(a, 16 * s, 1, 1.68, true);
  }
  a.add(0, 8.13, 0, 25, 4.14, 1.51, night);
  a.add(0, 10.28, 0, 25.32, 0.31, 1.86, brass);
  a.sign('T H E   E S T A T E S', 0, 8.89, 0.78, 19, 2.21, night);
  a.sign('KALOS CAPITAL   /   08', 0, 7.05, 0.78, 10, 1.07, night);
  const b = tile(6320, 1596);
  b.add(0, 6.75, 0, 20.6, 2.12, 2, green);
  b.add(0, 8, 0, 21, 0.36, 2.37, brass);
  b.sign('AMARA GARDENS', 0, 6.8, 1.03, 15.4, 2, green);
  for (const s of [-1, 1]) {
    b.add(8.61 * s, 3.31, 0, 1.45, 6.62, 2, ivory);
    b.add(s * 23, 1.31, 0, 28, 2.61, 0.76, '#ecd29e');
    for (let j = 0; j < 7; j++) {
      b.add(s * (10 + 4 * j), 1.57, 0, 0.53, 3.14, 0.96, night);
      plant(b, s * (11 + 4 * j), -2, 1.21, true);
    }
  }
  b.add(0, 0.21, 0, 1.6, 0.42, 9, brass);
  b.add(0, 1.6, 0, 1.54, 3.16, 4, ivory);
  b.add(0, 2.05, 0, 1.64, 1.31, 4.09, '#285062');
  b.add(0, 3.06, 0, 2.23, 0.4, 4.6, night);
  b.sign('SECURITY', 0, 1.09, 2.11, 1.51, 0.46, green);
  const arm = new T.Group();
  arm.position.set(6320.89, 1.4, 1599);
  const boom = batch(arm);
  for (let i = 0; i < 10; i++) boom.add(i * 0.5 + 0.25, 0, 0, 0.5, 0.23, 0.2, i % 2 ? ivory : '#bf4727');
  boom.finish();
  b.add(0.89, 0.7, 3, 0.34, 1.4, 0.44, brass);
  return arm;
}
// A fixed route lets us choose detail once, with no transitions during a shot.
const corridor = path.filter((_, i) => i % 6 === 0);
function beside(x: number, z: number, r: number) {
  return corridor.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < r * r);
}
export function district(scene: T.Scene, compact = false, software = false) {
  ground(scene, { compact, left: 5040, top: 630, plots, edges, data, finish });
  const glass = towers(scene);
  const cells = new Map<number, { x: number; z: number; group: T.Group; b: Batch }>();
  function tile(x: number, z: number, a = 0) {
    const i = Math.floor(x / 119),
      j = Math.floor(z / 119),
      key = i * 100 + j;
    if (!cells.has(key)) {
      const group = new T.Group();
      scene.add(group);
      cells.set(key, { group, x: i * 119 + 59.5, z: j * 119 + 59.5, b: batch(group) });
    }
    const q = cells.get(key)!.b;
    q.set(x, z, a);
    return q;
  }
  for (const p of neighbours) {
    if (compact && !beside(p.x, p.z, software ? 210 : 320)) continue;
    const b = tile(p.x, p.z, p.yaw);
    if (p.x < 6100) consulate(b, p);
    else bank(p, b, glass);
  }
  glass.finish();
  for (const p of plots) {
    if (compact && !p.name && !beside(p.x, p.z, software ? 210 : 320)) continue;
    const b = tile(p.x, p.z, p.yaw);
    if (compact && !p.name && !beside(p.x, p.z, software ? 36 : 79)) silhouette(b, p);
    else home(b, p);
  }
  for (const t of trees) {
    if (compact && !beside(t.x, t.z, software ? 190 : 280)) continue;
    const b = tile(t.x, t.z);
    if (compact && !beside(t.x, t.z, software ? 27 : 79)) {
      b.add(0, 2 * t.size, 0, 0.36, 4 * t.size, 0.36, '#765239');
      b.add(0, 4 * t.size, 0, 6 * t.size, 5 * t.size, 6 * t.size, '#527941', stone);
    } else plant(b, 0, 0, t.size, t.palm);
  }
  commons(tile);
  const arm = gate(tile);
  scene.add(arm);
  for (let s = 11; s < total; s += 21) {
    const p = sample(s);
    if (nearJunction(p.x, p.z, 5) || Math.hypot(p.x - 7030, p.z - 1980) < 69) continue;
    for (const side of [-1, 1]) {
      const q = offset(s, (width(s) + 2.58) * side);
      if (inApron(q.x, q.z, 4) || Math.abs(q.z - 1596) < 9 || Math.abs(q.z - 2675) < 9) continue;
      const b = tile(q.x, q.z, q.yaw);
      if (s % 2 === 0) {
        b.add(0, 3.53, 0, 0.17, 7.06, 0.17, night, pole);
        b.add(-side * 0.94, 7, 0, 2.02, 0.13, 0.17, night);
        b.add(-side * 1.98, 6.94, 0, 0.87, 0.21, 0.51, ivory);
        b.add(0, 7.27, 0, 1.78, 0.13, 0.96, '#285062', cube, 0, -0.21);
        if (s % 4 === 0) {
          b.add(0.45 * side, 4.88, 0, 0.97, 1.9, 0.13, green);
          b.add(0.45 * side, 4.89, -0.09, 0.54, 0.54, 0.087, brass, cube, 0, 0.79);
        }
      } else plant(b, 0, 0, 1.24 + (s % 5) * 0.08, s % 3 !== 0);
    }
  }
  for (const [x, z, title, angle] of [
    [7019, 2620, 'CROWN CIRCLE', 0],
    [7019, 2095, '← CIVIC HEIGHTS', 0],
    [6353, 1970, 'AMARA GARDENS →', Math.PI / 2],
    [6330, 1218, 'LAKE CLUB →', 0],
    [6901, 1491, 'LAKE CLUB ←', Math.PI],
  ] as const) {
    const b = tile(x, z, angle);
    b.add(0, 1.85, 0, 0.19, 3.7, 0.19, night);
    b.add(0, 3.38, 0, 6.69, 1.41, 0.23, green);
    b.sign(title, 0, 3.38, 0.14, 6.47, 1.32, green);
  }

  // Paired sweeps of bougainvillea planted below the guardhouse sight lines.
  for (const side of [-1, 1])
    for (let j = 0; j < 8; j++) {
      const q = tile(6320 + side * (11 + j * 3.52), 1600);
      q.add(0, 0.34, 0, 3.47, 0.65, 2, ivory);
      for (let k = -2; k <= 2; k++) {
        q.add(k * 0.67, 0.93, 0, 1.61, 1.52, 1.97, '#518246', stone);
        q.add(k * 0.65, 1.57, 0.21, 0.97, 0.52, 0.95, j % 3 ? '#d6456c' : '#fe843d', stone, j);
      }
    }
  for (const side of [-1, 1])
    for (let z = 1540; z <= 1665; z += 13) {
      if (Math.abs(z - 1596) < 6) continue;
      const b = tile(6320 + side * 10.7, z);
      plant(b, 0, 0, 1.43, true);
      b.add(0, 0.18, 0, 2.84, 0.36, 2.84, ivory, disc);
      b.add(0, 0.41, 0, 2.57, 0.22, 2.57, '#608438', disc);
    }
  // Park the buses in the school yard, away from the through traffic.
  for (let j = 0; j < 2; j++) {
    const q = tile(6377 + j * 36, 1959, Math.PI / 2);
    q.add(0, 1.61, 0, 2.36, 2.54, 7.92, '#f1a32a');
    q.add(0, 2.07, 0, 2.44, 1, 8, night);
    for (let a = -3; a <= 3; a++) q.add(0, 2.07, a, 2.46, 1.03, 0.11, ivory);
    for (const k of [-1, 1]) q.add(0, 0.58, k * 2.65, 1.06, 2.62, 1.06, night, disc, 0, 1.57);
  }
  for (let i = 0; i < 55; i++) {
    const z = 1100 + i * 7.3;
    const b = tile(6938 + Math.sin(i * 0.28) * 6, z);
    if (i % 3 === 0) plant(b, 0, 0, 1.64, i % 2 === 0);
    b.add(0, 0.68, 0, 2.8, 1.47, 4.11, '#56823f', stone);
  }
  for (let j = 0; j < 40; j++) {
    const a = (2 * Math.PI * j) / 40,
      x = 7184 + 248 * Math.cos(a),
      z = 1262 + 189 * Math.sin(a);
    if (z > 1402 && x > 7065 && x < 7234) continue;
    plant(tile(x, z), 0, 0, 1.7 + (j % 3) * 0.2, j % 3 === 0);
  }
  for (let i = 0; i < 3; i++) {
    const q = tile(7092 + i * 26, 1320 - i * 18, 0.25 * i);
    q.add(0, 0.38, 0, 2.71, 0.7, 6.6, i === 0 ? green : ivory, disc);
    q.add(0, 3.94, 0, 0.11, 7.86, 0.11, night);
    for (let k = 0; k < 18; k++)
      q.add(0.09 * k, 7.56 - k * 0.35, 0, 0.185 * k + 0.12, 0.37, 0.11, i === 1 ? brass : ivory);
  }

  // Shelter the greens at the four approaches without obstructing the exits.
  for (const dx of [-1, 1])
    for (const dz of [-1, 1]) {
      for (let j = 0; j <= 8; j++) {
        const a = 0.31 + j * 0.12;
        const x = 7030 + dx * Math.cos(a) * 53.5,
          z = 1980 + dz * Math.sin(a) * 53.5;
        const q = tile(x, z);
        if (j % 2 === 1) plant(q, 0, 0, 1.44, true);
        for (let t = 0; t < 3; t++) {
          const w = Math.cos(a) * dx * (t + 1),
            d = Math.sin(a) * dz * (t + 1);
          q.add(w, 0.77, d, 3.51, 1.65, 3.42, '#538041', stone, t);
          q.add(w, 1.46, d, 1.54, 0.81, 1.51, j % 3 ? '#c64049' : '#efb13b', stone, t);
        }
      }
    }
  // Lined walk between the terrace and the jetty, with shaded pavilions.
  for (let j = 0; j < 16; j++) {
    const x = 6951 + j * 10,
      z = 1484 - Math.sin(j * 0.19) * 11;
    const q = tile(x, z);
    q.add(0, 0.025, 0, 10.4, 0.052, 6, '#cdaa7b', cube, 0.2 * Math.cos(j * 0.19));
    plant(q, 0, 5.9, 1.39, j % 3 !== 0);
    if (j % 5 === 0) {
      q.add(0, 0.26, -8, 8.41, 0.56, 7.7, '#a86d41');
      for (const i of [-1, 1])
        for (const k of [-1, 1]) q.add(3.57 * i, 2, -8 + 3.12 * k, 0.27, 4.17, 0.27, night);
      q.add(0, 4.74, -8, 12, 2.07, 12, green, newRoof);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      const x = 7030 + side * (16 + i * 2.6);
      const q = tile(x, 2675);
      q.add(0, 0.7, 0, 2.67, 1.42, 2.12, '#467745', stone);
      q.add(0, 1.43, 0, 2.11, 0.57, 1.62, i % 2 ? brass : '#bd4139', stone);
      if (i % 3 === 2) plant(q, 0, -2, 1.43, true);
    }
  }
  // Drop temporary matrices after packing the instance buffers.
  const visible = Array.from(cells.values(), ({ b, group, x, z }) => {
    b.finish();
    return { group, x, z };
  });
  cells.clear();
  const reach = software ? 245 : compact ? 348 : 493;
  return (s: number, t = 0) => {
    const u = Math.max(0, Math.min(1, (t - pauseAt - 2) / 2.9));
    arm.rotation.z = 1.54 * u * u * (3 - 2 * u);
    const p = sample(s);
    for (const c of visible) c.group.visible = (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < reach ** 2;
  };
}
