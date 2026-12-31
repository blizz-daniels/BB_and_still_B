import { coreZ } from "./floorPlan";
import { rearOffset } from "./storeys";
import * as T from "three";
import { batch } from "../street";
import { address, type Venue } from "./places";
import { passengerLift } from "./grand";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";

// The indoor lift faces the shared stair landing. All measurements are in
// cabin coordinates, with the threshold at -2 just like the Grand.
export function serviceLift(
  p: Venue,
  scene: T.Scene,
  physics: PhysicsWorld,
  count: number,
  bodies: ReturnType<PhysicsWorld["addBox"]>[],
) {
  const root = new T.Group(),
    car = new T.Group();
  const centre = address(p, rearOffset(p) + 0.7, coreZ(p) - 1.75);
  root.position.set(centre.x, p.floor, centre.z);
  root.rotation.y = p.r + Math.PI / 2;
  root.add(car);
  scene.add(root);
  const b = batch(root),
    c = batch(car);
  const point = (x: number, y: number, z: number) =>
    new T.Vector3(x, y, z).applyQuaternion(root.quaternion).add(root.position);
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const body = physics.addBox(
      point(x, y, z),
      { x: w, y: h, z: d },
      root.quaternion,
    );
    bodies.push(body);
    return body;
  };
  const steel = "#203b47",
    trim = "#ddad66";
  const h = count * 3.3 + 3.1;
  function wall(
    x: number,
    y: number,
    z: number,
    w: number,
    height: number,
    d: number,
  ) {
    b.add(x, y, z, w, height, d, p.accent);
    box(x, y, z, w, height, d);
  }
  for (const s of [-1, 1]) {
    wall(s * 1.7, h / 2, -4, 0.12, h, 4);
    wall(s * 1.37, h / 2, -2, 0.72, h, 0.16);
  }
  wall(0, h / 2, -6, 3.5, h, 0.13);
  wall(0, h, -4, 3.58, 0.2, 4.2);
  const levels = Array.from({ length: count + 1 }, (_, i) => i * 3.3);
  const doors = levels.map((y, i) => {
    wall(0, y + 2.83, -2, 2.04, 0.88, 0.15);
    b.sign(
      i === count ? "ROOF" : i ? "LIFT   /   " + i : "LIFT   /   G",
      0,
      y + 2.72,
      -1.89,
      1.86,
      0.42,
      steel,
    );
    const halves = [-1, 1].map((side) => {
      const gate = new T.Group();
      root.add(gate);
      const g = batch(gate);
      g.add(0, 0, 0, 1, 2.38, 0.09, steel);
      g.add(-side * 0.45, 0, 0.05, 0.065, 2.38, 0.04, trim);
      g.finish();
      return {
        side,
        gate,
        body: box(side * 0.5, y + 1.19, -2.18, 1, 2.38, 0.1),
      };
    });
    let amount = 0;
    function pose(t: number) {
      amount = t;
      for (const { side, gate, body } of halves) {
        const x = side * (0.5 + t * 0.94);
        gate.position.set(x, y + 1.19, -2.18);
        body.setTranslation(point(x, y + 1.19, -2.18), true);
      }
    }
    pose(0);
    return {
      x: 0,
      y,
      z: -2,
      kind: "lift",
      pose,
      get open() {
        return amount;
      },
    };
  });
  const deck = box(0, -0.05, -4, 3.32, 0.14, 4);
  c.add(0, -0.05, -4, 3.32, 0.14, 4, steel);
  c.add(0, 2.73, -4, 3.3, 0.14, 3.8, trim);
  c.add(0, 1.35, -5.83, 3.28, 2.7, 0.1, steel);
  for (const s of [-1, 1]) {
    c.add(s * 1.6, 1.35, -4, 0.08, 2.7, 3.7, steel);
    c.add(s * 1.51, 1, -4, 0.09, 0.09, 3.6, trim);
  }
  c.finish();
  b.finish();
  const lift = passengerLift(
    {
      root,
      car,
      doors,
      setHeight(y) {
        car.position.y = y;
        deck.setTranslation(point(0, y - 0.05, -4), true);
      },
      updateRooms() {},
    },
    physics,
    levels,
  );
  return {
    lift,
    root,
    title: p.code,
    labels: levels.map((_, i) =>
      !i ? "Ground" : i === count ? "Roof" : "Floor " + i,
    ),
  };
}
