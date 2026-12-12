import { expect, it } from "vitest";
import { TimingWindow } from "../../src/engine/core/performance";

it("summarizes only the most recent samples", () => {
  const timings = new TimingWindow(3);
  expect(timings.summarize()).toBeUndefined();
  timings.add(99);
  timings.add(5);
  timings.add(13);
  timings.add(6);
  expect(timings.summarize()).toEqual({ count: 3, averageMs: 8, worstMs: 13 });
});

it("rejects invalid capacity and duration", () => {
  expect(() => new TimingWindow(0)).toThrow(RangeError);
  const timings = new TimingWindow();
  expect(() => timings.add(-1)).toThrow(RangeError);
  expect(() => timings.add(NaN)).toThrow(RangeError);
  expect(timings.summarize()).toBeUndefined();
});

