import * as T from "three";

export const reachEnd = 0.68,
  seatFade = 0.46;
const smooth = T.MathUtils.smoothstep;
export const boardSeconds = 2.1;

// Rig frames face -Z, with the driver's door at positive X. Convert the
// approach once so the step, hip drop and handover also follow tilted cars.
export function boardingPose(
  elapsed: number,
  start: T.Vector3,
  seat: T.Vector3,
  width: number,
) {
  // Seat origin is relative to the floor. A low sill requires a deeper
  // duck, while elevated seats need a step up before crossing the opening.
  const rise = smooth(seat.y, -0.36, -0.09);
  const step = smooth(elapsed, 0.58, 1.03) * (1 - smooth(elapsed,1.12,1.55));
  const reach = smooth(elapsed, 0, 0.52);
  const crouch = smooth(elapsed, reachEnd + 0.08, reachEnd + seatFade + 0.03);
  const slide = smooth(elapsed, 0.87, 1.58);
  const turn = smooth(elapsed, 1.08, 1.62);
  const edge = width * 0.5;
  const pos = start
    .clone()
    .lerp(new T.Vector3(edge + 0.71, 0.035, 0.13), reach);
  pos.x = T.MathUtils.lerp(pos.x, edge + 0.31, crouch);
  pos.z -= 0.17 * crouch;
  pos.lerp(seat, slide);
  pos.y =
    seat.y * crouch + 0.105 * step * rise + 0.045 * Math.sin(Math.PI * slide) + start.y * (1 - reach);
  return {
    pos,
    yaw: 1.43 * (1 - turn),
    lean: (-0.38 + rise * 0.17) * (smooth(elapsed, 0.56, 1.06) - turn),
    door: smooth(elapsed, 0.35, 0.95) - smooth(elapsed, 1.58, boardSeconds),
    seated: elapsed >= reachEnd,
    blend: smooth(elapsed, 0.96, 1.28),
    camera:
      smooth(elapsed, 0, 0.77) - smooth(elapsed, 1.42, boardSeconds + 0.72),
  };
}

// Bring the feet above the sill as the hips cross the door. The authored
// sitting clip plants its shoes at ground level, below the car's footwell.
// Apply corrections in the character's frame, even on a banked road.
export function footwell(root: T.Group) {
  const axis = new T.Vector3(),
    rotation = new T.Quaternion(),
    frame = new T.Quaternion();
  const joint = (name: string) => {
    const bone = root.getObjectByName(name)!;
    const original = new T.Quaternion();
    function tilt(a: number) {
      original.copy(bone.quaternion);
      bone.parent!.getWorldQuaternion(frame).invert();
      const here = axis.clone().applyQuaternion(frame);
      bone.quaternion.premultiply(rotation.setFromAxisAngle(here, a));
    }
    return { tilt, restore: () => bone.quaternion.copy(original) };
  };
  const legs = ["R", "L"].map((side, index) => ({
    hip: joint("hip" + side),
    ankle: joint("foot" + side),
    delay: index * 0.073,
  }));
  let applied = false;
  return {
    // Restore the animation mixer's unmodified values before sampling another
    // frame. Unchanged animation tracks may otherwise retain a correction.
    reset() {
      if (applied)
        for (const { hip, ankle } of legs) {
          hip.restore();
          ankle.restore();
        }
      applied = false;
    },
    fit(elapsed: number) {
      root.getWorldQuaternion(frame);
      axis.set(1, 0, 0).applyQuaternion(frame);
      for (const { hip, ankle, delay } of legs) {
        const lift = smooth(elapsed, 0.65 + delay, 1.045 + delay);
        const angle = lift * (1.12 - 0.49 * smooth(elapsed, 1.03, 1.61));
        hip.tilt(angle);
        ankle.tilt(-angle * 0.72);
      }
      applied = true;
    },
  };
}
