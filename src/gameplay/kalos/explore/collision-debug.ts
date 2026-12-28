import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import type { Traversal } from "./traversal";

export function collisionDebug(scene: T.Scene, physics: PhysicsWorld, vault: Traversal) {
  const lines = new T.LineSegments(new T.BufferGeometry(),
    new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.65 }));
  const normal = new T.ArrowHelper(new T.Vector3(0, 1, 0), new T.Vector3(), 0.65, 0xff4477);
  const landing = new T.Mesh(new T.RingGeometry(0.27, 0.32, 20),
    new T.MeshBasicMaterial({ color: 0xffff44, side: T.DoubleSide, depthTest: false }));
  landing.rotation.x = -Math.PI / 2;
  lines.frustumCulled = false;
  const group = new T.Group();
  group.add(lines, normal, landing);
  group.visible = false;
  scene.add(group);
  const toggle = (e: KeyboardEvent) => {
    if (e.code === "F8" && !e.repeat) group.visible = !group.visible;
  };
  window.addEventListener("keydown", toggle);
  return {
    update() {
      if (!group.visible) return;
      const centre = new T.Vector3().copy(physics.primary.body.translation());
      const { vertices, colors } = physics.world.debugRender(undefined, c =>
        centre.distanceToSquared(c.translation()) < 20 ** 2 && c.shapeType() !== R.ShapeType.TriMesh);
      lines.geometry.dispose();
      lines.geometry.setAttribute("position", new T.BufferAttribute(vertices, 3));
      lines.geometry.setAttribute("color", new T.BufferAttribute(colors, 4));
      const route = vault.route;
      landing.visible = !!route;
      if (route) landing.position.copy(route.to).y -= 0.84;
      const hit = physics.world.castRayAndGetNormal(new R.Ray(centre, { x: 0, y: -1, z: 0 }),
        3, true, R.QueryFilterFlags.ONLY_FIXED);
      normal.visible = !!hit;
      if (hit) {
        normal.position.copy(centre).y -= hit.timeOfImpact;
        normal.setDirection(new T.Vector3().copy(hit.normal));
      }
    },
    dispose() {
      window.removeEventListener("keydown", toggle);
      group.removeFromParent();
      lines.geometry.dispose();
      lines.material.dispose();
      landing.geometry.dispose();
      landing.material.dispose();
      normal.dispose();
    },
  };
}
