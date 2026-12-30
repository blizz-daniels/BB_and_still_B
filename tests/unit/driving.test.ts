import R from "@dimforge/rapier3d-compat";
import { beforeAll, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { initializePhysics } from "../../src/engine/physics/physics-world";
import { freshCondition } from "../../src/gameplay/vehicles/vehicle-condition";
import { chassisHeight, createVehiclePhysics } from "../../src/gameplay/vehicles/vehicle-physics";
import { fromExport, type Road } from "../../src/gameplay/vehicles/handling";
import fleet from "../../src/gameplay/vehicles/fleet.json";
beforeAll(initializePhysics);
const dt = 1 / 60,
  round = (s: number) => Math.round(s * 100) / 100;
function rig(id: string, road?: Road, grade = 0) {
  const item = fleet.find((f) => f.id === id)!;
  const p = fromExport(JSON.parse(readFileSync("public/kalagun/" + item.root + id + ".json", "utf8")));
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = dt;
  world.createCollider(
    R.ColliderDesc.cuboid(500, 0.15, 800)
      .setTranslation(0, -0.15, 0)
      .setRotation({ x: Math.sin(grade / 2), y: 0, z: 0, w: Math.cos(grade / 2) }),
  );
  const car = createVehiclePhysics(world, p, { x: 0, y: chassisHeight + 0.025, z: 0 }, 0, false, road);
  const h = car.telemetry,
    condition = freshCondition();
  const hits: number[] = [];
  const tick = (a = 0, x = 0, b = false, hand = false) => {
    car.prepare(dt, { forward: a, strafe: x, brake: b, handbrake: hand }, condition, 1);
    world.step();
    const hit = car.impact();
    if (hit) hits.push(hit.speed);
  };
  world.step();
  const run = (n: number, ...args: Parameters<typeof tick>) => {
    for (let i = 0; i < n; i++) tick(...args);
  };
  const reach = (target: number) => {
    let i = 0;
    while (car.speed() < target && i++ < 1500) tick(1);
    return i / 60;
  };
  const pos = () => car.body.translation();
  return { world, car, h, tick, run, reach, pos, hits };
}
it("resolves every paired fleet member with physical wheels", () => {
  for (const item of fleet) {
    const r = rig(item.id);
    r.run(60);
    r.run(100, 0.85);
    expect(r.car.speed(), item.id).toBeGreaterThan(0.8);
    expect(Math.abs(r.h.roll), item.id).toBeLessThan(0.2);
    expect(
      r.h.wheels.every((w) => w.ground),
      item.id,
    ).toBe(true);
    r.world.free();
  }
}, 20000);
for (const id of ["fleet-01-hatchback", "fleet-04-suv", "lagoon-zr", "fleet-08-minibus"]) {
  it(
    id + " accelerates, brakes from 80, dives, settles and stops later on wet tarmac",
    () => {
      const tests = [];
      for (const mode of ["asphalt", "wet", "loaded"] as const) {
        const r = rig(id, () => ({ surface: mode === "wet" ? "wet" : "asphalt" }));
        if (mode === "loaded") r.car.rebalance(id.includes("minibus") ? 10 : 3, 80);
        r.run(60);
        const rest = r.h.pitch;
        const elapsed = r.reach(80 / 3.6);
        const start = r.pos(),
          kph = r.car.speed() * 3.6;
        let dive = 0;
        for (let i = 0; i < 500 && r.car.speed() > 0.1; i++) {
          r.tick(0, 0, true);
          dive = Math.max(dive, rest - r.h.pitch);
        }
        const stop = Math.hypot(r.pos().x - start.x, r.pos().z - start.z);
        r.run(110, 0, 0, true);
        tests.push({
          mode,
          kph: round(kph),
          time: round(elapsed),
          stop: round(stop),
          dive: round(dive * 57.3),
          pitch: round(r.h.pitch * 57.3),
          hits: r.hits.length,
        });
        r.world.free();
      }
      console.log("braking", id, JSON.stringify(tests));
      for (const t of tests) {
        expect(t.kph).toBeGreaterThanOrEqual(79.98);
        expect(t.hits).toBe(0);
        expect(t.dive).toBeGreaterThan(0.5);
      }
      expect(tests[1]!.stop).toBeGreaterThan(tests[0]!.stop + 3);
      expect(tests[2]!.time).toBeGreaterThan(tests[0]!.time);
    },
    15000,
  );
  it(id + " follows diagonal ridges and steps under one axle side", () => {
    const r = rig(id, (x, z) => ({
      surface: "bump",
      lift: Math.max(0, 0.115 - 0.115 * Math.abs(z + 12 + x * 1.17)) + (z < -17 && x < 0 ? 0.09 : 0),
    }));
    let tilt = 0;
    const order = new Map<number, number>();
    for (let i = 0; i < 570 && r.pos().z > -32; i++) {
      r.tick(0.67);
      if (r.pos().z < -20) tilt = Math.max(tilt, Math.abs(r.h.roll));
      r.h.wheels.forEach((w, j) => {
        if (r.pos().z > -16 && w.previous > 0.04 && w.compression > 0.019 && !order.has(j)) order.set(j, i);
      });
    }
    console.log("ridge", id, JSON.stringify([...order]), round(tilt * 57.3));
    r.world.free();
    expect(order.size).toBe(4);
    expect(tilt).toBeGreaterThan(0.012);
    expect(r.hits.length).toBe(0);
  });
  it(id + " turns, changes lane, slides under rear brake and recovers", () => {
    const values = [];
    for (const speed of [9, 17, 24])
      for (const end of [72, 85]) {
        const r = rig(id);
        r.reach(speed);
        let roll = 0,
          slide = 0;
        for (let i = 0; i < 220; i++) {
          // Hold through the rear pressure ramp for the deliberate drift check.
          const steer =
            i < 26 ? 0.74 : i < 53 ? -0.68 : i < end + 6 ? 0.48 : Math.min(1, Math.max(-1, r.h.slip * 1.8));
          r.tick(i < end + 6 ? 0.4 : 0.08, steer, false, i >= 56 && i < end);
          roll = Math.max(roll, Math.abs(r.h.roll));
          slide = Math.max(slide, Math.abs(r.h.slip));
        }
        values.push([speed, end, round(roll * 57.3), round(slide * 57.3), round(r.h.slip * 57.3)]);
        r.world.free();
      }
    console.log("swerve", id, JSON.stringify(values));
    for (const [, end, roll, peak, after] of values) {
      // Keep the original 16-tick swerve as a stability check. Demand a
      // deliberate slide only for the longer pull, after pressure has built.
      if (end === 85) expect(peak!).toBeGreaterThan(3);
      else expect(peak!).toBeLessThan(10);
      expect(Math.abs(after!)).toBeLessThan(2);
      expect(roll!).toBeGreaterThan(0.8);
      expect(roll!).toBeLessThan(35);
    }
  });
  it(id + " climbs, descends and strikes a barrier at two speeds", () => {
    const grades = [0.095, -0.095].map((g) => {
      const r = rig(id, undefined, g);
      r.run(150, 0.66);
      const v = r.car.speed();
      r.world.free();
      return round(v);
    });
    expect(grades[1]!).toBeGreaterThan(grades[0]!);
    const speeds = [3, 19].map((v) => {
      const r = rig(id);
      r.reach(v);
      r.world.createCollider(R.ColliderDesc.cuboid(1.5, 1, 0.2).setTranslation(1.53, 1, r.pos().z - 4));
      r.run(80, 0.12);
      const result = [round(Math.max(0, ...r.hits)), round(r.car.body.angvel().y)];
      r.world.free();
      return result;
    });
    console.log("slope/contact", id, JSON.stringify([grades, speeds]));
    expect(speeds[1]![0]!).toBeGreaterThan(speeds[0]![0]! + 2);
  });
}

it("actively balances the two wheel chassis through a turn and recovers", () => {
  for (const id of ["fleet-10-motorcycle", "fleet-19-motorcycle"]) {
    const r = rig(id);
    r.reach(9);
    r.run(70, 0.23, -0.22);
    const lean = r.h.roll;
    r.run(150, 0.13);
    console.log("lean", id, lean, r.h.roll, r.pos());
    expect(lean).toBeGreaterThan(0.04);
    expect(lean).toBeLessThan(1.15);
    expect(Math.abs(r.h.roll)).toBeLessThan(0.12);
    r.world.free();
  }
});
it("absorbs a drop, settles, sleeps, then wakes under power", () => {
  for (const id of ["fleet-06-coupe", "fleet-08-minibus"]) {
    const r = rig(id);
    expect(r.car.parkAt({ x: 0, y: 1, z: 0 }, 0)).toBe(true);
    let peak = 0;
    for (let i = 0; i < 250; i++) {
      r.tick(0, 0, true);
      peak = Math.max(peak, r.h.wheels[0]!.compression);
    }
    expect(peak).toBeGreaterThan(0.05);
    expect(r.hits).toEqual([]);
    expect(r.car.body.isSleeping()).toBe(true);
    r.run(80, 0.8);
    expect(r.car.speed()).toBeGreaterThan(1);
    r.world.free();
  }
});
it("passes momentum into a parked car, including yaw from a glancing hit", () => {
  for (const id of ["fleet-06-coupe", "fleet-08-minibus"]) {
    const r = rig(id);
    r.reach(15);
    const victim = createVehiclePhysics(
      r.world,
      { width: 1.72, length: 4, mass: 1260, acceleration: 4.1, speed: 21, steering: 1.2, grip: 10 },
      { x: 1.25, y: chassisHeight, z: r.pos().z - 11 },
      0,
    );
    let peak = 0,
      turn = 0;
    for (let i = 0; i < 85; i++) {
      victim.prepare(dt, { forward: 0, strafe: 0, brake: true }, freshCondition(), 1);
      r.tick(0.05);
      turn = Math.max(turn, Math.abs(victim.body.angvel().y));
      peak = Math.max(peak, victim.speed());
    }
    expect(peak).toBeGreaterThan(2);
    expect(turn).toBeGreaterThan(0.3);
    expect(r.hits.length).toBeGreaterThan(0);
    r.world.free();
  }
});
it("returns an offscreen car to the same point at its carried speed", async () => {
  const { distantLane } = await import("../../src/gameplay/vehicles/circuit");
  const r = rig("fleet-06-coupe");
  r.reach(8);
  const speed = r.car.speed();
  const path = distantLane(r.car, 1, speed, 125);
  expect(path.step(dt, { x: 0, z: 300 }, () => 0)).toBe(true);
  expect(r.car.body.isEnabled()).toBe(false);
  const at = { ...path.position() };
  expect(path.step(dt, at, () => 0)).toBe(false);
  expect(r.car.body.isEnabled()).toBe(true);
  expect(r.pos().x).toBeCloseTo(at.x, 4);
  expect(r.pos().z).toBeCloseTo(at.z, 4);
  expect(r.car.speed()).toBeCloseTo(speed, 3);
  r.world.free();
});
it("has an individual calibration for every registered fleet member", () => {
  const signatures = new Set<string>();
  for (const item of fleet) {
    const p = fromExport(JSON.parse(readFileSync("public/kalagun/" + item.root + item.id + ".json", "utf8")));
    const stamp = JSON.stringify([p.mass, p.torque, p.drivetrain, p.wheels, p.speed]);
    expect(signatures.has(stamp), item.name).toBe(false);
    signatures.add(stamp);
  }
});

// Seed wheel and chassis speeds together. Never steer by moving the body.
function sedan(kph: number, road?: Road) {
  const r = rig("fleet-02-sedan", road);
  r.car.rebalance(1);
  r.run(60);
  r.car.body.setLinvel({ x: 0, y: 0, z: -kph / 3.6 }, true);
  for (const w of r.h.wheels) w.omega = kph / 3.6 / w.radius;
  r.h.gear = Math.min(5, Math.round(kph / 27));
  return r;
}
for (const sign of [-1, 1]) {
  it("reverses yaw promptly and settles without a handbrake, direction " + sign, () => {
    for (const speed of [100, 120, 160]) {
      const r = sedan(speed);
      let peak = 0,
        reverse = 1000;
      for (let i = 0; i < 140; i++) {
        r.tick(0, i < 24 ? sign : i < 48 ? -sign : 0);
        peak = Math.max(peak, Math.abs(r.h.slip));
        if (i === 12) expect(r.h.yawRate * sign).toBeLessThan(-0.08);
        if (i >= 24 && r.h.yawRate * sign > 0.08) reverse = Math.min(reverse, i - 23);
        expect(r.h.wheels.every((w) => w.traction <= 1.00001)).toBe(true);
      }
      expect(reverse).toBeLessThan(15);
      expect(peak).toBeLessThan(0.12);
      expect(Math.abs(r.h.slip)).toBeLessThan(0.012);
      expect(Math.abs(r.h.yawRate)).toBeLessThan(0.02);
      r.world.free();
    }
  });
  it("reserves grip under braking and tightens the arc, direction " + sign, () => {
    const trial = (brake: boolean) => {
      const r = sedan(80);
      r.tick(0, sign, brake);
      if (brake) {
        expect(r.h.pressure).toBeGreaterThan(0);
        expect(r.h.pressure).toBeLessThan(0.55);
      }
      r.run(44, 0, sign, brake);
      if (brake) expect(r.h.pressure).toBeGreaterThan(0.98);
      r.run(15, 0, sign);
      const radius = r.h.radius;
      expect(Math.abs(r.h.slip)).toBeLessThan(0.09);
      expect(r.h.yawRate * sign).toBeLessThan(-0.25);
      r.world.free();
      return radius;
    };
    expect(trial(true)).toBeLessThan(trial(false) * 0.8);
  });
}
it("distinguishes taps from deliberate slides and recovers on release", () => {
  const trial = (duration: number) => {
    const r = sedan(60);
    let peak = 0;
    for (let i = 0; i < 165; i++) {
      r.tick(0, i < 36 ? 1 : 0, false, i < duration);
      peak = Math.max(peak, Math.abs(r.h.slip) * 57.3);
    }
    expect(Math.abs(r.h.slip)).toBeLessThan(0.02);
    expect(Math.abs(r.h.yawRate)).toBeLessThan(0.04);
    r.world.free();
    return peak;
  };
  expect(trial(5)).toBeLessThan(4);
  const hold = trial(23);
  expect(hold).toBeGreaterThan(8);
  expect(hold).toBeLessThan(26);
});
it("uses different surface samples across the axle and disables assist while airborne", () => {
  const r = sedan(75, (x) => ({ surface: x < 0 ? "wet" : "asphalt" }));
  r.tick(0, 1);
  expect(new Set(r.h.wheels.map((w) => w.surface)).size).toBe(2);
  expect(r.h.wheels.find((w) => w.x < 0)!.friction).toBeLessThan(r.h.wheels.find((w) => w.x > 0)!.friction);
  r.car.body.setTranslation({ x: 0, y: 4, z: 0 }, true);
  r.run(8, 0, -1, true);
  expect(r.h.esc).toBe(0);
  expect(r.h.wheels.every((w) => !w.ground)).toBe(true);
  r.world.free();
});
it("damps an unintended sideways impulse through tyre forces", () => {
  const r = sedan(100);
  r.car.body.applyImpulse({ x: r.h.mass * 4, y: 0, z: 0 }, true);
  r.tick();
  expect(Math.abs(r.h.slip)).toBeGreaterThan(0.1);
  r.run(100);
  expect(Math.abs(r.h.slip)).toBeLessThan(0.02);
  expect(Math.abs(r.h.yawRate)).toBeLessThan(0.03);
  expect(r.car.speed()).toBeGreaterThan(20);
  r.world.free();
});
it("retains a rollover margin in the loaded passenger test", () => {
  const r = rig("fleet-08-minibus");
  r.car.rebalance(10, 80);
  r.run(60);
  r.reach(60 / 3.6);
  let roll = 0;
  for (let i = 0; i < 95; i++) {
    r.tick(0, 0.7);
    roll = Math.max(roll, Math.abs(r.h.roll));
  }
  expect(roll).toBeGreaterThan(0.04);
  expect(roll).toBeLessThan(0.28);
  r.world.free();
});
it("holds parking lock through a 15 km/h U-turn", () => {
  const r = sedan(15);
  let yaw = 0;
  for (let i = 0; i < 240 && yaw < Math.PI; i++) {
    r.tick(0.32, 1);
    yaw -= r.car.body.angvel().y * dt;
  }
  expect(yaw).toBeGreaterThanOrEqual(Math.PI);
  expect(r.pos().x).toBeLessThan(11);
  r.world.free();
});

it("turns sharply after braking at speed and settles on release", () => {
  const grips: number[] = [];
  for (const mode of ["asphalt","grass","rainGrass","mixed"] as const) {
    let coast = 0;
    for (const brake of [false,true]) {
      const r = sedan(100, x => ({
        surface: mode==="asphalt" || (mode==="mixed" && x<0) ? "asphalt" : "grass",
        wetness: mode==="rainGrass" ? 1 : 0,
      }));
      r.run(12,0,0,brake);
      if(brake) grips.push(r.h.grip);
      let angle=0, slip=0;
      for(let i=0;i<54;i++){
        r.tick(0,1,brake);
        angle+=Math.abs(r.h.yawRate)*dt;
        slip=Math.max(slip,Math.abs(r.h.slip));
      }
      if(brake) {
        expect(angle).toBeGreaterThan(coast*1.10);
        expect(slip).toBeLessThan(.16);
      } else coast=angle;
      r.run(90);
      expect(Math.abs(r.h.slip)).toBeLessThan(.015);
      expect(Math.abs(r.h.yawRate)).toBeLessThan(.04);
      r.world.free();
    }
  }
  expect(grips[1]!).toBeGreaterThan(grips[0]!);
  expect(grips[2]!).toBeLessThan(grips[0]!);
  expect(grips[2]!).toBeGreaterThan(.75);
});
