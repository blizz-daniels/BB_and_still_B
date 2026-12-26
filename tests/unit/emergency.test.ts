import { expect, it } from 'vitest';
import { districts, stations, stationAt, inApron } from '../../src/world/emergency';
import { plots as haven } from '../../src/world/kalagun';
import { planFor } from '../../src/gameplay/kalagun/emergency';
import { lots } from '../../src/gameplay/kalos/blocks';
import { plots as port } from '../../src/gameplay/kalos/portside/land';
import { plots as owu } from '../../src/gameplay/kalos/owu/land';
import { plots as civic } from '../../src/gameplay/kalos/civic/land';
import { plots as finance } from '../../src/gameplay/kalos/finance/land';
import { elevation } from '../../src/gameplay/kalos/roads';
import * as trip from '../../src/gameplay/kalos/trip';
import * as hill from '../../src/gameplay/kalos/campus';
import * as docks from '../../src/gameplay/kalos/portside/route';
import * as village from '../../src/gameplay/kalos/owu/route';
import * as heights from '../../src/gameplay/kalos/civic/route';
import * as banks from '../../src/gameplay/kalos/finance/route';
import {plots as estates} from '../../src/gameplay/kalos/estates/land';
import * as gardens from '../../src/gameplay/kalos/estates/route';
import pins from '../../src/gameplay/kalos/atlas/haven-pins.json';

it('covers every area with a separate village watch and no duplicate site', () => {
  expect(stations).toHaveLength(28);
  expect(new Set(stations.map((s) => s.name)).size).toBe(28);
  districts.forEach((name, i) => {
    const services = stations.filter((s) => s.area === i + 1);
    expect(services.map((s) => s.kind)).toEqual([
      'police',
      'fire',
      'hospital',
      ...(name === 'Owunara' ? ['watch'] : []),
    ]);
  });
});
it('matches the capital parcels and faces a road along the district drive', () => {
  const parcels = [lots, lots, lots, port, owu, civic, finance, estates];
  const routes = [trip, trip, hill, docks, village, heights, banks, gardens];
  for (const s of stations.filter((s) => !s.property)) {
    const plot = parcels[s.area - 1]!.find((p) => stationAt(p.x, p.z) === s)!;
    expect(plot, s.name).toBeDefined();
    expect(plot.w).toBeCloseTo(s.w, 2);
    expect('d' in plot ? plot.d : plot.l).toBeCloseTo(s.d, 2);
    expect('yaw' in plot ? plot.yaw : plot.r).toBeCloseTo(s.yaw, 4);
    expect(elevation(plot.x, plot.z)).toBeCloseTo(s.elev, 3);
    const route = routes[s.area - 1]!;
    const sin = Math.sin(s.yaw),
      cos = Math.cos(s.yaw);
    const edge = s.d / 2 + s.gap;
    expect(inApron(s.x + sin * (edge - 1), s.z + cos * (edge - 1))).toBe(true);
    let distance = Infinity;
    for (let t = 0; t < route.total; t += 2) {
      const { x, z } = route.sample(t);
      distance = Math.min(distance, Math.hypot(x - s.x - edge * sin, z - s.z - edge * cos));
    }
    expect(distance, s.name).toBeGreaterThan(2.5);
    expect(distance, s.name).toBeLessThan(17);
  }
});
it('keeps the New Haven map pins on the staffed properties', () => {
  const services = stations.filter((s) => s.property);
  expect(Object.keys(pins).sort()).toEqual(services.map((s) => s.property).sort());
  for (const [i, s] of services.entries()) {
    const building = haven.find((b) => b.id === s.property)!;
    expect(building.name).toBe(s.name);
    expect(stationAt(building.x, building.z)).toBe(s);
    expect(planFor(building).role).toBe(['Duty officer', 'Fire officer', 'Triage nurse'][i]);
  }
});
