import { it, expect } from "vitest";
import { applyImpact, freshCondition } from "../../src/gameplay/vehicles/vehicle-condition";
import { readWear, restoreTune } from "../../src/gameplay/vehicles/garage";
import { calibration } from "../../src/gameplay/vehicles/handling";
import { vehicleModels } from "../../src/gameplay/kalagos/vehicle-definitions";
import { kalagunRoad, road8 } from "../../src/gameplay/vehicles/roads";
it("round trips wear and fuel after multiple impacts and rejects invalid records", () => {
  for (const zone of ["front", "rear", "left", "right"] as const) {
    const condition = applyImpact(freshCondition(), { zone, speed: 9 });
    const data = { condition, fuel: 42 };
    expect(readWear(JSON.stringify(data))).toEqual(data);
    condition.parts.tyres = -100;
    expect(readWear(JSON.stringify(data))).toEqual(readWear(null));
  }
});
it("rejects unbounded custom springs and restores allowed assists", () => {
  const base = calibration(vehicleModels.compact);
  const safe = restoreTune(base, JSON.stringify({ spring: 0, brake: 12, tc: false, abs: "true" }));
  expect(safe).toEqual({ ...base, tc: false, brake: 12 });
});
it("samples road hazards and the two raised edges at the visible positions", () => {
  expect(kalagunRoad(235, road8(235) + 1.35).lift).toBeLessThan(0);
  expect(kalagunRoad(247, road8(247) + 1.46).surface).toBe("wet");
  expect(kalagunRoad(262, road8(262)).lift).toBeCloseTo(0.1);
  for (const side of [-1, 1]) expect(kalagunRoad(224, road8(224) + side * 3.3).surface).toBe("pavement");
});
