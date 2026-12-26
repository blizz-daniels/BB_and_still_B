import {station} from '../rescue';
import {inApron} from '../../../world/emergency';
import * as T from 'three';
import { batch, disc, pole, cube, plant, stone, type Batch } from '../street';
import { clear, nearJunction, plots, edges, trees } from './land';
import { sample, offset, height, width, total, hold } from './route';
import { ground } from '../civic/ground';
import { towers } from './glass';
import { architecture } from './architecture';
import { finish, forecourt, landscape } from './plaza';
import { flyovers } from './bridges';
import data from './curbs.json';
const ink = '#173044',
  jade = '#076056',
  gold = '#efb24b',
  ivory = '#fff0cb';
function board(b: Batch, w: number, a: string, c: string, gate = false) {
  const { add, sign } = b;
  for (const side of [-1, 1]) {
    add(w * side, 4, 0, gate ? 1.26 : 0.37, 8, 0.61, ink);
    if (gate)
      for (let j = 0; j < 4; j++)
        add(w * side, 0.87 + j * 1.28, 0.33, 0.77, 0.77, 0.13, gold, cube, 0, 0.785);
  }
  add(0, 7.16, 0, w * 2 + 0.81, gate ? 3.85 : 2.76, 0.54, ink);
  add(0, gate ? 9.13 : 8.6, 0, w * 2 + 1, 0.19, 0.77, gold);
  if (gate) {
    sign(a, 0, 7.81, 0.32, 19.91, 2.14, ink);
    sign(c, 0, 6.03, 0.32, 12.57, 1.03, ink);
    for (const side of [-1, 1])
      for (let i = -1; i <= 1; i++)
        add((10.39 + i * 0.45) * side, 7.13, 0.36, 0.24, 1.79 + i * 0.59, 0.14, gold);
  } else {
    for (const d of [-1, 1]) sign(d < 0 ? a : c, (d * w) / 2, 7.16, 0.32, w - 0.35, 2.49, d < 0 ? jade : ink);
  }
}
function kiosk(b: Batch, index: number) {
  const { add, sign } = b;
  const bg = index % 2 ? jade : '#bb4a30';
  add(0, 0.65, 0, 2.43, 1.16, 1.54, ivory);
  add(0, 1.19, 0, 2.59, 0.15, 1.68, ink);
  for (const s of [-1, 1]) add(s * 1.16, 1.92, 0, 0.09, 1.68, 0.09, ink, pole);
  add(0, 2.71, 0, 3.27, 0.3, 2.1, bg);
  sign(index % 2 ? 'PALM JUICE' : 'SUYA  •  GRILL', 0, 2.7, 1.08, 3.1, 0.51, bg);
  for (let i = -3; i <= 3; i++) add(i * 0.26, 1.44, 0.53, 0.2, 0.37, 0.21, i % 2 ? gold : '#e55c35', disc);
}
export function district(scene: T.Scene) {
  ground(scene, { left: 5110, top: 2160, plots, edges, data, finish });
  const move = flyovers(scene),
    glass = towers(scene);
  const cells = new Map<number, { x: number; z: number; group: T.Group; b: Batch }>();
  function tile(x: number, z: number, a = 0) {
    const i = Math.floor(x / 119),
      j = Math.floor(z / 119),
      key = i * 100 + j;
    if (!cells.has(key)) {
      const group = new T.Group();
      scene.add(group);
      cells.set(key, { group, x: i * 119 + 59.5, z: j * 119 + 59.5, b: batch(group) });
    }
    const q = cells.get(key)!.b;
    q.set(x, z, a);
    return q;
  }
  function place(s: number, d: number, a = 0) {
    const p = offset(s, d);
    return tile(p.x, p.z, p.yaw + a);
  }
  for(const p of plots){const b=tile(p.x,p.z,p.yaw);if(!station(b,p.x,p.z))architecture(p,b,glass)}
  glass.finish();
  for (const t of trees) if(!inApron(t.x,t.z,2))plant(tile(t.x, t.z), 0, 0, t.size, t.palm);
  for (const [x, z, yaw, w] of data.bars as [number, number, number, number][]) {
    const d = -w - 1.78;
    const { add } = tile(x + Math.cos(yaw) * d, z - Math.sin(yaw) * d, yaw + Math.PI);
    add(0, 2.34, 0, 0.16, 4.65, 0.16, ink, pole);
    add(0, 4, 0, 0.71, 1.93, 0.37, ink);
    for (let j = 0; j < 3; j++)
      add(0, 3.44 + j * 0.56, 0.23, 0.42, 0.42, 0.19, ['#4ae3ab', '#7f6337', '#712f28'][j]!, stone);
  }
  for (let s = 12, i = 0; s < total - 10; s += 14, i++) {
    const p = sample(s);
    if (
      height(s) > 0 ||
      nearJunction(p.x, p.z, 5) ||
      Math.abs(s - 925) < 16 ||
      Math.abs(s - 1486) < 29 ||
      Math.abs(s - 4790) < 27 ||
      Math.abs(s - hold) < 33 ||
      s > 5160
    )
      continue;
    for (const side of [-1, 1]) {
      const q=offset(s,side*(width(s)+4));if(inApron(q.x,q.z,5))continue;
      if (i % 3 === 0) {
        const { add } = place(s, side * (width(s) + 2.74));
        add(0, 4.35, 0, 0.18, 8.78, 0.19, ink, pole);
        add(0, 0.79, 0, 0.43, 1.48, 0.43, ink, pole);
        add(-side * 1.69, 8.79, 0, 3.63, 0.18, 0.17, ink, cube, 0, -side * 0.16);
        add(-side * 3.46, 9.03, 0, 1.56, 0.22, 0.51, ivory);
        if (i % 2) {
          add(side * 0.76, 5.76, 0, 1.47, 3.46, 0.13, jade);
          for (let j = -1; j <= 1; j++)
            add(side * (0.75 + j * 0.34), 5.77, 0, 0.21, 1.87 + j * 0.64, 0.19, gold);
        }
      }
      const { x, z } = offset(s, side * (width(s) + 5.34));
      if (!clear(x, z, 1.68)) continue;
      const b = tile(x, z, p.yaw - (side * Math.PI) / 2);
      if (i % 13 === 5) {
        kiosk(b, i);
        continue;
      }
      if (i % 5 === 1) {
        for (let j = 0; j < 4; j++) b.add(0, 0.54, j * 0.17, 2.5, 0.13, 0.15, '#9f683e');
        for (const s of [-1, 1]) b.add(0.92 * s, 0.26, 0.22, 0.18, 0.53, 0.61, ink);
      } else {
        b.add(0, 0.34, 0, 9, 0.77, 2.16, ivory);
        b.add(0, 0.88, 0, 8.81, 0.82, 1.94, '#428047');
        plant(b, 0, 0, 1.1 + (i % 5) * 0.11, i % 4 !== 2);
        for (const s of [-1, 1]) b.add(s * 2.8, 1.37, 0, 2.82, 0.55, 1.18, i % 2 ? gold : '#e2685f', stone);
      }
    }
  }
  for (const [s, left, right] of [
    [925, 'FINANCIAL DISTRICT', 'K A L O S   •   C A P I T A L'],
    [1340, 'Stock Exchange  ↑', 'Arcade St  ↑'],
    [2490, 'Silk Row  ↑', 'Skyline  ↱'],
    [2674, 'Skyline Flyover  ↑', 'Bankers Way  ↑'],
    [3530, 'Park Lane  ↑', 'Bankers Way  ↱'],
    [4188, 'Mega Park  ↰', 'Eastern Ring  ↑'],
    [4475, 'Mega Park ↑', 'East Link ↗'],
  ] as const)
    board(place(s, 0, Math.PI), width(s) + 1.91, left, right, s === 925);
  forecourt(tile);
  landscape(tile);
  // Through arrows sit behind the stop bars. Each bent shaft is in the turning lane.
  for (const [s, turn] of [
    [1129, 0],
    [1320, 0],
    [1785, 1],
    [2204, 1],
    [2524, 1],
    [2650, 0],
    [3500, 0],
    [3605, 1],
    [4260, -1],
    [4510, 0],
    [4705, 0],
    [4881, 0],
  ] as const) {
    const { add } = place(s, -2.58);
    add(0, 0.041, 0, 0.26, 0.019, 3.3, ivory);
    if (turn) {
      add(-turn * 0.83, 0.041, 1.52, 1.88, 0.02, 0.27, ivory);
      for (const side of [-1, 1])
        add(-turn * 1.39, 0.041, 1.53 + side * 0.36, 1.45, 0.02, 0.27, ivory, cube, -turn * side * 0.53);
    } else
      for (const side of [-1, 1]) add(side * 0.35, 0.041, 1.22, 0.27, 0.021, 1.55, ivory, cube, -side * 0.5);
  }
  for (const { b } of cells.values()) b.finish();
  return (s: number, t = 0) => {
    move(s, t);
    const p = sample(s);
    for (const c of cells.values()) c.group.visible = (p.x - c.x) ** 2 + (p.z - c.z) ** 2 < 535 ** 2;
  };
}
