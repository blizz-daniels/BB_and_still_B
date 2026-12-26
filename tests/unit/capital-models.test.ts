import { it, expect } from "vitest";
import * as T from "three";
import {
  platform,
  creatorRig,
  parked,
} from "../../src/gameplay/kalos/models/creator";
import { vessels, buildBoat } from "../../src/gameplay/kalos/models/marine";
import {
  fromExport,
  type VehicleSpec,
} from "../../src/gameplay/vehicles/handling";
import { fleet } from "../../src/gameplay/kalos/fleet";
import { vehicle } from "../../src/gameplay/kalos/motor";
import { exterior } from "../../src/gameplay/kalos/models/facades";
import { lots } from "../../src/gameplay/kalos/blocks";

it("keeps Creator wheel and hinge frames and the same parked envelope", () => {
  for (const n of [1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13]) {
    const data = platform(n).drive;
    const profile = fromExport(data as VehicleSpec);
    const rig = creatorRig(n, "#4e8077", true);
    expect(rig.root.name).toBe(data.vehicleId);
    expect(rig.wheels).toHaveLength(profile.wheels!.length);
    for (const spec of data.wheels) {
      const mount = rig.wheels.find((w) => w.wheel.name === spec.nodeName)!;
      expect(mount.mount.position.toArray()).toEqual(spec.position);
      expect(mount.radius).toBeCloseTo(spec.radius);
      expect(mount.end === 1).toBe(spec.steerable);
    }
    if (n !== 9 && n !== 10)
      expect(
        rig.doors.every((d) => Math.abs(d.angle) > 0) && rig.doors.length === 2,
      ).toBe(true);
    const car = parked(n, "#4e8077");
    expect(car.geometry.index!.count).toBeGreaterThan(9000);
    const fixed = new T.Box3().setFromObject(car, true),
      free = new T.Box3().setFromObject(rig.root, true);
    expect(
      fixed.min.distanceTo(free.min) + fixed.max.distanceTo(free.max),
    ).toBeLessThan(0.001);
  }
});
it("keeps the full tour selector attached to a Creator platform", () => {
  for (const config of fleet) {
    const model = vehicle(config);
    model.place(138, 0);
    expect(model.root.userData.creatorId).toBe(config.platform);
    expect(model.root.getObjectByName("wheel_front_left")).toBeTruthy();
  }
});
it("uses waterline-centred marine exports with a turning rudder and berths", () => {
  for (const v of vessels) {
    const hull = buildBoat(v),
      box = new T.Box3().setFromObject(hull);
    expect(box.min.y).toBeLessThan(0);
    expect(box.max.y).toBeGreaterThan(0);
    expect(hull.userData.recipe.id).toBe(v.id);
    expect(hull.getObjectByName("rudder")).toBeTruthy();
    expect(hull.getObjectByName("starboard")).toBeTruthy();
  }
});
it("keeps the exterior kit finite across the street survey", () => {
  let pieces = 0,
    errors = 0;
  for (const lot of lots)
    exterior(
      {
        add: (x, y, z, w, h, d) => {
          pieces++;
          if (!Number.isFinite(x + y + z + w + h + d) || Math.min(w, h, d) <= 0)
            errors++;
        },
      },
      lot.w,
      lot.l,
      lot.h,
      lot.id,
      "capital",
      0,
      0,
      true,
    );
  expect(errors).toBe(0);
  expect(pieces).toBeGreaterThan(30 * lots.length);
});
