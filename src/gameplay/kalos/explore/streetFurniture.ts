import * as T from "three";
import { crosswalks, routes, stops } from "./flow";
import { markets } from "./economy";
import { batch, pole } from "../street";
import { elevation } from "../roads";

export function fitStreet(group: T.Group) {
  const b = batch(group);
  const { add, sign } = b;
  for (const side of [-1, 1])
    for (const dz of [15.4, 44.6]) {
      b.set(
        928 + side * 18.6,
        4088 + dz,
        0,
        false,
        elevation(928, 4088) + 0.04,
      );
      b.attach(new T.Group()).userData.fixture = { height: 6.3, side };
    }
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
    const marker = b.attach(new T.Group());
    marker.userData.fixture = {
      label: m.name + "  /  " + m.product + "   ₦" + m.price,
      tint: m.tint,
      market: m.id,
    };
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
      b.attach(new T.Group()).userData.fixture = { sign: true };
      b.set(p.x, p.z, p.yaw, true);
    }
  }
  b.finish();
}
