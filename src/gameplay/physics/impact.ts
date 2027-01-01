import * as T from "three";
export type Planar = { x: number; z: number };
export type Strike = {
  x: number;
  z: number;
  strength: number;
  height?: number;
  shot?: boolean;
  contact?: "vehicle" | "pedestrian" | "fall";
  vehicleApproach?: number;
};
export type Chassis = Planar & {
  onIncident?: (
    kind: "pedestrian" | "damage",
    id: number,
    speed: number,
    p: Planar,
  ) => void;
  recoil?: (n: Planar, j: number, p: Planar) => void;
  yaw?: number;
  radius: number;
  halfLength?: number;
  vx?: number;
  vz?: number;
  mass?: number;
  y?: number;
  id?: number;
  spin?: number;
};
export const severity = (v: number) =>
  v < 0.45
    ? "adjust"
    : v < 1.15
      ? "lean"
      : v < 2.15
        ? "step"
        : v < 3.55
          ? "stumble"
          : v < 6
            ? "fall"
            : "hardFall";
export const landing = (v: number, normalY = 1) =>
  Math.max(0, v - 5.45) * (1 + Math.min(0.38, Math.max(0, 1 - normalY) * 1.25));
// Contact speeds are relative normal speeds in m/s. Only compressing pairs transfer impulse.
export function bump(
  a: Planar,
  b: Planar,
  va: Planar,
  vb: Planar,
  ma: number,
  mb: number,
  r = 0.59,
) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    d = Math.hypot(dx, dz);
  if (d >= r) return;
  const x = d ? dx / d : 1,
    z = d ? dz / d : 0;
  const closing = Math.max(0, (va.x - vb.x) * x + (va.z - vb.z) * z);
  const impulse = (1.08 * closing) / (1 / ma + 1 / mb);
  return {
    x,
    z,
    closing,
    loss: impulse / ma,
    gain: impulse / mb,
    depth: r - d,
  };
}
// Cast the person's centre through the car frame over the next fixed step.
// The slab interval catches fast crossings even when neither endpoint overlaps.
export function sweep(
  car: Chassis,
  p: Planar,
  v: Planar,
  r: number,
  dt: number,
) {
  const vx = car.vx ?? 0,
    vz = car.vz ?? 0,
    yaw = car.yaw ?? Math.atan2(-vx, -vz);
  const s = Math.sin(yaw),
    c = Math.cos(yaw),
    dx = p.x - car.x,
    dz = p.z - car.z;
  const ax = v.x - vx,
    az = v.z - vz;
  const start = [dx * c - dz * s, dx * s + dz * c],
    vel = [ax * c - az * s, ax * s + az * c],
    half = [car.radius + r, (car.halfLength ?? car.radius) + r];
  let enter = -Infinity,
    leave = Infinity,
    which = 0,
    sign = 1,
    depth = Infinity,
    near = 0;
  for (let i = 0; i < 2; i++) {
    const h = half[i]!,
      o = start[i]!,
      u = vel[i]!;
    if (h - Math.abs(o) < depth) {
      depth = h - Math.abs(o);
      near = i;
    }
    if (Math.abs(u) < 1e-6) {
      if (Math.abs(o) > h) return;
      continue;
    }
    const t1 = (-h - o) / u,
      t2 = (h - o) / u;
    if (Math.min(t1, t2) > enter) {
      enter = Math.min(t1, t2);
      which = i;
      sign = -Math.sign(u);
    }
    leave = Math.min(leave, Math.max(t1, t2));
  }
  if (enter > dt || leave < 0 || enter > leave) return;
  if (enter < 0) {
    which = near;
    sign = Math.sign(start[near]!) || 1;
  }
  const x = (which ? s : c) * sign,
    z = (which ? c : -s) * sign;
  const vehicleApproach = vx * x + vz * z + (car.spin ?? 0) * (dz * x - dx * z);
  const closing = Math.max(0, vehicleApproach - v.x * x - v.z * z);
  const mass = car.mass ?? 1350;
  return {
    x,
    z,
    depth: Math.max(0, depth),
    closing,
    vehicleApproach,
    strength: Math.min(12, (closing * mass) / (mass + 70)),
    time: Math.max(0, enter),
  };
}
export class Contacts {
  private pairs = new Map<string, number>();
  advance(dt: number) {
    for (const [k, t] of this.pairs)
      if (t <= dt) this.pairs.delete(k);
      else this.pairs.set(k, t - dt);
  }
  touch(key: string) {
    const fresh = !this.pairs.has(key);
    this.pairs.set(key, 0.26);
    return fresh;
  }
  clear() {
    this.pairs.clear();
  }
}
export const vec = (v: Planar, y = 0) => new T.Vector3(v.x, y, v.z);
// Legacy scheduled residents have no simulation velocity. Split the normal
// correction between the controller and the schedule offset, preserving tangent.
export function yieldContact(
  p: Planar & { y: number },
  motion: Planar,
  other: Planar & { y: number },
  dt: number,
) {
  if (Math.abs(p.y - other.y - 0.85) > 1.02) return;
  const h = bump(p, other, motion, { x: 0, z: 0 }, 72, 68, 0.65);
  if (!h) return;
  const push = Math.min(3.8, h.gain + 8 * h.depth) * dt;
  motion.x -= h.x * h.loss;
  motion.z -= h.z * h.loss;
  return { x: h.x * push, z: h.z * push, closing: h.closing };
}
