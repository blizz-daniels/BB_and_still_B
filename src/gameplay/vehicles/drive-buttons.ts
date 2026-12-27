import type { PointerEvent } from "react";
import type { HeldKeys } from "../../engine/input/held-keys";
type Tap = PointerEvent<HTMLButtonElement>;
export function driveButton(keys: HeldKeys, code: string, press?: () => void) {
  return {
    "data-control": code,
    onPointerDown(e: Tap) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      keys.press(e.pointerId, code);
      press?.();
    },
    onPointerMove(e: Tap) {
      if (
        !e.currentTarget.hasPointerCapture(e.pointerId) ||
        (code !== "KeyA" && code !== "KeyD")
      )
        return;
      const next = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest<HTMLElement>("[data-control]")?.dataset.control;
      if (next === "KeyA" || next === "KeyD") keys.press(e.pointerId, next);
    },
    onPointerUp: (e: Tap) => keys.release(e.pointerId),
    onPointerCancel: (e: Tap) => keys.release(e.pointerId, true),
    onLostPointerCapture: (e: Tap) => keys.release(e.pointerId, true),
  };
}
