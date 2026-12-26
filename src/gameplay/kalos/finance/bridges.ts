import * as T from 'three';
import { batch, disc, pole, type Batch } from '../street';
import { bridges, deckPosition, level, type Bridge } from './route';
const gold = '#f6b247',
  rail = '#ebe0c9',
  steel = '#344b55',
  tar = '#55575c',
  ice = '#fff3d4';
// Small instanced cars for the distant cross traffic and the parked rows.
export function sedan(b: Batch, x: number, y: number, z: number, i: number) {
  const { add } = b;
  const paint = ['#ffb523', '#252f3e', '#e9dfca', '#994039', '#3c6870', '#9babb1'][i % 6]!;
  add(x, y + 0.62, z, 1.94, 0.75, 4.67, paint);
  add(x, y + 1.14, z - 0.21, 1.73, 0.77, 2.81, '#213844');
  add(x, y + 1.55, z - 0.2, 1.76, 0.11, 2.68, paint);
  add(x, y + 1.24, z - 0.32, 1.77, 0.68, 0.17, paint);
  if (i % 6 === 0) add(x, y + 1.78, z, 0.73, 0.33, 0.41, ice);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      add(x + side * 0.93, y + 0.36, z + end * 1.46, 0.72, 0.21, 0.72, '#20242a', disc, 0, Math.PI / 2);
    add(x + side * 0.6, y + 0.76, z + 2.35, 0.57, 0.24, 0.06, ice);
    add(x + side * 0.6, y + 0.76, z - 2.35, 0.57, 0.24, 0.06, '#e03829');
  }
}
function build(scene: T.Scene, b: Bridge) {
  const xyz: number[] = [],
    rgb: number[] = [];
  const colors = new Map<string, number[]>();
  // Every strip shares stations, grade and abutment heights with the vehicles.
  for (let u = 0; u < b.length; u += 2) {
    const v = u + 2;
    function strip(d: number, h: number, e: number, k: number, color: string) {
      if (!colors.has(color)) colors.set(color, new T.Color(color).toArray());
      const put = (s: number, x: number, y: number) => {
        const [a, c] = deckPosition(b, s, x);
        xyz.push(a, level(b, s) + y, c);
        rgb.push(...colors.get(color)!);
      };
      put(u, d, h);
      put(v, d, h);
      put(v, e, k);
      put(v, e, k);
      put(u, e, k);
      put(u, d, h);
    }
    strip(-9, 0, 9, 0, tar);
    strip(9, -1.1, -9, -1.1, '#746f68');
    strip(-0.42, 0.75, 0.42, 0.75, rail);
    for (const side of [-1, 1]) {
      const f = (x: number, y: number, a: number, h: number, c: string) => strip(side * x, y, side * a, h, c);
      f(0.52, 0, 0.42, 0.75, u % 8 < 4 ? steel : rail);
      f(0.76, 0.022, 0.91, 0.022, gold);
      f(8.27, 0.02, 8.45, 0.02, ice);
      if (u % 10 < 4) f(4.57, 0.021, 4.73, 0.021, ice);
      f(8.63, 0, 8.78, 0.64, rail);
      f(8.78, 0.64, 9.11, 0.64, ice);
      f(9.11, 0.64, 9.11, 0.34, steel);
      f(9.11, 0.34, 9.11, 0.04, gold);
      f(9.11, 0.04, 9.11, -1.13, rail);
      f(8.8, 1.24, 9.08, 1.24, steel);
      f(8.8, 1.24, 8.8, 1.12, steel);
      f(9.08, 1.24, 9.08, 1.12, steel);
      for (const d of [2, 6]) {
        f(d, -1, d, -1.73, steel);
        f(d, -1.73, d + 0.58, -1.73, rail);
        f(d + 0.58, -1.73, d + 0.58, -1, steel);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  const slab = new T.Mesh(geo, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }));
  slab.castShadow = slab.receiveShadow = true;
  scene.add(slab);
  const group = new T.Group();
  scene.add(group);
  const q = batch(group),
    { add } = q;
  const yaw = b.axis ? 0 : Math.PI / 2;
  q.set(b.x, b.z, yaw);
  for (let u = 0; u <= b.length; u += 4) {
    const y = level(b, u);
    for (const side of [-1, 1]) {
      add(8.93 * side, y + 0.91, u, 0.17, 0.66, 0.21, steel);
      if (u % 12 === 0) add(8.69 * side, y + 0.47, u, 0.18, 0.17, 0.24, gold);
    }
    if (u % 32 === 16) {
      add(0, y + 4.85, u, 0.2, 9, 0.2, steel, pole);
      for (const side of [-1, 1]) {
        add(side * 1.3, y + 9.47, u, 2.9, 0.13, 0.18, steel, undefined, 0, side * 0.22);
        add(side * 2.83, y + 9.72, u, 1.3, 0.17, 0.58, ice);
      }
    }
  }
  for (const side of [-1, 1])
    for (const dist of [34, 70, 106, 142, 176]) {
      const u = b.length / 2 + side * dist,
        h = level(b, u) - 1.62;
      if (h < 0.75) continue;
      add(0, h * 0.46, u, 3.15, h, 2.87, '#b8ad99');
      add(0, h - 0.38, u, 15, 0.87, 2.94, rail);
      add(0, 0.37, u, 4.2, 0.78, 3.81, steel);
      for (const k of [-1, 1]) {
        add(k * 1.6, h * 0.5, u, 0.09, h * 0.72, 1.4, steel);
        if (h > 4) add(k * 3, h - 1.75, u, 5.2, 0.95, 2.5, rail, undefined, 0, k * 0.53);
      }
    }
  const mid = b.length / 2;
  for (const sign of [-1, 1]) {
    const [a, c] = deckPosition(b, mid, sign * 9.15);
    q.set(a, c, yaw + (sign * Math.PI) / 2);
    q.sign(b.name, 0, b.rise - 0.41, 0.06, 14, 1.26, steel);
  }
  q.finish();
  const traffic = Array.from({ length: 12 }, (_, i) => {
    const root = new T.Group();
    scene.add(root);
    const model = batch(root);
    sedan(model, 0, 0, 0, i);
    model.finish();
    return root;
  });
  return (s: number, t: number) => {
    const active = b.axis ? s > 4090 : s < 2110;
    for (const [i, car] of traffic.entries()) {
      const sign = i % 2 ? -1 : 1;
      const u = ((((i * 61 + t * sign * 14) % (b.length + 130)) + (b.length + 130)) % (b.length + 130)) - 65;
      car.visible = !!active;
      if (!active) continue;
      const [x, z] = deckPosition(b, u, -sign * (i % 4 < 2 ? 2.5 : 6.4));
      car.position.set(x, level(b, u), z);
      car.rotation.set(
        -sign * Math.atan2(level(b, u + 1) - level(b, u - 1), 2),
        yaw + (sign < 0 ? Math.PI : 0),
        0,
        'YXZ',
      );
    }
  };
}
export function flyovers(scene: T.Scene) {
  const updates = bridges.map((b) => build(scene, b));
  return (s: number, t: number) => updates.forEach((update) => update(s, t));
}
