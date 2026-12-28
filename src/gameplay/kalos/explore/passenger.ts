import { carTake, doorTravel, travelSeconds } from "./carTake";
import type { Cabin } from "../models/cabin";
import * as T from "three";
import type { streets } from "./streets";
import type { Resident } from "./publicLife";
type Life = ReturnType<typeof streets>;
const V = T.Vector3;
// One reservation per seat. The existing street actor returns to the simulation on exit.
export function rideAlong(
  life: Life,
  p: Resident,
  frame: T.Group,
  door: T.Mesh,
  angle: number,
  width: number,
  offset: number,
  cabin: Cabin,
  canExit: (at: T.Vector3) => boolean = () => true,
) {
  const { root, anim } = life.reserve(p);
  const take = carTake(root);
  frame.attach(root);
  const start = root.position.clone();
  const side = new V(
    -width * 0.5 - 1.06,
    0.01,
    -(door.position.z + door.userData.grip.z) + 0.22,
  );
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
    reset() {
      take.restore();
    },
    get busy() {
      return !!exit || time < duration + travelSeconds;
    },
    get state() {
      return exit
        ? "leaving"
        : time < duration
          ? "approaching"
          : time < duration + travelSeconds
            ? "boarding"
            : "seated";
    },
    drop(at: T.Vector3) {
      exit = at;
      time = 0;
    },
    update(dt: number) {
      time += dt;
      take.restore();
      if (exit && time >= travelSeconds && !canExit(exit)) {
        exit = undefined;
        time = duration + travelSeconds;
        door.rotation.y = 0;
      }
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
      const elapsed = exit ? time : time - duration;
      const path = doorTravel(elapsed, !!exit, false);
      door.rotation.y = path.door * T.MathUtils.degToRad(angle);
      anim.update(dt, 0, true, path.inside > 0.4 ? "Sit" : undefined);
      anim.layer(dt, path.grip > 0.05 ? "Rider" : undefined, undefined, true);
      const hip =
        offset && cabin.back
          ? cabin.back
          : cabin.hip.clone().setX(-cabin.hip.x);
      take.apply(
        frame,
        cabin,
        hip,
        door,
        elapsed,
        !!exit,
        exit ? frame.worldToLocal(exit.clone()) : side,
        exit ? 0 : -1.43,
        dt,
        false,
      );
      if (exit && time >= travelSeconds) {
        take.restore();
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
