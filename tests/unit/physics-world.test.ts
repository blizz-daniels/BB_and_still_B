import { beforeAll, expect, it } from "vitest";
import { physicsStep } from "../../src/engine/core/fixed-step";
import { initializePhysics, PhysicsWorld } from "../../src/engine/physics/physics-world";

const noRotation = { x: 0, y: 0, z: 0, w: 1 };
const idle = { x: 0, z: 0, jump: false };

beforeAll(initializePhysics);

function onFloor() {
  const physics = new PhysicsWorld({ x: 0, y: 0.9, z: 4 });
  physics.addBox({ x: 0, y: -0.125, z: 0 }, { x: 20, y: 0.25, z: 20 }, noRotation);
  return physics;
}

it("stops a walking probe at a fixed wall and finds that wall in a camera ray", () => {
  const physics = onFloor();
  try {
    physics.addBox({ x: 0, y: 1, z: 0 }, { x: 6, y: 2, z: 0.5 }, noRotation);
    for (let tick = 0; tick < 120; tick++) physics.step(physicsStep, { x: 0, z: -5, jump: false });
    expect(physics.probe.translation().z).toBeCloseTo(0.57, 1);
    expect(physics.firstFixedHit({ x: 0, y: 1, z: 3 }, { x: 0, y: 0, z: -1 }, 8)).toBeCloseTo(2.75);
  } finally {
    physics.dispose();
  }
});

it("jumps and settles at the same height on the floor", () => {
  const physics = onFloor();
  try {
    for (let tick = 0; tick < 60; tick++) physics.step(physicsStep, idle);
    const resting = physics.probe.translation().y;
    physics.step(physicsStep, { ...idle, jump: true });
    for (let tick = 0; tick < 14; tick++) physics.step(physicsStep, idle);
    expect(physics.probe.translation().y).toBeGreaterThan(resting + 0.6);
    for (let tick = 0; tick < 60; tick++) physics.step(physicsStep, idle);
    expect(physics.probe.translation().y).toBeCloseTo(resting, 2);
  } finally {
    physics.dispose();
  }
});

it("drops a dynamic crate, then displaces it through probe contact", () => {
  const physics = onFloor();
  try {
    const crate = physics.addBox({ x: 0, y: 3, z: 1 }, { x: 0.8, y: 0.8, z: 0.8 }, noRotation, true);
    for (let tick = 0; tick < 90; tick++) physics.step(physicsStep, idle);
    expect(crate.translation().y).toBeCloseTo(0.4, 1);
    expect(physics.firstFixedHit({ x: 0, y: 0.3, z: 2 }, { x: 0, y: 0, z: -1 }, 5)).toBeUndefined();
    for (let tick = 0; tick < 85; tick++) physics.step(physicsStep, { x: 0, z: -4, jump: false });
    expect(crate.translation().z).toBeLessThan(0.4);
  } finally {
    physics.dispose();
  }
});
