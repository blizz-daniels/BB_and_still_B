import { Group, Quaternion, Vector3, type Object3D } from "three";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { streetBox } from "../collision";
import { batch } from "../street";
import { elevation } from "../roads";

// The hotel's west service bay. The outer envelope is shared by the art,
// vehicle collision and traversal queries. Leave both footpaths open.
export const forecourt = [
  { z: 4116, height: 0.54, depth: 0.47, width: 2.7 },
  { z: 4112.85, height: 0.98, depth: 0.32, width: 2.95 },
  { z: 4109, height: 1.78, depth: 3.1, width: 3.25 },
];
export const bayX = 924.75;
export function hotelBay(scene: Object3D, physics: PhysicsWorld) {
  const group = new Group();
  scene.add(group);
  const b = batch(group);
  const floor = elevation(928, 4088) + 0.03;
  for (const { z, height: h, depth: d, width: w } of forecourt) {
    b.set(bayX, z, 0, false, floor);
    const box = physics.addBox(
      new Vector3(bayX, floor + h / 2, z),
      new Vector3(w, h, d),
      new Quaternion(),
    );
    box.userData = {
      ...streetBox("masonry", w, h, d),
      vaultable: h < 1.23,
      climbable: h >= 1.23,
      walkable: d > 1,
    };
    if (h < 0.68) {
      for (const side of [-1, 1])
        b.add(side * w * 0.38, 0.205, 0, 0.23, 0.41, d * 0.89, "#554941");
      for (const strip of [-1, 0, 1])
        b.add(0, h - 0.065, (strip * d) / 3, w, 0.13, d / 3 - 0.01, "#ae6232");
      continue;
    }
    b.add(0, h / 2 - 0.06, 0, w - 0.045, h - 0.12, d - 0.04, "#a47653");
    b.add(0, h - 0.06, 0, w, 0.12, d, "#f6d5a1");
    for (const side of [-1, 1]) {
      b.add(0, h - 0.235, side * (d / 2 - 0.01), w, 0.07, 0.022, "#265a58");
      for (let i = -2; i <= 2; i++)
        b.add(
          i * w * 0.19,
          h * 0.31,
          side * (d / 2 - 0.01),
          0.17,
          h * 0.48,
          0.022,
          "#926045",
        );
    }
  }
  b.finish();
}
