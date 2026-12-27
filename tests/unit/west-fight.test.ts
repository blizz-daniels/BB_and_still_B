import { expect, it } from "vitest";
import { Vector3 } from "three";
import { Combination, connects } from "../../src/gameplay/kalos/explore/combat";
it("buffers a cross and heavy finisher during the recovery window", () => {
  const a = new Combination(),
    keys = new Set<string>(),
    moves = [];
  for (let i = 0; i < 85; i++) {
    keys.clear();
    if (i === 0 || i === 13) keys.add("KeyJ");
    if (i >= 34 && i < 46) keys.add("KeyK");
    if (a.tick(1 / 60, keys, 0)) moves.push(a.move);
  }
  expect(moves).toEqual(["Jab", "Cross", "Heavy"]);
  expect(a.strength).toBeGreaterThan(3.7);
});
it("requires fresh press for a second jab and preserves dodge counter", () => {
  const a = new Combination(),
    keys = new Set(["KeyJ"]);
  expect(a.tick(0.01, keys, 0)).toBe(true);
  for (let i = 0; i < 45; i++) expect(a.tick(0.02, keys, 0)).toBe(false);
  keys.clear();
  keys.add("KeyQ");
  a.tick(0.016, keys, 0);
  keys.clear();
  a.tick(0.33, keys, 0);
  keys.add("KeyJ");
  a.tick(0.016, keys, 0);
  expect(a.move).toBe("Counter");
});
it("sweeps a fast hand and rejects vertical and sideways misses", () => {
  const v = new Vector3(-1, 1.2, 0),
    u = new Vector3(1, 1.2, 0);
  expect(connects(v, u, new Vector3())).toBe(true);
  expect(connects(v, u, new Vector3(0, 1.7, 0))).toBe(false);
  expect(connects(v, u, new Vector3(0, 0, 0.6))).toBe(false);
});
it("handles a stationary fist without a zero-length division", () => {
  const a = new Vector3(0, 1.25, -0.31);
  expect(connects(a, a, new Vector3())).toBe(true);
});
