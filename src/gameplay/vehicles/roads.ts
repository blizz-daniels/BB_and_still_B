import { roads } from "../../world/kalagun";
import type { Road } from "./handling";

const segments = roads.flatMap((road) =>
  road.points.slice(1).map(([x = 0, z = 0], i) => {
    const [a = 0, b = 0] = road.points[i]!,
      dx = x - a,
      dz = z - b;
    return { a, b, dx, dz, l: dx * dx + dz * dz, r: road.width / 2 };
  }),
);
export function margin(x: number, z: number) {
  let edge = Infinity;
  for (const { a, b, dx, dz, l, r } of segments) {
    const u = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / l));
    edge = Math.min(edge, Math.hypot(x - a - dx * u, z - b - dz * u) - r);
  }
  return edge;
}
export const road8 = (x: number) => 399 - ((x - 210) * 9) / 82;
export const holes = [
  [235, 1.35],
  [253, -1.06],
  [281, 0.91],
] as const;
// Ground mesh, painted road and wheel friction share these exact footprints.
// Radii are in metres. A wet depression affects grip without becoming a rigid obstacle.
export const roadWear = [
  ...holes.map(([x, v]) => ({ x, z: road8(x) + v, rx: 0.61, rz: 0.43, kind: "pothole" as const })),
  ...[
    [166, 354],
    [154, 377],
    [170, 426],
    [221, 290],
    [260, 411],
    [233, 340],
    [293, 428],
    [355, 361],
    [332, 403],
    [322, 467],
    [377, 493],
    [350, 304],
    [311, 322],
    [194, 465],
    [307, 494],
    [388, 350],
    [275, 452],
    [334, 290],
  ].map(([x, z]) => ({ x: x!, z: z!, rx: 0.77, rz: 0.58, kind: "pothole" as const })),
  ...[
    [247, road8(247) + 1.46],
    [176, 290],
    [217, 339],
    [267, 466],
    [318, 290],
    [384, 418],
    [278, 493],
    [198, 426],
    [347, 367],
    [368, 335],
    [298, 451],
    [223, 397],
    [317, 386],
  ].map(([x, z]) => ({ x: x!, z: z!, rx: 2.18, rz: 0.9, kind: "wet" as const })),
  ...[
    [262, road8(262), 0],
    [273, 290, 0],
    [182, 426, 0],
    [229, 466, 0],
    [316, 452, 0],
    [294, 414, 1],
    [154, 343, 1],
    [360, 447, 1],
    [332, 422, 1],
    [292, 340, 0],
    [372, 335, 0],
  ].map(([x, z, rot]) => ({ x: x!, z: z!, rx: rot ? 1.84 : 0.91, rz: rot ? 0.91 : 2.58, kind: "bump" as const })),
];
export function defect(x: number, z: number) {
  for (const f of roadWear) {
    const u = (x - f.x) / f.rx,
      v = (z - f.z) / f.rz;
    if (Math.abs(u) >= 1 || Math.abs(v) >= 1) continue;
    if (f.kind === "bump") {
      const along = f.rx > f.rz ? v : u,
        end = f.rx > f.rz ? u : v;
      return { surface: f.kind, lift: 0.05 * (1 + Math.cos(Math.PI * along)) * Math.min(1, (1 - Math.abs(end)) * 5) };
    }
    const r = 1 - u * u - v * v;
    if (r > 0) return { surface: f.kind, lift: (f.kind === "wet" ? -0.022 : -0.09) * r };
  }
}
export const kalagunRoad: Road = (x, z) => {
  const mark = defect(x, z);
  if (mark) return mark;
  const edge = margin(x, z);
  if (edge > 1.36) return { surface: z < 310 ? "grass" : x > 365 ? "mud" : "sand" };
  if (edge > 0.22)
    return x > 213 && x < 283 && Math.abs(z - road8(x)) < 4
      ? { surface: "pavement", lift: 0.09 * Math.min(1, (edge - 0.22) * 3, (1.36 - edge) * 3) }
      : { surface: "gravel" };
  if (x > 212 && x < 292) {
    const v = z - road8(x);
    if (Math.abs(v) < 2.72) {
      if (x > 272 && x < 278) return { surface: "broken", lift: 0.015 * Math.sin(4 * x + z * 2) };
    }
  }
  return { surface: "asphalt" };
};

// The Chapter One vehicle's raycasts already hit the displaced surface.
export const pavedRoad: Road = (x, z) => {
  const sample = kalagunRoad(x, z);
  return ["bump", "pothole", "wet"].includes(sample.surface) ? { surface: sample.surface } : sample;
};
