import { it, expect } from 'vitest';
import {
  drive,
  duration,
  pose,
  delta,
  bridges,
  level,
  deckPosition,
  height,
  path,
  stops,
  pauseAt,
  hold,
  total,
  streets,
  stopFor,
} from '../../src/gameplay/kalos/finance/route';
import { plots, zones } from '../../src/gameplay/kalos/finance/land';
import curbs from '../../src/gameplay/kalos/finance/curbs.json';
import { knots, points } from '../../src/gameplay/kalos/trip';
import atlas from '../../src/gameplay/kalos/atlas/projection.json';
import { drivePage } from '../../src/gameplay/kalos/portside/template';

it('connects to the surveyed Civic and prologue roads and the original park stop', () => {
  expect(streets.find((r) => r.name === 'Finance Avenue')!.v).toEqual(
    points.slice(knots[20], knots[24]! + 1).map(({ x, z }) => [x, z]),
  );
  expect(streets[0]!.v).toContainEqual(path[0]);
  expect(path.at(-1)).toEqual([7920, 4000]);
  expect(zones.length).toBe(76);
  expect(curbs.bars.length).toBe(121); // Four new northern approaches.
  expect(plots.find((p) => p.kind === 'park')?.floors).toBe(6);
  expect(plots.find((p) => p.kind === 'exchange')?.name).toBe('Kalos Stock Exchange');
});
it('leaves room between the through roads, deck soffits and both approaches', () => {
  for (const b of bridges) {
    for (const u of [0, b.length]) expect(level(b, u)).toBe(0);
    for (let s = 1; s <= b.length; s++) {
      if (Math.abs(level(b, s) - level(b, s - 1)) > 0.075) throw Error('Excessive ramp grade at ' + s);
    }
    const cross = b.axis ? 'Mega Park Approach' : 'Finance Avenue';
    const [x, z] = deckPosition(b, b.length / 2);
    const d = Math.min(...streets.find((r) => r.name === cross)!.v.map(([a, c]) => Math.hypot(a - x, c - z)));
    expect(d).toBeLessThan(10);
    expect(level(b, b.length / 2) - 1.73).toBeGreaterThan(9);
    expect(zones.some(([a, c]) => Math.hypot(x - a, z - c) < 20)).toBe(false);
  }
  expect(height(1488)).toBe(0);
  expect(height(stops[9]!.s)).toBeCloseTo(11.6, 2);
  expect(height(4789)).toBe(0);
});
it('travels the entire loop, stopping at the exchange and braking at Mega Park', () => {
  let last = pose(0),
    distance = 0,
    maxStep = 0,
    maxYaw = 0;
  for (let tick = 1; tick <= Math.ceil(duration * 60); tick++) {
    const { s, v } = drive(tick / 60),
      p = pose(s);
    if (!Number.isFinite(s) || s < distance || v < 0 || v > 15.01) throw Error('Invalid motion at ' + tick);
    maxStep = Math.max(maxStep, Math.hypot(p.x - last.x, p.z - last.z));
    maxYaw = Math.max(maxYaw, Math.abs(delta(last.yaw, p.yaw)));
    last = p;
    distance = s;
  }
  expect(maxStep).toBeLessThan(0.251);
  expect(maxYaw).toBeLessThan(0.01);
  expect(drive(pauseAt + 5.99)).toEqual({ s: hold, v: 0, a: 0 });
  expect(drive(pauseAt + 7).v).toBeGreaterThan(0);
  expect(drive(duration)).toEqual({ s: total, v: 0, a: 0 });
  expect(stopFor(total).name).toBe('Mega Park');
});
it('maps all 16 shortcuts to their actual stations and the sixth atlas route', () => {
  expect(stops).toHaveLength(16);
  stops.forEach((p, i) => {
    expect(p.at).toBeGreaterThan(stops[i - 1]?.at ?? -1);
    expect(drive(p.at).s).toBeCloseTo(p.s, 4);
    expect(stopFor(p.s)).toBe(p);
  });
  expect(atlas.legs[5]).toBeCloseTo(total, 3);
  expect(atlas.routes[5]!.length).toBeGreaterThan(100);
  const text = drivePage('__ORIGIN__ → __DISTRICT__ / __END__', false, false, true);
  expect(text).toBe('Civic Heights → Financial District / Mega Park');
});
