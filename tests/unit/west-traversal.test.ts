import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { mixamoActive } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { characterFootOffset } from "../../src/engine/physics/physics-world";
import {
  bayX,
  forecourt,
  hotelBay,
} from "../../src/gameplay/kalos/explore/forecourt";
import { elevation } from "../../src/gameplay/kalos/roads";
import { Group, Quaternion, Vector3 } from "three";
import { streetBox } from "../../src/gameplay/kalos/collision";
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
  [2, 4, "Mantle"],
  [4, 0.2, undefined],
  [0.55, 0.24, "Slide"],
] as const)("probes %s m geometry", (height, depth, action) => {
  const a = course(height, depth, action === "Slide" ? 1.12 : 0);
  expect(a.plan(0, 4)?.kind).toBe(action);
  a.physics.dispose();
});
it.each([0, 3])("mantles after one jump, approaching at %s m/s", (speed) => {
  const a = course(2, 5);
  for (let i = 0; i < 140; i++) a.tick(1 / 60, 0, speed, i === 0);
  expect(a.motor.body.translation().x).toBeCloseTo(0);
  expect(a.active).toBe(false);
  expect(a.motor.body.isEnabled()).toBe(true);
  expect(a.motor.body.translation().y).toBeGreaterThan(2.8);
  a.physics.dispose();
});

it("rejects a landing occupied after takeoff and restores the capsule", () => {
  const a = course(0.93, 0.2);
  const route = a.plan(0, 4)!;
  a.start(route);
  for (let i = 0; i < 8; i++) a.tick(1 / 60, 0, 4, false);
  a.physics.addBox(
    route.to,
    { x: 1, y: 1.5, z: 0.8 },
    { x: 0, y: 0, z: 0, w: 1 },
  );
  a.physics.world.step();
  for (let i = 0; i < 75; i++) a.tick(1 / 60, 0, 4, false);
  expect(a.active).toBe(false);
  expect(a.motor.body.isEnabled()).toBe(true);
  expect(a.physics.canPlaceCharacter(a.motor.body.translation(), a.motor)).toBe(
    true,
  );
  expect(a.motor.body.translation().z).toBeGreaterThan(-0.82);
  a.physics.dispose();
});

it.each([
  [0.49, 0.28, 0],
  [0.93, 0.2, 0],
  [1.72, 0.2, 0],
  [0.55, 0.24, 1.12],
])("completes a clear route through %s m geometry", (height, depth, y) => {
  const a = course(height, depth, y);
  const route = a.plan(0, 4)!;
  a.start(route);
  for (let i = 0; i < 120 && a.active; i++) a.tick(1 / 60, 0, 4, false);
  expect(a.active).toBe(false);
  expect(a.motor.body.translation().z).toBeCloseTo(route.to.z, 3);
  a.physics.dispose();
});

it.each([
  [0.93, "climbable"],
  [1.72, "vaultable"],
] as const)(
  "uses measured height despite a mismatched tag on a thin %s m rail",
  (height, allowed) => {
    const a = course(height, 0.09);
    expect(a.plan(0, 4)).toBeDefined();
    a.physics.world.forEachRigidBody((body) => {
      if (body.translation().z < -0.8)
        body.userData = {
          ...streetBox("metal", 5, height, 0.09),
          [allowed]: true,
        };
    });
    expect(a.plan(0, 4)?.kind).toBe(height > 1.23 ? "Fence climb" : "Speed vault");
    a.physics.dispose();
  },
);

it.each(["Step over", "Speed vault", "Mantle"])(
  "clears the actual hotel bay %s from rest",
  (kind) => {
    const box =
      forecourt[["Step over", "Speed vault", "Mantle"].indexOf(kind)]!;
    const y = elevation(928, 4088) + 0.03;
    const w = new PhysicsWorld(
      new Vector3(bayX, y + 0.87, box.z + box.depth / 2 + 0.79),
    );
    hotelBay(new Group(), w);
    w.addBox(
      new Vector3(bayX, y - 0.1, 4111),
      new Vector3(16, 0.2, 28),
      new Quaternion(),
    );
    for (let n = 0; n < 24; n++) w.step(1 / 60, { x: 0, z: 0, jump: false });
    const a = new Traversal(w);
    expect(a.tick(1 / 60, 0, 0, true)).toBe(true);
    expect(a.label).toBe(kind);
    const end = a.route!.to.clone();
    for (let n = 0; n < 140 && a.active; n++) a.tick(1 / 60, 0, 0, false);
    expect(
      new Vector3().copy(a.motor.body.translation()).distanceTo(end),
    ).toBeLessThan(0.01);
    expect(a.motor.body.isEnabled()).toBe(true);
    w.dispose();
  },
);

it("crouches without moving the feet, staying low until there is headroom", () => {
  const a = course(4, 0.5);
  const w = a.physics,
    body = w.primary;
  expect(body.crouch(true)).toBe(true);
  const frame = () => w.step(1 / 60, { x: 0, z: 0, jump: false });
  for (let n = 0; n < 40; n++) frame();
  expect(body.body.translation().y).toBeCloseTo(0.85, 1);
  const beam = w.addBox(
    new Vector3(0, 1.45, 0),
    new Vector3(2, 0.1, 2),
    new Quaternion(),
  );
  frame();
  expect(body.crouch(false)).toBe(true);
  w.world.removeRigidBody(beam);
  frame();
  expect(body.crouch(false)).toBe(false);
  w.dispose();
});

it.each(["charles", "reggie"] as const)(
  "%s keeps the rig aligned with forward travel from entry to release",
  (lead) => {
    const { root } = createLead(lead, defaultWardrobe[lead]);
    for (const [height, depth, base, label, take] of [
      [0.54, 0.47, 0, "Step over", "RunningLeap"],
      [0.98, 0.32, 0, "Speed vault", "BoxPass"],
      [1.58, 0.19, 0, "Fence climb", "WallDrive"],
      [1.78, 4.2, 0, "Mantle", "WallDrive"],
      [0.46, 0.24, 1.16, "Slide", "FeetFirst"],
      [0.2, 0.1, 3, "Roll", lead === "charles" ? "ForwardRoll" : "RollToRun"],
    ] as const) {
      const a = course(height, depth, base);
      a.reggie = lead === "reggie";
      const route = a.plan(0, 4, label === "Roll")!;
      expect(route?.kind).toBe(label);
      a.start(route);
      const takes = new Set<string>();
      let prior = route.from.clone();
      for (let i = 0; i < 140 && a.active; i++) {
        a.layer.restore();
        a.tick(1 / 60, 0, 4, false);
        const current = new Vector3().copy(a.motor.body.translation());
        expect(current.clone().sub(prior).dot(route.dir)).toBeGreaterThanOrEqual(-1e-5);
        prior = current;
        root.position.copy(current).y -= characterFootOffset;
        a.draw(root);
        root.updateMatrixWorld(true);
        const forward = new Vector3(0, 0, -1).applyQuaternion(root.quaternion);
        expect(forward.dot(route.dir)).toBeGreaterThan(0.9999);
        expect(root.getObjectByName("head")!.matrixWorld.elements.every(Number.isFinite)).toBe(true);
        takes.add(root.userData.motionTake);
      }
      if (mixamoActive) expect(takes.has(take)).toBe(true);
      expect(a.active).toBe(false);
      expect(prior.distanceTo(route.to)).toBeLessThan(0.001);
      expect(a.motor.body.isEnabled()).toBe(true);
      a.layer.restore();
      a.physics.dispose();
    }
  },
);

it.each([0, Math.PI / 2, Math.PI, -Math.PI / 2])(
  "never backs up to vault from a close approach at yaw %s",
  (yaw) => {
    const w = new PhysicsWorld({ x: 0, y: 0.86, z: 0 });
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw);
    w.addBox({ x: 0, y: -0.1, z: 0 }, { x: 20, y: 0.2, z: 20 }, q);
    w.addBox(new Vector3(0, 0.45, -0.48).applyQuaternion(q), { x: 5, y: 0.9, z: 0.2 }, q);
    for (let i = 0; i < 25; i++) w.step(1 / 60, { x: 0, z: 0, jump: false });
    const a = new Traversal(w);
    const route = a.plan(yaw, 4)!;
    expect(route?.kind).toBe("Speed vault");
    const { root } = createLead("charles", defaultWardrobe.charles);
    let last = route.from.dot(route.dir);
    a.start(route);
    for (let n = 0; n < 120 && a.active; n++) {
      a.layer.restore();
      a.tick(1 / 60, yaw, 4, false);
      root.position.copy(a.motor.body.translation()).y -= characterFootOffset;
      a.draw(root);
      const progress = root.position.dot(route.dir);
      expect(progress).toBeGreaterThanOrEqual(last - 1e-5);
      expect(new Vector3(0, 0, -1).applyQuaternion(root.quaternion).dot(route.dir)).toBeGreaterThan(0.9999);
      last = progress;
    }
    expect(last).toBeCloseTo(route.to.dot(route.dir), 3);
    w.dispose();
  },
);

function terrace(height: number, window = false, closed = false) {
  const w = new PhysicsWorld({ x: 0, y: height + characterFootOffset, z: 0 });
  const box = (y: number, z: number, h: number, d: number) =>
    w.addBox({ x: 0, y, z }, { x: 5, y: h, z: d }, new Quaternion());
  box(-0.1, 0, 0.2, 20);
  box(height - 0.09, 1.1, 0.18, 4);
  const rail = window ? 0.8 : 1.04;
  box(height + rail / 2, -0.82, rail, 0.16).userData = streetBox("metal", 5, rail, 0.16);
  if (window) box(height + 2.76, -0.82, 0.42, 0.16);
  if (closed) box(height + 1.67, -0.82, 1.7, 0.05);
  for (let n = 0; n < 20; n++) w.step(1/60, { x: 0, z: 0, jump: false });
  return new Traversal(w);
}

it.each([[3.2, true], [6.4, false], [22, false]] as const)(
  "vaults over a %s m drop with open window = %s and lands under gravity",
  (height, window) => {
    const a = terrace(height, window);
    const w = a.physics;
    expect(a.tick(1/60, 0, 0, false, true)).toBe(false);
    expect(a.tick(1/60, 0, 0, true)).toBe(true);
    expect(a.label).toBe("Speed vault");
    expect(a.route?.drop).toBe(true);
    for (let i = 0; i < 150 && a.active; i++) {
      a.tick(1/60, 0, 0, false);
      w.step(1/60, { x: 0, z: 0, jump: false });
    }
    expect(a.hint).not.toBe("Path blocked");
    expect(a.active).toBe(false);
    expect(a.motor.body.translation().z).toBeLessThan(-1.4);
    expect(a.motor.isGrounded).toBe(false);
    for (let i = 0; i < 200 && !a.motor.isGrounded; i++) w.step(1/60, { x: 0, z: 0, jump: false });
    expect(a.motor.landingSpeed).toBeGreaterThan(9);
    expect(a.motor.body.translation().y).toBeCloseTo(characterFootOffset, 1);
    w.dispose();
  },
);

it("keeps a closed pane solid even with a valid sill and drop", () => {
  const a = terrace(3.2, true, true);
  expect(a.plan(0, 4)).toBeUndefined();
  a.physics.dispose();
});

it("detects a narrow horizontal top bar between the old probe heights", () => {
  const a = course(0.06, 0.08, 1.12);
  expect(a.plan(0, 0)?.kind).toBe("Speed vault");
  a.physics.dispose();
});
