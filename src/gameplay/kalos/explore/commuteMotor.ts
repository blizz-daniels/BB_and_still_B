import type { CarPose } from "./week";
import type { DriveInput } from "../../vehicles/vehicle-physics";
export type Observation = CarPose & { speed: number };
export type Guidance = {
  target: CarPose;
  end: CarPose;
  remaining: number;
  rate: number;
  parking?: boolean;
};
// Rapier's local forward is -Z. The route yaw uses +Z.
export function commuteInput(body: Observation, g: Guidance): DriveInput {
  const dx = g.target.x - body.x,
    dz = g.target.z - body.z;
  const forward = -dx * Math.sin(body.yaw) - dz * Math.cos(body.yaw);
  const right = dx * Math.cos(body.yaw) - dz * Math.sin(body.yaw);
  const reverse = forward < -0.5 && g.parking !== false;
  const error = Math.atan2(
    right,
    g.parking === false ? forward : Math.max(0.1, Math.abs(forward)),
  );
  const steering = Math.max(-1, Math.min(1, error * 1.75));
  const distance = Math.hypot(g.end.x - body.x, g.end.z - body.z);
  const desired = Math.min(
    9 * g.rate,
    reverse ? 2.2 : 9,
    9 / (1 + 3 * Math.abs(error)),
    g.remaining < 9 ? Math.sqrt(4 * Math.max(0, distance - 0.55)) : 9,
  );
  const brake = desired < 0.1 || body.speed > desired + 0.3;
  return {
    forward: brake
      ? 0
      : (reverse ? -1 : 1) *
        Math.min(1, Math.max(0.08, (desired - body.speed) * 0.52)),
    strafe: steering,
    brake,
  };
}
