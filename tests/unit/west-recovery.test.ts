import { expect, it } from "vitest";
import { landing, sweep } from "../../src/gameplay/physics/impact";
import { stride } from "../../src/gameplay/kalagun/cast/stride";
import { limitInjuredStride, playerImpact, recoveryWeight } from "../../src/gameplay/kalos/explore/recovery";

it("keeps a head-on sprint collision below knockdown and injury", () => {
  const impact = playerImpact({ x: 1, z: 0, contact: "pedestrian", strength: 6 });
  expect(impact.reaction.strength).toBeGreaterThan(0.45);
  expect(impact.reaction.strength).toBeLessThan(3.55);
  expect(impact.serious).toBe(false);
});

it("distinguishes a running player from a moving chassis at equal closing speed", () => {
  for (const vx of [0, 4.35]) {
    const car = { x: 0, z: 0, yaw: Math.PI/2, radius: 1, halfLength: 2, vx };
    const hit = sweep(car, { x: 2.31, z: 0 }, { x: vx - 4.35, z: 0 }, 0.3, 1/60)!;
    expect(playerImpact({ ...hit, contact: "vehicle" }).serious).toBe(vx > 0);
  }
});

it("reserves injury for hard landings", () => {
  for (const speed of [5.2, 6.5, 8, 9.5, 18]) {
    expect(playerImpact({ x: 0, z: 1, contact: "fall", strength: landing(speed) }).serious).toBe(speed > 8);
  }
});

it("caps actual diagonal travel despite existing sprint momentum and recovers", () => {
  const motor = stride(() => {}, true);
  const step = (left: number) => {
    const command = { x: 3, z: -3, jump: false };
    limitInjuredStride(command, left);
    const v = motor.advance(1/60, command, true);
    return Math.hypot(v.x, v.z);
  };
  for (let i = 0; i < 60; i++) step(0);
  let distance = 0;
  for (let i = 0; i < 60; i++) distance += step(4.8 - i/60)/60;
  expect(distance).toBeCloseTo(0.62);
  expect(recoveryWeight(0)).toBe(0);
  for (let i = 0; i < 60; i++) step(0);
  expect(step(0)).toBeGreaterThan(4);
});
