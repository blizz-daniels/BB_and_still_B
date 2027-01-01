import { blocksRoad } from "../blocks";
import { minutesPerSecond } from "../../society/schedule";
type Point = { x: number; y: number; z: number };
export type Barrier = Point & {
  id: string;
  radius: number;
  vx?: number;
  vz?: number;
};
export type Traffic = {
  sweep?: (
    id: string,
    from: Point & { yaw: number },
    to: Point,
    vehicle: boolean,
  ) => boolean;
  items: Barrier[];
  visible?: (from: Point, to: Point, counter?: boolean) => boolean;
  clear?: (from: Point, to: Point) => boolean;
};
export type Motion = {
  lag: number;
  dx: number;
  dz: number;
  rate: number;
  reason: string;
};
export const neutral = (): Motion => ({
  lag: 0,
  dx: 0,
  dz: 0,
  rate: 1,
  reason: "",
});
export function validMotion(v: Motion, time: number) {
  return (
    !!v &&
    [v.lag, v.dx, v.dz, v.rate].every(Number.isFinite) &&
    v.lag >= 0 &&
    v.lag <= time &&
    Math.hypot(v.dx, v.dz) <= 1.61 &&
    v.rate >= 0 &&
    v.rate <= 1 &&
    typeof v.reason === "string" &&
    v.reason.length <= 80
  );
}
// Project onto the current segment. A walking offset stays in world space
// through corners. A vehicle only changes its speed along the planned route.
export function steer(
  id: string,
  base: Point & { yaw: number },
  speed: number,
  delta: number,
  traffic: Traffic,
  prev = neutral(),
) {
  const dt = delta / minutesPerSecond,
    car = speed > 4,
    radius = car ? 1.18 : 0.36;
  const fx = Math.sin(base.yaw),
    fz = Math.cos(base.yaw);
  const here = { x: base.x + prev.dx, y: base.y, z: base.z + prev.dz };
  // Check the approach before leaving the pavement. Compare predicted
  // positions in the same time frame, including the front and rear of cars.
  if (!car && !blocksRoad(here.x, here.z, .28) &&
      blocksRoad(here.x + fx * 1.2, here.z + fz * 1.2, 0)) {
    for (const b of traffic.items) {
      if (b.id === id || b.radius < .7 || Math.abs(b.y - here.y) > 1.45) continue;
      const dx = b.x - here.x, dz = b.z - here.z;
      const vx = (b.vx ?? 0) - fx * speed, vz = (b.vz ?? 0) - fz * speed;
      const eta = Math.max(0, Math.min(5, -(dx*vx + dz*vz) / (vx*vx + vz*vz || 1)));
      if (Math.hypot(dx + eta*vx, dz + eta*vz) < b.radius + radius + .55)
        return {...prev, lag: prev.lag + delta, rate: 0, reason: b.id};
    }
  }
  const nearby = traffic.items.filter(
    (b) =>
      b.id !== id &&
      Math.abs(b.y - base.y) < 1.45 &&
      Math.abs(b.x - here.x) < 22 &&
      Math.abs(b.z - here.z) < 22,
  );
  let rate = 1,
    reason = "",
    side = 0;
  let targetX = 0,
    targetZ = 0;
  for (const b of nearby) {
    const x = b.x - here.x,
      z = b.z - here.z,
      along = x * fx + z * fz;
    const r = radius + b.radius + 0.16;
    if (along < -0.01 || along > r + (car ? 12 : 3)) continue;
    const lateral = x * fz - z * fx;
    const lateralSpeed = (b.vx ?? 0) * fz - (b.vz ?? 0) * fx;
    const eta = Math.min(1.2, along / speed);
    const cross = lateral + lateralSpeed * eta;
    if (Math.abs(lateral) >= r && Math.abs(cross) >= r && cross * lateral > 0)
      continue;
    const gap =
      along -
      (car ? 1.08 : 0) -
      Math.sqrt(
        Math.max(0, r * r - Math.min(lateral * lateral, cross * cross)),
      );
    const limit = Math.min(
      1,
      Math.sqrt(2 * (car ? 4 : 2) * Math.max(0, gap)) / speed,
      Math.max(0, gap) / Math.max(0.001, speed * dt),
    );
    const canPass =
      !car && b.radius <= 0.55 && Math.abs(lateralSpeed) < 0.4 && along < 2.4;
    if (limit >= rate && !(canPass && !reason)) continue;
    rate = limit;
    reason = b.id;
    side = 0;
    if (canPass) {
      const center = (b.x - base.x) * fz - (b.z - base.z) * fx;
      for (const sign of center > 0 ? [-1, 1] : [1, -1]) {
        const offset = center + sign * (r + 0.13);
        if (Math.abs(offset) > 1.6) continue;
        const to = {
          x: base.x + fz * offset,
          y: base.y,
          z: base.z - fx * offset,
        };
        const ahead = {
          x: to.x + fx * (along + 0.55),
          y: to.y,
          z: to.z + fz * (along + 0.55),
        };
        if (blocksRoad(to.x,to.z,.36) || blocksRoad(ahead.x,ahead.z,.36)) continue;
        if (
          traffic.clear &&
          (!traffic.clear(here, to) || !traffic.clear(to, ahead))
        )
          continue;
        if (
          nearby.some(
            (o) =>
              o !== b &&
              Math.hypot(o.x - to.x, o.z - to.z) < o.radius + radius + 0.12,
          )
        )
          continue;
        targetX = to.x - base.x;
        targetZ = to.z - base.z;
        side = sign;
        rate = Math.min(rate, 0.65);
        break;
      }
    }
  }
  // Keep clearance while passing the shoulder of the obstacle.
  if (
    !side &&
    nearby.some(
      (b) => Math.hypot(b.x - base.x, b.z - base.z) < radius + b.radius + 0.36,
    )
  ) {
    targetX = prev.dx;
    targetZ = prev.dz;
  } else if (!side) {
    targetX = targetZ = 0;
  }
  const f = Math.min(
    1,
    (dt * 1.25) /
      Math.max(0.00001, Math.hypot(targetX - prev.dx, targetZ - prev.dz)),
  );
  const dx = prev.dx + f * (targetX - prev.dx),
    dz = prev.dz + f * (targetZ - prev.dz);
  rate = Math.min(rate, prev.rate + dt * (car ? 0.42 : 1.8));
  return { lag: prev.lag + delta * (1 - rate), dx, dz, rate, reason };
}

// Test both the forward step and the lateral return. Never spend trip time on a
// rejected move. A blocked resident retries without advancing their schedule.
export function checkedStep(id:string,from:Point & {yaw:number},to:{x:number;y:number;z:number},vehicle:boolean,traffic:Traffic,prev:Motion|undefined,next:Motion,delta:number){
 if(traffic.sweep&&!traffic.sweep(id,from,to,vehicle)){
 return {...(prev??neutral()),lag:(prev?.lag??0)+delta,rate:0,reason:vehicle?"Blocked carriageway":"Blocked passage"}
 }
 return next
}
