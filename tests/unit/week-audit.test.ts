import {westRoads} from "../../src/gameplay/kalos/explore/navigation";
import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { buildWeek } from "../../src/gameplay/kalos/explore/weekPlan";
import { places } from "../../src/gameplay/kalos/explore/places";
import { plan } from "../../src/gameplay/kalos/explore/storeys";
import {
  allBays,
  publicSpaces,
  onWest,
} from "../../src/gameplay/kalos/explore/parcelPlan";
import { motorRoutes, stops } from "../../src/gameplay/kalos/explore/flow";
it("audits the current West registry and pilot connections", () => {
  const pilot = buildWeek();
  const venues = places.map((p) => ({
    code: p.code,
    name: p.name,
    kind: p.kind,
    door: p.door,
    inside: onWest(p),
    floors: plan(p),
  }));
  const units = venues.flatMap((v) => v.floors.flatMap((f) => f.units));
  const counts = {
    venues: venues.length,
    storeys: venues.reduce((n, v) => n + v.floors.length, 0),
    upper: venues.filter((v) => v.floors.length > 1).length,
    lifts: venues.filter((v) => v.floors[0]?.lift).length,
    units: units.length,
    flats: units.filter((u) => u.use === "Flat").length,
    bays: allBays.length,
    vacant: allBays.filter((b) => !b.occupied).length,
    courts: publicSpaces.filter((p) => p.kind === "court").length,
    routes: motorRoutes.length,
  };
  console.log(counts);
  expect(new Set(units.map((u) => u.id)).size).toBe(units.length);
  expect(pilot.out.length).toBeGreaterThan(2);
  if (process.env.WEEK_AUDIT)
    writeFileSync(
      process.env.WEEK_AUDIT,
      JSON.stringify({
        counts,
        westRoads,
        pilot,
        venues,
        allBays,
        publicSpaces,
        stops,
        routes: motorRoutes.map((r) => ({
          name: r.name,
          samples: r.road.length,
        })),
      }),
    );
});
