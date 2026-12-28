import { useEffect, useRef } from "react";
import type { MenuSettings } from "../../app/settings";

export function Backdrop({
  settings,
  paused,
}: {
  settings: MenuSettings;
  paused: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const motionOff = useRef(false);
  motionOff.current = settings.reduceMotion || paused;
  const state = useRef<ReturnType<typeof import("./scene").rooftop>>(undefined);
  useEffect(() => {
    const canvas = ref.current!;
    let closed = false;
    if (
      !canvas.getContext("webgl2", {
        antialias: true,
        powerPreference: "low-power",
        alpha: false,
      })
    ) {
      canvas.dataset.ready = "fallback";
      return;
    }
    const start = () =>
      import("./scene")
        .then(({ rooftop }) => {
          if (closed) return;
          state.current = rooftop(
            canvas,
            settings.graphicsPreset,
            motionOff.current,
          );
        })
        .catch(() => {
          if (!closed) canvas.dataset.ready = "fallback";
        });
    function lost(e: Event) {
      e.preventDefault();
      state.current?.dispose();
      state.current = undefined;
      canvas.dataset.ready = "fallback";
    }
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", start);
    void start();
    return () => {
      closed = true;
      state.current?.dispose();
      state.current = undefined;
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", start);
    };
  }, [settings.graphicsPreset]);
  useEffect(
    () => state.current?.pause(settings.reduceMotion || paused),
    [settings.reduceMotion, paused],
  );
  return (
    <canvas
      className="rooftop"
      ref={ref}
      role="img"
      aria-label="Reggie sits beside Charles on a rooftop, looking out over Kalos Capital at sunset."
    />
  );
}
