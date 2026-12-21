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
export const kalagunRoad: Road = (x, z) => {
  const edge = margin(x, z);
  if (edge > 1.36) return { surface: z < 310 ? "grass" : x > 365 ? "mud" : "sand" };
  if (edge > 0.22)
    return x > 213 && x < 283 && Math.abs(z - road8(x)) < 4
      ? { surface: "pavement", lift: 0.09 * Math.min(1, (edge - 0.22) * 3, (1.36 - edge) * 3) }
      : { surface: "gravel" };
  if (x > 212 && x < 292) {
    const v = z - road8(x);
    if (Math.abs(v) < 2.72) {
      const u = x - 262 - 0.19 * v;
      if (Math.abs(u) < 0.9) return { surface: "bump", lift: 0.05 * (1 + Math.cos((u * Math.PI) / 0.9)) };
      for (const [cx, cz] of holes) {
        const h = 1 - ((x - cx) / 0.61) ** 2 - ((v - cz) / 0.38) ** 2;
        if (h > 0) return { surface: "pothole", lift: -0.076 * h };
      }
      if (((x - 247) / 2.2) ** 2 + ((v - 1.46) / 0.91) ** 2 < 1) return { surface: "wet" };
      if (x > 272 && x < 278) return { surface: "broken", lift: 0.015 * Math.sin(4 * x + z * 2) };
    }
  }
  return { surface: "asphalt" };
};
