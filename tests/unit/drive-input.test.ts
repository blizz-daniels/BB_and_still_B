import { expect, it } from "vitest";
import { HeldKeys } from "../../src/engine/input/held-keys";

it("keeps independent pedals, keyboard and reversing touches through pointer loss", () => {
  const keys = new HeldKeys();
  keys.press(1, "KeyW");
  keys.press(2, "KeyA");
  keys.press(3, "Space");
  keys.press(4, "ShiftLeft");
  keys.sampled();
  keys.press(2, "KeyD");
  keys.release(1);
  keys.press("KeyD", "KeyD");
  keys.release(2, true);
  expect([...keys].sort()).toEqual(["KeyD", "ShiftLeft", "Space"]);
  keys.clear();
  keys.sampled();
  expect(keys.size).toBe(0);
});
it("keeps a short tap for exactly one step but cancels lost input", () => {
  const keys = new HeldKeys();
  keys.press(1, "KeyA");
  keys.release(1);
  keys.press(2, "Space");
  keys.release(2, true);
  expect([...keys]).toEqual(["KeyA"]);
  keys.sampled();
  expect(keys.size).toBe(0);
});
