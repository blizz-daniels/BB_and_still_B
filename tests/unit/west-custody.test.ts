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
    body: {
      rotation: () => new T.Quaternion(),
      translation: () => frame.position,
    },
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
    clock.advance(frame === 12 ? 0.25 : 1 / fps, (dt) => {
      if (tick < 1050) run(++tick, dt);
    });
  }
}

it.each([30, 60, 120])(
  "releases the occupied seat once at %i fps, including an interrupted approach",
  (fps) => {
    for (const stop of ["clear", "blocked", "moving", "fall"]) {
      const exchange = { time: 0, pair: true };
      const events: string[] = [];
      replay(fps, (tick, dt) => {
        const result = advanceExchange(
          exchange,
          dt,
          2.1,
          stop === "moving" && tick === 65 ? 2 : 0,
          stop === "fall" && tick === 65,
          1,
          () => stop !== "blocked" || tick !== 65,
        );
        if (result === "enter" || result === "release")
          events.push(result + tick);
      });
      expect(events).toEqual([stop === "clear" ? "enter221" : "release221"]);
    }
  },
);

it.each([30, 60, 120])(
  "shows BUSTED, blacks out and books once at %i fps",
  (fps) => {
    const station = places.find((p) => p.kind === "police")!;
    const start = address(station, 0, station.l / 2 + 6.25);
    const w = new PhysicsWorld(new T.Vector3(1, 1, 0));
    w.addBox(
      { ...start, y: station.floor - 0.1 },
      new T.Vector3(20, 0.2, 20),
      new T.Quaternion(),
    );
    w.world.step();
    const law = new Wanted(),
      wallet = trading();
    law.level = 3;
    wallet.order("test", 185);
    const stages: string[] = [];
    let releases = 0;
    const custody = new Custody(w, uniformed(1), law, (spot, yaw) => {
      expect(custody.stage).toBe("Blackout");
      expect(
        spot.distanceTo(new T.Vector3(start.x, station.floor + 0.85, start.z)),
      ).toBeLessThan(1);
      expect(yaw).toBeCloseTo(station.r + Math.PI);
      expect(wallet.payArrestFine()).toBe(315);
      releases++;
    });
    custody.bust();
    replay(fps, (_, dt) => {
      if (custody.locked) custody.bust();
      if (stages.at(-1) !== custody.stage) stages.push(custody.stage);
      custody.tick(dt, [], [], true, false, () => true);
    });
    expect(stages).toEqual(["Busted", "Blackout", "Release", "Free"]);
    expect(releases).toBe(1);
    expect(law.level).toBe(0);
    expect(wallet.balance).toBe(500);
    w.dispose();
  },
);
it("collects only available cash", () => {
  const w = trading();
  w.order("test", 940);
  expect(w.payArrestFine()).toBe(60);
  expect(w.balance).toBe(0);
  expect(w.payArrestFine()).toBe(0);
});

it.each([
  "miss",
  "escape",
  "fail",
  "surrender",
  "interrupted",
  "two officers",
] as const)("resolves a grounded foot pursuit with %s", (path) => {
  const w = new PhysicsWorld(new T.Vector3(0, 0.87, 0));
  w.addBox(
    new T.Vector3(0, -0.1, 0),
    new T.Vector3(40, 0.2, 40),
    new T.Quaternion(),
  );
  const v = cruiser(),
    scene = new T.Scene();
  v.frame.position.z = 8;
  scene.add(v.frame);
  const law = new Wanted();
  law.level = 2;
  const crew = new Crew(w, scene, v, 1);
  const a = crew.officers[0]!;
  a.mode = "foot";
  a.motor.setSeated(false, new T.Vector3(2.7, 0.86, 0));
  const player = uniformed(2);
  const c = new Custody(w, player, law, () => {
    throw Error("Premature transfer");
  });
  const step = (seen: boolean, taps = 0, evade = false, surrender = false) => {
    c.tick(
      1 / 60,
      [{ v, crew, active: true, seen }],
      [v],
      true,
      surrender,
      () => seen,
      { taps, held: false, assist: false },
      evade,
    );
    w.step(1 / 60, { x: 0, z: 0, jump: false });
  };
  for (let n = 0; n < 15; n++) step(false);
  expect(c.stage).toBe("Free");
  a.yaw = Math.PI / 2;
  a.motor.move(new T.Vector3(1.1, 0.86, 0));
  if (path === "two officers") {
    const other = crew.officers[1]!;
    other.mode = "foot";
    other.yaw = -Math.PI / 2;
    other.motor.setSeated(false, new T.Vector3(-1.15, 0.86, 0));
  }
  for (let n = 0; n < 12 && !c.hold && !c.booking; n++)
    step(true, 0, false, path === "surrender");
  if (path === "surrender") {
    expect(c.hold?.stage).toBe("Surrender");
    const observed = new Set<string>();
    for (let n = 0; n < 180 && c.hold; n++) {
      observed.add(c.hold.stage);
      expect(c.groundedPair).toBe(false);
      step(true, 1);
    }
    expect([...observed]).toEqual(["Surrender", "Cuff"]);
    expect(c.stage).toBe("Busted");
    expect(c.paired).toBe(true);
    expect(c.groundedPair).toBe(false);
  } else {
    expect(c.hold?.stage).toBe("Lunge");
    expect(c.booking).toBe(false);
    const observed = new Set<string>();
    for (let n = 0; n < 480 && c.hold; n++) {
      const stage = c.hold.stage;
      observed.add(stage);
      expect(c.hold.officer).toBe(a);
      const clear = !(path === "interrupted" && stage === "Struggle");
      const pressing = path === "escape" || path === "two officers";
      step(clear, pressing && n % 10 === 0 ? 1 : 0, path === "miss");
    }
    if (path === "interrupted") {
      expect([...observed]).toEqual(["Lunge", "Tackle", "Struggle"]);
      expect(c.locked).toBe(false);
      expect(law.level).toBe(2);
      expect(c.escapes).toBe(0);
    } else if (path === "miss") {
      expect(observed.has("Miss")).toBe(true);
      expect(observed.has("Struggle")).toBe(false);
    } else {
      expect([...observed]).toEqual([
        "Lunge",
        "Tackle",
        "Struggle",
        path === "fail" ? "Restrain" : "Escape",
      ]);
    }
    expect(c.booking).toBe(path === "fail");
    if (path === "fail") {
      expect(c.paired).toBe(true);
      for (let n = 0; n < 72; n++) step(true);
      expect(c.stage).toBe("Blackout");
      expect(c.paired).toBe(true);
      c.reset();
      expect(c.paired).toBe(false);
    }
    if (path === "escape" || path === "two officers") {
      expect(c.grace).toBeGreaterThan(1.4);
      expect(law.level).toBe(2);
      expect(law.custody).toBe(0);
      for (let n = 0; n < 64; n++) step(true);
      expect(c.hold).toBeUndefined();
    }
  }
  expect(w.primary.isSeated).toBe(false);
  crew.dispose();
  player.anim.dispose();
  w.dispose();
});
