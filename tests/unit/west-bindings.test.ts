import { expect, it } from "vitest";
import { HeldKeys } from "../../src/engine/input/held-keys";
import { bindings, movementCode, releaseInput, lateralHelp, actionHelp } from "../../src/gameplay/kalos/explore/bindings";
import type { Controls } from "../../src/gameplay/kalos/explore/island";

it("shows the lateral, dodge and pickup keys consumed by the island", () => {
  expect(lateralHelp).toBe("A / D");
  expect(actionHelp).toEqual(["Q", "E"]);
  expect(new Set(Object.values(bindings)).size).toBe(Object.keys(bindings).length);
  expect(movementCode("ArrowLeft")).toBe("ArrowLeft");
  expect(movementCode("ArrowDown")).toBe("KeyS");
});

it("keeps overlapping forward inputs independent and cancels lost touches", () => {
  const keys = new HeldKeys();
  for (const id of ["ArrowUp", "KeyW"]) keys.press(id, movementCode(id));
  keys.sampled();
  keys.release("KeyW");
  keys.press(9, bindings.dodge);
  keys.release(9, true);
  expect([...keys]).toEqual(["KeyW"]);
  keys.release("ArrowUp");
  expect(keys.size).toBe(0);
});

it("drops queued gameplay actions on pause or blur without losing a menu destination", () => {
  const keys = new HeldKeys();
  keys.press(1, bindings.left);
  const c: Controls = { keys, stick: { right: 1, forward: 0 }, look: 0, pitch: 0,
    paused: false, reset: false, suite: true, jump: true, item: "pick",
    action: true, firstPerson: true, horn: true, surrender: true, passenger: true, rearPassenger: true };
  releaseInput(c);
  keys.sampled();
  expect(keys.size).toBe(0);
  expect(c).toMatchObject({ stick: undefined, item: undefined, suite: true,
    jump: false, action: false, firstPerson: true, horn: false, surrender: false,
    passenger: false, rearPassenger: false });
});
