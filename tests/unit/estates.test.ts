import { expect, it } from 'vitest';
import {
  total,
  delta,
  duration,
  pose,
  drive,
  hold,
  pauseAt,
  stops,
  stopFor,
  streets,
  path,
  trafficLane,
} from '../../src/gameplay/kalos/estates/route';
import { plots, zones } from '../../src/gameplay/kalos/estates/land';
import { streets as banking } from '../../src/gameplay/kalos/finance/route';
import { streets as civic } from '../../src/gameplay/kalos/civic/route';
import projection from '../../src/gameplay/kalos/atlas/projection.json';
import { drivePage } from '../../src/gameplay/kalos/portside/template';
it('continues the Bankers Way centreline and both Civic Heights avenues', () => {
  expect(banking.find((r) => r.name === 'Bankers Way')!.v).toContainEqual(path[0]);
  for (const [old, newName] of [
    ['Palm Terrace', 'Palm Terrace East'],
    ['Chancery Row', 'Chancery Gardens'],
    ['Museum Drive', 'Museum Gardens'],
  ]) {
    expect(civic.find((r) => r.name === old)!.v.at(-1)).toEqual(
      streets.find((r) => r.name === newName)!.v[0],
    );
  }
  expect(zones).toHaveLength(84);
  expect(plots.length).toBeGreaterThan(700);
  expect(plots.filter((p) => p.kind === 'service')).toHaveLength(3);
  expect(projection.legs[6]).toBeCloseTo(total, 3);
  expect(projection.routes[6]!.length).toBeGreaterThan(500);
  expect(drivePage('__ORIGIN__ / __DISTRICT__ / __END__', false, false, false, true)).toBe(
    'Financial District / The Estates / Lake Club',
  );
});
it('keeps road speeds and headings continuous through the circle and stops at the gate', () => {
  let previous = pose(0),
    step = 0,
    turn = 0;
  for (let i = 0; i <= Math.ceil(duration * 60); i++) {
    const { s } = drive(i / 60),
      p = pose(s);
    step = Math.max(step, Math.hypot(p.x - previous.x, p.z - previous.z));
    turn = Math.max(turn, Math.abs(delta(p.yaw, previous.yaw)));
    previous = p;
  }
  expect(step).toBeLessThan(0.21);
  expect(turn).toBeLessThan(0.008);
  expect(drive(pauseAt + 5.95).s).toBe(hold);
  expect(drive(pauseAt + 6.5).s).toBeGreaterThan(hold);
  expect(pose(hold).x).toBeCloseTo(6322.08);
  expect(trafficLane(hold, 0, true)).toBeGreaterThan(2);
  expect(drive(duration)).toEqual({ s: total, v: 0, a: 0 });
  expect(stops).toHaveLength(18);
  for (const stop of stops) expect(stopFor(drive(stop.at).s).name).toBe(stop.name);
});
