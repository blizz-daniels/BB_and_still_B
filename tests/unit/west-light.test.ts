import { expect, it } from "vitest";
import {
  advanceClock,
  skyState,
} from "../../src/gameplay/kalos/explore/daylight";
import { minutesPerSecond } from "../../src/gameplay/society/schedule";
it("wraps midnight at the society rate and honours pause", () => {
  expect(advanceClock(1439, 2)).toBeCloseTo(2 * minutesPerSecond - 1);
  expect(advanceClock(705, 0)).toEqual(705);
  expect(skyState(0).label).toBe("00:00");
  expect(skyState(1439).label).toBe("23:59");
});
it("fades daylight at both horizons and moves the moon opposite the sun", () => {
  expect(skyState(720).night).toBe(0);
  expect(skyState(0).night).toBe(1);
  for (const t of [360, 1080]) {
    const { sun, moon, night, dusk } = skyState(t);
    expect(dusk).toBeCloseTo(1);
    expect(night).toBeGreaterThan(0.2);
    expect(night).toBeLessThan(0.8);
    expect(sun.dot(moon)).toBeCloseTo(-1);
  }
  for (let m = 0; m < 1440; m++)
    expect(Math.abs(skyState(m).night - skyState(m + 1).night)).toBeLessThan(
      0.02,
    );
});
