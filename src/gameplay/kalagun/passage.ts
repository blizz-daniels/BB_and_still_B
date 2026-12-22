import * as T from "three";
import { box, group, solid, batch } from "./geometry";
import { placed, local, type Place } from "../../world/kalagun";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import type { Day, Door } from "../../simulation/day";

/** A two-way swing leaf. Stay open until both capsules are outside the swept arc. */
export function passage(
  parent: T.Object3D,
  physics: PhysicsWorld,
  d: Day,
  axis: Place,
  y: number,
  w: number,
  h: number,
  color: number,
  key?: Door,
) {
  const hinge = { ...placed(axis, -w / 2, 0), yaw: axis.yaw };
  const frame = group(parent, hinge, hinge.yaw, y);
  const leaf = group(frame, { x: 0, z: 0 });
  box(leaf, color, w / 2, h / 2, 0, w, h, 0.078);
  for (const v of [0.14, h - 0.14]) box(leaf, 0xca9752, w / 2, v, 0, w, 0.07, 0.097);
  for (let u = 0.13; u < w; u += 0.24) box(leaf, 0x533924, u, h / 2, 0, 0.015, h, 0.09);
  box(leaf, 0xefba5e, w - 0.16, 1, 0, 0.13, 0.065, 0.21);
  for (const side of [-1, 1]) box(leaf, 0xe3b679, w - 0.16, 1.01, 0.1 * side, 0.045, 0.24, 0.035);
  batch(leaf);
  const body = solid(physics, axis, y + h / 2, w, h, 0.094, axis.yaw);
  let notify: ((at: Place, open: boolean, gate: boolean) => void) | undefined;
  let f = 0,
    side = 1,
    hold = 0;
  function update(dt: number) {
    let approach = false,
      waiting = false;
    for (const who of ["reggie", "charles"] as const) {
      const p = d.people[who];
      if (p.y < y - 0.28 || p.y > y + h + 0.42 || d.car.driver === who || d.bus.passenger === who) continue;
      const q = local(axis, p),
        dz = Math.abs(q.z);
      if (Math.abs(q.x) < w * 0.5 + 0.24 && dz < (w > 2 ? 2.5 : 1.74)) {
        if (!f && !approach) side = q.z >= 0 ? 1 : -1;
        approach = true;
      }
      if (Math.hypot(q.x + w / 2, q.z) < w + 0.56 && q.x >= -w / 2 - 0.51 && q.z * side < 0.45) waiting = true;
    }
    if (approach || (waiting && f > 0)) hold = 0.55;
    else hold = Math.max(0, hold - dt);
    if (key) d.doors[key] = hold > 0;
    const next = T.MathUtils.clamp(f + dt * (hold ? 3.7 : -1.85), 0, 1);
    if (f === next) return;
    if (f === 0 || next === 0) notify?.(axis, next !== 0, w > 2);
    f = next;
    frame.rotation.y = axis.yaw + side * T.MathUtils.smoothstep(f, 0, 1) * Math.PI * 0.5;
    const mid = placed({ ...hinge, yaw: frame.rotation.y }, w / 2, 0);
    body.setTranslation({ ...mid, y: y + h / 2 }, true);
    body.setRotation(frame.quaternion, true);
  }
  return {
    listen(fn: NonNullable<typeof notify>) {
      notify = fn;
    },
    body,
    update,
    frame,
    get open() {
      return f;
    },
  };
}
