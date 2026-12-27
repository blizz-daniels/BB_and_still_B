import { beforeAll, expect, it } from "vitest";
import * as T from "three";
import {
  Crew,
  PoseLayer,
  reach,
  seatPose,
  uniformed,
  around,
} from "../../src/gameplay/kalos/explore/custody";
import { creatorRig } from "../../src/gameplay/kalos/models/creator";
import { boneNames } from "../../src/gameplay/kalagun/cast/model";
import {
  initializePhysics,
  PhysicsWorld,
} from "../../src/engine/physics/physics-world";
import { Wanted } from "../../src/gameplay/kalos/explore/wanted";
import type { createVehiclePhysics } from "../../src/gameplay/vehicles/vehicle-physics";
beforeAll(initializePhysics);
function cruiser() {
  const frame = new T.Group(),
    rig = creatorRig(2, "#174576", true, undefined, true);
  rig.root.rotation.y = Math.PI;
  frame.add(rig.root);
  const motor = {
    telemetry: { wheels: [] },
    speed: () => 0,
    body: { rotation: () => new T.Quaternion() },
  } as unknown as ReturnType<typeof createVehiclePhysics>;
  return { frame, rig, motor, taken: false };
}
it.each(["driver", "front", "rear"] as const)(
  "keeps the %s occupant on the original skeleton through a full door cycle",
  (seat) => {
    const v = cruiser(),
      a = uniformed(2),
      pose = seatPose(a, v, seat);
    const bones = boneNames.map((n) => a.root.getObjectByName(n)!);
    const lengths = bones.map((b) => b.position.length());
    for (const exit of [true, false]) {
      let peak = 0;
      for (let j = 0; j <= 42; j++) {
        pose.sample(1 / 12, j / 42, exit);
        peak = Math.max(peak, Math.abs(pose.door.rotation.y));
        expect(a.root.position.toArray().every(Number.isFinite)).toBe(true);
        for (const [k, b] of bones.entries()) {
          expect(b.position.length()).toBeCloseTo(lengths[k]!, 4);
          expect(b.quaternion.length()).toBeCloseTo(1, 3);
        }
      }
      expect(Math.abs(pose.door.rotation.y)).toBeLessThan(0.001);
      expect(peak).toBeGreaterThan(0.7);
      if (exit) expect(a.root.position.distanceTo(pose.out)).toBeLessThan(0.04);
    }
    pose.clear();
    a.anim.dispose();
  },
);
it("uses a body clearance check on both doors and keeps the officer seated beside a wall", () => {
  const physics = new PhysicsWorld({ x: 10, y: 2, z: 10 }),
    v = cruiser(),
    scene = new T.Scene();
  scene.add(v.frame);
  physics.addBox(
    { x: 0, y: -0.1, z: 0 },
    { x: 20, y: 0.2, z: 20 },
    new T.Quaternion(),
  );
  physics.addBox(
    { x: 1.91, y: 1, z: 0 },
    { x: 0.3, y: 2, z: 4 },
    new T.Quaternion(),
  );
  const crew = new Crew(physics, scene, v, 1);
  physics.world.step();
  expect(crew.officers[0]!.exit()).toBe(false);
  expect(crew.officers[1]!.exit()).toBe(true);
  expect(crew.parked).toBe(true);
  crew.dispose();
  physics.dispose();
});
it("restores underlying rotations after arm contact", () => {
  const a = uniformed(1),
    b = a.root.getObjectByName("shoulderR")!;
  const q = b.quaternion.clone(),
    pose = new PoseLayer();
  pose.arms(a.root);
  reach(a.root, "R", new T.Vector3(0.2, 1.2, 0.36), 1);
  expect(q.angleTo(b.quaternion)).toBeGreaterThan(0.04);
  pose.restore();
  expect(b.quaternion.equals(q)).toBe(true);
  a.anim.dispose();
});
it("chooses an end of the cruiser when the other door is blocked by its chassis", () => {
  const goal = around({ x: 2, z: 0 }, { x: -2, z: 1 }, [cruiser()], () => true);
  expect(Math.abs(goal.z)).toBeGreaterThan(2.4);
});
it("keeps booking and guilt separate across reload", () => {
  let data = "";
  const db = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  const w = new Wanted(db);
  w.report("service", "v", { x: 2, z: 5 }, 15, [
    { name: "Alarm", quality: 0.18 },
  ]);
  w.reset("Booked");
  const after = new Wanted(db);
  expect(after.level).toBe(0);
  expect(after.cases[0]?.status).toBe("Booked");
  expect(after.cases[0]?.confidence).toBe(0.18);
});
import { trading, policeBond } from "../../src/gameplay/kalos/explore/economy";
it("reserves only a funded bond and refunds it exactly once", () => {
  const w = trading();
  expect(w.postBond()).toBe(true);
  expect(w.postBond()).toBe(false);
  expect(w.collectBond()).toBe(policeBond);
  expect(w.collectBond()).toBe(0);
  w.order("test", 999);
  expect(w.postBond()).toBe(false);
});
