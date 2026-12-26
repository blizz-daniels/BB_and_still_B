import * as T from "three";
import { crosswalks, routes, stops } from "./flow";
import { markets } from "./economy";
import { batch, pole, stone } from "../street";
import { elevation } from "../roads";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";

export function fitStreet(group: T.Group, physics: PhysicsWorld) {
  const b = batch(group);
  const { add, sign } = b;
  for (const bay of stops) {
    const p = routes[bay.route]!.pose(bay.s, 1, -bay.curb - 2.85);
    b.set(p.x, p.z, p.yaw - Math.PI / 2);
    for (const x of [-2.25, 2.25])
      add(x, 1.54, 0, 0.115, 3, 0.115, "#25393c", pole);
    add(0, 2.98, 0.65, 4.98, 0.18, 1.92, "#f7b926");
    add(0, 2.68, 1.51, 4.96, 0.54, 0.13, "#155356");
    sign(
      bay.name + "   /   " + routes[bay.route]!.name + "  •  ₦100",
      0,
      2.69,
      1.59,
      4.76,
      0.48,
      "#155356",
    );
    add(0, 0.46, 0, 3.15, 0.14, 0.46, "#af673e");
    for (const x of [-1.35, 1.35]) add(x, 0.22, 0, 0.12, 0.44, 0.36, "#173e42");
  }
  for (const m of markets) {
    const y =
      m.id === 0 ? elevation(928, 4088) + 0.03 : elevation(m.x, m.z) - 0.085;
    const yaw = m.yaw - Math.PI / 2;
    b.set(m.x, m.z, yaw, false, y);
    add(0, 0.44, 0.83, 2.36, 0.89, 0.82, m.tint);
    add(0, 0.9, 0.83, 2.5, 0.115, 0.96, "#d9ac75");
    for (const x of [-1.35, 1.35])
      add(x, 1.27, 0.35, 0.1, 2.6, 0.1, "#714125", pole);
    for (let j = -5; j <= 5; j++) {
      add(
        j * 0.293,
        2.62 - 0.029 * Math.abs(j),
        0.29,
        0.303,
        0.117,
        2.6,
        j % 2 === 0 ? m.tint : "#ffedbb",
      );
      add(
        j * 0.293,
        2.42,
        1.54,
        0.3,
        0.21,
        0.14,
        j % 2 === 0 ? m.tint : "#ffedbb",
      );
    }
    sign(
      m.name + "  /  " + m.product + "   ₦" + m.price,
      0,
      2.19,
      1.63,
      3.17,
      0.44,
      m.tint,
    );
    for (let i = -4; i <= 4; i++)
      for (let k = 0; k < 3; k++)
        add(
          i * 0.254,
          1.05 + 0.05 * (k % 2),
          0.56 + k * 0.26,
          0.25,
          0.26,
          0.26,
          ["#ef9132", "#efbc29", "#7caa39"][(i + 5 + k + m.id) % 3]!,
          stone,
          i * 0.7,
        );
    const c = routes[m.route]!.pose(m.s, 1, 0.83 - m.offset);
    physics.addBox(
      { x: c.x, y: y + 0.44, z: c.z },
      { x: 2.36, y: 0.9, z: 0.82 },
      { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
    );
  }
  for (const [i, s] of crosswalks.entries()) {
    if (!i) continue;
    const w = [7, 8, 7, 5][i]!,
      p = routes[i]!.pose(s, 1, 0);
    b.set(p.x, p.z, p.yaw, true);
    for (let j = -w + 1; j <= w - 1; j++)
      add(j, 0.051, 0, 0.57, 0.016, 3.35, "#f5e9c7");
    for (const dir of [-1, 1]) {
      add((-dir * w) / 2, 0.054, -dir * 3.65, w - 0.6, 0.02, 0.24, "#ffedad");
      const v = routes[i]!.pose(s - dir * 5, dir, w + 1.69);
      b.set(v.x, v.z, v.yaw + Math.PI);
      add(0, 1.39, 0, 0.09, 2.95, 0.09, "#304043", pole);
      sign("WALK", 0, 2.54, 0.08, 1.12, 0.51, "#205973");
      b.set(p.x, p.z, p.yaw, true);
    }
  }
  b.finish();
}
