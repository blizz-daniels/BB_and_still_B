import { districts } from "./navigation";
import type { Point } from "./places";

export const azimuth = -0.62,
  tilt = 0.63;
const c = Math.cos(azimuth),
  s = Math.sin(azimuth);
export type View = Point & { span: number };
export type Size = { w: number; h: number };
export function rotate(p: Point) {
  return { x: p.x * c - p.z * s, z: (p.x * s + p.z * c) * tilt };
}
function unrotate(x: number, z: number) {
  return { x: x * c + (z * s) / tilt, z: (z * c) / tilt - x * s };
}
export function worldAt(view: View, px: number, py: number, { w, h }: Size) {
  const offset = unrotate(
    ((px - w / 2) * view.span) / w,
    ((py - h * 0.51) * view.span) / w,
  );
  return { x: view.x + offset.x, z: view.z + offset.z };
}
const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const limits = districts.map((loop) => {
  const points = loop.map(([x, z]) => rotate({ x, z }));
  const xs = points.map((p) => p.x),
    zs = points.map((p) => p.z);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...zs),
    bottom: Math.max(...zs),
  };
});
export function fit(market: boolean, { w, h }: Size, route?: Point[]): View {
  let { left, right, top, bottom } = limits[+market]!;
  if (route?.length) {
    const points = route.map(rotate);
    left = Math.min(...points.map((p) => p.x));
    right = Math.max(...points.map((p) => p.x));
    top = Math.min(...points.map((p) => p.z));
    bottom = Math.max(...points.map((p) => p.z));
  }
  const center = unrotate((left + right) / 2, (top + bottom) / 2);
  const span = Math.max(
    route ? 85 : 350,
    (right - left) * (route ? w / Math.max(0.48 * w, w - 166) : 1.21),
    (((bottom - top) * w) / Math.max(h * 0.4, h - 154)) * 1.08,
  );
  return { ...center, span };
}
export function transformView(
  market: boolean,
  size: Size,
  view: View,
  from: Point,
  to: Point,
  factor: number,
): View {
  const full = fit(market, size);
  const span = clamp(view.span * factor, 65, full.span);
  if (span >= full.span - 0.01 && factor >= 1) return full;
  const anchor = worldAt(view, from.x, from.z, size);
  const cursor = worldAt({ ...view, span }, to.x, to.z, size);
  const point = rotate({
    x: view.x + anchor.x - cursor.x,
    z: view.z + anchor.z - cursor.z,
  });
  const box = limits[+market]!;
  return {
    ...unrotate(
      clamp(point.x, box.left, box.right),
      clamp(point.z, box.top, box.bottom),
    ),
    span,
  };
}
