import { describe, expect, it } from "vitest";
import { blocksRoad, lots } from "../../src/gameplay/kalos/blocks";
import {
  address,
  places,
  stations,
} from "../../src/gameplay/kalos/explore/places";
import {
  allParcels,
  allBays,
  groves,
  contains,
  gatePoint,
  grandParcel,
  intersects,
  onWest,
  parcelSurface,
  roadsideBays,
  stableCode,
  worldPoint,
} from "../../src/gameplay/kalos/explore/parcelPlan";
import { navigatorFor } from "../../src/gameplay/kalos/explore/navigation";

describe("West Island compound survey", () => {
  it("keeps stable addresses, all emergency services and safe building footprints", () => {
    expect(places.filter(p=>!p.code.startsWith("WI-H-")).map((p) => p.code)).toEqual(
      lots.filter((p) => p.x < 1710).map(stableCode),
    );
    expect(allParcels.length).toBeGreaterThan(550);
    expect(allParcels.filter((p) => p.fenced).length).toBeGreaterThan(240);
    expect(allParcels.filter((p) => p.setback > 0).length).toBeGreaterThan(200);
    for (const s of stations) {
      expect(s.parcel?.fenced).toBe(true);
      expect(s.parcel?.setback).toBe(0);
      expect(s.parcel!.gate).toBeGreaterThan(s.w - 1);
    }
    for (const [i, p] of allParcels.entries()) {
      expect(
        allParcels.slice(i + 1).some((q) => intersects(p.plot, q.plot, 0.5)),
      ).toBe(false);
      for (const [x, z] of [
        [-p.half, p.rear],
        [p.half, p.rear],
        [-p.half, p.front],
        [p.half, p.front],
      ]) {
        const q = worldPoint(p.building, x!, z!);
        expect(onWest(q) && !blocksRoad(q.x, q.z, 2.5)).toBe(true);
      }
      const ramp = worldPoint(p.building, 0, p.building.l / 2 + 5.2);
      expect(contains(p.plot, ramp, 0.1)).toBe(true);
      for (const b of p.bays) {
        expect(contains(p.plot, b)).toBe(true);
        expect(parcelSurface(b)).toBe(true);
      }
    }
  });
  it("keeps parking outside active travel lanes, with vacancy and unique slots", () => {
    expect(new Set(allBays.map((b) => b.id)).size).toBe(allBays.length);
    expect(roadsideBays.length).toBeGreaterThan(100);
    expect(allBays.filter((b) => b.occupied).length).toBeGreaterThan(500);
    expect(allBays.filter((b) => !b.occupied).length).toBeGreaterThan(500);
    for (const p of roadsideBays) {
      expect(!blocksRoad(p.x, p.z, 4) && onWest(p) && parcelSurface(p)).toBe(
        true,
      );
    }
    for (const p of allParcels)
      for (const [i, b] of p.bays.entries()) {
        const box = { ...b, r: b.yaw, w: b.width - 0.08, d: b.length - 0.08 };
        expect(
          p.bays
            .slice(i + 1)
            .some((c) =>
              intersects(box, {
                ...c,
                r: c.yaw,
                w: c.width - 0.08,
                d: c.length - 0.08,
              }),
            ),
        ).toBe(false);
      }
    for (const b of allBays.filter((b) => b.kind === "hotel"))
      expect(Math.abs(b.x - grandParcel.x)).toBeGreaterThan(24);
  });
  it("plants defensively surveyed green pockets outside building and road reserves", () => {
    console.info(
      "West green survey",
      groves.length,
      groves.reduce((n, g) => n + g.trees.length, 0),
      groves.filter((g) => g.pocket).length,
    );
    expect(groves.length).toBeGreaterThan(100);
    for (const g of groves)
      for (const t of g.trees) {
        expect(onWest(t) && !blocksRoad(t.x, t.z, 6.9)).toBe(true);
        expect(allParcels.some((p) => contains(p.plot, t, 2))).toBe(false);
      }
  });
  it("routes the map to an actual gate before the building door", () => {
    const v = places
      .filter((v) => v.parcel?.fenced && v.category === "Hospitality")
      .sort(
        (a, b) =>
          Math.hypot(a.x - 928, a.z - 4120) - Math.hypot(b.x - 928, b.z - 4120),
      )[0]!;
    const gate = gatePoint(v.parcel!);
    const route = navigatorFor(false, v.door)({ x: 928, z: 4120 });
    expect(route?.points.at(-1)).toEqual(v.door);
    expect(
      route?.points.some((p) => Math.hypot(p.x - gate.x, p.z - gate.z) < 0.1),
    ).toBe(true);
    expect(address(v, 0, v.l / 2)).toEqual(v.door);
  });
});
