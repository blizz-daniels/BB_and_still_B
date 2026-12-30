import { describe, expect, it } from "vitest";
import {
  allParcels,
  allBays,
  localLanes,
  localLinks,
  woodlands,
  infillLots,
  publicSpaces,
  intersects,
  contains,
  onWest,
  parcelSurface,
  worldPoint,
} from "../../src/gameplay/kalos/explore/parcelPlan";
import {
  navigatorFor,
  addresses,
  westRoads,
} from "../../src/gameplay/kalos/explore/navigation";
import { navigation } from "../../src/gameplay/kalos/explore/accessRoute";
import { graph } from "../../src/gameplay/kalos/explore/patrol";
import { blocksRoad } from "../../src/gameplay/kalos/blocks";
describe("West Island infill survey", () => {
  it("surveys connected rear neighbourhoods and public grounds", () => {
    console.log(
      "Rear survey",
      localLanes.length,
      localLinks.length,
      infillLots.length,
      publicSpaces.length,
      allParcels.length,
      allBays.length,
      publicSpaces.reduce(
        (m, s) => ((m[s.kind] = (m[s.kind] ?? 0) + 1), m),
        {} as Record<string, number>,
      ),
    );
    expect(localLanes.length).toBeGreaterThan(10);
    expect(infillLots.length).toBeGreaterThan(15);
    expect(publicSpaces.length).toBeGreaterThan(20);
    for (const l of localLanes) {
      expect(blocksRoad(l.anchor.x, l.anchor.z, 0.01)).toBe(true);
      for (const q of l.points)
        expect(onWest(q) && parcelSurface(q)).toBe(true);
      for (const p of allParcels)
        expect(intersects(p.plot, l.road, 0.1)).toBe(false);
      for (const p of l.housing) {
        expect(p.bays.length).toBeGreaterThan(0);
        expect(contains(p.plot, p.bays[0]!)).toBe(true);
      }
    }
    expect(localLinks.length).toBeGreaterThan(0);
    expect(woodlands.length).toBeGreaterThan(60);
    for(const w of woodlands)for(const q of w.trees){
      expect(onWest(q)&&!blocksRoad(q.x,q.z,3)).toBe(true);
      expect(!allParcels.some(p=>contains(p.plot,q,1.2))).toBe(true);
    }
    for (const l of localLinks) {
      expect(
        localLanes.some(
          (a) =>
            Math.hypot(
              a.points.at(-1)!.x - l.points[0]!.x,
              a.points.at(-1)!.z - l.points[0]!.z,
            ) < 0.01,
        ),
      ).toBe(true);
      for (const p of allParcels)
        expect(intersects(p.plot, l.road, 0.1)).toBe(false);
      for (const q of l.points)
        expect(parcelSurface(q) && onWest(q)).toBe(true);
    }
    for (const [i, s] of publicSpaces.entries()) {
      expect(onWest(s.door) && contains(s.rect, s.door)).toBe(true);
      expect(allParcels.some((p) => intersects(p.plot, s.rect, 0.1))).toBe(
        false,
      );
      expect(
        publicSpaces.slice(i + 1).some((q) => intersects(s.rect, q.rect, 0.1)),
      ).toBe(false);
      for (const x of [-0.5, 0.5])
        for (const z of [-0.5, 0.5]) {
          const p = worldPoint(s.rect, s.rect.w * x, s.rect.d * z);
          expect(onWest(p) && !blocksRoad(p.x, p.z, 0.5)).toBe(true);
        }
    }
  });
  it("adds stable searchable destinations and actual linked GPS roads", () => {
    const l = localLanes.find((a) => a.housing.length && a.spaces.length)!;
    const p = l.housing[0]!,
      s = l.spaces[0]!;
    const first = addresses[0]!.find((a) => a.code === p.key)!;
    expect(first).toBeTruthy();
    expect(addresses[0]!.some((a) => a.code === s.code)).toBe(true);
    expect(new Set(addresses[0]!.map((a) => a.code)).size).toBe(
      addresses[0]!.length,
    );
    expect(
      westRoads.some(
        (r) =>
          r.points.length === l.points.length && r.points[0]![0] === l.anchor.x,
      ),
    ).toBe(true);
    const path = navigatorFor(false, first.door)(l.anchor);
    expect(path).toBeTruthy();
    expect(path!.points.at(-1)).toEqual(first.door);
    expect(
      path!.points.some((q) =>
        l.points.some((t) => Math.hypot(t.x - q.x, t.z - q.z) < 3),
      ),
    ).toBe(true);
    const live=navigation(()=>false);
    expect(live(l.anchor,p.key,false)?.points.at(-1)).toEqual(first.door);
    expect(live(l.anchor,s.code,false)?.points.at(-1)).toEqual(s.door);
    const park = navigatorFor(false, s.door)(l.anchor);
    expect(park?.points.at(-1)).toEqual(s.door);
    const nodes = graph(),
      n = nodes.find(
        (n) => Math.hypot(n.x - l.anchor.x, n.z - l.anchor.z) < 0.01,
      )!;
    expect(n.edges.length).toBeGreaterThan(2);
  });
});
