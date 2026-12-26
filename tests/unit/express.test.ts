import { it, expect } from 'vitest';
import { sites } from '../../src/world/kalagun';
import { path as estate } from '../../src/gameplay/kalos/estates/route';
import plan from '../../src/gameplay/kalos/route.json';
import {
  duration,
  drive,
  delta,
  gate,
  hold,
  lane,
  local,
  path,
  pauseAt,
  pose,
  sample,
  stops,
  stopFor,
  total,
  entry,
  town,
  width,
} from '../../src/gameplay/kalos/express/route';
import { drivePage } from '../../src/gameplay/kalos/portside/template';
it('connects Lake Club to the campaign compound through the regional road survey', () => {
  expect(path[0]).toEqual(estate.at(-1));
  for (const anchor of plan.expressway) expect(path).toContainEqual(anchor);
  expect(gate).toEqual(local(sites.gate.x, sites.gate.z));
  const end = pose(total);
  expect(Math.hypot(end.x - gate[0], end.z - gate[1])).toBeCloseTo(5, 4);
  expect(delta(end.yaw, Math.atan2(gate[0] - end.x, gate[1] - end.z))).toBeCloseTo(0, 4);
  expect(town - entry).toBeGreaterThan(2300);
  expect(drivePage('__ORIGIN__ / __DISTRICT__ / __END__', false, false, false, false, true)).toBe(
    'The Estates / Kalagun / 12 Road 8',
  );
});
it('keeps the outbound lane clear of the median, toll islands and shoulders', () => {
  let clearance = Infinity;
  for (let s = entry; s <= town; s += 0.5) {
    const d = lane(s);
    const divider = s > entry + 72 && s < town - 103 ? 1.23 : 0;
    clearance = Math.min(clearance, d - divider, width(s) - d);
    if (Math.abs(s - hold) < 14) clearance = Math.min(clearance, d - 4.46 - 0.75, 9.56 - d - 0.75);
  }
  expect(clearance).toBeGreaterThan(1.4);
  expect(drive(pauseAt + 5.99).s).toBe(hold);
  expect(drive(pauseAt + 6.4).s).toBeGreaterThan(hold);
  expect(drive(duration)).toEqual({ s: total, v: 0, a: 0 });
});
it('follows a continuous driving line through all twenty chapter jumps', () => {
  let p = pose(0),
    step = 0,
    turn = 0;
  for (let i = 1; i <= Math.ceil(duration * 60); i++) {
    const q = pose(drive(i / 60).s);
    step = Math.max(step, Math.hypot(q.x - p.x, q.z - p.z));
    turn = Math.max(turn, Math.abs(delta(q.yaw, p.yaw)));
    p = q;
  }
  expect(step).toBeLessThan(0.47);
  expect(turn).toBeLessThan(0.012);
  expect(stops).toHaveLength(20);
  for (const stop of stops) {
    expect(stopFor(drive(stop.at).s).name).toBe(stop.name);
    expect(sample(stop.s).x).toBeGreaterThan(7100);
  }
});
