import * as T from "three";
import { batch, cube, pole, disc, plant, stone } from "../street";
import { streetBox } from "../collision";
import { elevation, westShore } from "../roads";
import {
  strand,
  openBeaches,
  counters,
  shores,
  lodges,
  seaLevel,
  shorePoint,
  type Frame,
} from "./beachPlan";

const cream = "#fff1d2",
  timber = "#8b5030",
  dark = "#392e2b",
  teal = "#107673",
  coral = "#bf432e";
const cloth = [coral, teal, "#dc9022", "#31578d"];
const ring = new T.TorusGeometry(0.37, 0.088, 7, 24);
const sail = new T.CylinderGeometry(0.12, 1, 0.46, 4, 1, true, 0, Math.PI / 5);

// Shared edges keep the sand continuous at curved sections. Fade into grass
// along an irregular dune line and leave gaps at transport corridors.
function sand(scene: T.Object3D) {
  const palette = [
    "#dab17a",
    "#e9c68c",
    "#f2d79f",
    "#ebcb94",
    "#dfba81",
    "#caa86e",
  ].map((c) => new T.Color(c));
  const n = strand.length;
  function row(i: number) {
    const a = strand[(i + n - 1) % n]!,
      b = strand[i % n]!;
    const [x, z] = westShore[i % n]!;
    const r = Math.atan2(
      Math.sin(a.r) + Math.sin(b.r),
      Math.cos(a.r) + Math.cos(b.r),
    );
    const width = Math.min(a.depth, b.depth);
    return { x, z, r, width };
  }
  for (let tile = 0; tile < n; tile += 4) {
    const xyz: number[] = [],
      colors: number[] = [],
      faces: number[] = [];
    for (let i = tile; i < Math.min(tile + 4, n); i++) {
      const a = row(i),
        b = row(i + 1),
        edge = strand[i]!;
      if (!edge.depth) continue;
      for (let j = 0; j <= 8; j++) {
        const t = j / 8,
          blend = Math.sin(t * Math.PI);
        const width =
          a.width * (1 - t) +
          b.width * t +
          blend *
            (edge.depth -
              (a.width + b.width) * 0.5 +
              1.3 * Math.sin(i * 2 + j));
        for (let k = 0; k < 6; k++) {
          const d = (width * k) / 5;
          const q = {
            x:
              a.x * (1 - t) +
              b.x * t +
              d * ((1 - t) * Math.sin(a.r) + t * Math.sin(b.r)),
            z:
              a.z * (1 - t) +
              b.z * t +
              d * ((1 - t) * Math.cos(a.r) + t * Math.cos(b.r)),
          };
          const h = seaLevel(q) - (k === 5 ? 0.052 : 0);
          const at = xyz.length / 3;
          xyz.push(q.x, h, q.z);
          const c = palette[k]!.clone().multiplyScalar(
            0.98 + 0.035 * Math.sin(31 * i + j * 7 + k),
          );
          colors.push(c.r, c.g, c.b);
          if (k && j) faces.push(at - 7, at, at - 1, at - 7, at - 6, at);
        }
      }
    }
    if (!faces.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(faces);
    g.computeVertexNormals();
    const mesh = new T.Mesh(
      g,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    );
    mesh.receiveShadow = true;
    mesh.userData.ground = true;
    mesh.userData.surface = "grass";
    scene.add(mesh);
  }
}
export function beachFittings(scene: T.Object3D) {
  sand(scene);
  const tiles: { g: T.Group; p: Frame; range: number }[] = [];
  function site(p: Frame, range = 170) {
    const g = new T.Group();
    scene.add(g);
    tiles.push({ g, p, range });
    const b = batch(g);
    b.set(p.x, p.z, p.r, false, seaLevel(p));
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      col: string,
      solid = false,
      yaw = 0,
      tilt = 0,
    ) {
      b.add(
        x,
        y,
        z,
        w,
        h,
        d,
        col,
        cube,
        yaw,
        tilt,
        solid ? streetBox("wood", w, h, d) : false,
      );
    }
    const post = (x: number, z: number, h: number, r = 0.13, c = timber) =>
      b.add(x, h / 2, z, r, h, r, c, pole, 0, 0, streetBox("wood", r, h, r));
    function umbrella(x: number, z: number, color: string) {
      post(x, z, 2.88, 0.075);
      for (let j = 0; j < 10; j++) {
        const angle = (j * Math.PI) / 5;
        b.add(x, 2.57, z, 2, 1, 2, j % 2 ? color : cream, sail, angle);
        const t = angle + Math.PI / 10;
        box(
          x + 1.89 * Math.sin(t),
          2.28,
          z + 1.89 * Math.cos(t),
          1.2,
          0.14,
          0.055,
          j % 2 ? color : cream,
          false,
          t,
        );
      }
      b.add(x, 2.9, z, 0.16, 0.13, 0.16, cream, stone);
    }
    function chair(x: number, z: number, color: string) {
      box(x, 0.45, z, 0.78, 0.1, 0.58, cream, true);
      for (const s of [-1, 1]) {
        box(x + s * 0.34, 0.26, z, 0.069, 0.52, 0.49, timber);
        box(x + s * 0.36, 0.69, z, 0.075, 0.07, 0.68, timber);
        box(x + s * 0.36, 0.52, z - 0.23, 0.06, 0.35, 0.06, timber);
      }
      for (let j = -3; j <= 3; j++)
        box(
          x + j * 0.103,
          0.93,
          z + 0.31,
          0.104,
          0.89,
          0.08,
          j % 2 ? color : cream,
        );
      box(x, 1.39, z + 0.31, 0.82, 0.065, 0.09, timber);
    }
    return { b, box, post, umbrella, chair };
  }
  for (const [i, p] of shores.entries()) {
    const { b, box, post, umbrella, chair } = site(p);
    const shade = cloth[i]!;
    umbrella(-3.7, 1.13, shade);
    for (const x of [-4.5, -2.9]) chair(x, 0, shade);
    // Elevated timber watch platform, access ladder, float and signal mast.
    for (const x of [-10, -7.8])
      for (const z of [-2, 0.1]) post(x, z, 4.45, 0.17, cream);
    box(-8.9, 1.83, -0.95, 2.87, 0.24, 2.77, timber, true);
    for (let j = 0; j < 7; j++)
      box(
        -8.9,
        2 + j * 0.133,
        -2.12,
        2.65,
        0.123,
        0.11,
        j === 5 ? cream : coral,
      );
    for (const s of [-1, 1]) {
      box(-8.9 + s * 1.18, 2.87, -0.95, 0.11, 0.11, 2.32, cream);
      box(-8.9 + s * 0.47, 1.16, 0.47, 0.095, 2.32, 0.1, timber, true);
    }
    for (let j = 0; j < 6; j++)
      box(-8.9, 0.23 + j * 0.29, 0.48, 1, 0.074, 0.13, cream);
    box(-8.9, 4.47, -0.95, 3.4, 0.14, 3.45, coral);
    b.sign("LIFEGUARD", -8.9, 3.89, 0.2, 2.45, 0.47, coral);
    b.add(-10, 1.16, 0.22, 1, 1, 1, "#f06421", ring);
    post(-10.7, -1, 5.8, 0.075);
    for (const s of [0, 1])
      box(-10.13, 5.65 - 0.29 * s, -1, 1.19, 0.29, 0.05, s ? coral : "#ffdc49");
    plant(b, 10, 4.4, 0.92, true);
    b.finish();
  }
  for (const a of openBeaches) {
    if (a.index % 4 !== 1 || a.depth < 15) continue;
    const { b, umbrella, chair, box } = site(
      { ...shorePoint(a, 0, 11), r: a.r },
      105,
    );
    const tint = cloth[(a.index >> 2) % 4]!;
    umbrella(0, 0.97, tint);
    chair(-0.81, 0, tint);
    chair(0.81, 0, tint);
    for (let j = 0; j < 9; j++)
      box(
        3.4,
        0.02,
        -0.8 + j * 0.22,
        1.06,
        0.02,
        0.223,
        j % 3 === 0 ? cream : tint,
      );
    plant(b, -5, 1.6, 0.78, true);
    b.finish();
  }
  for (const [i, c] of counters.entries()) {
    const { b, box, post } = site(c);
    const color = cloth[i % 4]!;
    for (const x of [-2.36, 2.36])
      for (const z of [-2.15, 0.15]) post(x, z, 3.2, 0.15);
    box(0, 1.38, -2.18, 4.74, 2.76, 0.12, timber, true);
    for (let j = -11; j <= 11; j++)
      box(j * 0.202, 1.36, -2.08, 0.175, 2.55, 0.07, j % 3 ? color : timber);
    box(0, 0.49, 0, 4.85, 0.98, 0.62, color, true);
    for (let j = -11; j <= 11; j++)
      box(j * 0.205, 0.51, 0.33, 0.16, 0.86, 0.03, timber);
    box(0, 1.02, 0, 5.18, 0.12, 0.85, cream);
    for (let j = 0; j < 2; j++) {
      box(0, 1.4 + j * 0.48, -1.8, 4.62, 0.07, 0.46, cream);
      for (let k = -7; k <= 7; k++) {
        const x = k * 0.28,
          y = 1.57 + j * 0.48;
        b.add(
          x,
          y,
          -1.78,
          0.15,
          0.28,
          0.15,
          [teal, coral, "#f2b031", "#6a912e"][(k + 8 + j) % 4]!,
          disc,
        );
        b.add(x, y + 0.17, -1.78, 0.08, 0.08, 0.08, cream, disc);
      }
    }
    for (let j = -3; j <= 3; j++)
      b.add(-1.41 + j * 0.21, 1.21, 0, 0.22, 0.27, 0.22, "#acbb4e", stone);
    box(1.46, 1.2, 0, 1.49, 0.2, 0.55, dark);
    for (let k = -4; k <= 4; k++) {
      box(1.46 + k * 0.139, 1.34, 0, 0.025, 0.03, 0.66, timber);
      for (let j = -1; j <= 1; j++)
        box(
          1.46 + k * 0.139,
          1.37,
          j * 0.13,
          0.11,
          0.09,
          0.12,
          j === 0 ? coral : "#a35c23",
        );
    }
    for (let s = -1; s <= 1; s += 2)
      box(s * 1.43, 3.32, -1, 3.1, 0.19, 4, color, false, 0, -s * 0.26);
    for (let j = -7; j <= 7; j++)
      box(j * 0.37, 2.68, 0.64, 0.37, 0.33, 0.1, j % 2 ? cream : color);
    b.sign("PALM & PEPPER", 0, 3.11, 0.84, 4.6, 0.69, dark);
    b.sign(
      i % 2 ? "COCONUT  N100" : "ZOBO  N100",
      -1.22,
      0.58,
      0.37,
      2,
      0.39,
      teal,
    );
    b.sign(
      i % 2 ? "SUYA  N250" : "FISH  N250",
      1.22,
      0.58,
      0.37,
      2,
      0.39,
      coral,
    );
    b.finish();
  }
  for (const [i, p] of lodges.entries()) {
    const { b, box, post } = site(p, 305),
      color = i ? teal : coral;
    // Guest wing faces the arrival court. Three furnished ground-floor rooms
    // and a shaded lobby sit beneath two storeys of recessed balconies.
    const x0 = -10.1;
    box(x0, 0, -2.8, 16.15, 0.06, 7.05, "#c89c71");
    for (const side of [-1, 1]) {
      for (const y of [1.6, 4.6, 7.6]) {
        const ex = x0 + side * 8.13;
        for (const z of [-4.45, -1.15]) {
          box(ex, y, z, 0.11, 1.65, 1.95, "#244652");
          box(ex, y, z, 0.16, 1.7, 0.075, cream);
          box(ex, y + 0.9, z, 0.68, 0.12, 2.32, color);
          box(ex, y - 0.85, z, 0.35, 0.13, 2.13, timber);
        }
      }
    }
    for (const y of [3, 6, 8.98]) {
      box(x0, y, -6.55, 16.36, 0.18, 0.65, color);
      for (const side of [-1, 1])
        box(x0 + side * 8.08, y, -2.77, 0.38, 0.18, 7.5, color);
    }
    box(x0, 4.04, -6.3, 16, 8.2, 0.22, cream, true);
    box(x0, 6.02, -2.78, 16, 5.95, 7.1, cream, true);
    for (let j = 0; j <= 4; j++)
      box(x0 - 8 + j * 4, 1.52, -2.8, 0.16, 3.14, 7.06, cream, true);
    for (let j = 0; j < 4; j++) {
      const x = x0 - 6 + 4 * j;
      for (const y of [1.62, 4.6, 7.6]) {
        box(x, y, -6.44, 2.77, 1.95, 0.16, "#255064");
        for (const n of [-1, 0, 1])
          box(x + n * 1.33, y, -6.55, 0.08, 2, 0.12, cream);
        box(x, y - 1, -6.59, 3.06, 0.14, 0.45, timber);
        for (const n of [-1, 1])
          for (let k = 0; k < 9; k++)
            box(
              x + n * 1.62,
              y - 0.8 + 0.2 * k,
              -6.54,
              0.5,
              0.145,
              0.19,
              color,
            );
      }
      if (j !== 3) {
        box(x - 0.46, 1.53, -6.14, 2.35, 1.42, 0.08, "#387183");
        box(x - 0.46, 1.53, -6.06, 0.07, 1.5, 0.08, cream);
        box(x + 0.35, 0.045, -1.45, 2.56, 0.02, 1.38, color);
        box(x + 1.28, 1.02, -5.4, 0.08, 0.41, 0.08, cream);
        box(x + 1.28, 1.29, -5.4, 0.46, 0.31, 0.46, "#ffda83");
        box(x - 0.5, 0.29, -4.47, 1.91, 0.64, 2.88, timber, true);
        box(x - 0.5, 0.68, -4.47, 1.99, 0.17, 2.87, cream);
        box(x - 0.5, 0.825, -5.37, 1.56, 0.16, 0.52, "#fcfbef");
        box(x - 0.5, 0.79, -3.56, 2, 0.07, 0.62, color);
        box(x + 1.28, 0.42, -5.4, 0.87, 0.84, 0.88, timber, true);
        box(x - 0.66, 1.53, 0.67, 2.62, 3.04, 0.14, cream, true);
        box(x - 0.66, 1.68, 0.77, 2.1, 1.35, 0.1, "#41616c");
        b.sign("10" + (j + 1), x + 1.25, 2.63, 0.86, 0.78, 0.28, color);
      } else {
        box(x, 0.52, -1.35, 2.94, 1.05, 0.82, timber, true);
        box(x, 1.09, -1.35, 3.21, 0.12, 0.92, cream);
        b.sign("RECEPTION", x, 2.2, -2.37, 3, 0.54, color);
      }
      for (const y of [3.12, 6.12]) {
        box(x, y, 0.98, 4.03, 0.18, 2.55, cream);
        box(x, y + 1.45, 0.84, 3.16, 2.71, 0.13, "#254b57");
        for (let n = -1; n <= 1; n++)
          box(x + n * 1.49, y + 1.43, 0.96, 0.072, 2.78, 0.09, timber);
        for (let n = -6; n <= 6; n++)
          box(x + n * 0.293, y + 0.58, 2.16, 0.05, 1.11, 0.05, cream);
        box(x, y + 1.11, 2.16, 4.02, 0.085, 0.12, color);
      }
      post(x - 1.91, 2.12, 9.17, 0.2, cream);
    }
    for (const s of [-1, 1])
      box(
        x0 + 4.2 * s,
        9.98,
        -1.84,
        8.86,
        0.24,
        10.25,
        color,
        false,
        0,
        -s * 0.205,
      );
    box(x0, 9.08, -1.84, 17.36, 0.22, 10.14, timber);
    b.sign(p.name, x0, 8.74, 2.52, 10.5, 1.21, color);
    box(x0, 0.005, 1.85, 16.45, 0.055, 2.42, "#d2ae83");
    box(9.45, 0.009, 0.25, 19, 0.065, 11.97, "#666461");
    for (let j = 0; j <= 6; j++)
      box(1.785 + j * 2.83, 0.055, -2.4, 0.096, 0.012, 5.55, cream);
    for (let j = 0; j < 6; j++)
      box(3.2 + j * 2.83, 0.12, -4.93, 1.75, 0.16, 0.24, cream, true);
    box(0, 0.008, 4, 6.8, 0.065, 4, "#666461");
    plant(b, -18.7, 3.3, 1.08, true);
    plant(b, 18.9, -6.2, 0.93, true);
    post(16, 4.3, 2.48);
    b.sign("P   •   BEACH", 16, 2, 4.42, 3.4, 0.69, teal);
    const d = p.drive;
    for (let j = 0; j < d.d - 7; j += 3) {
      const q = shorePoint(d, 0, -d.d / 2 + j + 1.5);
      b.set(q.x, q.z, d.r, true, elevation(q.x, q.z) - 0.105);
      box(0, 0, 0, 6.85, 0.08, 3.07, "#736b60");
      for (const s of [-1, 1])
        box(3.31 * s, 0.048, 0, 0.09, 0.013, 3.02, cream);
    }
    b.finish();
  }
  return {
    update(eye: { x: number; z: number }) {
      for (const { g, p, range } of tiles)
        g.visible = Math.hypot(eye.x - p.x, eye.z - p.z) < range;
    },
  };
}
