import type { RigidBody } from "@dimforge/rapier3d-compat";
import { MathUtils } from "three";
const { clamp } = MathUtils;

export function tyreState() {
  return {
    spin: 0,
    steer: 0,
    roll: 0,
    pitch: 0,
    settle: 0,
    vx: 0,
    vz: 0,
    loaded: false,
    travel: 0,
  };
}

// Road proxies have planar Rapier bodies. Use the solved velocity at each
// axle, including angular velocity, rather than driving the centre sideways.
export function driveTraffic(
  body: RigidBody,
  state: ReturnType<typeof tyreState>,
  dt: number,
  heading: number,
  error: number,
  target: number,
  length: number,
  wet: number,
) {
  const mass = body.mass(),
    p = body.translation(),
    v = body.linvel();
  const fx = Math.sin(heading),
    fz = Math.cos(heading);
  const along = v.x * fx + v.z * fz;
  const axle = length * 0.305;
  const grip = 9.2 - 2.1 * wet;
  if (state.loaded) {
    const dx = v.x - state.vx,
      dz = v.z - state.vz;
    const shock = Math.hypot(dx, dz);
    if (shock > 1.5) {
      state.settle = Math.min(1.65, 0.24 + shock * 0.12);
      state.roll = clamp(state.roll - (dx * fz - dz * fx) * 0.022, -0.16, 0.16);
      state.pitch = clamp(
        state.pitch + (dx * fx + dz * fz) * 0.018,
        -0.12,
        0.12,
      );
    }
  }
  state.loaded = true;
  state.settle = Math.max(0, state.settle - dt);
  const recovering = state.settle > 0;
  const desired = recovering
    ? 0
    : target * clamp(1 - Math.abs(error) * 0.5, 0.22, 1);
  const lock = Math.min(
    0.61,
    Math.atan((2 * axle * grip * 0.72) / Math.max(1, along * along)),
  );
  const steer =
    recovering || desired < 0.05 ? 0 : clamp(error * 1.25, -lock, lock);
  state.steer += clamp(steer - state.steer, -1.65 * dt, 1.65 * dt);
  const acceleration = clamp(
    (desired - along) / Math.max(dt, 0.12),
    -grip * 0.85,
    2.9,
  );
  const frontLoad = clamp(
    0.54 - (acceleration * 0.52) / (2 * axle * 9.81),
    0.35,
    0.75,
  );
  for (const end of [1, -1]) {
    const contact = {
      x: p.x + end * axle * fx,
      y: p.y,
      z: p.z + end * axle * fz,
    };
    const u = body.velocityAtPoint(contact);
    const angle = heading + (end > 0 ? state.steer : 0);
    const x = Math.sin(angle),
      z = Math.cos(angle);
    const slip = u.x * z - u.z * x;
    const load = end > 0 ? frontLoad : 1 - frontLoad;
    const side = -slip / Math.max(0.052, dt * 2);
    const impulse =
      mass *
      load *
      dt *
      Math.min(1, grip / Math.max(0.001, Math.hypot(acceleration, side)));
    body.applyImpulseAtPoint(
      {
        x: (x * acceleration + z * side) * impulse,
        y: 0,
        z: (z * acceleration - x * side) * impulse,
      },
      contact,
      true,
    );
  }
  const after = body.linvel();
  state.vx = after.x;
  state.vz = after.z;
  state.spin = body.angvel().y;
  state.travel += along * dt;
  state.roll = MathUtils.damp(
    state.roll,
    clamp(-along * state.spin * 0.009, -0.08, 0.08),
    5,
    dt,
  );
  state.pitch = MathUtils.damp(state.pitch, acceleration * 0.005, 5, dt);
  return along;
}
