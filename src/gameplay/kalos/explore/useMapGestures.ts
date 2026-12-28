import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { fit, transformView, worldAt, type View } from "./mapView";
import { playable, type Destination } from "./navigation";
import { range, type Point } from "./places";

export type MapHit = {
  center?: [number, number];
  address: Destination;
  contains: (x: number, y: number) => boolean;
};
export function useMapGestures(
  canvas: RefObject<HTMLCanvasElement | null>,
  market: boolean,
  player: Point | undefined,
  select?: (destination: Destination) => void,
) {
  const hits = useRef<MapHit[]>([]);
  const [adjust, setAdjust] = useState<View>();
  const [hint, setHint] = useState("");
  const [size, setSize] = useState({ w: 600, h: 400 });
  const view = adjust ?? { x: player?.x ?? 0, z: player?.z ?? 0, span: 205 };
  const full = fit(market, size);
  const current = useRef({ view, select });
  current.current = { view, select };
  const enabled = !!select;
  useLayoutEffect(() => {
    const el = canvas.current;
    if (!el || !enabled) return;
    const pointers = new Map<number, Point>();
    let down: Point | undefined;
    const size = () => ({ w: el.clientWidth, h: el.clientHeight });
    const observer = new ResizeObserver(() => {
      const next = size();
      if (!next.w || !next.h) return;
      setSize((old) => {
        if (old.w === next.w && old.h === next.h) return old;
        return next;
      });
      setAdjust((old) =>
        old && old.span >= fit(market, next).span ? fit(market, next) : old,
      );
    });
    observer.observe(el);
    const point = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, z: e.clientY - r.top };
    };
    function hit(p: Point) {
      let best: Destination | undefined,
        dist = Infinity;
      for (let i = hits.current.length - 1; i >= 0; i--) {
        const h = hits.current[i]!;
        if (!h.contains(p.x, p.z)) continue;
        if (!h.center) return best ?? h.address;
        const d = Math.hypot(h.center[0] - p.x, h.center[1] - p.z);
        if (d < dist) {
          best = h.address;
          dist = d;
        }
      }
      return best;
    }
    const change = (from: Point, to: Point, factor: number) => {
      const next = transformView(
        market,
        size(),
        current.current.view,
        from,
        to,
        factor,
      );
      current.current.view = next;
      setAdjust(next);
      setHint("");
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = point(e);
      change(
        p,
        p,
        Math.exp(
          Math.max(
            -0.55,
            Math.min(0.55, e.deltaY * (e.deltaMode ? 0.06 : 0.0024)),
          ),
        ),
      );
    };
    const start = (e: PointerEvent) => {
      if (e.button !== 0 || pointers.size >= 2) return;
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, point(e));
      down = pointers.size === 1 ? point(e) : undefined;
      el.style.cursor = "grabbing";
    };
    const midpoint = (a: Point, b: Point) => ({
      x: (a.x + b.x) / 2,
      z: (a.z + b.z) / 2,
    });
    const move = (e: PointerEvent) => {
      const old = pointers.get(e.pointerId),
        p = point(e);
      if (!old) {
        if (e.pointerType === "mouse" && !pointers.size) {
          const item = hit(p);
          el.style.cursor = item ? "pointer" : "grab";
          el.title = item?.name ?? "Drag to pan · Scroll to zoom";
        }
        return;
      }
      if (down && range(down, p) < 6) return;
      down = undefined;
      pointers.set(e.pointerId, p);
      const other = [...pointers.values()].find((q) => q !== p);
      if (other)
        change(
          midpoint(old, other),
          midpoint(p, other),
          Math.max(12, range(old, other)) / Math.max(12, range(p, other)),
        );
      else change(old, p, 1);
    };
    const end = (e: PointerEvent) => {
      if (!pointers.delete(e.pointerId)) return;
      const p = point(e);
      if (e.type === "pointerup" && down && range(down, p) < 6) {
        const item = hit(p);
        const door = worldAt(current.current.view, p.x, p.z, size());
        if (item || playable(door, market)) {
          setHint("");
          current.current.select?.(
            item ?? {
              code: "custom",
              name: "Map waypoint",
              door,
              category: "Waypoint",
            },
          );
        } else setHint("Outside playable area");
      }
      down = undefined;
      if (!pointers.size) el.style.cursor = "grab";
    };
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("lostpointercapture", end);
    return () => {
      observer.disconnect();
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", end);
      el.removeEventListener("pointercancel", end);
      el.removeEventListener("lostpointercapture", end);
    };
  }, [enabled, market, canvas]);
  function zoom(out: boolean) {
    const levels = [
      65,
      115,
      205,
      350,
      600,
      1000,
      1650,
      2700,
      4500,
      full.span,
    ].filter((n) => n <= full.span);
    const span =
      (out
        ? levels.find((n) => n > view.span + 0.01)
        : levels.reverse().find((n) => n < view.span - 0.01)) ?? view.span;
    setHint("");
    setAdjust(span === full.span ? full : { ...view, span });
  }
  return {
    hits,
    view,
    full,
    hint,
    zoom,
    show: (route?: Point[]) => {
      setHint("");
      setAdjust(fit(market, size, route));
    },
    reset: () => {
      setHint("");
      setAdjust(undefined);
    },
  };
}
