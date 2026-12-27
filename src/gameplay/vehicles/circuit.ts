import { steeringLock } from "./handling";
import { MathUtils, Vector2 } from "three";
import { vehicleYaw, type Motor } from "./vehicle-physics";
import type { XZ } from "../../world/kalagun";
// Fillets allow ordinary traffic to negotiate the angular road graph at finite lock.
const nodes = [
  [210, 399],
  [292, 390],
  [377, 377],
  [337, 309],
  [194, 330],
].map(([x, z]) => new Vector2(x, z));
const route: Vector2[] = [];
for (let i = 0; i < nodes.length; i++) {
  const a = nodes.at(i - 1)!,
    b = nodes[i]!,
    c = nodes[(i + 1) % nodes.length]!;
  const start = b.clone().lerp(a, 8 / b.distanceTo(a)),
    end = b.clone().lerp(c, 8 / b.distanceTo(c));
  for (let j = 0; j < 20; j++) {
    const t = j / 20;
    route.push(
      start
        .clone()
        .multiplyScalar((1 - t) ** 2)
        .addScaledVector(b, 2 * t * (1 - t))
        .addScaledVector(end, t * t),
    );
  }
  const dist = b.distanceTo(c) - 16;
  for (let j = 0; j < dist; j += 0.72) route.push(end.clone().lerp(c, j / (dist + 8)));
}
const node = (i: number) => route[MathUtils.euclideanModulo(i, route.length)]!;
export function nearest(p: XZ) {
  let min = Infinity,
    key = 0;
  route.forEach((v, i) => {
    const r = (p.x - v.x) ** 2 + (p.z - v.y) ** 2;
    if (r < min) {
      min = r;
      key = i;
    }
  });
  return key;
}
export function lane(i: number, direction = 1, offset = 0) {
  const p = node(i),
    d = node(i + direction * 3)
      .clone()
      .sub(node(i - direction * 3))
      .normalize();
  return { x: p.x - offset * d.y, z: p.y + offset * d.x, yaw: Math.atan2(-d.x, -d.y) };
}
export function follow(motor: Motor, target: number, direction = 1, offset = 0) {
  const p = motor.body.translation(),
    speed = motor.speed(),
    at = nearest(p);
  const look = 4.2 + 0.41 * speed;
  const dest = lane(at + direction * Math.round(look / 0.72), direction, offset);
  const err = Math.atan2(p.x - dest.x, p.z - dest.z) - vehicleYaw(motor.body);
  const bend = Math.atan2(5.3 * Math.sin(err), Math.hypot(p.x - dest.x, p.z - dest.z));
  const demand = MathUtils.clamp(-bend / steeringLock(motor.tune, speed), -1, 1);
  const k = motor.tune.sensitivity;
  const strafe = (2 * demand) / (k + Math.sqrt(k * k + 4 * (1 - k) * Math.abs(demand)));
  let goal = target;
  for (let j = 0; j < 80; j += 3) {
    const a = lane(at + j * direction, direction),
      b = lane(at + (j + 10) * direction, direction);
    if (Math.cos(a.yaw - b.yaw) < 0.97) goal = Math.min(goal, Math.sqrt(5.6 ** 2 + 2 * 5.4 * 0.67 * j));
  }
  return { forward: MathUtils.clamp((goal - speed) * 0.23 + 0.09, 0, 1), brake: speed > goal + 0.85, strafe };
}

// The lane simulation carries the last road speed and the actual position through
// handoff. Only unoccupied traffic well outside the interaction radius can leave
// Rapier. Damage, wheel state and the body handle remain with the original car.
export function distantLane(motor: Motor, direction: number, speedLimit: number, radius: number) {
  const { body, telemetry } = motor;
  let distant = false,
    speed = 0,
    heading = 0,
    target = 0;
  const at = { x: 0, z: 0 };
  const position = () => (distant ? at : body.translation());
  return {
    position,
    get distant() {
      return distant;
    },
    step(dt: number, observer: XZ, height: (x: number, z: number) => number) {
      const p = position(),
        range = Math.hypot(observer.x - p.x, observer.z - p.z);
      if (
        !distant &&
        range > radius &&
        motor.speed() > 0.5 &&
        Math.abs(telemetry.roll) < 0.28 &&
        telemetry.wheels.every((w) => w.ground)
      ) {
        at.x = p.x;
        at.z = p.z;
        speed = motor.speed();
        heading = vehicleYaw(body);
        target = nearest(at) + direction * 4;
        body.setEnabled(false);
        distant = true;
      }
      if (!distant) return false;
      if (range < radius - 21) {
        body.setEnabled(true);
        if (motor.parkAt({ ...at, y: height(at.x, at.z) + 0.54 }, heading)) {
          const momentum = speed * body.mass();
          body.applyImpulse(
            { x: -Math.sin(heading) * momentum, y: 0, z: -Math.cos(heading) * momentum },
            true,
          );
          for (const w of telemetry.wheels) w.omega = speed / w.radius;
          distant = false;
          return false;
        }
        body.setEnabled(false);
      }
      const next = lane(target, direction, 1.27);
      const dx = at.x - next.x,
        dz = at.z - next.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.3) target += direction;
      else {
        heading = Math.atan2(dx, dz);
        speed = MathUtils.damp(speed, speedLimit, 0.9, dt);
        const move = Math.min(speed * dt, length) / length;
        at.x -= dx * move;
        at.z -= dz * move;
      }
      return true;
    },
  };
}
