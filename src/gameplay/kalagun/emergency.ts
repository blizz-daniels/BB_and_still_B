import type { Group } from 'three';
import { box } from './geometry';
import { havenSites } from '../../world/emergency';
import plans from '../../world/haven.json';

export function planFor(b: { id: string; template: number }) {
  const p = plans[b.template]!,
    site = havenSites.get(b.id);
  if (!site) return p;
  const [trim, role, suite] =
    site.kind === 'police'
      ? (['#17447c', 'Duty officer', 'Reports and enquiries'] as const)
      : site.kind === 'fire'
        ? (['#bb3626', 'Fire officer', 'Fire and rescue'] as const)
        : (['#04705e', 'Triage nurse', 'Emergency and maternity'] as const);
  return { ...p, name: site.name, paint: '#f6e8cc', trim, role, suite, use: 'Public service' };
}

// Retain the original door, circulation, counters and stair solids. These
// fittings are batched into each station's existing exterior/interior meshes.
export function fitStation(id: string, outer: Group, inside: Group, w: number, d: number, H: number) {
  const site = havenSites.get(id);
  if (!site) return;
  const police = site.kind === 'police',
    fire = site.kind === 'fire';
  const tint = police ? 0x184479 : fire ? 0xbc3527 : 0x08715d;
  const front = d + 0.23,
    white = 0xfff1d4,
    steel = 0x2e3943;
  box(outer, tint, w / 2, 3.01, front, w + 0.26, 0.72, 0.44);
  for (const side of [-1, 1]) {
    const x = w / 2 + side * (w / 2 - 0.54);
    box(outer, tint, x, H / 2, front, 0.64, H, 0.29);
    for (const y of [0.48, 1.19, 2.02]) box(outer, white, x, y, front + 0.16, 0.68, 0.13, 0.07);
  }
  if (!police && !fire) {
    box(outer, tint, w / 2, H + 0.9, d - 0.65, 3.19, 3.01, 0.53);
    box(outer, white, w / 2, H + 0.89, d - 0.34, 0.65, 2.18, 0.13);
    box(outer, white, w / 2, H + 0.89, d - 0.33, 2.18, 0.65, 0.13);
    for (let i = 0; i < 3; i++) {
      const y = i * 3.15;
      box(inside, tint, w * 0.82, y + 1.58, 0.18, 2.04, 0.74, 0.09);
      for (const side of [-1, 1])
        box(inside, white, w * 0.82 + side * 0.44, y + 1.58, 0.24, 0.29, 0.27, 0.08);
      box(inside, steel, w * 0.916, y + 1.05, d * 0.4, 0.07, 2.02, 0.07);
      box(inside, 0x87c7cc, w * 0.916, y + 1.71, d * 0.4, 0.22, 0.37, 0.1);
    }
  } else {
    const x = w * 0.74;
    box(outer, steel, x, H + 2.71, d * 0.45, 0.16, 5.56, 0.16);
    for (let j = 0; j < 3; j++) box(outer, white, x, H + 3.45 + j * 0.71, d * 0.45, 1.69, 0.07, 0.09);
    box(outer, 0xff5236, x, H + 5.54, d * 0.45, 0.18, 0.19, 0.18);
    if (police) {
      box(outer, tint, w * 0.5, H + 0.55, d - 0.54, 1.94, 1.94, 0.44).rotateZ(0.785);
      box(outer, 0xf6b846, w * 0.5, H + 0.55, d - 0.24, 1.06, 1.06, 0.22).rotateZ(0.785);
      for (let i = 0; i < 6; i++)
        box(
          inside,
          i % 2 ? 0xffebbb : 0xa1beb4,
          w * 0.81 + ((i % 3) - 1) * 0.54,
          1.55 + Math.floor(i / 3) * 0.59,
          0.18,
          0.4,
          0.5,
          0.06,
        );
    } else {
      for (let i = 0; i < 3; i++) {
        box(inside, 0xb93421, w * 0.78 + i * 0.59, 1.12, 0.29, 0.44, 2, 0.34);
        box(inside, 0xedd14e, w * 0.78 + i * 0.59, 1.7, 0.48, 0.44, 0.16, 0.06);
      }
      box(outer, tint, w * 0.78, 1.23, front + 0.11, 3.52, 2.42, 0.14);
      for (let i = 0; i < 10; i++)
        box(outer, 0x953523, w * 0.78, 0.21 + i * 0.223, front + 0.21, 3.26, 0.17, 0.09);
    }
  }
  // Motor pool on the apron. Park across the facade and leave the central doorway clear.
  const half = fire ? 1.96 : 2.22;
  const x = w - half - 0.24,
    z = d + 2.11;
  box(outer, steel, x, 0.54, z, half * 2, 0.48, 1.68);
  box(outer, fire ? tint : white, x, 1.02, z, half * 2, 0.73, 1.74);
  box(outer, tint, x, 1.07, z, half * 2 + 0.02, 0.22, 1.77);
  box(outer, 0x294553, x - 0.19, 1.54, z, half * 1.44, 0.72, 1.6);
  box(outer, fire ? tint : white, x - 0.19, 1.98, z, half * 1.48, 0.17, 1.68);
  if (!police) box(outer, fire ? 0x9c3024 : white, x + half * 0.46, 1.91, z, half, 1.21, 1.73);
  for (const s of [-1, 1]) {
    box(outer, s < 0 ? 0xdf3b27 : 0x1674ba, x - 0.79, 2.19, z + s * 0.32, 0.32, 0.2, 0.62);
    for (const a of [-1, 1]) {
      const axle = x + a * half * 0.62;
      box(outer, 0x22282d, axle, 0.44, z + s * 0.8, 0.71, 0.77, 0.26);
      box(outer, 0xb2b5ae, axle, 0.44, z + s * 0.94, 0.38, 0.38, 0.07);
    }
  }
  if (fire) {
    for (let i = 0; i < 7; i++) box(outer, white, x - 0.68 + i * 0.38, 2.69, z, 0.09, 0.09, 1.02);
    for (const s of [-1, 1]) box(outer, steel, x + 0.45, 2.67, z + s * 0.49, 2.55, 0.12, 0.1);
  } else if (!police) {
    box(outer, tint, x + 0.99, 1.96, z + 0.89, 0.2, 0.77, 0.05);
    box(outer, tint, x + 0.99, 1.96, z + 0.89, 0.77, 0.2, 0.05);
  }
  return { x, y: 1.06, z, w: half * 2, h: 2.12, depth: 1.82, pitch: 0 };
}
