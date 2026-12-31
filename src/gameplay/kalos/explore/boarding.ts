import * as T from "three";
import { creatorRig } from "../models/creator";
import { carTake, travelSeconds, doorTravel } from "./carTake";
export type Transfer = { exit: boolean; time: number };
export type Cabin = { frame: T.Group; rig: ReturnType<typeof creatorRig> };
export function passengerCar(n: number, color: string): Cabin {
  const frame = new T.Group(),
    rig = creatorRig(n, color, true, undefined, true);
  rig.root.rotation.y = Math.PI;
  frame.add(rig.root);
  return { frame, rig };
}
export function rider(root: T.Group) {
  const take = carTake(root);
  let previous: Cabin | undefined;
  function hinge(c: Cabin) {
    return c.rig.doors.find((d) => d.door.name === "door_front_left");
  }
  return {
    reset(parent: T.Object3D) {
      take.restore();
      if (previous) {
        const d = hinge(previous);
        if (d) d.door.rotation.y = 0;
        previous = undefined;
      }
      if (root.parent !== parent) parent.add(root);
    },
    sit(c: Cabin, dt: number, transfer?: Transfer) {
      const seat = c.rig.driverSeat,
        door = hinge(c);
      if (!seat || !door) return;
      const time = transfer?.time ?? travelSeconds,
        exit = !!transfer?.exit;
      if (root.parent !== c.frame) c.frame.add(root);
      const phase = doorTravel(time, exit);
      door.door.rotation.y = T.MathUtils.degToRad(door.angle) * phase.door;
      c.frame.updateMatrixWorld(true);
      take.apply(
        c.frame,
        seat,
        seat.hip,
        door.door,
        time,
        exit,
        new T.Vector3(1.5, 0.15, 0),
        Math.PI / 2,
        dt,
        true,
        0,
        false,
        false,
        c.rig.rim,
      );
      previous = c;
    },
  };
}
export const seatFade = 0.46;
