import type { CharacterMotion } from "../../../engine/physics/physics-world";

// Convert camera-relative world intent into a forward step. Heading is an
// unwrapped angle measured from -Z. There is no animation clock or turn lock.
export function steer(
  heading: number,
  command: CharacterMotion,
  dt: number,
  speed = 0,
) {
  const requested = Math.hypot(command.x, command.z);
  if (requested < 0.025) return { heading, gain: 0, lead: 0 };
  const target = Math.atan2(-command.x, -command.z);
  const error = target - heading;
  let delta = Math.atan2(Math.sin(error), Math.cos(error));
  // At exactly 180 degrees the shortest arc is ambiguous. Choose one side
  // consistently, but honour even a small deliberate change in stick angle.
  if (Math.abs(delta) > Math.PI - 0.003) delta = Math.PI;
  const angle = Math.abs(delta);
  const reversal = angle > 2.1 && speed > 0.3;
  // Plant before an about-face. Shallower turns can carry speed around an arc.
  const rate = reversal ? 1.25 : 12.8 - Math.min(speed, 5.3) * 1.02;
  const step =
    Math.sign(delta) *
    Math.min(angle, rate * dt, angle * (1 - Math.exp(-31 * dt)));
  const remaining = delta - step;
  const gain = reversal
    ? 0
    : Math.max(0, Math.min(1, (1.24 - Math.abs(remaining)) / 0.86));
  return {
    heading: heading + step,
    gain,
    lead: Math.max(-0.23, Math.min(0.23, remaining * 0.26)),
  };
}

export function forwardStep(
  command: CharacterMotion,
  heading: number,
  gain: number,
) {
  const speed = Math.hypot(command.x, command.z) * gain;
  return {
    ...command,
    x: -Math.sin(heading) * speed,
    z: -Math.cos(heading) * speed,
  };
}
