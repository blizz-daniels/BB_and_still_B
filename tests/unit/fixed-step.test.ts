import { expect, it, vi } from "vitest";
import { FixedStep, physicsStep } from "../../src/engine/core/fixed-step";

it("preserves fractional time through different render rates", () => {
  const runner = new FixedStep();
  const step = vi.fn();
  expect(runner.advance(physicsStep * 0.5, step)).toBeCloseTo(0.5);
  expect(step).not.toHaveBeenCalled();
  expect(runner.advance(physicsStep * 1.75, step)).toBeCloseTo(0.25);
  expect(step.mock.calls).toEqual([[physicsStep], [physicsStep]]);
});

it("caps work after a long frame and clears the remainder on reset", () => {
  const runner = new FixedStep();
  const step = vi.fn();
  runner.advance(physicsStep * 0.6, step);
  expect(runner.advance(10, step)).toBeCloseTo(0.6);
  expect(step).toHaveBeenCalledTimes(5);
  runner.reset();
  expect(runner.advance(physicsStep * 0.4, step)).toBeCloseTo(0.4);
  expect(step).toHaveBeenCalledTimes(5);
});
