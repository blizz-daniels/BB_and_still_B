import { freshCondition, type Condition } from "./vehicle-condition";
import type { Tune } from "./handling";
export function readWear(raw: string | null): { condition: Condition; fuel: number } {
  const clean = { condition: freshCondition(), fuel: 100 };
  if (!raw) return clean;
  try {
    const saved = JSON.parse(raw);
    const valid = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1;
    if (!valid(saved.fuel / 100) || typeof saved.fuel !== "number") return clean;
    for (const group of ["parts", "panels"] as const) {
      for (const key of Object.keys(clean.condition[group])) {
        if (!valid(saved.condition[group][key])) return clean;
      }
    }
    return saved;
  } catch {
    return clean;
  }
}
export const limits = {
  spring: [0.55, 1.7],
  compression: [0.6, 1.65],
  rebound: [0.65, 1.56],
  antiRoll: [0, 2],
  travel: [0.65, 1.45],
  rest: [0.8, 1.22],
  wheelMass: [0.68, 1.5],
  tyre: [0.74, 1.28],
  longitudinal: [0.7, 1.35],
  frontGrip: [0.75, 1.2],
  rearGrip: [0.75, 1.2],
  rearStiffness: [0.85, 1.2],
  peakSlip: [0.7, 1.4],
  lock: [0.7, 1.12],
  response: [0.6, 1.6],
  sensitivity: [0.5, 1.25],
  returnRate: [0.6, 1.5],
  counterRate: [0.6, 1.5],
  highSpeed: [0.65, 1.45],
  pressureRate: [0.6, 1.5],
  brakeBias: [0.8, 1.15],
  trail: [0, 1.22],
  stability: [0, 1.45],
  handStrength: [0.65, 1.15],
  drift: [0.65, 1.25],
  recoveryRate: [0.6, 1.7],
  height: [0.74, 1.3],
  front: [0.86, 1.13],
  brake: [0.6, 1.48],
  torqueScale: [0.5, 1.6],
  finalDrive: [0.75, 1.36],
} as const;
export const keys = Object.keys(limits) as (keyof typeof limits)[];
export function restoreTune(base: Tune, raw: string | null) {
  const out = { ...base };
  try {
    const values = JSON.parse(raw ?? "{}");
    for (const key of keys) {
      const [a, b] = limits[key],
        n = values[key];
      if (Number.isFinite(n) && n >= a * base[key] && n <= b * base[key]) out[key] = n;
    }
    for (const key of ["abs", "tc"] as const) if (typeof values[key] === "boolean") out[key] = values[key];
  } catch {
    /* Invalid local override. */
  }
  return out;
}
