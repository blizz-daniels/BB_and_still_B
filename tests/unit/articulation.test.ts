import { it, expect } from "vitest";
import {
  initializePhysics,
  PhysicsWorld,
} from "../../src/engine/physics/physics-world";
import { bonesOf, puppet } from "../../src/gameplay/physics/articulation";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { Vector3, Quaternion } from "three";
it("keeps the skinned chains intact and releases each physical joint", async () => {
  await initializePhysics();
  const w = new PhysicsWorld(new Vector3(10, 2, 0));
  w.addBox(new Vector3(0, -0.1, 0), new Vector3(60, 0.2, 60), new Quaternion());
  for (const id of ["charles", "reggie"] as const) {
    const { root } = createLead(id, defaultWardrobe[id]);
    const rig = bonesOf(root);
    const p = puppet(w.world, root, rig, new Vector3(), {
      x: 0,
      z: -1,
      strength: 5,
    });
    for (let i = 0; i < 220; i++) {
      const speed = p.step(i < 28 ? 1 : 0);
      w.world.step();
      const pose = p.sample();
      expect(pose.every((q) => Math.abs(q.lengthSq() - 1) < 0.0001)).toBe(true);
      expect(rig.check()).toBe(true);
      expect(Number.isFinite(speed)).toBe(true);
    }
    expect(p.center().y).toBeLessThan(0.49);
    expect(p.center().y).toBeGreaterThan(0.06);
    p.dispose();
    expect(w.world.impulseJoints.len()).toBe(0);
  }
  w.dispose();
});
import { Balance } from "../../src/gameplay/physics/balance";
it("settles and recovers from directional strikes, including interruption", async () => {
  await initializePhysics();
  const w = new PhysicsWorld(new Vector3(10, 2, 0));
  w.addBox(new Vector3(0, -0.1, 0), new Vector3(60, 0.2, 60), new Quaternion());
  for (const [x, z] of [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ] as const) {
    const { root } = createLead("charles", defaultWardrobe.charles);
    const b = new Balance(w, root);
    b.hit({ x, z, strength: x ? 7 : 4.2 });
    let again = x !== 1;
    for (let i = 0; i < 660 && b.active; i++) {
      b.step(1 / 60);
      w.world.step();
      if (!again && b.state === "recover") {
        again = true;
        b.hit({ x: -1, z: 0, strength: 5 });
      }
      expect(b.rig.check()).toBe(true);
    }
    expect(again).toBe(true);
    expect(b.state).toBe("standing");
    expect(Math.abs(root.position.y)).toBeLessThan(0.04);
    expect(w.world.impulseJoints.len()).toBe(0);
  }
  w.dispose();
});
it("does not stand through a low ceiling and can get up after it clears", async () => {
  await initializePhysics();
  const w = new PhysicsWorld(new Vector3(925, 1.42, 4127));
  const q = new Quaternion();
  w.addBox(new Vector3(925, 0.47, 4127), new Vector3(30, 0.2, 30), q);
  w.primary.suspend(true);
  const { root } = createLead("charles", defaultWardrobe.charles);
  root.position.set(925, 0.57, 4127);
  const b = new Balance(w, root);
  b.hit({ x: 1, z: 0, strength: 6 });
  const step = () => {
    b.step(1 / 60);
    w.primary.move(b.feet.clone().add(new Vector3(0, 0.85, 0)));
    w.world.step();
    expect(b.rig.check()).toBe(true);
  };
  for (let i = 0; i < 60; i++) step();
  const ceiling = w.addBox(
    new Vector3(925, 1.7, 4127),
    new Vector3(30, 0.1, 30),
    q,
  );
  for (let i = 0; i < 180; i++) step();
  expect(b.active).toBe(true);
  expect(b.feet.x).toBeGreaterThan(925.5);
  w.world.removeRigidBody(ceiling);
  for (let i = 0; i < 320 && b.active; i++) step();
  expect(b.active).toBe(false);
  expect(root.position.y).toBeCloseTo(0.57, 2);
  b.reset();
  expect(w.world.impulseJoints.len()).toBe(0);
  w.dispose();
});
