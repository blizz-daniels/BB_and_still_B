import { MathUtils } from "three";
import type { Strike } from "../../physics/impact";
import type { CharacterMotion } from "../../../engine/physics/physics-world";

// Relative closing speed alone includes the runner's own speed, even at a parked car.
export function playerImpact(hit: Strike) {
  const minor = hit.contact === "pedestrian" ||
    (hit.contact === "vehicle" && (hit.vehicleApproach ?? 0) < 3);
  const strength = minor ? Math.min(2.55, hit.strength) : hit.strength;
  const serious = !minor && strength >= (hit.contact === "fall" ? 2.75 : 3.55);
  return { reaction: { ...hit, strength }, serious };
}

export const recoverySeconds = 4.8;
export function recoveryWeight(remaining: number) {
  return MathUtils.smoothstep(remaining, 0, 1.35);
}

export function limitInjuredStride(command: CharacterMotion, remaining: number) {
  if (remaining <= 0) return;
  // Release the speed restriction after the limp has almost faded.
  const limit = Math.min(command.limit ?? Infinity,
    MathUtils.lerp(4.35, 0.62, MathUtils.smoothstep(remaining, 0, 0.52)));
  const scale = limit / Math.max(limit, Math.hypot(command.x, command.z), 1e-6);
  command.x *= scale;
  command.z *= scale;
  command.limit = limit;
}
