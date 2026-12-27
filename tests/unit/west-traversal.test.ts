import { beforeAll, it, expect } from "vitest";
import {
  initializePhysics,
  PhysicsWorld,
} from "../../src/engine/physics/physics-world";
import { Traversal } from "../../src/gameplay/kalos/explore/traversal";
beforeAll(initializePhysics);
function course(h: number, d: number, y = 0) {
  const w = new PhysicsWorld({ x: 0, y: 0.86, z: 0 }),
    a = new Traversal(w),
    q = { x: 0, y: 0, z: 0, w: 1 };
  w.addBox({ x: 0, y: -0.1, z: 0 }, { x: 20, y: 0.2, z: 20 }, q);
  w.addBox({ x: 0, y: y + h / 2, z: -0.82 - d / 2 }, { x: 5, y: h, z: d }, q);
  for (let i = 0; i < 25; i++) w.step(1 / 60, { x: 0, z: 0, jump: false });
  return a;
}
it.each([
  [0.49, 0.28, "Step over"],
  [0.93, 0.2, "Speed vault"],
  [1.72, 0.2, "Fence climb"],
  [2, 4, "Ledge grab"],
  [4, 0.2, undefined],
  [0.55, 0.24, "Slide"],
] as const)("probes %s m geometry", (height, depth, action) => {
  const a = course(height, depth, action === "Slide" ? 1.12 : 0);
  expect(a.plan(0, 4)?.kind).toBe(action);
  a.physics.dispose();
});
it("stays attached until shimmy and pull up, then restores the live capsule", () => {
  const a = course(2, 5);
  for (let i = 0; i < 80; i++) a.tick(1 / 60, 0, 3, i === 0, 1);
  expect(a.hanging).toBe(true);
  expect(a.motor.body.translation().x).toBeGreaterThan(0.4);
  for (let i = 0; i < 110; i++) a.tick(1 / 60, 0, 0, i === 0);
  expect(a.active).toBe(false);
  expect(a.motor.body.isEnabled()).toBe(true);
  expect(a.motor.body.translation().y).toBeGreaterThan(2.8);
  a.physics.dispose();
});
