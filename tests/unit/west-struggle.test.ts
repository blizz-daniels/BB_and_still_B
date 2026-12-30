import { it, expect } from "vitest";
import { Resistance } from "../../src/gameplay/kalos/explore/struggle";
import { controller } from "../../src/gameplay/kalos/explore/controller";
import { HeldKeys } from "../../src/engine/input/held-keys";
it.each([15, 30, 60, 120])(
  "resolves a fixed cadence, deadline and hold at %i Hz",
  (fps) => {
    const tryHold = (assist: boolean, press: boolean, repeat = 0) => {
      const r = new Resistance(repeat);
      for (let i = 1; i <= fps * 3; i++) {
        const taps = press
          ? Math.floor((i * 10) / (fps * 3)) -
            Math.floor(((i - 1) * 10) / (fps * 3))
          : 0;
        const result = r.update(1 / fps, { assist, held: true, taps });
        if (result) return result;
      }
    };
    expect(tryHold(false, true)).toBe("Escape");
    expect(tryHold(false, false)).toBe("Restrain");
    expect(tryHold(false, true, 1)).toBe("Restrain");
    expect(tryHold(true, false, 3)).toBe("Escape");
  },
);
it("keeps quick taps, delays drain, and limits escalation", () => {
  const r = new Resistance(52);
  r.update(0.1, { assist: false, taps: 3, held: false });
  r.update(0.45);
  expect(r.progress).toBe(24);
  r.update(0.5);
  expect(r.progress).toBe(18);
});
it("requires a new square edge and suppresses sprint during a hold", () => {
  const keys = new HeldKeys(),
    read = controller(keys);
  const pad = {
    axes: [],
    buttons: [{ pressed: false }, { pressed: false }, { pressed: true }],
  };
  read(pad, false);
  expect(keys.has("ShiftLeft")).toBe(true);
  expect(read(pad, false, true).square).toBe(false);
  expect(keys.has("ShiftLeft")).toBe(false);
  pad.buttons[2]!.pressed = false;
  read(pad, false, true);
  pad.buttons[2]!.pressed = true;
  expect(read(pad, false, true).square).toBe(true);
  expect(read(pad, false, true).square).toBe(false);
});
it("waits for the mounted prompt and ignores presses before it is visible", () => {
  const r = new Resistance(0);
  r.update(1, { held: true, taps: 8, assist: false, visible: false });
  expect([r.elapsed, r.progress]).toEqual([0, 0]);
  r.update(0.1, { held: true, taps: 2, assist: false, visible: true });
  expect([r.elapsed, r.progress]).toEqual([0.1, 20]);
});
