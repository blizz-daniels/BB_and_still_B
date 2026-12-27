import { it, expect } from "vitest";
import * as T from "three";
import {
  initializePhysics,
  PhysicsWorld,
} from "../../src/engine/physics/physics-world";
import { physicalStreet } from "../../src/gameplay/kalos/explore/physicalStreet";
import { yieldContact } from "../../src/gameplay/physics/impact";
it("shares a contact without removing tangential movement", () => {
  const motion = { x: 5, z: 1 };
  const push = yieldContact(
    { x: 0, y: 0.85, z: 0 },
    motion,
    { x: 0.56, y: 0, z: 0 },
    1 / 60,
  )!;
  expect(push.x).toBeGreaterThan(0);
  expect(motion.x).toBeGreaterThan(1);
  expect(motion.x).toBeLessThan(4);
  expect(motion.z).toBe(1);
});
it("releases a lamp only on structural failure and leaves no upright collision shape", async () => {
  await initializePhysics();
  const w = new PhysicsWorld(new T.Vector3(10, 1, 10)),
    scene = new T.Scene();
  w.addBox(
    new T.Vector3(0, -0.1, 0),
    new T.Vector3(40, 0.2, 40),
    new T.Quaternion(),
  );
  const marker = new T.Group();
  marker.userData.fixture = { height: 6.55, side: 1 };
  scene.add(marker);
  const street = physicalStreet(scene, w),
    p = street.pieces[0]!;
  const update = (speed = 0) => {
    street.step(
      1 / 60,
      { x: 1, z: 1 },
      speed
        ? [
            {
              id: 1,
              x: -3,
              z: 0,
              vx: speed,
              vz: 0,
              yaw: Math.PI / 2,
              mass: 1300,
              radius: 1,
              halfLength: 2.9,
            },
          ]
        : [],
    );
    w.world.step();
  };
  for (let i = 0; i < 32; i++) update(2);
  expect(p.body?.isFixed()).toBe(true);
  expect(p.damage).toBeCloseTo(1404);
  for (let i = 0; i < 22; i++) update();
  update(13);
  expect(p.broken).toBe(true);
  expect(p.body?.isDynamic()).toBe(true);
  for (let i = 0; i < 250; i++) update();
  expect(p.node.position.x).toBeGreaterThan(0);
  expect(
    w.firstFixedHit({ x: -1, y: 3, z: 0 }, { x: 1, y: 0, z: 0 }, 2),
  ).toBeUndefined();
  street.reset();
  expect(p.broken).toBe(false);
  expect(p.body).toBeUndefined();
  expect(p.node.position.length()).toBe(0);
  update();
  expect(p.body?.isFixed()).toBe(true);
  street.step(1 / 60, { x: 101, z: 0 }, []);
  expect(street.active.size).toBe(0);
  w.dispose();
});
