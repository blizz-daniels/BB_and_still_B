import * as T from "three";
import { batch, box, solid, sign, group } from "../kalagun/geometry";
import { margin, road8 } from "./roads";
import { elevation } from "../../world/kalagun";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { SeededRandom } from "../../engine/tyron/random";

export function boulevard(scene: T.Scene, physics: PhysicsWorld) {
  const rng = new SeededRandom(387),
    rnd = (a: number, b: number) => rng.range(a, b);
  const signs = [
    "GOLDEN PALM",
    "BABA TYRES",
    "ADE & SONS",
    "SUNRISE",
    "KALA EXPRESS",
    "BAY MOTORS",
    "JOLLOF HQ",
    "DANI MART",
  ];
  const paints = [0xf8c674, 0xd17449, 0x93ab96, 0xe9ca9b, 0xa45337, 0x66a39c];
  for (const [ax, az, bx, bz, width] of [
    [204, 328.53, 329, 310, 13],
    [341, 316, 376, 375, 9],
    [194, 330, 210, 399, 5],
    [336, 383.3, 378, 377, 5],
    [112, 398, 196, 399, 5],
    [383, 378, 451, 395, 5],
    [380, 320, 452, 341, 13],
    [131, 322, 187, 329, 13],
    [212, 410, 206, 447, 5],
    [376, 382, 388, 428, 9],
    [193, 325, 188, 276, 5],
    [342, 299, 357, 250, 9],
  ] as const) {
    const yaw = Math.atan2(az - bz, bx - ax),
      len = Math.hypot(ax - bx, az - bz);
    const pos = (u: number, v: number) => ({
      x: ax + Math.cos(yaw) * u + Math.sin(yaw) * v,
      z: az - Math.sin(yaw) * u + Math.cos(yaw) * v,
    });
    for (let u = 5, i = 0; u < len - 3; u += 12, i++) {
      for (const s of [-1, 1]) {
        const p = pos(u, s * (width / 2 + 7.8));
        if (margin(p.x, p.z) < 6.7 || (p.x > 207 && p.x < 336 && p.z > 344)) continue;
        const origin = group(scene, p, yaw + (s > 0 ? Math.PI : 0), elevation(p.x, p.z));
        const g = new T.Group();
        origin.add(g);
        const floors = i % 4 === 0 ? 4 : Math.floor(rnd(1, 4)),
          h = floors * 3.05 + 0.55;
        const trim = [0x1c685d, 0x9e4230, 0x345468, 0xd49e49][i % 4]!;
        box(g, paints[Math.floor(rnd(0, 6))]!, 0, h / 2, 0, 11.5, h, 8);
        solid(physics, p, elevation(p.x, p.z) + h / 2, 11.5, h, 8, yaw);
        for (let n = 0; n < floors; n++) {
          const y = n * 3.05;
          box(g, 0xfbe0b2, 0, y + 3.1, 0, 11.9, 0.3, 8.6);
          for (let k = -4; k <= 4; k += 2) {
            box(g, n ? 0x294150 : 0x3d4b47, k, y + (n ? 1.67 : 1.2), 4.03, 1.58, n ? 1.42 : 2.44, 0.14);
            box(g, 0xcbab7e, k, y + 1.72, 4.12, 0.065, 1.58, 0.09);
            if (n) box(g, trim, k, y + 0.86, 4.16, 1.88, 0.16, 0.37);
          }
        }
        box(g, trim, 0, 2.81, 4.52, 11.76, 0.28, 1.92);
        box(g, 0x222c31, 2, h + 0.65, -1, 2, 1.5, 2);
        box(g, 0x6b5140, -4, h + 0.74, -1, 0.13, 1.95, 0.13);
        box(g, 0xdbc08c, 0, 0.09, 4.9, 11.96, 0.18, 2.12);
        for (let k = 0; k < 12; k++) box(g, k % 2 ? 0xe7ae36 : 0x302f29, k - 5.5, 0.14, 5.99, 1, 0.28, 0.21);
        if (i % 2 === 0)
          sign(
            origin,
            signs[(i + (s > 0 ? 1 : 0)) % 8]!,
            "K A L A G U N    /    0 8",
            0,
            3.15,
            5.54,
            5.35,
            0,
            s > 0 ? "#91361f" : "#075348",
          );
        if (i % 2) {
          box(g, 0x43504c, 5.31, 3.5, 6.35, 0.115, 7, 0.115);
          box(g, 0x43504c, 5.31, 7, 7.26, 0.11, 0.09, 2);
          box(g, 0xffde86, 5.31, 6.9, 8.19, 0.28, 0.11, 0.7);
        } else {
          box(g, 0x694832, -4.8, 2, 6.4, 0.28, 4, 0.25);
          for (let j = 0; j < 9; j++) {
            const m = new T.Mesh(
              new T.IcosahedronGeometry(1),
              new T.MeshLambertMaterial({ color: j % 3 ? 0x5f8739 : 0x91a842 }),
            );
            m.scale.set(1.9, 1.4, 1.63);
            m.position.set(-4.8 + rnd(-1.28, 1.28), rnd(3.9, 5.84), 6.4 + rnd(-0.73, 0.73));
            g.add(m);
          }
        }
        batch(g);
      }
    }
  }
  const g = group(scene, { x: 0, z: 0 });
  for (let i = 0; i < 18; i++) {
    const x = 261.15 + i * 0.1,
      h = 0.05 * (1 + Math.cos(((x - 262) * Math.PI) / 0.9));
    for (let j = 0; j < 12; j++) {
      const v = -2.42 + j * 0.44;
      box(
        g,
        j % 2 ? 0xefaf28 : 0x373531,
        x + 0.19 * v,
        elevation(x + 0.19 * v, road8(x + 0.19 * v) + v) + h - 0.035,
        road8(x + 0.19 * v) + v,
        0.125,
        0.07,
        0.45,
        -0.19,
      );
    }
  }
  for (const s of [-1, 1])
    for (let i = 214; i < 283; i++) {
      const x = i + 0.5;
      if (margin(x, road8(x) + s * 3.31) < 0.2) continue;
      box(
        g,
        i % 4 === 0 ? 0x8e7a63 : 0xb09d86,
        x,
        elevation(x, road8(x) + s * 3.31) + 0.023,
        road8(x) + s * 3.31,
        1,
        0.119,
        1.04,
        0.109,
      );
    }
  batch(g);
  // Keep sight lines down branch roads open, with a skyline behind the junctions.
  for (let row = 0; row < 10; row++) {
    const block = new T.Group();
    scene.add(block);
    for (let col = 0; col < 17; col++) {
      const x = 122 + col * 19 + rnd(-3, 3),
        z = 238 + row * 23 + rnd(-5, 5);
      if (x > 207 && x < 337 && z > 339 && z < 450) continue;
      const edge = margin(x, z);
      if (edge < 9) continue;
      const h = rnd(5, 20) * (row % 4 ? 1 : 1.5),
        w = rnd(7, 13);
      const y = elevation(x, z);
      box(block, paints[Math.floor(rnd(0, 6))]!, x, y + h / 2, z, w, h, 9);
      solid(physics, { x, z }, y + h / 2, w, h, 9);
      box(block, 0x944d33, x, y + h, z, w + 0.74, 0.53, 9.7);
      for (let k = 2; k < h; k += 3) {
        for (const s of [-1, 1]) {
          box(block, 0x32484e, x, y + k, z + s * 4.5, w - 0.98, 1.31, 0.17);
          box(block, 0x385259, x + (s * w) / 2, y + k, z, 0.17, 1.31, 7.4);
        }
      }
    }
    batch(block);
  }
  const grove = group(scene, { x: 0, z: 0 });
  for (let i = 0; i < 400; i++) {
    const x = rnd(136, 432),
      z = rnd(252, 443);
    if ((x > 207 && x < 337 && z > 339) || margin(x, z) < 4.9) continue;
    const h = rnd(3.8, 8.1),
      y = elevation(x, z);
    box(grove, 0x725237, x, y + h * 0.5, z, 0.32, h, 0.32);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.399;
      const frond = new T.Mesh(
        new T.ConeGeometry(1, 4, 5),
        new T.MeshLambertMaterial({ color: [0x688a28, 0x305d35, 0x85a13e][j % 3] }),
      );
      frond.position.set(x + Math.sin(a) * 1.37, y + h + Math.sin(j) * 0.5, z + Math.cos(a) * 1.37);
      frond.rotation.set(1.57 + Math.sin(j) * 0.49, a, 0, "YXZ");
      frond.scale.set(0.58, 1, 0.27);
      grove.add(frond);
    }
  }
  batch(grove);
  const bridge = group(scene, { x: 316, z: 312.08 }, Math.PI / 2 + 0.146, elevation(316, 312.08));
  for (const s of [-1, 1]) box(bridge, 0x434e44, s * 7.85, 2.9, 0, 0.25, 5.8, 0.24);
  box(bridge, 0x3a534c, 0, 5.62, 0, 16, 0.36, 0.37);
  sign(bridge, "KALAGUN   ↑", "M A R K E T    R O A D     /     W E S T", 0, 5.69, 0.24, 9.5);
}
