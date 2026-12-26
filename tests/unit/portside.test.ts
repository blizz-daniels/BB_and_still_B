import { expect, it } from 'vitest';
import { networks, links } from '../../src/gameplay/kalos/roads';
import {
  drive,
  duration,
  delta,
  pose,
  total,
  streets,
  stops,
  pauseAt,
  easternGate,
  junction,
} from '../../src/gameplay/kalos/portside/route';
import curbs from '../../src/gameplay/kalos/portside/curbs.json';
import atlas from '../../src/gameplay/kalos/atlas/projection.json';
import { nearJunction } from '../../src/gameplay/kalos/portside/junctions';
import { plots, shore } from '../../src/gameplay/kalos/portside/land';

it('connects both gates to the existing capital geometry and protects the quay', () => {
  const north = networks.find((n) => n.name === 'Port Road')!.v.at(-1);
  expect(streets[0]!.v[0]).toEqual(north);
  expect(links[2]!.v[0]).toEqual(north);
  expect(links[3]!.v).toContainEqual(easternGate);
  expect(streets[2]!.v[0]).toEqual(easternGate);
  expect(links[1]!.v[0]).toEqual(networks.find((n) => n.name === 'South Causeway')!.v.at(-1));
  for (const road of links.slice(1, 4)) expect(road.v).toContainEqual(junction);
  for (const [x, z] of links[2]!.v) expect(x - shore(z)).toBeGreaterThan(8);
  expect(plots.length).toBeGreaterThan(600);
  for (const p of plots) expect(p.x - shore(p.z)).toBeGreaterThan(p.w / 2);
});
it('drives continuously, stops for customs, seeks to each stop and parks by the lagoon', () => {
  let previous = pose(0),
    maxStep = 0,
    maxTurn = 0,
    clearance = Infinity,
    last = 0;
  for (let f = 0; f <= Math.ceil(duration * 60); f++) {
    const { s } = drive(f / 60),
      p = pose(s);
    if (s < last - 1e-7) throw Error('Reversed at frame ' + f);
    clearance = Math.min(clearance, p.x - shore(p.z));
    maxStep = Math.max(maxStep, Math.hypot(p.x - previous.x, p.z - previous.z));
    maxTurn = Math.max(maxTurn, Math.abs(delta(p.yaw, previous.yaw)));
    previous = p;
    last = s;
  }
  expect(clearance).toBeGreaterThan(8);
  expect(maxStep).toBeLessThan(0.25);
  expect(maxTurn).toBeLessThan(0.01);
  expect(drive(pauseAt + 1).s).toEqual(drive(pauseAt + 5.9).s);
  expect(drive(pauseAt + 3).v).toEqual(0);
  expect(drive(pauseAt + 7).v).toBeGreaterThan(0);
  expect(stops).toHaveLength(10);
  for (const stop of stops) expect(drive(stop.at).s).toBeCloseTo(stop.s, 5);
  expect(drive(duration + 1)).toEqual({ s: total, v: 0, a: 0 });
  expect(duration).toBeGreaterThan(510);
  expect(total).toBeGreaterThan(4500);
});

it('keeps the Wharf Road and Freight Avenue junctions open and the relief in sync', () => {
  for (const [x, z] of [[2340, 5435], [3033, 6073], easternGate] as const) {
    expect(nearJunction(x, z)).toBe(true);
  }
  // Check entire segments, including long straight dashes with distant endpoints.
  for (const lines of [curbs.edges, curbs.spans]) {
    let closest = Infinity;
    for (const points of lines) {
      for (let i = 1; i < points.length; i++) {
        const [x, z] = points[i - 1]! as [number, number];
        const dx = points[i]![0]! - x, dz = points[i]![1]! - z;
        for (const [u, v] of curbs.zones as [number, number, number][]) {
          const t = Math.max(0, Math.min(1, ((u - x) * dx + (v - z) * dz) / (dx * dx + dz * dz)));
          closest = Math.min(closest, Math.hypot(x + t * dx - u, z + t * dz - v));
        }
      }
    }
    expect(closest).toBeGreaterThan(lines === curbs.edges ? 4 : 12);
  }
  expect(atlas.legs[2]).toBeCloseTo(total, 3);
  const last = atlas.routes[2]!.at(-1)!;
  expect(last[0]).toBeCloseTo(atlas.knot.lookout[0]!, 2);
  expect(last[1]).toBeCloseTo(atlas.knot.lookout[1]!, 2);
});
