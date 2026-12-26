import { it, expect } from 'vitest';
import {
  drive,
  duration,
  pose,
  delta,
  path,
  stops,
  pauseAt,
  hold,
  total,
  streets,
  stopFor,
} from '../../src/gameplay/kalos/civic/route';
import { plots, zones } from '../../src/gameplay/kalos/civic/land';
import { links, networks } from '../../src/gameplay/kalos/roads';
import { knots, points } from '../../src/gameplay/kalos/trip';
import atlas from '../../src/gameplay/kalos/atlas/projection.json';
import { drivePage } from '../../src/gameplay/kalos/portside/template';

it('keeps the Upper Bank and East Gate connections on the original survey', () => {
  const main = streets.find((r) => r.name === 'Civic Boulevard')!;
  expect(path[0]).toEqual([3544, 3136]);
  expect(main.v).toEqual(points.slice(knots[10], knots[20]! + 1).map(({ x, z }) => [x, z]));
  const junction = networks.find((r) => r.name === 'East Gate Road')!.v.at(-1)!;
  expect(main.v).toContainEqual(junction);
  expect(links[3]!.v[0]).toEqual(junction);
  expect(zones.some(([x, z]) => x === junction[0] && z === junction[1])).toBe(true);
  expect(plots.length).toBeGreaterThan(700);
  expect(plots.find((p) => p.kind === 'assembly')?.x).toBe(4992);
});
it('travels the entire loop, pausing at security and braking before the forecourt', () => {
  let last = pose(0),
    distance = 0,
    maxStep = 0,
    maxYaw = 0;
  for (let tick = 1; tick <= Math.ceil(duration * 60); tick++) {
    const { s, v } = drive(tick / 60),
      p = pose(s);
    if (!Number.isFinite(s) || s < distance || v < 0 || v > 12.61) throw Error('Invalid motion at ' + tick);
    maxStep = Math.max(maxStep, Math.hypot(p.x - last.x, p.z - last.z));
    maxYaw = Math.max(maxYaw, Math.abs(delta(last.yaw, p.yaw)));
    last = p;
    distance = s;
  }
  expect(maxStep).toBeLessThan(0.23);
  expect(maxYaw).toBeLessThan(0.01);
  expect(drive(pauseAt + 5.99)).toEqual({ s: hold, v: 0, a: 0 });
  expect(drive(pauseAt + 7).v).toBeGreaterThan(0);
  expect(drive(duration)).toEqual({ s: total, v: 0, a: 0 });
  expect(stopFor(total).name).toBe('Grand Assembly');
});
it('maps all 16 shortcuts to their actual stations and the fifth atlas route', () => {
  expect(stops).toHaveLength(16);
  stops.forEach((p, i) => {
    expect(p.at).toBeGreaterThan(stops[i - 1]?.at ?? -1);
    expect(drive(p.at).s).toBeCloseTo(p.s, 4);
    expect(stopFor(p.s)).toBe(p);
  });
  expect(atlas.legs[4]).toBeCloseTo(total, 3);
  expect(atlas.routes[4]![0]).toEqual(atlas.routes[0]!.at(-1));
  const text = drivePage('__ORIGIN__ → __DISTRICT__ / __END__', false, true);
  expect(text).toBe('Old Town → Civic Heights / Grand Assembly');
});
