import { beforeAll, expect, it, vi } from "vitest";
import { Scene, Vector3 } from "three";
import {
  initializePhysics,
  PhysicsWorld,
  characterFootOffset,
} from "../../src/engine/physics/physics-world";
import { physicsStep } from "../../src/engine/core/fixed-step";
import {
  grand,
  grandX,
  grandY,
  grandZ,
  guestY,
  passengerLift,
} from "../../src/gameplay/kalos/explore/grand";

beforeAll(initializePhysics);
it("walks from 601 to Grand Court and rides back with interlocked landing doors", () => {
  const physics = new PhysicsWorld({
    x: grandX + 8,
    y: grandY + guestY + 0.92,
    z: grandZ - 9.5,
  });
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  });
  try {
    const hotel = grand(new Scene(), physics),
      lift = passengerLift(hotel, physics);
    const pos = () =>
      new Vector3().copy(physics.probe.translation()).sub(hotel.root.position);
    physics.addBox(
      { x: grandX, y: grandY - 0.1, z: grandZ + 25 },
      { x: 50, y: 0.2, z: 24 },
      { x: 0, y: 0, z: 0, w: 1 },
    );
    lift.reset(guestY);
    function advance(seconds: number, x = 0, z = 0) {
      for (let i = 0; i < Math.round(seconds / physicsStep); i++) {
        lift.update(physicsStep);
        physics.step(physicsStep, { x, z, jump: false });
        for (const d of hotel.doors)
          if (d.kind === "lift" && d.open > 0 && hotel.car.position.y !== d.y)
            throw Error("Exposed shaft");
      }
    }
    function ride(label: string, y: number) {
      expect(lift.prompt()).toBe(label);
      expect(lift.board()).toBe(true);
      advance(3, 0, 3);
      expect(lift.board()).toBe(false);
      expect(pos().z).toBeCloseTo(-4, 0);
      expect(pos().y).toBeGreaterThan(2);
      expect(pos().y).toBeLessThan(guestY);
      advance(4);
      expect(physics.primary.isSeated).toBe(false);
      expect(pos().y).toBeCloseTo(y + characterFootOffset + 0.02, 1);
    }
    advance(0.4);
    expect(lift.board()).toBe(false);
    advance(4.75, 0, 2);
    expect(pos().z).toBeCloseTo(0, 0);
    advance(4, -2);
    expect(pos().x).toBeCloseTo(0, 0);
    advance(2, 0, -2);
    ride("Lobby", 0);
    advance(12, 0, 2);
    expect(pos().z).toBeCloseTo(20, 0);
    advance(12, 0, -2);
    ride("Floor 6", guestY);
    advance(2, 0, 2);
    expect(pos().z).toBeCloseTo(0, 0);
  } finally {
    physics.dispose();
    vi.unstubAllGlobals();
  }
}, 20000);
