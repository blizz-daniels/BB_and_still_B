import { construction, stops, names } from "./storeys";
import * as T from "three";
import { characterFootOffset } from "../../../engine/physics/physics-world";
import { batch, cube, disc } from "../street";
import { elevation } from "../roads";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";

export const grandX = 928,
  grandZ = 4088,
  grandY = elevation(grandX, grandZ) + 0.045,
  guestY = 18.9;
const walnut = "#653629",
  dark = "#271f22",
  teal = "#0b4d49",
  jade = "#19796c",
  sand = "#edd8b0",
  bone = "#fff0d0",
  gold = "#cb913f",
  brass = "#f2bf63",
  light = "#fff2aa",
  rust = "#b24b28",
  glass = "#28485b",
  ink = "#1e2832";
export const liftSeconds = 5.4;
export function travel(seconds: number) {
  const t = T.MathUtils.clamp(seconds / liftSeconds, 0, 1);
  return t * t * (3 - 2 * t);
}

// Front is +Z. The hotel, lift and Charles all stay in the island coordinate frame.
export function grand(scene: T.Scene, physics?: PhysicsWorld) {
  const root = new T.Group();
  root.name = "Kalos Grand";
  scene.add(root);
  root.position.set(grandX, grandY, grandZ);
  const k = batch(root),
    { add: a } = k;
  const circle = new T.CylinderGeometry(0.5, 0.5, 1, 36);
  const globe = new T.SphereGeometry(0.5, 14, 9);
  const leaf = new T.SphereGeometry(0.5, 7, 5);
  const fixed = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    q = new T.Quaternion(),
  ) =>
    physics?.addBox(
      { x: x + grandX, y: grandY + y, z: z + grandZ },
      { x: w, y: h, z: d },
      q,
    );
  function wall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
  ) {
    a(x, y, z, w, h, d, col);
    return fixed(x, y, z, w, h, d);
  }
  function sign(
    msg: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    back = false,
    color = teal,
  ) {
    k.set(x, z, back ? Math.PI : 0, false, 0);
    k.sign(msg, 0, y, 0, w, h, color);
    k.set(0, 0, 0, false, 0);
  }
  function crest(x: number, y: number, z: number, s: number, back = false) {
    const f = back ? -1 : 1;
    a(x, y, z, s * 1.32, s * 1.32, 0.045, brass, cube, 0, Math.PI * 0.25);
    a(
      x,
      y,
      z + f * 0.03,
      s * 1.17,
      s * 1.17,
      0.04,
      teal,
      cube,
      0,
      Math.PI * 0.25,
    );
    for (let j = -2; j <= 2; j++) {
      const h = s * (j === 0 ? 0.79 : Math.abs(j) === 1 ? 0.44 : 0.63);
      a(
        x + j * s * 0.147,
        y - s * 0.31 + h / 2,
        z + f * 0.066,
        s * 0.104,
        h,
        0.05,
        brass,
        cube,
        0,
        -j * 0.064,
      );
    }
    a(x, y - s * 0.43, z + f * 0.066, s * 0.7, s * 0.06, 0.05, brass);
  }
  function planter(x: number, y: number, z: number, s: number) {
    a(x, y + 0.35 * s, z, 0.78 * s, 0.7 * s, 0.78 * s, teal, disc);
    for (const h of [0.1, 0.63, 0.69])
      a(x, y + s * h, z, s * 0.81, 0.036 * s, 0.81 * s, brass, circle);
    for (let i = 0; i < 16; i++) {
      const t = i * 2.4,
        r = (0.26 + 0.16 * Math.sin(i * 1.7)) * s;
      a(
        x + r * Math.cos(t),
        y + s * (1.24 + 0.31 * Math.cos(i * 4)),
        z - r * Math.sin(t),
        s * 0.24,
        (1.6 - 0.022 * i) * s,
        0.35 * s,
        ["#42814d", "#265a37", "#668539"][i % 3]!,
        leaf,
        t,
        -0.42 - 0.034 * i,
      );
    }
    fixed(x, y + 0.38 * s, z, 0.8 * s, 0.76 * s, 0.8 * s);
  }
  function pendant(x: number, y: number, z: number, v: number) {
    a(x, y - v / 2, z, 0.028, v, 0.028, gold);
    a(x, y - v, z, 0.33, 0.55, 0.33, light, circle);
    for (const j of [-1, 1])
      a(x, y - v + j * 0.24, z, 0.39, 0.09, 0.39, gold, circle);
  }
  function art(x: number, y: number, z: number, w: number, s = 1) {
    a(x, y, z, w, 2.04, 0.13, gold);
    a(x, y, z + s * 0.081, w - 0.14, 1.9, 0.06, teal);
    for (let i = 0; i < 19; i++) {
      const r = Math.sin(0.51 * i) * 0.32 + 0.36 * Math.sin(i * 0.84);
      a(
        x + w * 0.046 * (i - 9),
        y - 0.54 + r * 0.31,
        z + s * 0.13,
        w * 0.045,
        0.68 + 0.62 * r,
        0.062,
        [gold, rust, sand, "#50817a"][i % 4]!,
      );
    }
    a(x + w * 0.18, y + 0.42, z + s * 0.16, 0.65, 0.66, 0.08, brass, globe);
  }
  function sofa(
    x: number,
    y: number,
    z: number,
    w: number,
    side: number,
    c: string,
  ) {
    wall(x, y + 0.31, z, w, 0.57, 1, c);
    a(x, y + 0.72, z - 0.43 * side, w, 0.69, 0.22, c);
    a(x, y + 0.09, z, w - 0.18, 0.2, 0.91, walnut);
    for (const j of [-1, 1]) {
      a(x + j * (w / 2 - 0.1), y + 0.6, z, 0.23, 0.42, 1.02, c);
      a(
        x + j * (w / 2 - 0.52),
        y + 0.83,
        z - 0.17 * side,
        0.51,
        0.55,
        0.25,
        j === 1 ? rust : gold,
        cube,
        0,
        j * 0.18,
      );
    }
  }
  const G = guestY;
  // Structural shell, upper bays and entrance canopy. The lobby is double height.
  function slab(y: number, h: number, color: string) {
    for (const s of [-1, 1]) wall(s * 11.45, y, 0, 19.1, h, 26, color);
    wall(0, y, -9.5, 3.8, h, 7, color);
    wall(0, y, 5.5, 3.8, h, 15, color);
  }
  const build = construction(root, k, fixed, 0, {
    color: "#785646",
    opacity: 0.24,
  });
  build.stair(21, 0, -Math.PI / 2, 9, 3.15);
  // Enclose the east stair tower on its existing structural footprint.
  // A single uninterrupted shaft avoids cutting through the room 601 gallery.
  const towerHeight = stops[9]! + 3;
  wall(24.57, towerHeight / 2, 2.63, 0.14, towerHeight, 8.08, teal);
  for (const z of [-1.38, 6.66])
    wall(22.76, towerHeight / 2, z, 3.65, towerHeight, 0.14, sand);
  wall(22.75, towerHeight, 2.63, 3.73, 0.2, 8.16, walnut);
  for (const y of stops) {
    a(24.66, y + 0.12, 2.63, 0.1, 0.21, 8.09, brass);
    a(22.74, y + 2.85, 0, 1.82, 0.09, 0.5, light);
    sign(
      y === 0 ? "LOBBY" : "LEVEL " + Math.round(y / 3.15),
      22.76,
      y + 1.64,
      -1.29,
      1.98,
      0.47,
    );
  }
  physics?.primary.useStairRamps();
  for (const [i, y] of stops.entries()) {
    if (i === 9) {
      slab(y - 0.12, 0.24, bone);
      for (const s of [-1, 1]) {
        wall(s * 1.86, y + 1.51, -4, 0.18, 3.04, 4.1, walnut);
        wall(s * 1.56, y + 1.51, -2, 0.72, 3.04, 0.18, teal);
      }
      wall(0, y + 1.51, -6, 3.8, 3.04, 0.18, teal);
      wall(0, y + 2.7, -2, 2.4, 0.68, 0.18, teal);
      wall(0, y + 3.12, -4, 4.4, 0.2, 4.6, walnut);
      sign("09  /  SKY", 0, y + 2.68, -1.88, 2.5, 0.48);
      for (const s of [-1, 1]) {
        wall(0, y + 0.53, s * 12.91, 42, 1.06, 0.18, teal);
        for (const t of [-1, 1])
          wall(s * 20.9, y + 0.53, t * 7.1, 0.16, 1.06, 11.8, teal);
        wall(s * 13, y + 0.43, -6, 7, 0.86, 4, walnut);
        for (let j = -3; j <= 3; j++)
          a(s * 13, y + 0.9 + j * 0.086, -3.98, 6.9, 0.04, 0.08, brass);
        // Shaded seating facing the skyline. Keep the east landing clear.
        for (const u of [-1, 1])
          for (const v of [-1, 1]) {
            wall(s * 6 + u * 2.35, y + 1.5, 8 + v * 2.1, 0.14, 3, 0.14, walnut);
            a(s * 6 + u * 2.35, y + 2.65, 8 + v * 2.1, 0.17, 0.16, 0.17, brass);
          }
        for (let j = -6; j <= 6; j++)
          a(s * 6 + j * 0.42, y + 3, 8, 0.24, 0.14, 4.65, walnut);
        for (const v of [-1, 1])
          a(s * 6, y + 2.92, 8 + v * 2.1, 5.3, 0.18, 0.16, teal);
        wall(s * 6, y + 0.29, 9.65, 1.72, 0.58, 0.72, walnut);
        a(s * 6, y + 0.61, 9.65, 1.81, 0.07, 0.8, bone);
        a(s * 6, y + 0.83, 7.55, 3, 0.68, 0.18, teal);
        for (let j = -1; j <= 1; j++)
          a(s * 6 + j * 0.96, y + 0.71, 8, 0.91, 0.16, 0.89, bone);
        planter(s * 9, y, 7, 1.5);
        wall(s * 6, y + 0.32, 8, 3, 0.64, 1.1, jade);
      }
      wall(-20.9, y + 0.53, 0, 0.16, 1.06, 2.6, teal);
      continue;
    }
    if (i === 1) {
      // Retain the double-height reception atrium and chandelier.
      wall(0, y - 0.11, -9.5, 42, 0.22, 7, sand);
      for (const s of [-1, 1])
        wall(s * 11.45, y - 0.11, -2.25, 19.1, 0.22, 7.5, sand);
      wall(0, y - 0.11, -0.25, 3.8, 0.22, 3.5, sand);
      wall(0, y + 0.55, 1.45, 42, 1.1, 0.11, teal);
    } else slab(y - 0.115, 0.23, i % 2 ? bone : sand);
    wall(-20.94, y + 1.51, 0, 0.17, 3.04, 26, sand);
    for (const s of [-1, 1])
      wall(20.94, y + 1.51, s * 7.1, 0.17, 3.04, 11.8, sand);
    wall(20.94, y + 2.79, 0, 0.17, 0.52, 2.4, sand);
    if (!i) {
      wall(-7, 1.5, -12.94, 28, 3, 0.16, walnut);
      wall(15, 1.5, -12.94, 12, 3, 0.16, walnut);
      wall(8, 2.69, -12.94, 2, 0.68, 0.16, teal);

      for (const x of [-11, 11]) build.door(x, 0, -2, "Staff");
      for (const x of [-16, -6, 15]) wall(x, 0.52, -9, 4, 1.04, 1.3, teal);
      for (const x of [-16, -6, 15]) {
        a(x, 1.07, -9, 4.12, 0.08, 1.42, bone);
        for (let j = -2; j <= 2; j++)
          for (let r = 0; r < 2; r++)
            a(
              x + j * 0.68,
              1.2 + r * 0.2,
              -9,
              0.62,
              0.18,
              0.84,
              (j + r) % 2 ? bone : sand,
            );
      }
      build.door(8, 0, -12.93, "Deliveries");
      sign("SERVICE  /  EXIT", 8, 2.66, -12.75, 3.8, 0.53);
      continue;
    }
    if (i !== 6) {
      for (const s of [-1, 1]) {
        wall(s * 1.86, y + 1.51, -4, 0.18, 3.04, 4.1, walnut);
        wall(s * 1.56, y + 1.51, -2, 0.72, 3.04, 0.18, teal);
      }
      wall(0, y + 1.51, -6, 3.8, 3.04, 0.18, teal);
      wall(0, y + 2.7, -2, 2.4, 0.68, 0.18, teal);
      sign(i + "  /  " + names[i], 0, y + 2.68, -1.88, 3.3, 0.48);
      a(0, y + 0.018, 0, 41.8, 0.03, 1.99, teal);
      for (let j = -9; j <= 9; j++)
        a(j * 2, y + 0.04, 0, 0.42, 0.02, 0.42, brass, cube, Math.PI / 4);
    }
    for (const dir of [-1, 1]) {
      if (i === 1 && dir === 1) continue;
      const rear = dir === -1;
      if (rear) {
        build.windowBay(0, y, -12.95, 3.8, -1, false);
        if (i !== 6) {
          wall(-1.86, y + 1.51, -9.5, 0.16, 3.04, 7, bone);
          wall(1.86, y + 1.51, -11.27, 0.16, 3.04, 3.46, bone);
          wall(1.86, y + 1.51, -6.73, 0.16, 3.04, 1.46, bone);
          wall(0, y + 0.47, -12.25, 3.5, 0.94, 0.81, walnut);
          for (const side of [-1, 1])
            a(side * 0.86, y + 0.99, -12.25, 0.95, 0.08, 0.46, bone);
        }
      }
      const w = rear ? 9.55 : 10.5;
      for (const side of [-1, 1])
        for (const j of [0, 1]) {
          const x = side * (21 - w * (j + 0.5)),
            z = dir * 2;
          build.windowBay(x, y, dir * 12.95, w, dir, i >= 4);
          if (i === 6 && rear) continue;
          if (j === 0 || (!rear && side === 1))
            wall(x - (side * w) / 2, y + 1.51, dir * 7.5, 0.14, 3.04, 11, sand);
          for (const t of [-1, 1])
            wall(
              x + t * (w / 4 + 0.48),
              y + 1.51,
              z,
              w / 2 - 0.96,
              3.04,
              0.16,
              sand,
            );
          wall(x, y + 2.69, z, 1.92, 0.7, 0.16, walnut);
          const number =
            i * 100 + (rear ? 1 : 5) + (side === 1 ? 0 : 2) + 1 - j;
          const kitchen = i === 2 && rear && side === 1 && j === 1;
          build.door(x, y, z, kitchen ? "KITCHEN" : String(number));
          sign(
            kitchen ? "SERVICE" : String(number),
            x + 1.58,
            y + 1.57,
            z - dir * 0.1,
            1,
            0.38,
            !rear,
          );
          build.suite(
            x,
            y,
            dir * 7.5,
            w,
            10.7,
            (j + i) % 2 ? teal : rust,
            i >= 4,
            kitchen ? "Kitchen" : names[i]!,
            dir,
          );
        }
    }
  }
  for (const s of [-1, 1]) {
    fixed(s * 11.52, 0.405, 12.95, 18.96, 0.81, 0.16);
    fixed(s * 11.52, 4.3, 12.95, 18.96, 3.56, 0.16);
    for (let j = 1; j < 9; j++) {
      build.slidingPair(s * (0.15 + 2.16 * (j + 0.5)), 1.67, 12.95, 2.05);
      fixed(s * (0.15 + 2.16 * j), 1.67, 12.95, 0.19, 1.74, 0.16);
    }
    fixed(s * 20.27, 1.67, 12.95, 1.5, 1.74, 0.16);
    for (let i = 1; i <= 9; i++) {
      const x = s * (0.15 + 2.16 * i);
      a(x, 3, 13, 0.19, 6, 0.39, gold);
      a(x, 3, 12.75, 0.15, 6, 0.12, walnut);
    }
    for (const y of [0.22, 3.13, 5.76])
      a(s * 11.6, y, 13, 19, 0.22, 0.57, walnut);
    for (let j = 0; j < 3; j++)
      wall(s * (6.4 + j * 6), 3, 13.35, 0.72, 6, 0.85, sand);
    wall(s * 6.52, 2.18, 18.5, 0.62, 4.36, 0.62, walnut);
    for (const y of [0.4, 3.79, 4.06])
      a(s * 6.52, y, 18.5, 0.73, 0.12, 0.73, brass);
    planter(4.33 * s, 0, 16.22, 1.4);
    for (let j = 0; j < 12; j++)
      a(s * (2.31 + j * 0.34), 4.11, 16, 0.13, 0.14, 5.82, walnut);
  }
  wall(0, 4.51, 13, 4.3, 3.23, 0.42, teal);
  a(0, 4.48, 16, 14.66, 0.64, 6.51, teal);
  a(0, 4.86, 16, 14.86, 0.15, 6.62, gold);
  sign("K A L O S   G R A N D", 0, 4.62, 19.39, 11.5, 1.36);
  sign("K A L O S    G R A N D", 0, 3.75, 12.75, 4.4, 0.72, true);
  crest(0, 5.07, 12.64, 0.72, true);
  // Lobby floor, terrazzo grid, lacquered reception and bronze hanging canopy.
  for (let j = -10; j <= 10; j++)
    a(2 * j, 0.003, 5, 0.016, 0.008, 16, "#b79b7c");
  for (let j = -1; j <= 6; j++) a(0, 0.004, 2 * j, 42, 0.009, 0.016, "#b79b7c");
  for (const s of [-1, 1]) {
    for (const u of [1.86, 2.01])
      a(s * u, 0.014, 5.5, 0.041, 0.017, 14.92, gold);
    for (const z of [1.22, 10.56]) {
      const x = s * 5.18;
      wall(x, 3, z, 0.72, 6.14, 0.72, walnut);
      for (const j of [-1, 0, 1])
        a(x + j * 0.19, 3, z + 0.39, 0.04, 6.1, 0.05, gold);
      for (const y of [0.1, 0.28, 5.74, 5.95])
        a(x, y, z, 0.94, 0.14, 0.94, gold);
    }
    for (let j = 0; j < 4; j++) pendant(s * 3.1, 6.08, 1 + j * 3, 1.22);
    planter(s * 4, 0, 11.15, 1.02);
  }
  wall(11, 0.58, 2.04, 9, 1.16, 1.35, walnut);
  a(11, 1.21, 2.04, 9.32, 0.16, 1.58, bone);
  for (let i = 0; i < 45; i++)
    a(
      6.68 + i * 0.196,
      0.61,
      2.76,
      0.085,
      1.06,
      0.09,
      i % 4 === 0 ? gold : "#9b5730",
    );
  for (const x of [8, 11, 14]) {
    a(x, 1.54, 2, 0.14, 0.55, 0.14, ink);
    a(x, 1.75, 2, 1.02, 0.59, 0.11, ink);
    a(x, 1.29, 2.43, 0.93, 0.043, 0.36, dark);
  }
  sign("R E C E P T I O N", 11, 3.97, -1.73, 7.31, 0.94);
  art(-16.4, 1.55, -1.76, 6.45);
  art(-6.72, 1.55, -1.76, 5.34);
  for (const side of [-1, 1]) sign("STAFF", 11 * side, 2.66, -1.76, 1.8, 0.39);
  for (let j = -1; j <= 1; j++) {
    const x = -11.8 + j * 4.2;
    for (const s of [-1, 1])
      sofa(x, 0, 5.8 - s * 1.82, 3.4, s, j === 0 ? rust : teal);
    wall(x, 0.36, 5.8, 2.24, 0.11, 1.19, walnut);
    a(x, 0.24, 5.8, 0.58, 0.46, 0.58, brass, circle);
    a(x, 0.57, 5.8, 0.28, 0.39, 0.28, jade, disc);
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 14; i++) {
      const t = (i * Math.PI) / 7,
        r = 1.1 + j * 0.64;
      pendant(
        Math.cos(t) * r,
        6.12,
        6 + Math.sin(t) * r,
        2.37 - j * 0.47 + 0.15 * Math.cos(t * 3),
      );
    }
  for (let j = 0; j < 4; j++)
    a(
      0,
      0.017,
      6,
      3.21 - 0.56 * j,
      0.012 + j * 0.005,
      3.21 - 0.56 * j,
      j % 2 ? teal : gold,
      cube,
      Math.PI / 4,
    );
  for (const x of [-17, -6.52, 6.52, 17]) planter(x, 0, 8.85, 1.31);
  // Level six. Four furnished guest suites share an inlaid gallery.
  wall(0, G + 1.55, -9.45, 0.18, 3.1, 6.95, walnut);

  a(0, G + 0.016, 0, 41.76, 0.03, 2.26, teal);
  for (let j = -32; j <= 32; j++) {
    a(
      j * 0.63,
      G + 0.035,
      0,
      0.38,
      0.015,
      0.38,
      j % 2 ? gold : jade,
      cube,
      Math.PI / 4,
    );
    for (const s of [-1, 1])
      a(j * 0.63, G + 0.038, s * 0.89, 0.43, 0.015, 0.1, brass);
  }
  for (const s of [-1, 1]) {
    a(0, G + 2.94, s * 1.82, 41.85, 0.14, 0.25, light);
  }
  for (let j = -4; j <= 4; j++) {
    const x = j * 4.45;
    pendant(x, G + 3.04, 0, 0.48);
    if (j % 2)
      art(
        Math.sign(x) * (Math.abs(j) === 1 ? 2.5 : 10.5),
        G + 1.58,
        1.91,
        2.48,
        -1,
      );
    else if (j !== 0) planter(x, G, 1.38, 0.68);
  }
  sign("06    /    LIFTS", 0, G + 2, 1.91, 2.6, 0.52, true);
  for (const s of [-1, 1]) {
    wall(s * 12, G + 1.54, -7.45, 0.17, 3.1, 10.76, walnut);
    for (const j of [0, 1]) {
      const x = s * (8 + 8.45 * j),
        z = -8.6;
      const hx = x + s * 2.34;
      a(x, G + 0.018, z, 6.5, 0.025, 6.78, teal);
      for (const b of [-1, 1])
        a(x + 2.93 * b, G + 0.039, z, 0.06, 0.026, 6.48, gold);
      wall(hx, G + 0.65, z, 3.04, 1.23, 0.18, walnut);
      for (let n = -3; n <= 3; n++)
        a(hx + n * 0.41, G + 1.28, -8.78, 0.4, 1.48, 0.17, teal);
      wall(hx, G + 0.33, -7.19, 2.81, 0.56, 3.03, walnut);
      a(hx, G + 0.72, -7.19, 2.84, 0.35, 3.04, bone);
      a(hx, G + 0.91, -6.42, 2.9, 0.14, 0.67, rust);
      for (const b of [-1, 1])
        a(hx + b * 0.64, G + 0.96, -8, 1.18, 0.22, 0.62, sand);

      sofa(x - s * 2.1, G, -10.1, 2.5, 1, jade);
      planter(x - s * 2.49, G, -4, 0.92);
      for (let n = -1; n < 2; n++)
        pendant(x + n * 0.57, G + 3.07, -7.8, 0.69 + n * 0.15);
      // Writing desk and brass reading lamp.
      const aX = x - s * 1.96;
      wall(aX, G + 0.43, -6.47, 1.16, 0.85, 2.52, walnut);
      a(aX, G + 0.9, -6.47, 1.24, 0.1, 2.68, sand);
      a(aX, G + 1.21, -7, 0.07, 0.61, 0.07, gold);
      a(aX, G + 1.57, -7, 0.53, 0.46, 0.53, light, circle);
      a(aX, G + 1.02, -6.18, 0.62, 0.12, 0.82, teal);
      sign(
        "6 0 " + (1 + 2 * j + (s < 0 ? 1 : 0)),
        x + s * 1.54,
        G + 1.54,
        -1.82,
        1.01,
        0.43,
      );
      sign("K A L O S    G R A N D", x, G + 2.65, -2.19, 2.72, 0.45, true);
      for (const b of [-1, 1]) {
        a(x + 1.09 * b, G + 1.22, -2, 0.12, 2.46, 0.34, walnut);
        a(x + 1.18 * b, G + 1.22, -2.19, 0.044, 2.44, 0.04, brass);
      }
    }
  }
  // Shaft, service walls and landing surrounds.
  for (const y of [0, G]) {
    const h = 3.04;
    const holes = y ? [-16.45, -8, 0, 8, 16.45] : [-11, 0, 11];
    let edge = -21;
    for (const x of [...holes, 22]) {
      const w = x === 0 ? 1.2 : 1;
      const end = x === 22 ? 21 : x - w;
      wall(
        (edge + end) / 2,
        y + h / 2,
        -2,
        end - edge,
        h,
        0.2,
        y ? sand : teal,
      );
      if (x < 22)
        wall(
          x,
          y + 2.36 + (h - 2.36) / 2,
          -2,
          w * 2,
          h - 2.36,
          0.21,
          y ? sand : teal,
        );
      edge = x + w;
    }
    for (const s of [-1, 1]) {
      wall(s * 1.86, y + 1.45, -4, 0.18, 2.94, 4.1, walnut);
      a(s * 1.3, y + 1.25, -1.85, 0.15, 2.5, 0.28, gold);
      for (let j = 0; j < 12; j++)
        a(
          s * (1.57 + j * 0.15),
          y + 1.49,
          -1.86,
          0.085,
          2.98,
          0.11,
          j % 4 === 0 ? gold : walnut,
        );
      a(s * 1.67, y + 1.42, -1.73, 0.26, 0.59, 0.12, dark);
      a(s * 1.67, y + 1.43, -1.65, 0.14, 0.14, 0.036, light, globe);
    }
    wall(0, y + 1.5, -6, 3.8, 3, 0.21, teal);
    sign(
      y ? "06   /   LOBBY   ↓" : "G   /   SUITES   ↑",
      0,
      y + 2.69,
      -1.82,
      2.31,
      0.43,
    );
  }
  crest(0, 4.42, -1.67, 1.31);
  build.glazing();
  k.finish();
  // Physically moving leaves and cab. Update kinematics from the same poses as the film.
  const car = new T.Group();
  car.name = "lift";
  root.add(car);
  const c = batch(car);
  c.add(0, 0.012, -4, 3.66, 0.052, 3.92, "#74523b");
  c.add(0, 2.82, -4, 3.66, 0.14, 3.91, walnut);
  c.add(0, 1.4, -5.81, 3.62, 2.8, 0.18, teal);
  for (const s of [-1, 1]) {
    c.add(s * 1.76, 1.4, -4, 0.12, 2.8, 3.84, walnut);
    for (let j = 0; j < 12; j++)
      c.add(s * 1.68, 1.42, -5.66 + j * 0.31, 0.065, 2.76, 0.036, gold);
    c.add(s * 1.62, 1, -4, 0.09, 0.09, 3.68, brass);
    c.add(s * 1.47, 1.29, -2.21, 0.54, 2.59, 0.21, walnut);
    for (let j = 0; j < 5; j++)
      c.add(s * 1.46, 1.1 + j * 0.16, -2.36, 0.092, 0.092, 0.045, light, globe);
    c.add(s * 0.98, 2.72, -4, 0.08, 0.06, 3.22, light);
    c.add(s * 1.1, 1.4, -5.66, 0.074, 2.74, 0.093, gold);
  }
  c.add(0, 1.7, -5.66, 0.84, 0.84, 0.071, gold, cube, 0, Math.PI / 4);
  c.add(0, 1.7, -5.6, 0.71, 0.71, 0.082, teal, cube, 0, Math.PI / 4);
  for (let i = -2; i <= 2; i++) {
    const h = i === 0 ? 0.42 : Math.abs(i) === 1 ? 0.25 : 0.34;
    c.add(
      i * 0.093,
      1.52 + h / 2,
      -5.54,
      0.058,
      h,
      0.046,
      brass,
      cube,
      0,
      -i * 0.064,
    );
  }
  c.add(0, 1.46, -5.54, 0.46, 0.045, 0.046, brass);
  // Illuminated floor position in the cabin.
  c.add(0.84, 1.75, -5.62, 0.35, 1.47, 0.07, dark);
  for (let i = 0; i <= 9; i++)
    c.add(0.84, 1.18 + i * 0.135, -5.56, 0.16, 0.042, 0.025, gold);
  const marker = new T.Mesh(
    new T.BoxGeometry(0.21, 0.071, 0.032),
    new T.MeshBasicMaterial({ color: light }),
  );
  car.add(marker);
  marker.position.set(0.84, 1.18, -5.53);
  c.finish();
  const doors = [
    ...[-16.45, -8, 8, 16.45].map((x) => ({
      x,
      y: G,
      z: -2,
      w: 1,
      kind: "suite",
    })),
    ...stops.map((y) => ({ x: 0, y, z: -2, w: 1.2, kind: "lift" })),
    { x: 0, y: 0, z: 13, w: 2.06, kind: "entry" },
  ].map(({ x, y, z, w, kind }) => {
    const h = kind === "entry" ? 2.93 : 2.36;
    const leaves = [-1, 1].map((s) => {
      const node = new T.Group();
      root.add(node);
      node.name = kind + " " + x + " " + y + " " + s;
      const d = batch(node);
      d.add(
        0,
        h / 2,
        0,
        w,
        h,
        0.095,
        kind === "suite" ? walnut : kind === "entry" ? glass : "#a37543",
      );
      for (const v of [-1, 1]) {
        d.add(v * (w / 2 - 0.063), h / 2, 0, 0.045, h, 0.136, brass);
        for (const n of [0.21, h - 0.21]) d.add(0, n, 0, w, 0.046, 0.125, gold);
        d.add(-s * (w * 0.5 - 0.17), 1.11, v * 0.095, 0.04, 0.52, 0.056, brass);
      }
      if (kind === "suite")
        for (let j = -3; j <= 3; j++)
          d.add(j * 0.102, h * 0.57, 0, 0.045, 1.22, 0.122, "#804831");
      d.finish();
      const body = fixed(x + s * w * 0.5, y + h / 2, z, w, h, 0.12);
      return { s, node, body };
    });
    let amount = 0;
    function pose(open: number) {
      amount = open;
      for (const { s, node, body } of leaves) {
        const X = x + s * w * (0.5 + open * 1.035);
        node.position.set(X, y, z);
        body?.setTranslation(
          { x: grandX + X, y: grandY + y + h / 2, z: grandZ + z },
          true,
        );
      }
    }
    pose(0);
    return {
      x,
      y,
      z,
      kind,
      pose,
      get open() {
        return amount;
      },
    };
  });
  const inner = new T.Group();
  car.add(inner);
  const screen = batch(inner);
  screen.add(0, 1.35, -2.13, 2.48, 2.73, 0.08, walnut);
  for (const s of [-1, 1])
    screen.add(s * 0.053, 1.35, -2.185, 0.048, 2.7, 0.05, brass);
  screen.finish();
  inner.visible = false;
  const deck = fixed(0, -0.05, -4, 3.72, 0.14, 3.98);
  function setHeight(y: number) {
    inner.visible = !stops.includes(y);
    car.position.y = y;
    marker.position.y = 1.18 + 0.135 * Math.round(y / 3.15);
    deck?.setTranslation(
      { x: grandX, y: grandY + y - 0.05, z: grandZ - 4 },
      true,
    );
  }
  return {
    root,
    car,
    doors,
    setHeight,
    windowControl: build.windowControl,
    updateRooms: build.update,
  };
}

// A single passenger lift. Only the landing occupied by the car can unlock.
// Move the rider with the cabin while the character controller is suspended.
export function passengerLift(
  hotel: Omit<ReturnType<typeof grand>, "windowControl">,
  physics: PhysicsWorld,
  levels = stops,
) {
  const motor = physics.primary;
  let from = 0,
    to = 0,
    elapsed = 0,
    height = 0;
  let rider: T.Vector3 | undefined;
  const local = () =>
    new T.Vector3()
      .copy(motor.body.translation())
      .sub(hotel.root.position)
      .applyQuaternion(hotel.root.quaternion.clone().invert());
  const landing = (p: T.Vector3) =>
    levels[
      T.MathUtils.clamp(
        Math.round((p.y - characterFootOffset) / levels[1]!),
        0,
        levels.length - 1,
      )
    ]!;
  function inCab(p: T.Vector3) {
    return Math.abs(p.x) < 1.56 && p.z < -2.88 && p.z > -5.93;
  }
  function available() {
    const p = local();
    return (
      !motor.isSeated &&
      from === to &&
      inCab(p) &&
      Math.abs(p.y - height - characterFootOffset - 0.02) < 0.24
    );
  }
  function call(level: number) {
    from = height;
    to = level;
    elapsed = 0;
  }
  function board(index = height === 0 ? Math.min(6, levels.length - 1) : 0) {
    if (levels[index] === undefined || levels[index] === height) return false;
    if (!available()) return false;
    rider = local();
    rider.y = characterFootOffset + 0.02;
    call(levels[index]!);
    return true;
  }
  function reset(y: number) {
    from = to = height = y;
    elapsed = 0;
    rider = undefined;
    hotel.setHeight(y);
    for (const d of hotel.doors) d.pose(0);
  }
  function update(
    dt: number,
    guests: { x: number; y: number; z: number }[] = [],
  ) {
    const p = local(),
      level = landing(p);
    hotel.updateRooms(p, dt);
    const near =
      Math.abs(p.x) < 2.38 &&
      p.z < 1.87 &&
      p.z > -6.05 &&
      !motor.isSeated &&
      Math.abs(p.y - characterFootOffset - level) < 0.42;
    if (near && from === to && level !== height) call(level);
    let arrived = false;
    const active = from !== to;
    for (const d of hotel.doors) {
      const open =
        d.kind === "lift"
          ? !active && near && d.y === height
          : (d.kind === "entry" &&
              guests.some(
                (g) =>
                  Math.abs(g.x - grandX) < 2.65 &&
                  Math.abs(g.z - grandZ - d.z) < 3.44 &&
                  Math.abs(g.y - grandY) < 1.3,
              )) ||
            (!motor.isSeated &&
              level === d.y &&
              Math.abs(p.x - d.x) < (d.kind === "suite" ? 1.56 : 2.65) &&
              Math.abs(p.z - d.z) < 3.44);
      const value = T.MathUtils.clamp(
        d.open + (open ? 1 : -1) * dt * 1.43,
        0,
        1,
      );
      if (value !== d.open) d.pose(value);
    }
    if (active) {
      const closed = hotel.doors.every(
        (d) => d.kind !== "lift" || d.open === 0,
      );
      if (closed) {
        elapsed += dt;
        height = from + (to - from) * travel(elapsed);
        hotel.setHeight(height);
        if (elapsed >= liftSeconds) {
          from = height = to;
          arrived = !!rider;
        }
      }
      if (rider) {
        const pos = rider
          .clone()
          .applyQuaternion(hotel.root.quaternion)
          .add(hotel.root.position);
        pos.y += height;
        motor.setSeated(!arrived, pos);
        if (arrived) rider = undefined;
      }
    }
    return arrived;
  }
  function prompt() {
    if (rider) return "Riding";
    if (available())
      return height === 0 ? "Floor " + Math.min(6, levels.length - 1) : "Lobby";
    return "";
  }
  return {
    reset,
    update,
    board,
    available,
    get index() {
      return levels.indexOf(height);
    },
    platform: hotel.car,
    base: hotel.root.position.y,
    heading: hotel.root.rotation.y + Math.PI,
    prompt,
    get riding() {
      return !!rider;
    },
    get moving() {
      return from !== to;
    },
  };
}
