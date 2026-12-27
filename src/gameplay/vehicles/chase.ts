import { MathUtils } from "three";
import type { Motor } from "./vehicle-physics";

// Look a little into the next bend. At high sideslip the travel direction
// matters more than the nose, so the camera doesn't chase a rotating tail.
export function cornerLead(h: Motor["telemetry"]) {
  const turn = MathUtils.clamp(h.targetYaw, -.72, .72);
  const drift = MathUtils.smoothstep(Math.abs(h.slip), .06, .34);
  return MathUtils.smoothstep(h.along, 1, 7) *
    MathUtils.clamp(turn * .14 * (1 - drift) - h.slip * (.35 + drift*.34), -.36, .36);
}
