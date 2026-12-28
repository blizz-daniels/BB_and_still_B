import { expect, it } from "vitest";
import {
  bump,
  sweep,
  Contacts,
  severity,
  landing,
} from "../../src/gameplay/physics/impact";
const zero = { x: 0, z: 0 };
it("transfers only closing momentum and never double fires a sustained touch", () => {
  const b = bump(zero, { x: 0.55, z: 0 }, { x: 5, z: 1 }, zero, 65, 80)!;
  expect(b.gain * 80).toBeCloseTo(b.loss * 65);
  expect(
    bump(zero, { x: 0.55, z: 0 }, { x: -3, z: 1 }, zero, 65, 80)!.gain,
  ).toBe(0);
  const c = new Contacts();
  expect(c.touch("1")).toBe(true);
  for (let i = 0; i < 70; i++) {
    c.advance(1 / 60);
    expect(c.touch("1")).toBe(false);
  }
  c.advance(0.3);
  expect(c.touch("1")).toBe(true);
});
it("sweeps a spinning vehicle and ignores parallel near misses", () => {
  const car = {
    x: 0,
    z: 0,
    yaw: Math.PI / 2,
    vx: 28,
    vz: 0,
    radius: 1,
    halfLength: 2,
  };
  expect(sweep(car, { x: 2.56, z: 0.3 }, zero, 0.3, 1 / 60)?.strength).toBe(12);
  expect(sweep(car, { x: 2.56, z: 1.7 }, zero, 0.3, 1 / 60)).toBeUndefined();
  expect(
    sweep(car, { x: 2, z: 0.1 }, { x: 28, z: 0 }, 0.3, 1 / 60)?.strength,
  ).toBe(0);
  expect(severity(landing(5.2))).toBe("adjust");
  expect(severity(landing(13))).toBe("hardFall");
});
