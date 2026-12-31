import * as T from "three";
import { shores } from "./coast";
import { elevation } from "../roads";
import type { Footprint } from "./bodySpace";

export function beachFittings(scene: T.Object3D) {
  const fixtures: Footprint[] = [];
  const groups = shores.map((p, i) => {
    const group = new T.Group();
    group.position.set(p.x, elevation(p.x, p.z), p.z);
    group.rotation.y = p.r;
    scene.add(group);
    const shade = [0xc24232, 0x188282, 0xd6902a, 0x325894][i]!;
    function part(
      geometry: T.BufferGeometry,
      x: number,
      y: number,
      z: number,
      color: number,
    ) {
      const o = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }));
      o.position.set(x, y, z);
      group.add(o);
      return o;
    }
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
    ) {
      return part(new T.BoxGeometry(w, h, d), x, y, z, color);
    }
    function obstacle(x: number, z: number, id: string) {
      const v = group.localToWorld(new T.Vector3(x, 0, z));
      fixtures.push({
        x: v.x,
        z: v.z,
        y: v.y,
        yaw: p.r,
        id: "shore/" + i + "/" + id,
      });
    }
    // The visible promenade stays inside the collision wall.
    box(0, 0.016, 0, 18, 0.038, 14, 0xe7ca91);
    for (const x of [-4.5, -2.9]) {
      box(x, 0.515, 0, 0.8, 0.09, 0.52, 0xffefd1);
      box(x, 1, 0.32, 0.8, 0.94, 0.09, shade).rotation.x = 0.09;
      for (const side of [-1, 1])
        box(x + side * 0.32, 0.26, 0, 0.08, 0.52, 0.46, 0x865735);
    }
    for (const x of [-3.7, 4]) {
      const z = x < 0 ? 1 : 0.3;
      part(new T.CylinderGeometry(0.045, 0.045, 2.55, 8), x, 1.32, z, 0x905d36);
      obstacle(x, z, "pole" + x);
      for (let k = 0; k < 10; k++)
        part(
          new T.ConeGeometry(
            2,
            0.58,
            3,
            1,
            true,
            (k * Math.PI) / 5,
            Math.PI / 5,
          ),
          x,
          2.63,
          z,
          k % 2 ? shade : 0xffedcb,
        );
    }
    box(4, 0.51, 1.97, 2, 0.94, 0.64, shade);
    box(4, 1.01, 1.97, 2.15, 0.08, 0.72, 0xffefdc);
    for (let k = -1; k <= 1; k++) {
      obstacle(4 + k * 0.69, 1.97, "counter" + k);
      part(
        new T.SphereGeometry(0.14, 8, 6),
        4 + k * 0.33,
        1.18,
        1.97,
        0x8b9936,
      );
    }
    box(-7, 1.35, -2.1, 0.1, 2.7, 0.1, 0x6d4933);
    box(-6.47, 2.25, -2.1, 1, 0.56, 0.04, 0xffdb44);
    box(-6.47, 2.41, -2.1, 1, 0.28, 0.05, 0xb61524);
    part(new T.TorusGeometry(0.37, 0.085, 8, 24), -7, 1.28, -2.21, 0xf0512a);
    obstacle(-7, -2.1, "rescue");
    group.visible = false;
    return group;
  });
  return {
    fixtures,
    update(eye: { x: number; z: number }) {
      for (const g of groups)
        g.visible =
          Math.hypot(g.position.x - eye.x, g.position.z - eye.z) < 130;
    },
    dispose() {
      for (const g of groups) {
        g.removeFromParent();
        g.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
      }
    },
  };
}
