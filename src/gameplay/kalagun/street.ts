import { paintStreets } from "../../world/kalagun-surface";
import { roadWear, defect } from "../vehicles/roads";
import * as T from "three";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { TerrainStream } from "../../engine/tyron/terrain-stream";
import { SeededRandom, hashCoordinates } from "../../engine/tyron/random";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { districtBounds, elevation, plots, roadSurface, seed, sites } from "../../world/kalagun";
import { batch, box, group, sign, solid } from "./geometry";

const size = 24;
// Neighbouring shuttered units. These are scenery, with no shop or quest prompts.
export const terraces = [
  [222, 367, 1],
  [233, 354, 1],
  [251, 354, 1],
  [260, 367, 1],
  [277, 375, 1],
  [293, 358, 1],
  [219, 382, 1],
  [267, 408, -1],
  [276, 424, -1],
  [235, 431, -1],
  [249, 441, -1],
  [312, 404, -1],
  [325, 375, 1],
  [307, 424, -1],
] as const;
export function terrainTile(cx: number, cz: number, profile = true) {
  const detailed =
    profile && roadWear.some((f) => Math.abs(f.x - cx * 24 - 12) < 15 && Math.abs(f.z - cz * 24 - 12) < 15);
  const segments = detailed ? 48 : 24;
  const vertices: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (let z = 0; z <= segments; z++)
    for (let x = 0; x <= segments; x++) {
      const wx = (cx + x / segments) * size,
        wz = (cz + z / segments) * size;
      let y = elevation(wx, wz);
      // Boundary samples match the 1 m spacing of neighbouring coarse tiles.
      if (detailed && (x === 0 || x === segments) && z % 2)
        y = (elevation(wx, wz - 0.5) + elevation(wx, wz + 0.5)) / 2;
      if (detailed && (z === 0 || z === segments) && x % 2)
        y = (elevation(wx - 0.5, wz) + elevation(wx + 0.5, wz)) / 2;
      vertices.push(wx, y + (detailed ? (defect(wx, wz)?.lift ?? 0) : 0), wz);
      uv.push(x / segments, 1 - z / segments);
      if (x < segments && z < segments) {
        const a = z * (segments + 1) + x,
          b = a + segments + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  return { vertices: new Float32Array(vertices), uv, indices: new Uint32Array(indices) };
}
export const busPath = [
  [228, 397],
  [292, 390],
  [310, 357.6],
  [313, 358],
  [318, 359],
  [318, 364],
  [296, 386],
  [292, 390],
  [228, 397],
] as const;
function paint(cx: number, cz: number, resolution: number) {
  const random = new SeededRandom(hashCoordinates(seed, cx, cz));
  const tile = document.createElement("canvas");
  tile.width = tile.height = resolution;
  const ctx = tile.getContext("2d")!;
  ctx.fillStyle = "#b68654";
  ctx.fillRect(0, 0, resolution, resolution);
  ctx.scale(resolution / 24, resolution / 24);
  ctx.translate(-cx * size, -cz * size);
  for (let i = 0; i < 270; i++) {
    ctx.beginPath();
    ctx.fillStyle = i % 3 ? "#cb9e6c38" : "#767c3936";
    ctx.ellipse(
      (cx + random.next()) * size,
      (cz + random.next()) * size,
      random.range(0.1, 2),
      random.range(0.1, 1.2),
      0,
      0,
      7,
    );
    ctx.fill();
  }
  // The earth apron gives way to grass on the outer roads. Use world
  // coordinates so adjoining tiles share exactly the same colour ramp.
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 24; j++) {
      const x = cx * 24 + i,
        z = cz * 24 + j;
      const verge = Math.max(110 - x, x - 425, 247 - z, z - 517);
      if (verge <= 0) continue;
      ctx.globalAlpha =
        Math.min(1, verge / 33) * (0.69 + 0.11 * Math.sin(x / 13 + z / 21) + 0.12 * Math.cos(z / 16));
      ctx.fillStyle = "#718640";
      ctx.fillRect(x, z, 1.04, 1.04);
    }
  ctx.globalAlpha = 1;
  function path(pts: readonly (readonly number[])[], w: number, col: string) {
    ctx.beginPath();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineJoin = "round";
    for (const p of pts) ctx.lineTo(p[0]!, p[1]!);
    ctx.stroke();
  }
  ctx.fillStyle = "#ad9c88";
  ctx.fillRect(304, 346, 28, 20);
  path(
    [
      [244, 377],
      [244, 395],
      [242, 410],
      [258, 432],
    ],
    3.4,
    "#d0a374",
  );
  path(
    [
      [229, 413],
      [228, 396],
    ],
    3.4,
    "#cda876",
  );
  path(
    [
      [293, 390],
      [318, 364],
      [318, 358],
      [309, 357],
    ],
    5,
    "#786e62",
  );
  paintStreets(ctx);
  // Use the same seed across every tile so fractures and ruts join at chunk boundaries.
  const wear = new SeededRandom(937);
  const curb = (x: number) => 399 - ((x - 210) * 9) / 82;
  for (const track of [-1.98, -0.67, 0.65, 1.99])
    for (let j = 0; j < 3; j++) {
      const v = track + j * 0.084;
      path(
        [
          [212, curb(212) + v],
          [254, curb(254) + v + 0.12],
          [291, curb(291) + v],
        ],
        0.085,
        "#3127263f",
      );
    }
  for (let i = 0; i < 90; i++) {
    const x = wear.range(212, 291),
      z = curb(x) + wear.range(-2.45, 2.45);
    if (i % 8 === 0) {
      ctx.fillStyle = i % 16 ? "#312f307a" : "#88776863";
      ctx.fillRect(x, z, wear.range(0.56, 2.2), 0.62);
    }
    let u = x,
      v = z;
    for (let k = 0; k < 7; k++) {
      const a = u + wear.range(0.06, 0.23),
        b = v + wear.range(-0.19, 0.19);
      path(
        [
          [u, v],
          [a, b],
        ],
        0.043,
        "#281d1a80",
      );
      u = a;
      v = b;
    }
    if (i % 9 === 1) {
      for (let j = 0; j < 4; j++) {
        ctx.fillStyle = j ? "#3427219c" : "#c9a07896";
        ctx.beginPath();
        ctx.ellipse(x + j * 0.03, z, 0.41 - j * 0.04, 0.31 - j * 0.035, i, 0, 7);
        ctx.fill();
      }
    }
  }
  for (let i = 0; i < 8; i++) ((ctx.fillStyle = "#dfd6bb"), ctx.fillRect(242, 393.1 + i * 0.59, 2.6, 0.31));
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 ? "#ffffff1c" : "#38241029";
    ctx.fillRect((cx + random.next()) * size, (cz + random.next()) * size, random.range(0.04, 0.24), 0.07);
  }
  for (const p of [
    sites.car,
    { x: 352, z: 480 },
    { x: 242, z: 370 },
    { x: 225, z: 414 },
    { x: 318, z: 356 },
  ]) {
    const r = p === sites.car ? 2 : 8;
    const shade = ctx.createRadialGradient(p.x, p.z, 0, p.x, p.z, r + 2);
    shade.addColorStop(0, "#231711bf");
    shade.addColorStop(1, "#23171100");
    ctx.fillStyle = shade;
    ctx.fillRect(p.x - r - 2, p.z - r - 2, 2 * r + 4, 2 * r + 4);
  }
  for (const { x, z, w, d } of plots) {
    ctx.fillStyle = "#311e1752";
    ctx.fillRect(x - w / 2 - 0.42, z - d / 2 - 0.42, w + 0.84, d + 0.84);
  }
  for (const { x, z, rx, rz, kind } of roadWear) {
    if (Math.abs(x - cx * 24 - 12) > 15 || Math.abs(z - cz * 24 - 12) > 15) continue;
    ctx.save();
    ctx.translate(x, z);
    if (kind === "bump") {
      if (rx > rz) ctx.rotate(Math.PI / 2);
      const w = Math.min(rx, rz),
        h = Math.max(rx, rz);
      ctx.fillStyle = "#282820";
      ctx.fillRect(-w, -h, w * 2, 2 * h);
      ctx.fillStyle = "#f4bc46";
      for (let i = -h; i < h - 0.3; i += 0.68) ctx.fillRect(-w + 0.04, i, 2 * w - 0.08, 0.33);
      ctx.fillStyle = "#ffffff55";
      ctx.fillRect(-0.33, -h, 0.21, 2 * h);
    } else {
      for (const u of [1, 0.86, 0.65]) {
        ctx.fillStyle =
          kind === "wet"
            ? u === 1
              ? "#42403e"
              : "#89a7afbc"
            : u === 1
              ? "#998168"
              : u > 0.7
                ? "#513d31"
                : "#2d2826";
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * u, rz * u, -0.09, 0, Math.PI * 2);
        ctx.fill();
      }
      if (kind === "wet")
        path(
          [
            [-1, -0.33],
            [-0.46, -0.41],
            [0.47, -0.39],
          ],
          0.06,
          "#e4f5ff",
        );
    }
    ctx.restore();
  }
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function street(scene: T.Scene, physics: PhysicsWorld, tier = 2, openRoads = false) {
  const apron = new T.Mesh(
    new T.PlaneGeometry(560, 560).rotateX(-Math.PI / 2),
    new T.MeshLambertMaterial({ color: 0x97734e }),
  );
  apron.position.set(270, -0.17, 395);
  scene.add(apron);
  const stream = new TerrainStream(size, (cx, cz) => {
    const { vertices, uv, indices } = terrainTile(cx, cz, !openRoads);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(vertices, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(new T.BufferAttribute(indices, 1));
    g.computeVertexNormals();
    const map = paint(cx, cz, tier === 0 ? 192 : tier === 1 ? 256 : 384);
    const surface = new T.Mesh(
      g,
      tier > 0 ? new T.MeshStandardMaterial({ map, roughness: 0.91 }) : new T.MeshLambertMaterial({ map }),
    );
    surface.receiveShadow = true;
    surface.material.name = "Laterite";
    surface.name = "terrain:" + cx + ":" + cz;
    scene.add(surface);
    const body = physics.addTerrain(vertices, indices);
    return () => {
      physics.world.removeRigidBody(body);
      scene.remove(surface);
      disposeMeshScene(surface);
    };
  });
  const g = group(scene, { x: 0, z: 0 }),
    rng = new SeededRandom(seed);
  const { west, east, north, south } = districtBounds;
  function barrier(x: number, z: number, w: number, d: number) {
    const y = elevation(x, z);
    // The chapter perimeter remains closed. Use low striped barriers at
    // roads so players can see the continuing carriageway behind them.
    if (roadSurface({ x, z })) {
      box(g, 0x474b46, x, y + 0.36, z, w, 0.72, d);
      box(g, 0xf4bd42, x, y + 0.62, z, w + 0.04, 0.21, d + 0.04);
      box(g, 0xfff3da, x, y + 0.75, z, w + 0.05, 0.06, d + 0.05);
      solid(physics, { x, z }, y + 0.4, w, 5.6, d);
      return;
    }
    box(g, 0xab6844, x, y - 0.36, z, w, 3.1, d);
    box(g, 0xf2c68f, x, y + 1.2, z, w + 0.04, 0.12, d + 0.04);
    solid(physics, { x, z }, y + 0.4, w, 5.6, d);
  }
  if (!openRoads) {
    for (const x of [west, east]) for (let i = north; i < south; i += 3) barrier(x, i + 1.5, 0.26, 3);
    for (const z of [north, south]) for (let i = west; i < east; i += 2) barrier(i + 1, z, 2, 0.26);
  }
  if (openRoads)
    for (const [i, [x, z, direction]] of terraces.entries()) {
      const y = elevation(x, z),
        h = i % 3 === 1 ? 6.4 : 3.45;
      const facade = [0xe5ac6d, 0xd68c5b, 0x98b9a2, 0xf0d395, 0xb6684c][i % 5]!;
      const trim = [0x2d675d, 0x7b3931, 0x2b505c, 0xa74626][i % 4]!;
      box(g, facade, x, y + h / 2, z, 10, h, 7.2);
      solid(physics, { x, z }, y + h / 2, 10, h, 7.2);
      box(g, trim, x, y + 0.48, z, 10.05, 0.96, 7.24);
      for (const s of [-1, 1]) {
        box(g, i % 2 ? 0x834334 : 0x5c6159, x, y + h + 0.29, z + s * 1.97, 10.8, 0.14, 4.08).rotateX(
          s * 0.21,
        );
        for (const j of [-3, 0, 3]) {
          if (h > 6) {
            box(g, 0x30535b, x + j, y + 4.89, z + s * 3.64, 1.6, 1.46, 0.08);
            box(g, 0xf6d999, x + j, y + 4.15, z + s * 3.72, 1.74, 0.11, 0.28);
            box(g, 0x967355, x + j, y + 4.89, z + s * 3.69, 0.1, 1.48, 0.05);
          }
          box(g, trim, x + j, y + 1.18, z + s * 3.66, 2.59, 2.36, 0.1);
          for (let k = 0; k < 6; k++)
            box(g, 0x324846, x + j, y + 0.25 + k * 0.33, z + s * 3.73, 2.47, 0.036, 0.04);
        }
      }
      box(g, trim, x, y + 2.88, z + direction * 4.16, 10.35, 0.12, 1.49).rotateX(0.23 * direction);
      if (i % 3 === 0) {
        for (let r = 0; r < 5; r++) {
          const tank = new T.Mesh(
            new T.CylinderGeometry(0.84, 0.85, 0.33, 12),
            new T.MeshLambertMaterial({ color: r % 2 ? 0x272926 : 0x383d36 }),
          );
          tank.position.set(x + 2.4, y + h + 1 + r * 0.31, z);
          g.add(tank);
        }
        box(g, 0x706556, x + 2.4, y + h + 0.45, z, 2.2, 0.82, 2.2);
        box(g, 0x36566a, x + 2.4, y + h + 1, z + 0.85, 0.11, 0.11, 6.1);
        box(g, 0x36566a, x + 2.4, y + h * 0.5, z + 3.89, 0.11, h + 2, 0.11);
      }
    }
  if (openRoads) for (const [x, z] of palms) solid(physics, { x, z }, 2.6, 0.31, 5.2, 0.31);
  for (let i = 0; i < 9; i++) {
    const x = 218 + i * 13 - (i === 6 ? 6 : 0),
      z = 392.8 - ((x - 218) * 1.38) / 13,
      span = i === 5 ? 7 : i === 6 ? 19 : 13;
    box(g, 0x665744, x, 3.35, z, 0.21, 6.7, 0.21);
    solid(physics, { x, z }, 3, 0.21, 6, 0.21);
    box(g, 0x414848, x, 6.25, z, 0.19, 0.2, 2);
    if (i < 8)
      for (const dz of [-0.78, 0.78])
        box(g, 0x272923, x + span / 2, 6.42, z - span * 0.053 + dz, span + 0.1, 0.04, 0.04, 0.106);
  }
  // Open kiosks and a shaded queue, kept clear of the actual entrances.
  for (const [x, z, c] of [
    [219, 402, 0xb34628],
    [254, 403, 0x187563],
    [274, 383, 0xce8022],
    [322, 352, 0x14755b],
    [231, 364, 0x95512d],
  ] as const) {
    for (const a of [-1.5, 1.5]) box(g, 0x815233, x + a, 1.2, z, 0.1, 2.4, 0.1);
    for (const a of [-1.5, 1.5]) solid(physics, { x: x + a, z }, 1.2, 0.1, 2.4, 0.1);
    solid(physics, { x, z }, 2.4, 3.5, 0.15, 2.4, 0, -0.12);
    box(g, c, x, 2.4, z, 3.5, 0.15, 2.4).rotateX(-0.12);
    box(g, 0x895134, x, 0.5, z, 3, 1, 1);
    solid(physics, { x, z }, 0.55, 3, 1.1, 1);
    for (let i = 0; i < 19; i++) {
      const fruit = box(
        g,
        [0xe39324, 0xb73c20, 0xa3bc35][i % 3]!,
        x + rng.range(-1.3, 1.3),
        1.08,
        z + rng.range(-0.39, 0.39),
        0.2,
        0.21,
        0.23,
        i,
      );
      if (!openRoads) solid(physics, fruit.position, 1.08, 0.2, 0.21, 0.23, i);
    }
  }
  for (const p of [sites.stop, sites.park]) {
    solid(physics, { x: p.x - 1.8, z: p.z }, 1.45, 0.14, 2.9, 0.14);
    box(g, 0x123e35, p.x - 1.8, 1.45, p.z, 0.14, 2.9, 0.14);
    for (const a of [0, Math.PI])
      sign(scene, "DANFO", "ROAD 8    /    ₦100", p.x - 1.8, 2.47, p.z + 0.09 * Math.cos(a), 3, a);
  }
  solid(physics, { x: 320, z: 353 }, 3, 7, 0.17, 5);
  for (const x of [317, 323]) solid(physics, { x, z: 353 }, 1.5, 0.23, 3, 0.23);
  box(g, 0x185642, 320, 3, 353, 7, 0.17, 5);
  for (const x of [317, 323]) box(g, 0xb27835, x, 1.5, 353, 0.23, 3, 0.23);
  sign(scene, "KALAGUN PARK", "DISPATCH     /     BISI", 320, 2.55, 355.55, 6);
  // One lamp over the stop. Warm spill comes from the district circuit.
  box(g, 0x253830, 226.2, 3.1, 400, 0.09, 1, 0.09);
  box(g, 0xffe2a2, 226.2, 3.6, 400, 0.48, 0.18, 0.31);
  // Cull the immutable streetscape in blocks independently of Rapier ownership.
  const pieces = new Map<string, T.Group>();
  for (const obj of [...g.children]) {
    const key = Math.floor(obj.position.x / 28) + ":" + Math.floor(obj.position.z / 28);
    if (!pieces.has(key)) pieces.set(key, group(scene, { x: 0, z: 0 }));
    pieces.get(key)!.add(obj);
  }
  for (const part of pieces.values()) batch(part).material.name = "Masonry";
  scene.remove(g);
  return stream;
}

export const palms = [
  [216, 374],
  [226, 382],
  [264, 377],
  [270, 399],
  [276, 414],
  [282, 369],
  [298.8, 368],
  [324, 381],
  [218, 433],
  [240, 424],
  [268, 441],
  [243, 355],
  [313, 439],
  [323, 406],
  [265, 350],
  [237, 407],
] as const;
