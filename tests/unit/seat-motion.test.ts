import { expect, it } from "vitest";
import { kalaMotion } from "../../src/gameplay/kalagun/cast/kalos-rig";
import {
  doorTravel,
  travelSeconds,
} from "../../src/gameplay/kalos/explore/carTake";
it("retains only the full-body door path and its authored timings", () => {
  expect(travelSeconds).toBeCloseTo(2.6);
  expect(kalaMotion.layers.clips).not.toHaveProperty("Enter");
  expect(kalaMotion.layers.clips).not.toHaveProperty("Exit");
  for (const name of [
    "OpenL",
    "InL",
    "ShutL",
    "OutL",
    "CloseL",
    "OpenR",
    "InR",
    "ShutR",
    "OutR",
    "CloseR",
  ]) {
    const clip = kalaMotion.cabin.clips[name]!;
    expect(clip.frames).toBeCloseTo(60 * clip.length);
  }
});
it("preserves root travel and the captured hip, knee and arm rotations at the seat cut", () => {
  const a = doorTravel(106 / 60 - 0.000001, false).clip.frames.at(-1)!;
  const b = doorTravel(106 / 60 + 0.000001, false).clip.frames[0]!;
  expect(a.pos.x).toBeGreaterThan(0.77);
  for (const i of [0, 6, 7, 11, 12, 14, 15, 19, 20])
    expect(a.rot[i]!.angleTo(b.rot[i]!)).toBeLessThan(0.02);
  expect(kalaMotion.sources.ShutL).toEqual([19]);
});
