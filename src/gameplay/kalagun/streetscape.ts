import * as T from "three";
import { SeededRandom } from "../../engine/tyron/random";
import { countryside, elevation, seed, roadSurface, sites, inYard, distance } from "../../world/kalagun";
import { neighbours } from "./neighbours";
import { inStore, inGarage } from "./journey";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { greens as plantings, plots } from "../../world/kalagun";
import { sign, solid } from "./geometry";
import type { GraphicsPresetName } from "../../engine/rendering/graphics-presets";

export const richness = { Potato: 0, Low: 1, Medium: 2, High: 3, Ultra: 4 } as const;
type Batch = { p: number[]; c: number[]; n: number[]; k: number[]; indices: number[] };
type V = [number, number, number];
const ochre = 0xdf922c,
  cream = 0xffe5b4,
  black = 0x202932,
  leaf = 0x336746,
  red = 0xc53b25,
  blue = 0x167c99,
  wood = 0x88502c,
  steel = 0x536367;
const tones = [0x299278, 0xe6a031, 0xae462f, 0x377f91, 0xb4536b, 0x4b8764];
export const sitesInProgress = [
  [281, 411],
  [302, 422],
  [269, 363],
] as const;
export const pitches = [
  [217, 404.7, red],
  [224, 405, 0xf29c22],
  [239.4, 402.2, 0x147c6e],
  [248.9, 403, red],
  [256.6, 404.8, blue],
  [272, 381.2, red],
  [278, 384, 0x317456],
  [247, 430, 0xe79925],
  [324.6, 354.3, 0xe18814],
  [330, 363, red],
  [256, 374.5, leaf],
  [232, 361, 0xc33725],
  [286, 399, blue],
  [220, 423, 0x347044],
] as const;
const greens = [0x376638, 0x829b34, 0x4b7f33, 0x225c3d, 0x719536, 0x95a746];
export const streetLamps = Array.from(
  { length: 9 },
  (_, i) => new T.Vector3(218 + i * 13 - (i === 6 ? 6 : 0), 5.75, 393.96 - i * 1.38 + (i === 6 ? 0.637 : 0)),
);
// All shapes use world metres. Combine equal-distance pieces by 24 m cell and share the shader.
// k.x = bend weight, k.y = material response (0 matte, 1 metal, 2 pane, 3 light).
export function dressDistrict(
  scene: T.Scene,
  preset: GraphicsPresetName,
  terraces: readonly (readonly [number, number, number])[],
  palms: readonly (readonly number[])[],
  openRoads = false,
  physics?: PhysicsWorld,
) {
  function wall(x: number, z: number, w: number, h: number, d: number, y = elevation(x, z)) {
    if (physics) solid(physics, { x, z }, y + h / 2, w, h, d);
  }
  const lot = (x: number, z: number) =>
    !openRoads && plots.some((b) => Math.abs(b.x - x) < b.w / 2 + 0.8 && Math.abs(b.z - z) < b.d / 2 + 1);
  const tier = richness[preset];
  const rnd = new SeededRandom(seed + 102),
    roll = (a: number, b: number) => rnd.range(a, b);
  const batches = new Map<string, Batch>();
  const primitives = {
    box: new T.BoxGeometry(),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    bowl: new T.CylinderGeometry(0.52, 0.36, 1, 9),
    cone: new T.ConeGeometry(0.5, 1, 10),
    orb: new T.IcosahedronGeometry(0.5),
    ring: new T.TorusGeometry(0.36, 0.138, 5, 14),
  };
  const mat = tier
    ? new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83, side: T.DoubleSide })
    : new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  mat.name = "Kalagun street materials";
  const tmp = new T.Object3D(),
    normal = new T.Matrix3(),
    v = new T.Vector3(),
    tint = new T.Color();
  let close = false;
  function bin(x: number, z: number) {
    const key = Math.floor(x / 24) + "," + Math.floor(z / 24) + "," + Number(close);
    if (!batches.has(key)) batches.set(key, { p: [], n: [], c: [], k: [], indices: [] });
    return batches.get(key)!;
  }
  function place(
    type: keyof typeof primitives,
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    pitch = 0,
    bank = 0,
    bend = 0,
    finish = 0,
  ) {
    const b = bin(x, z),
      g = primitives[type],
      a = g.getAttribute("position"),
      n = g.getAttribute("normal"),
      off = b.p.length / 3;
    tmp.position.set(x, y, z);
    tmp.rotation.set(pitch, yaw, bank, "YXZ");
    tmp.scale.set(w, h, d);
    tmp.updateMatrix();
    normal.getNormalMatrix(tmp.matrix);
    tint.setHex(col);
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(tmp.matrix);
      b.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(normal).normalize();
      b.n.push(v.x, v.y, v.z);
      const shade = 0.9 + 0.16 * a.getY(i);
      b.c.push(tint.r * shade, tint.g * shade, tint.b * shade);
      b.k.push(bend < 0 ? -bend * (0.5 - a.getY(i)) : bend * (0.65 + a.getY(i) * 0.69), finish);
    }
    const idx = g.getIndex();
    for (let i = 0; i < (idx ? idx.count : a.count); i++) b.indices.push(off + (idx ? idx.getX(i) : i));
  }
  const block = (
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rx = 0,
    rz = 0,
    bend = 0,
    finish = 0,
  ) => place("box", col, x, y, z, w, h, d, ry, rx, rz, bend, finish);
  const metal = (col: number, x: number, y: number, z: number, w: number, h: number, d: number, ry = 0) =>
    block(col, x, y, z, w, h, d, ry, 0, 0, 0, 1);
  function ribbon(col: number, a: V, b: V, w: number, u: number, vz: number, bend: number) {
    const s = bin(a[0], a[2]),
      off = s.p.length / 3;
    tint.setHex(col);
    for (const [p, t] of [
      [a, -1],
      [a, 1],
      [b, 1],
      [b, -1],
    ] as const) {
      const f = p === a ? 1 : w;
      s.p.push(p[0] + t * u * f, p[1], p[2] + t * vz * f);
      s.c.push(tint.r, tint.g, tint.b);
      s.n.push(-vz, 0.95, u);
      s.k.push(bend * (p === a ? 0.24 : 1), 0);
    }
    s.indices.push(off, off + 1, off + 2, off, off + 2, off + 3);
  }
  function palm(x: number, z: number, h: number) {
    if (lot(x, z)) return;
    wall(x, z, 0.33, h, 0.33);
    const y = elevation(x, z);
    place("tube", 0x855437, x, y + h * 0.49, z, 0.32, h, 0.32, 0, 0, 0.023);
    for (let j = 1; j < 13; j++)
      place("tube", 0x67452f, x + (h * 0.5 - (j * h) / 13) * 0.023, y + (j * h) / 13, z, 0.343, 0.072, 0.343);
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        dx = Math.sin(a),
        dz = Math.cos(a),
        l = roll(2.1, 3.6),
        peak = roll(0.45, 1.56),
        drop = roll(0.64, 2.65);
      const shade = greens[j % greens.length]!;
      const curve = (t: number): V => [
        x - 0.09 + dx * l * t,
        y + h + peak * Math.sin(t * 2.1) - drop * t * t,
        z + dz * l * t,
      ];
      const count = 6 + tier;
      for (let i = 0; i < count; i++) {
        const t = i / count,
          start = curve(t),
          end = curve(t + 1 / count);
        ribbon(shade, start, end, 0.85, dz * 0.075, -dx * 0.075, 0.13 * t);
        for (const side of [-1, 1]) {
          const span = (Math.sin(t * Math.PI) * 0.42 + 0.125) * side;
          const target: V = [
            end[0] + dz * span + dx * 0.22,
            end[1] - 0.21 - Math.abs(span) * 0.55,
            end[2] - dx * span + dz * 0.22,
          ];
          ribbon(
            i % 3 ? shade : greens[(j + 1) % greens.length]!,
            start,
            target,
            0.08,
            dx * 0.21,
            dz * 0.21,
            0.11 + 0.23 * t,
          );
        }
      }
    }
    for (let i = 0; i < 5; i++)
      place("orb", 0x787532, x + roll(-0.24, 0.15), h + y - 0.18, z + roll(-0.21, 0.21), 0.28, 0.35, 0.29);
  }
  for (const [i, p] of palms.entries()) palm(p[0]!, p[1]!, 5.8 + Math.sin(i * 72) * 1.5);
  for (const [x, z] of [
    [216, 407],
    [234, 412],
    [245, 403],
    [264, 400],
    [252, 376],
    [326, 365],
    [319, 368],
    [282, 395],
    [272, 427],
    [308, 346],
    [239, 359],
    [218, 389],
    [222, 428],
    [298, 411],
  ] as const)
    palm(x, z, roll(5.4, 9));
  function tree(x: number, z: number, h: number) {
    if (lot(x, z)) return;
    wall(x, z, 0.46, h * 0.78, 0.46);
    const y = elevation(x, z);
    place("tube", 0x624120, x, y + h * 0.38, z, 0.46, h * 0.79, 0.48);
    for (let i = 0; i < 7; i++) {
      const a = 2.4 * i;
      place(
        "tube",
        0x5a4226,
        x + Math.sin(a) * 0.65,
        y + h * 0.64,
        z + Math.cos(a) * 0.65,
        0.19,
        h * 0.46,
        0.19,
        a,
        0.73,
      );
      const X = x + Math.sin(a) * 1.69,
        Z = z + Math.cos(a) * 1.69,
        H = y + h * 0.85 + roll(-0.45, 1.05);
      place("orb", greens[i % 6]!, X, H, Z, 4, 2.64, 3.7, a, 0, 0.24, 0.21);
      for (let k = 0; k < tier + 2; k++)
        place(
          "orb",
          greens[(i + k) % 6]!,
          X + roll(-1.6, 1.6),
          H + roll(-0.88, 1),
          Z + roll(-1.4, 1.4),
          2.21,
          1.62,
          2.1,
          a,
          0,
          0.2,
          0.26,
        );
    }
  }
  for (const [x, z] of [
    [221.7, 389.8],
    [238.5, 405.5],
    [248.7, 387.6],
    [261.2, 385],
    [273, 403],
    [290, 381],
    [318, 371],
    [256, 419],
    [231, 421],
    [249, 359],
    [216, 360],
    [265, 365],
    [303, 350],
    [329, 395],
    [284, 415],
    [227, 443],
    [321, 435],
    [239, 427],
    [308, 382],
    [218, 417],
  ] as const)
    tree(x, z, roll(4.1, 6.5));
  function plants(x: number, z: number, size: number, species: number) {
    const y = elevation(x, z);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4;
      if (species % 2 === 0) {
        const r = size * roll(0.44, 0.92);
        ribbon(
          greens[(species + i) % 6]!,
          [x, y, z],
          [x + Math.sin(a) * r, y + r * 1.48, z + Math.cos(a) * r],
          0.075,
          Math.cos(a) * size * 0.24,
          -Math.sin(a) * size * 0.24,
          0.13,
        );
      } else
        place(
          "orb",
          greens[(i + species) % 6]!,
          x + Math.sin(a) * size * 0.52,
          y + size * roll(0.33, 0.76),
          z + Math.cos(a) * size * 0.52,
          size * 0.94,
          size * 1.12,
          size,
          0,
          0,
          0.3,
          0.114,
        );
    }
  }
  if (!openRoads)
    for (const { x, z, h, kind } of plantings) {
      const y = elevation(x, z);
      if (kind === "palm") palm(x, z, h);
      else if (kind === "acacia" || kind === "mango") {
        const spread = kind === "acacia" ? 3.6 : 2.6;
        place("tube", wood, x, y + h * 0.37, z, 0.41, h * 0.74, 0.41);
        wall(x, z, 0.42, h * 0.74, 0.42);
        for (let i = 0; i < 6; i++) {
          const a = i * 2.4;
          place(
            "orb",
            greens[i]!,
            x + Math.cos(a) * 1.2,
            y + h * 0.77 + Math.sin(i * 3.6) * 0.56,
            z + Math.sin(a) * 1.2,
            spread,
            kind === "acacia" ? 1.85 : 2.95,
            spread,
          );
        }
      } else if (kind === "bench") {
        for (const u of [-0.68, 0.68]) block(steel, x + u, y + 0.23, z, 0.13, 0.46, 0.49);
        for (const u of [-1, 0, 1]) block(wood, x, y + 0.48, z + u * 0.17, 1.75, 0.07, 0.156);
        for (const u of [0.66, 0.84]) block(wood, x, y + u, z - 0.24, 1.75, 0.16, 0.096);
        wall(x, z, 1.75, 0.91, 0.55);
      } else if (kind === "bin" || kind === "barrel") {
        const shape = kind === "bin" ? "box" : "tube";
        place(shape, kind === "bin" ? 0x296852 : 0x914026, x, y + 0.44, z, 0.65, 0.88, 0.65);
        for (const u of [0.19, 0.7, 0.89]) place(shape, steel, x, y + u, z, 0.68, 0.06, 0.68);
        wall(x, z, 0.66, 0.91, 0.66);
      } else {
        for (let i = 0; i < 5; i++)
          place(
            "orb",
            greens[i]!,
            x + Math.cos(i * 2.4) * 0.35,
            y + 0.42,
            z + Math.sin(i * 2.4) * 0.34,
            0.88,
            0.9,
            0.82,
          );
        wall(x, z, 1, 0.76, 1);
      }
    }
  const keepClear = (x: number, z: number) => {
    const p = { x, z };
    return (
      lot(x, z) ||
      roadSurface(p) ||
      inYard(p) ||
      inStore(p) ||
      inGarage(p) ||
      Object.values(sites).some((o) => distance(p, o) < 2.6) ||
      (x > 303 && x < 333 && z < 366) ||
      (x > 241 && x < 247 && z < 411) ||
      (x > 226 && x < 232 && z > 396 && z < 417) ||
      (z >= 379 && z <= 385.65 && x > 243 && x < 283) ||
      (x > 253 && x < 263 && z > 420) ||
      terraces.some(([a, b]) => Math.abs(x - a) < 5.15 && Math.abs(z - b) < 3.8) ||
      neighbours.some(
        (n) =>
          x >= Math.min(n.x, n.tx) - 0.65 &&
          x <= Math.max(n.x, n.tx) + 0.65 &&
          z >= Math.min(n.z, n.tz) - 0.65 &&
          z <= Math.max(n.z, n.tz) + 0.65,
      )
    );
  };
  const pasture = new SeededRandom(977);
  for (let i = 0; i < 380 + tier * 340; i++) {
    const x = pasture.range(212, 334),
      z = pasture.range(345, 447);
    if (keepClear(x, z)) continue;
    const y = elevation(x, z);
    if (i % 6 === 0) plants(x, z, roll(0.39, 0.98), i % 5);
    close = true;
    for (let k = 0; k < 7 + tier * 2; k++) {
      const a = k * 2.4,
        X = x + roll(-0.58, 0.58),
        Z = z + roll(-0.51, 0.51);
      const h = roll(0.075, z > 404 ? 0.42 : 0.26);
      ribbon(
        [0x778644, 0x8c962f, 0xb59d4b, 0x789135][k % 4]!,
        [X, y, Z],
        [X + 0.24 * h, y + h, Z + Math.sin(a) * 0.1],
        0.07,
        0.039 * Math.cos(a),
        0.041 * Math.sin(a),
        h * 0.32,
      );
    }
    if (i % 4 === 1) place("orb", 0x9d7c58, x, y + 0.046, z, 0.26, 0.16, 0.22);
    if (i % 8 === 3) place("tube", wood, x, y + 0.04, z, 0.04, 0.62, 0.04, i, 1.5);
    close = false;
  }
  // Shutter fascias, ribbed roofs, upstairs galleries, fabric and independent shop identities.
  const shops = [
    "NNEKA FABRICS",
    "FAVOUR STORES",
    "KALA PRINTS",
    "NEW HAVEN PHARMACY",
    "TUNDE & SONS",
    "PEACE CLINIC",
    "MAMA'S KITCHEN",
    "ADA BEAUTY",
    "K17 SPARES",
    "GOOD NEWS",
    "OSCAR METALS",
    "SUNNY TYRES",
    "PARK BAKERY",
    "STYLE HOUSE",
  ];
  for (const [i, [x, z, s]] of terraces.entries()) {
    const y = elevation(x, z),
      h = i % 3 === 1 ? 6.4 : 3.45,
      F = z + s * 3.79,
      col = tones[i % tones.length]!,
      rot = s < 0 ? Math.PI : 0;
    sign(
      scene,
      shops[i]!,
      "KALAGUN     •     " + (i % 3 ? "OPEN DAILY" : "WHOLESALE"),
      x,
      y + 3.31,
      F + s * 0.58,
      4.35,
      rot,
      ["#9f3922", "#105954", "#2e4760", "#9a5c16"][i % 4]!,
    );
    for (let j = -5; j <= 5; j++)
      block(j % 2 ? col : cream, x + j * 0.92, y + 2.76, F + s * 1.12, 0.94, 0.32, 0.08, 0, 0, 0, 0.055);
    for (const j of [-4.62, -1.52, 1.52, 4.62]) block(cream, x + j, y + 1.39, F, 0.23, 2.79, 0.32);
    for (const j of [-4.8, 4.8]) metal(steel, x + j, y + 1.45, F + s * 0.97, 0.086, 2.88, 0.086);
    for (let j = -16; j <= 16; j++)
      for (const k of [-1, 1])
        block(0x914934, x + j * 0.32, y + h + 0.36, z + k * 1.96, 0.043, 0.053, 4.06, 0, k * 0.21, 0, 0, 1);
    for (const k of [-1, 1]) {
      const end = x + k * 5.045;
      for (const offset of [-2.1, 1.1]) {
        block(0x204456, end, y + 1.88, z + offset, 0.095, 1.24, 1.35, 0, 0, 0, 0, 2);
        block(cream, end, y + 1.21, z + offset, 0.26, 0.14, 1.63);
        for (let u = -2; u <= 2; u++)
          metal(steel, end + k * 0.064, y + 1.88, z + offset + u * 0.26, 0.032, 1.29, 0.034);
      }
      for (let m = 0; m < 9; m++)
        place(
          "orb",
          greens[m % 6]!,
          end,
          y + roll(0.26, 1.18),
          z - 2.9 + m * 0.06,
          0.43,
          0.84,
          0.52,
          0,
          0,
          0,
          0.065,
        );
    }
    if (h > 5) {
      block(cream, x, y + 3.89, F + s * 0.49, 10.3, 0.17, 1.48);
      for (let j = -15; j <= 15; j++) metal(steel, x + j * 0.32, y + 4.4, F + s * 1.12, 0.05, 0.92, 0.056);
      metal(0x202e35, x, y + 4.86, F + s * 1.12, 10, 0.08, 0.092);
      block(black, x, y + 5.54, F + s * 0.74, 8.2, 0.029, 0.03);
      for (let j = -4; j <= 4; j++)
        block(
          tones[(j + 5 + i) % 6]!,
          x + j * 0.79,
          y + 5.19,
          F + s * 0.74,
          0.58,
          0.71,
          0.037,
          0,
          0.07 * j,
          0,
          -0.165,
        );
    }
    for (const off of [-3, 0, 3]) {
      block(i % 2 ? 0xedc676 : 0xf0a562, x + off, y + 2.47, F + 0.08 * s, 0.89, 0.086, 0.14, 0, 0, 0, 0, 3);
      if (h > 5) block(0x87adc0, x + off, y + 4.93, F - 0.093 * s, 1.49, 1.32, 0.052, 0, 0, 0, 0, 2);
    }
  }
  function produce(x: number, z: number, col: number) {
    const y = elevation(x, z);
    place("tube", steel, x, y + 1.32, z, 0.067, 2.69, 0.067);
    const sectors = 12;
    for (let j = 0; j < sectors; j++) {
      const a = (Math.PI * 2 * j) / sectors,
        dx = Math.sin(a),
        dz = Math.cos(a);
      const tone = j % 2 ? cream : col;
      ribbon(
        tone,
        [x + dx * 1.48, y + 2.12, z + dz * 1.48],
        [x, y + 2.73, z],
        0,
        dz * 0.405,
        -dx * 0.405,
        0.023,
      );
      block(tone, x + dx * 1.47, y + 2.05, z + dz * 1.47, 0.82, 0.19, 0.045, a, 0, 0, 0.062);
    }
    block(wood, x, y + 0.81, z, 2.34, 0.13, 1.15);
    for (const q of [-1, 1])
      for (const r of [-1, 1]) block(wood, x + q * 0.94, y + 0.42, z + r * 0.4, 0.1, 0.81, 0.11);
    for (let j = 0; j < 3; j++) {
      const X = x + (j - 1) * 0.72;
      place("bowl", 0xb68144, X, y + 0.95, z, 0.7, 0.19, 0.71);
      for (let t = 0; t < (tier ? 11 : 5); t++)
        place(
          "orb",
          [0xf34519, 0xfead14, 0x92bd32][j]!,
          X + Math.cos(t * 2.4) * 0.22,
          y + 1.096 + (t % 3) * 0.051,
          z + Math.sin(t * 2.4) * 0.207,
          0.171,
          0.174,
          0.18,
        );
    }
    place("bowl", col, x + 0.55, y + 0.226, z, 0.47, 0.45, 0.48);
  }
  for (const [x, z, c] of pitches) produce(x, z, c);
  function chair(x: number, z: number, c: number) {
    wall(x, z, 0.49, 1, 0.51);
    const y = elevation(x, z);
    block(c, x, y + 0.44, z, 0.49, 0.084, 0.48);
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        block(c, x + s * 0.216, y + 0.23, z + k * 0.216, 0.048, 0.47, 0.048, 0, k * 0.13, -s * 0.11);
    for (const s of [-1, 0, 1]) block(c, x + s * 0.19, y + 0.69, z - 0.24, 0.067, 0.51, 0.056, 0.02, -0.12);
    block(c, x, y + 0.94, z - 0.272, 0.49, 0.126, 0.08);
  }
  for (const [i, [x, z]] of pitches.entries()) chair(x - 1.56, z + 0.18, i % 2 ? red : blue);
  // Unfinished block, rebar, sand, cement stock and scaffolding.
  for (const [x, z] of sitesInProgress) {
    const y = elevation(x, z);
    block(0xa5977e, x, y + 0.07, z, 7.25, 0.14, 5.4);
    wall(x, z, 7.25, 0.14, 5.4);
    for (const dx of [-3.2, 0, 3.2])
      for (const dz of [-2.37, 2.37]) {
        wall(x + dx, z + dz, 0.41, 4.29, 0.41, y);
        block(0xb8a387, x + dx, y + 2.14, z + dz, 0.41, 4.29, 0.41);
        for (const u of [-0.13, 0.13]) metal(0x753423, x + dx + u, y + 4.62, z + dz, 0.031, 1.43, 0.031);
      }
    wall(x - 1.5, z - 2.35, 2.9, 1.74, 0.29, y);
    wall(x - 2.04, z + 3.4, 2.4, 1.34, 0.24, y);
    wall(x + 2, z + 3.6, 2.4, 0.8, 2.05, y);
    for (let i = 0; i < 5; i++)
      block(i % 2 ? 0xab9980 : 0x9a907a, x - 1.5, y + 0.58 + i * 0.26, z - 2.35, 2.9, 0.235, 0.29);
    for (let j = 0; j < 26; j++)
      block(
        0xb2a18a,
        x - 3 + (j % 5) * 0.48,
        y + 0.114 + Math.floor(j / 5) * 0.235,
        z + 3.4,
        0.458,
        0.218,
        0.24,
      );
    place("cone", 0xe3aa55, x + 2, y + 0.54, z + 3.6, 3.24, 1.13, 2.79);
    for (let j = 0; j < 14; j++) plants(x - 3 + roll(-1, 1), z + roll(-3, 3), roll(0.4, 1.12), j % 2);
  }
  function salvage(x: number, z: number) {
    if (lot(x, z)) return;
    wall(x, z, 0.87, 1.3, 0.87);
    wall(x + 1.32, z, 1.42, 1, 0.98);
    wall(x - 1.23, z, 1.35, 0.91, 0.1);
    const y = elevation(x, z);
    for (let i = 0; i < 4; i++)
      place("ring", 0x2b2826, x, y + 0.12 + i * 0.218, z, 0.84, 0.84, 0.84, 0, 1.57);
    for (let j = 0; j < 7; j++) block(wood, x + 1.3, y + 0.16, z - 0.5 + j * 0.16, 1.42, 0.13, 0.128);
    for (let j = 0; j < 3; j++)
      block(0xb8773c, x + 0.95 + j * 0.36, y + 0.44 + (j % 2) * 0.4, z, 0.58, 0.47, 0.47, j * 0.42);
    place("ring", steel, x + 0.11, y + 1, z + 0.17, 0.72, 0.72, 0.68, 0.48, 0.63);
    metal(0x723722, x - 1.23, y + 0.38, z, 1.35, 0.91, 0.09, 0);
  }
  for (const [x, z] of [
    [252, 432.5],
    [265, 432],
    [271, 419],
    [238, 426],
    [315, 399],
    [277, 402],
    [269, 374],
    [302, 407],
  ] as const)
    salvage(x, z);
  function generator(x: number, z: number) {
    if (lot(x, z)) return;
    wall(x, z, 1.02, 0.68, 0.56);
    const y = elevation(x, z);
    block(black, x, y + 0.34, z, 0.9, 0.56, 0.49);
    metal(red, x, y + 0.57, z, 0.91, 0.21, 0.54);
    for (const s of [-1, 1]) metal(steel, x + s * 0.48, y + 0.35, z, 0.041, 0.69, 0.56);
    place("tube", steel, x, y + 0.28, z + 0.264, 0.39, 0.089, 0.39, 0, 1.57);
  }
  generator(232, 415);
  generator(265, 437);
  generator(255.8, 401.5);
  // Pin the hoist at the pole and match bend weights at strip boundaries.
  for (const [x, z] of [
    [317.3, 355.7],
    [254.8, 370.2],
    [219.5, 401.7],
  ] as const) {
    const y = elevation(x, z);
    wall(x, z, 0.08, 5.1, 0.08);
    metal(steel, x, y + 2.55, z, 0.058, 5.1, 0.058);
    const b = bin(x, z);
    for (let j = 0; j < 12; j++) {
      tint.setHex(j >= 4 && j < 8 ? 0xfff6e0 : 0x02844e);
      const base = b.p.length / 3;
      for (const [t, h] of [
        [j, 0],
        [j + 1, 0],
        [j + 1, 1],
        [j, 1],
      ] as const) {
        b.p.push(x + 0.118 * t, y + 4.21 + 0.71 * h - 0.003 * t, z + 0.039 * Math.sin(t * 0.68));
        b.n.push(0, 0, 1);
        b.c.push(tint.r, tint.g, tint.b);
        b.k.push(0.023 * t, 0);
      }
      b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  // Road 8 gutters and utility hardware. Preserve all crossing and gate openings.
  for (let i = 0; i < 76; i++) {
    const x = 214 + i,
      center = 399 - ((x - 210) * 9) / 82;
    for (const s of [-1, 1]) {
      const z = center + s * 3.08,
        y = elevation(x, z);
      if (Math.abs(x - 244) < 2 || Math.abs(x - 228) < 2 || Math.abs(x - 254) < 1.5) continue;
      if (physics) solid(physics, { x, z }, y + 0.064, 1, 0.128, 0.48, 0.109);
      block(0x493d34, x, y + 0.032, z, 1.02, 0.067, 0.46, 0.109);
      for (const q of [-1, 1]) block(0xbdab91, x, y + 0.064, z + q * 0.22, 1, 0.13, 0.086, 0.109);
      if (i % 5 !== 0) block(i % 7 ? 0xa6a195 : 0x857e6a, x, y + 0.118, z, 0.94, 0.055, 0.41, 0.109);
      else for (let j = -2; j <= 2; j++) metal(steel, x + j * 0.18, y + 0.098, z, 0.046, 0.047, 0.44, 0.109);
      if (i % 4 === 1) plants(x, z + 0.45 * s, 0.22, 2);
    }
  }
  for (const [i, v] of streetLamps.entries()) {
    const { x, z } = v;
    metal(steel, x, 5.97, z - 0.63, 0.087, 0.094, 1.56);
    metal(black, x, 5.92, z, 0.45, 0.16, 0.74);
    block(0xffdf8e, x, 5.805, z, 0.413, 0.07, 0.61, 0, 0, 0, 0, 3);
    for (const m of [-1, 1]) place("tube", cream, x, 6.45, z - 1.16 + m * 0.78, 0.14, 0.33, 0.14);
    if (i === 4 || i === 7) {
      metal(0x506563, x, 4.43, z - 1.41, 1.12, 1.31, 0.88);
      for (let j = -3; j <= 3; j++) metal(steel, x + j * 0.14, 4.4, z - 0.975, 0.064, 1.14, 0.27);
    }
    if (i % 2) sign(scene, "ROOM TO LET", "ASK INSIDE", x, 1.75, z - 1.034, 1.35, 0.05, "#8e3e27");
  }
  for (const [x, z] of [
    [233, 401],
    [267, 402],
    [328, 355.8],
    [239, 422],
    [270, 431],
    [286, 377],
  ] as const) {
    const y = elevation(x, z);
    if (lot(x, z)) continue;
    wall(x, z, 0.8, 1.1, 0.8);
    place("tube", 0x165443, x, y + 0.53, z, 0.76, 1.06, 0.76);
    place("tube", 0x19352e, x, y + 1.062, z, 0.82, 0.097, 0.82);
    for (let k = 0; k < 4; k++) {
      const xx = x + 0.33 + k * 0.27,
        zz = z + roll(-0.31, 0.31);
      place("orb", k % 2 ? 0x332e28 : 0x595548, xx, y + 0.18, zz, 0.48, 0.45, 0.45);
      wall(xx, zz, 0.41, 0.4, 0.4, y);
    }
  }
  // A few hand-painted local businesses along the principal pedestrian route.
  for (const [x, z, text, line] of [
    [219, 402, "BOLI & NUTS", "ROASTED HERE"],
    [254, 403, "FRESH FRUIT", "PINEAPPLE   /   PAWPAW"],
    [274, 383, "MAMA K'S", "RICE & STEW"],
    [322, 352, "PARK TEA", "BREAD   •   EGG"],
    [231, 364, "KALA TOP UP", "AIRTIME   /   DATA"],
  ] as const) {
    for (const s of [-1, 1])
      sign(
        scene,
        text,
        line,
        x,
        2.12,
        z + s * 1.23,
        3.22,
        s < 0 ? Math.PI : 0,
        s < 0 ? "#9c3926" : "#11614c",
      );
    for (let j = 0; j < 8; j++)
      block(j % 2 ? ochre : cream, x - 1.44 + 0.41 * j, 2.42, z, 0.42, 0.073, 2.51, 0, -0.12, 0, 0.032);
  }
  close = true;
  for (let i = 0; i < 125 + tier * 145; i++) {
    const x = roll(214, 330),
      z = i % 3 ? 399 - ((x - 210) * 9) / 82 + (i % 2 ? -1 : 1) * roll(3.43, 5.17) : roll(400, 442);
    if (inYard({ x, z }) || inStore({ x, z }) || inGarage({ x, z })) continue;
    const y = elevation(x, z);
    if (i % 6 === 0)
      place("tube", i % 2 ? 0x6d998f : 0x9ababa, x, y + 0.052, z, 0.088, 0.252, 0.081, i, 1.45);
    else
      block(
        [0xf3e7c9, 0x477a45, 0xa05e2a, 0xbb9759, 0xbbd4cc][i % 5]!,
        x,
        y + 0.026,
        z,
        roll(0.055, 0.195),
        0.012,
        0.078,
        i,
        0.12,
      );
  }
  // A layered silhouette beyond the district walls, with illuminated windows at dusk.
  close = false;
  if (openRoads)
    for (let i = 0; i < 56; i++) {
      const x = i % 2 ? roll(156, 390) : i % 4 ? roll(349, 394) : roll(146, 195);
      const z = i % 2 ? (i % 4 === 1 ? roll(464, 497) : roll(292, 326)) : roll(302, 495);
      const h = roll(7, 15) + (i % 7 === 0 ? 15 : 0),
        w = roll(6, 12);
      if (
        openRoads &&
        [-6, 0, 6].some((dx) => [-6, 0, 6].some((dz) => roadSurface({ x: x + dx, z: z + dz })))
      )
        continue;
      const y = elevation(x, z);
      block([0x978378, 0x968a7d, 0xbfc1b6, 0x778790, 0xb58062][i % 5]!, x, y + h * 0.5, z, w, h, 8);
      block(steel, x, y + h + 0.18, z, w + 0.46, 0.43, 8.4);
      for (let j = 3; j < h; j += 2.9)
        for (const s of [-1, 1]) {
          block(0x435461, x, y + j, z + s * 4.02, w * 0.8, 1.28, 0.12, 0, 0, 0, 0, 2);
          block(0x516370, x + s * (w / 2 + 0.02), y + j, z, 0.12, 1.28, 6.8, 0, 0, 0, 0, 2);
        }
    }
  if (openRoads)
    for (const { x, y, z, h, species } of countryside()) {
      place("tube", wood, x, y + h * 0.32, z, 0.35, h * 0.68, 0.35);
      place("orb", greens[species]!, x, y + h * 0.74, z, h * 0.78, h * 0.64, h * 0.76, 0, 0, 0.25, 0.08);
      if (tier > 0)
        place(
          "orb",
          greens[(species + 1) % 6]!,
          x - 0.6,
          y + h * 0.92,
          z + 0.2,
          h * 0.54,
          h * 0.48,
          h * 0.55,
          0,
          0,
          0.29,
          0.1,
        );
    }
  const parts: Array<{ mesh: T.Mesh; near: boolean; x: number; z: number }> = [];
  for (const [key, b] of batches) {
    const [x, z, n] = key.split(",").map(Number);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(b.p, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(b.n, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(b.c, 3));
    g.setAttribute("response", new T.Float32BufferAttribute(b.k, 2));
    g.setIndex(b.indices);
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, mat);
    mesh.name = "Street " + key;
    mesh.castShadow = !n;
    mesh.receiveShadow = true;
    scene.add(mesh);
    parts.push({ mesh, near: !!n, x: x! * 24 + 12, z: z! * 24 + 12 });
  }
  for (const shape of Object.values(primitives)) shape.dispose();
  return {
    mat,
    update(p: { x: number; z: number }, range: number) {
      for (const part of parts)
        part.mesh.visible = distance(p, part) < (part.near ? 18 + tier * 6 : range) + 19;
    },
  };
}
