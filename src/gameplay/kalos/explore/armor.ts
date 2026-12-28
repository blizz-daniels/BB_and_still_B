import * as T from "three";
import { batch, disc } from "../street";
import type { Fleet } from "./response";

export function armor(
  b: ReturnType<typeof batch>,
  kind: Fleet,
  roof: number,
  width: number,
  length: number,
) {
  const { add, set, sign } = b;
  const steel = "#405261",
    dark = "#192633",
    trim = "#788c93",
    gold = "#ffbc43";
  if (kind === "Patrol") return;
  if (kind === "Tank") {
    // Low track units, return rollers, spaced armour and a separate tracking turret.
    add(0, 0.82, 0, 1.85, 0.94, 4.55, dark);
    add(0, 1.19, 0.03, 2.3, 0.42, 4.56, steel);
    add(0, 1.44, 0.1, 1.94, 0.12, 3.94, trim);
    for (const side of [-1, 1]) {
      add(side * 0.95, 0.51, 0, 0.49, 0.88, 4.53, dark);
      for (let i = -10; i <= 10; i++)
        add(side * 0.96, 0.115, i * 0.215, 0.52, 0.16, 0.12, "#344048");
      for (let i = -3; i <= 3; i++) {
        add(
          side * 1.19,
          0.51,
          i * 0.627,
          0.62,
          0.08,
          0.62,
          trim,
          disc,
          0,
          Math.PI / 2,
        );
        add(
          side * 1.24,
          0.51,
          i * 0.627,
          0.46,
          0.08,
          0.46,
          dark,
          disc,
          0,
          Math.PI / 2,
        );
        add(
          side * 1.29,
          0.51,
          i * 0.627,
          0.19,
          0.04,
          0.19,
          steel,
          disc,
          0,
          Math.PI / 2,
        );
        add(side * 1.18, 1.04, i * 0.637, 0.13, 0.51, 0.59, steel);
        add(side * 1.25, 1.18, i * 0.637, 0.02, 0.065, 0.56, gold);
      }
      add(side * 0.86, 1.25, -2.27, 0.35, 0.16, 0.09, "#fff2b5");
      set(side * 1.26, 0, (side * Math.PI) / 2, false, 0);
      sign("POLICE   /   06", 0, 0.98, 0, 2.4, 0.29, dark);
      set(0, 0, 0, false, 0);
    }
    sign("POLICE", 0, 1.08, 2.34, 1.26, 0.32, dark);
    return;
  }
  const swat = kind === "SWAT";
  if (swat) {
    add(0, 1.22, 1.58, width * 0.99, 1.16, 1.86, steel);
    add(0, 1.82, 1.58, width, 0.14, 1.93, dark);
    add(0, 1.44, 2.53, 1.54, 0.34, 0.06, dark);
  }
  for (const side of [-1, 1]) {
    add(side * 0.51, 0.78, -length / 2, 0.095, 0.76, 0.16, dark);
    add(side * 0.69, roof + 0.06, 0.19, 0.08, 0.12, length * 0.54, dark);
    add((side * width) / 2, 0.46, 0, 0.16, 0.12, 2.02, trim);
    if (swat) {
      for (let i = 0; i < 4; i++)
        add(
          side * width * 0.495,
          1.38 + i * 0.105,
          1.25,
          0.07,
          0.05,
          1.34,
          dark,
        );
      set(side * (width / 2 + 0.035), 1.26, (side * Math.PI) / 2, false, 0);
      sign("SWAT", 0, 1.03, 0, 1.36, 0.34, dark);
      set(0, 0, 0, false, 0);
    }
  }
  for (let i = 0; i < 2; i++)
    add(0, 0.58 + i * 0.37, -length / 2 - 0.07, 1.44, 0.1, 0.12, dark);
  if (swat) add(0, roof + 0.035, 0.65, 1.45, 0.15, 1.68, steel);
  else {
    add(
      0,
      0.98,
      length / 2,
      0.74,
      0.22,
      0.74,
      dark,
      disc,
      Math.PI / 2,
      Math.PI / 2,
    );
    add(
      0,
      0.98,
      length / 2 + 0.12,
      0.44,
      0.042,
      0.44,
      trim,
      disc,
      Math.PI / 2,
      Math.PI / 2,
    );
  }
}

export const hullScale = 1.46;
export const tankHull = {
  length: 4.63 * hullScale,
  width: 2.57 * hullScale,
  height: 2.38 * hullScale,
};

export function turret(parent: T.Group) {
  const pivot = new T.Group();
  pivot.name = "Pulse turret";
  pivot.position.set(0, 1.94, 0.27);
  parent.add(pivot);
  const b = batch(pivot),
    dark = "#192633",
    steel = "#405261",
    rim = "#90eaff";
  b.set(0, 0, 0, false, 0);
  b.add(0, -0.33, 0, 1.62, 0.31, 1.62, dark, disc);
  b.add(0, -0.05, 0, 1.89, 0.54, 2.12, steel, disc);
  b.add(0, 0.26, 0.19, 1.2, 0.12, 1.29, dark, disc);
  b.add(0, 0.38, 0.19, 0.78, 0.14, 0.78, "#788c93", disc);
  b.add(-0.49, 0.6, 0.45, 0.04, 0.96, 0.04, dark);
  b.add(0, 0, -1.05, 0.68, 0.36, 0.54, dark);
  b.add(0, 0, -2.03, 0.19, 0.19, 1.65, steel);
  for (let n = 0; n < 4; n++)
    b.add(0, 0, -1.58 - n * 0.21, 0.245, 0.245, 0.085, rim);
  b.add(0, 0, -2.84, 0.31, 0.3, 0.4, dark);
  b.add(0, 0, -3.05, 0.21, 0.21, 0.04, rim);
  b.finish();
  return pivot;
}
