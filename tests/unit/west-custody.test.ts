import { trading, policeBond } from "../../src/gameplay/kalos/explore/economy";
import { FixedStep } from "../../src/engine/core/fixed-step";
import { advanceExchange } from "../../src/gameplay/kalos/explore/takeover";
import { places, address } from "../../src/gameplay/kalos/explore/places";
import { beforeAll, expect, it } from "vitest";
import * as T from "three";
import {
  Crew,
  Custody,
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
    body: { rotation: () => new T.Quaternion(), translation: () => frame.position },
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
it("reserves only a funded bond and refunds it exactly once", () => {
  const w = trading();
  expect(w.postBond()).toBe(true);
  expect(w.postBond()).toBe(false);
  expect(w.collectBond()).toBe(policeBond);
  expect(w.collectBond()).toBe(0);
  w.order("test", 999);
  expect(w.postBond()).toBe(false);
});


function replay(fps: number, run: (tick: number, dt: number) => void) {
  const clock = new FixedStep();
  let tick = 0;
  for (let frame = 0; tick < 1050; frame++) {
    clock.advance(frame === 12 ? 0.25 : 1 / fps, dt => {
      if (tick < 1050) run(++tick, dt);
    });
  }
}

it.each([30, 60, 120])("releases the occupied seat once at %i fps, including an interrupted approach", fps => {
  for (const stop of ["clear", "blocked", "moving", "fall"]) {
    const exchange = { time: 0, pair: true };
    const events: string[] = [];
    replay(fps, (tick, dt) => {
      const result = advanceExchange(exchange, dt, 2.1,
        stop === "moving" && tick === 65 ? 2 : 0,
        stop === "fall" && tick === 65, 1, () => stop !== "blocked" || tick !== 65);
      if (result === "enter" || result === "release") events.push(result + tick);
    });
    expect(events).toEqual([stop === "clear" ? "enter221" : "release221"]);
  }
});

function booking(fps: number, bond: boolean) {
  const physics = new PhysicsWorld({ x: 1, y: 1, z: 0 });
  const scene = new T.Scene(), v = cruiser(), player = uniformed(1);
  const crew = new Crew(physics, scene, v, 1);
  const law = new Wanted(), wallet = trading();
  law.level = 4;
  const events: string[] = [];
  const custody = new Custody(physics, scene, player, law, () => {});
  custody.officer = crew.officers[0]!;
  custody.rear = seatPose(player, v, "rear");
  custody.stage = "Booking";
  replay(fps, (tick, dt) => {
    const before = custody.stage;
    if (bond && (tick === 211 || tick === 212)) custody.postBond(wallet.postBond);
    custody.tick(dt, [], [v], true, false, () => true);
    if (before !== custody.stage) events.push(custody.stage + tick);
  });
  expect(custody.locked).toBe(false);
  expect(wallet.balance).toBe(bond ? 1000 - policeBond : 1000);
  crew.dispose();
  player.anim.dispose();
  physics.dispose();
  return events;
}
it.each([true, false])("keeps booking, detention and release ticks stable with bond=%s", bond => {
  const reference = booking(60, bond);
  expect(reference.map(x => x.replace(/\d+$/, ""))).toEqual(["Detention", "Release", "Free"]);
  for (const fps of [30, 120]) expect(booking(fps, bond)).toEqual(reference);
});


// Stage the cruiser at the station with a clear apron and the officer in
// the front seat. Start the escort at the rear door to isolate seat transitions.
function transfer(fps: number) {
  const station = places.find(p => p.kind === "police")!;
  const bay = address(station, 0, station.l / 2 + 15.5);
  const physics = new PhysicsWorld({ ...bay, y: 1 });
  const scene = new T.Scene(), v = cruiser(), player = uniformed(1);
  v.frame.position.set(bay.x, 0, bay.z);
  scene.add(v.frame);
  physics.addBox({ ...bay, y: -0.1 }, { x: 120, y: 0.2, z: 120 }, new T.Quaternion());
  const crew = new Crew(physics, scene, v, 1);
  const law = new Wanted();
  const c = new Custody(physics, scene, player, law, () => {});
  c.officer = crew.officers[0]!;
  c.rear = seatPose(player, v, "rear");
  c.stage = "Surrender";
  c.yielding = true;
  physics.primary.move(v.frame.localToWorld(c.rear.out.clone().setY(1)));
  physics.world.step();
  const events: string[] = [];
  replay(fps, (tick, dt) => {
    const before = c.stage;
    c.tick(dt, [], [v], true, false, () => true);
    if (before !== c.stage) events.push([c.stage, tick, physics.primary.isSeated].join("/"));
  });
  crew.dispose();
  player.anim.dispose();
  physics.dispose();
  return events;
}
it("preserves patrol seat ownership through surrender, transport and arrival", () => {
  const states = transfer(60);
  expect(states.map(x => x.replace(/\/\d+\//, "/"))).toEqual([
    "Restrain/false", "Escort/false", "Board/true", "Transport/true",
    "Arrival/true", "Reception/false",
  ]);
  for (const fps of [30, 120]) expect(transfer(fps)).toEqual(states);
});
