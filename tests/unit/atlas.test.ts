import { expect, it } from "vitest";
import { remaining, validPins, MAX_STOPS } from "../../src/gameplay/kalagun/journey";
const a = { x: 244, z: 385, label: "The gate" },
  b = { x: 264, z: 403, label: "Crossing" };
it("accepts up to six named pins in Kalagun, including an empty selection", () => {
  expect(validPins([])).toBe(true);
  expect(validPins(Array(MAX_STOPS).fill(a))).toBe(true);
  for (const q of [
    Array(MAX_STOPS + 1).fill(a),
    [{ ...b, x: Infinity }],
    [{ ...a, z: 266 }],
    null,
    [{ ...a, label: "" }],
    [{ ...b, label: "X".repeat(65) }],
  ])
    expect(validPins(q)).toBe(false);
});
it("visits only the front of the queue and drops nearby pins on arrival", () => {
  const q = [a, b];
  expect(remaining(q, b)).toBe(q);
  expect(remaining(q, { x: 245, z: 386 })).toEqual([b]);
  expect(remaining([b], b)).toEqual([]);
  expect(q).toEqual([a, b]);
});
