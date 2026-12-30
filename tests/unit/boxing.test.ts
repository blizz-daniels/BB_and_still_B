import { expect, it } from "vitest";
import { mixamoActive } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { seconds, interval } from "../../src/gameplay/kalagun/cast/source-time";
import { Boxing, kickPoint, punchSample } from "../../src/gameplay/kalos/explore/boxing";
import { attacks, Combination } from "../../src/gameplay/kalos/explore/combat";

const strikes = ["Jab", "Cross", "Hook", "Heavy", "Rush", "Counter"] as const;
it.runIf(mixamoActive).each([24, 30, 60, 120])("keeps captured punches at source speed and in reach at %i Hz", hz => {
  const keys = [11, 21, 15, 15, 15, 12];
  const names = new Set<string>();
  for (const [i, move] of strikes.entries()) {
    const action = new Combination();
    action.move = move;
    const window = attacks[move][0];
    const peak = punchSample(move, .48, window);
    names.add(peak.name);
    expect(peak.phase * seconds(peak.name)).toBeCloseTo(interval(peak.name, 0, keys[i]!));
    expect(peak.weight).toBe(1);
    expect(punchSample(move, 1, window).weight).toBe(0);
    let active = 0;
    for (let n = 0; n <= hz * window; n++) {
      action.time = n / hz;
      if (!action.active) continue;
      const a = punchSample(move, action.t, window);
      const b = punchSample(move, action.t + 1 / (hz * window), window);
      expect((b.phase - a.phase) * seconds(a.name)).toBeCloseTo(1 / hz, 6);
      expect(a.weight).toBeGreaterThan(.95);
      active++;
    }
    expect(active).toBeGreaterThan(0);
  }
  expect(names.size).toBe(6);
});
it.runIf(mixamoActive)("changes counter hand without changing the impact time", () => {
  const a = punchSample("Counter", .48, .5, true);
  const b = punchSample("Counter", .48, .5, false);
  expect(a.mirror).not.toBe(b.mirror);
  expect(a.phase).toBe(b.phase);
});
it("releases a reaction on interruption even when the draw is skipped", () => {
  const layer = new Boxing();
  layer.impact(1, true);
  expect(layer.responding(1.1)).toBe(true);
  layer.move(.016, 0, true);
  expect(layer.responding(1.2)).toBe(false);
  layer.impact(2, false);
  expect(layer.responding(2.7)).toBe(false);
});
it("raises the knee before front kick extension and retracts the foot before lowering it", () => {
  const chamber = kickPoint(.3), peak = kickPoint(.48);
  expect(chamber.y).toBeGreaterThan(.5);
  expect(chamber.z - peak.z).toBeGreaterThan(.5);
  expect(kickPoint(.7).z - peak.z).toBeGreaterThan(.5);
  expect(kickPoint(1).y).toBeCloseTo(.1);
});
