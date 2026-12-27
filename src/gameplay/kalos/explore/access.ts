import type { Driver, Place } from "./flow";
import { platform } from "../models/creator";
export type Authority = "personal" | "private" | "service" | "traffic";
export function accessAction(owner: Authority, taken: boolean) {
  return taken || owner === "personal"
    ? "Enter"
    : owner === "traffic"
      ? "Hijack"
      : "Steal";
}
// Traffic assets face +Z. Creator player frames face -Z with the door at +X.
export function driverSide(c: Driver, p: Place) {
  const dx = p.x - c.x,
    dz = p.z - c.z;
  const side = dz * c.dx - dx * c.dz,
    along = dx * c.dx + dz * c.dz;
  const m = platform(c.model);
  return (
    c.enabled &&
    !c.claimed &&
    c.speed < 0.55 &&
    side >= m.width * 0.5 - 0.08 &&
    side < m.width * 0.5 + 1.52 &&
    Math.abs(along - m.drive.seat[2]!) < 1.54
  );
}
export function transfer(c: Driver) {
  if (!c.enabled || c.claimed || c.speed >= 0.55) return false;
  c.claimed = true;
  c.enabled = false;
  c.dwell = 0;
  c.speed = 0;
  return true;
}
