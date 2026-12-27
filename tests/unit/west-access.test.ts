import { it, expect } from "vitest";
import { traffic } from "../../src/gameplay/kalos/explore/flow";
import {
  accessAction,
  driverSide,
  transfer,
} from "../../src/gameplay/kalos/explore/access";
it("allows a single handoff at the stopped driver door for every scheduled model", () => {
  const line = traffic("busy");
  const models = new Set<number>();
  for (const c of line.cars) {
    const door = {
      x: c.x - 1.7 * c.dz + 0.65 * c.dx,
      z: c.z + 1.7 * c.dx + 0.65 * c.dz,
    };
    expect(driverSide(c, door)).toBe(false);
    expect(transfer(c)).toBe(false);
    c.speed = 0;
    expect(driverSide(c, door)).toBe(true);
    expect(driverSide(c, { x: c.x + 1.7 * c.dz, z: c.z - 1.7 * c.dx })).toBe(
      false,
    );
    if (!models.has(c.model)) {
      models.add(c.model);
      expect(transfer(c)).toBe(true);
      expect(transfer(c)).toBe(false);
    }
  }
  expect(models.size).toBe(9);
  for (const density of ["quiet", "normal", "busy"] as const)
    line.update(1 / 60, [], { x: 0, z: 0 }, density, false);
  expect(line.cars.filter((c) => c.claimed && c.enabled)).toHaveLength(0);
});
it("distinguishes a theft, a driver handoff and returning to a taken vehicle", () => {
  expect(accessAction("personal", false)).toBe("Enter");
  expect(accessAction("private", false)).toBe("Steal");
  expect(accessAction("service", false)).toBe("Steal");
  expect(accessAction("traffic", false)).toBe("Hijack");
  expect(accessAction("traffic", true)).toBe("Enter");
});
