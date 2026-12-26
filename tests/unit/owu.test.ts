import { it, expect } from 'vitest';
import {
  drive,
  duration,
  pose,
  hold,
  pauseAt,
  total,
  stops,
  streets,
  path,
  delta,
  roadAt,
} from '../../src/gameplay/kalos/owu/route';
import { plots } from '../../src/gameplay/kalos/owu/land';
import { easternGate, streets as port } from '../../src/gameplay/kalos/portside/route';
import atlas from '../../src/gameplay/kalos/atlas/projection.json';
import city from '../../src/gameplay/kalos/route.json';
it('connects the Owu loop to Freight Avenue, the east gate and Old Market Road', () => {
  expect(streets[0]!.v.at(-1)).toEqual(easternGate);
  expect(streets[0]!.v[0]).toEqual(port[2]!.v[45]);
  expect(streets[2]!.v[0]).toEqual(easternGate);
  expect(streets.find((r) => r.name === 'Old Market Road')!.v).toContainEqual(city.oldMarket[0]);
  expect(atlas.legs[3]).toBeCloseTo(total, 3);
  expect(atlas.routes[3]!.at(-1)).toEqual(
    path.slice(-1).map(([x, z]) => {
      const { S, X0, Y0 } = atlas.projection;
      return [+(X0 + ((S * Math.sqrt(3)) / 2) * (x - z)).toFixed(3), +(Y0 + S * 0.5 * (x + z)).toFixed(3)];
    })[0],
  );
  expect(plots.length).toBeGreaterThan(300);
  expect(new Set(plots.map((p) => p.kind))).toEqual(
    new Set([
      'yard',
      'school',
      'hall',
      'market',
      'potter',
      'works',
      'home',
      'shop',
      'factory',
      'duplex',
      'shed',
    ]),
  );
});
it('drives all four road surfaces smoothly and holds at the square', () => {
  let prev = pose(0),
    last = 0,
    bend = 0,
    step = 0;
  const materials = new Set();
  for (let i = 0; i <= Math.ceil(duration * 60); i++) {
    const { s } = drive(i / 60),
      p = pose(s);
    if (s < last - 1e-6) throw Error('travel reversed');
    materials.add(roadAt(s).surface);
    bend = Math.max(bend, Math.abs(delta(p.yaw, prev.yaw)));
    step = Math.max(step, Math.hypot(p.x - prev.x, p.z - prev.z));
    prev = p;
    last = s;
  }
  expect(materials).toEqual(new Set(['tar', 'worn', 'laterite', 'sand']));
  expect(step).toBeLessThan(0.23);
  expect(bend).toBeLessThan(0.01);
  expect(drive(pauseAt + 2).s).toBe(hold);
  expect(drive(pauseAt + 5).v).toBe(0);
  expect(drive(pauseAt + 7).v).toBeGreaterThan(0);
  expect(drive(duration)).toEqual({ s: total, v: 0, a: 0 });
  expect(stops).toHaveLength(13);
  for (const stop of stops) expect(drive(stop.at).s).toBeCloseTo(stop.s, 5);
});
