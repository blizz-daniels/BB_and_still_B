import * as T from "three";
import type { streets } from "./streets";
import type { Resident } from "./publicLife";
import { boardingPose, boardSeconds, footwell } from "./boarding";
import { contacts } from "./contact";
type Life = ReturnType<typeof streets>;
const V = T.Vector3;
// One reservation per seat. The existing street actor returns to the simulation on exit.
export function rideAlong(
  life: Life,
  p: Resident,
  frame: T.Group,
  door: T.Mesh,
  angle: number,
  seat: T.Vector3,
  width: number,
  offset = 0,
) {
  const { root, anim } = life.reserve(p);
  const legs = footwell(root),
    ik = contacts(root);
  frame.attach(root);
  const start = root.position.clone();
  const side = new V(-width * 0.5 - 0.72, 0.01, 0.14 + offset);
  const duration = Math.max(0.3, start.distanceTo(side) / 1.65);
  let time = 0,
    exit: T.Vector3 | undefined;
  const yaw = Math.atan2(start.x - side.x, start.z - side.z);
  const entryAngle = new T.Euler().setFromQuaternion(root.quaternion, "YXZ").y;
  root.rotation.set(0, entryAngle, 0);
  const turn = (a: number, b: number, t: number) =>
    a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const smooth = T.MathUtils.smoothstep;
  return {
    get busy() {
      return !!exit || time < duration + boardSeconds;
    },
    get state() {
      return exit
        ? "leaving"
        : time < duration
          ? "approaching"
          : time < duration + boardSeconds
            ? "boarding"
            : "seated";
    },
    drop(at: T.Vector3) {
      exit = at;
      time = 0;
    },
    update(dt: number) {
      time += dt;
      ik.reset();
      legs.reset();
      if (!exit && time < duration) {
        const t = time / duration;
        root.position.lerpVectors(start, side, t);
        root.rotation.y = turn(
          turn(entryAngle, yaw, smooth(t, 0, 0.38)),
          -1.43,
          smooth(t, 0.57, 1),
        );
        anim.update(dt, 1.65, true, "Stroll");
        anim.layer(dt);
        return false;
      }
      const t = exit
        ? Math.max(0, boardSeconds - time)
        : Math.min(boardSeconds, time - duration);
      const pose = boardingPose(
        t,
        new V(-side.x, side.y, side.z - offset),
        new V(-seat.x, seat.y, seat.z - offset),
        width,
      );
      door.rotation.y = (pose.door * angle * Math.PI) / 180;
      root.position.copy(pose.pos);
      root.position.x *= -1;
      root.position.z += offset;
      if (exit)
        root.position.lerp(
          frame.worldToLocal(exit.clone()),
          1 - smooth(t, 0, 0.54),
        );
      root.rotation.set(pose.lean, -pose.yaw, 0, "YXZ");
      root.scale.setScalar(1 - 0.04 * pose.blend);
      anim.update(dt, 0, true, pose.seated ? "Sit" : "Reach");
      anim.layer(
        dt,
        t >= boardSeconds ? "Rider" : exit ? "Exit" : "Enter",
        t >= boardSeconds
          ? undefined
          : exit
            ? 1 - t / boardSeconds
            : t / boardSeconds,
        true,
      );
      legs.fit(t);
      ik.vehicle(frame, seat, door, t, 0, false, dt, false);
      if (exit && time >= boardSeconds) {
        ik.reset();
        legs.reset();
        door.rotation.y = 0;
        life.release(
          p,
          exit,
          new V(0, 0, -1).applyQuaternion(frame.quaternion),
        );
        return true;
      }
      return false;
    },
  };
}
