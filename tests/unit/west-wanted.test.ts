import { expect, it, vi } from "vitest";
import {
  Wanted,
  accounts,
  teamSize,
} from "../../src/gameplay/kalos/explore/wanted";
import {
  distance,
  PatrolRoads,
  pursuitInput,
} from "../../src/gameplay/kalos/explore/patrol";

const at = { x: 842, z: 4151 };
const passer = {
  x: 842,
  z: 4165,
  yaw: 0,
  name: "Anu",
  visits: 0,
  enabled: true,
  aboard: -1,
};
const driver = [{ name: "Driver", quality: 0.94 }];
const plate = "WI-T77";
function run(
  w: Wanted,
  seconds: number,
  range = Infinity,
  speed = 10,
  busy = false,
) {
  for (let i = 0; i < Math.round(seconds * 60); i++)
    w.tick(1 / 60, at, plate, speed, 600, range, busy, false);
}
function start() {
  const w = new Wanted();
  w.report("hijack", plate, at, 600, driver);
  run(w, 2.2);
  return w;
}
it("filters blocked, dark, off-duty, rear-facing and seated observers", () => {
  const see = (p = passer, dark = false, wet = false, clear = true) =>
    accounts([p], at, dark, wet, () => clear);
  expect(see()).toHaveLength(1);
  expect(see({ ...passer, visits: 2 })[0]!.quality).toBeGreaterThan(
    see()[0]!.quality,
  );
  expect(see(passer, true, true)).toEqual([]);
  expect(see({ ...passer, yaw: Math.PI })).toEqual([]);
  expect(see({ ...passer, enabled: false })).toEqual([]);
  expect(see({ ...passer, aboard: 1 })).toEqual([]);
  expect(see(passer, false, false, false)).toEqual([]);
  const w = new Wanted();
  expect(w.report("theft", plate, at, 600, [])).toBe(false);
  expect(w.level).toBe(0);
});
it("de-duplicates repeated contact, dispatches after a delay and caps response", () => {
  const w = new Wanted();
  w.report("damage", plate, at, 600, driver);
  expect(w.report("damage", plate, at, 600, driver)).toBe(false);
  run(w, 2);
  expect(w.ready).toBe(false);
  run(w, 2);
  expect(w.ready).toBe(true);
  w.report("collision", plate, at, 600, driver, "10");
  w.report("serious", plate, at, 600, driver, "11");
  expect(w.level).toBe(1);
  expect(w.reports).toBe(3);
  w.report("assault", plate, at, 600, driver, "12");
  expect(w.level).toBe(1);
  run(w, 8.9, 15);
  expect(w.level).toBe(1);
  expect(w.progress).toBeGreaterThan(0.98);
  run(w, 0.2, 15);
  expect(w.level).toBe(2);
  run(w, 80, 15);
  expect(w.level).toBe(6);
  w.report("damage", plate, at, 600, driver, "13");
  expect(w.level).toBe(6);
  expect([0, 1, 2, 3, 4, 5, 6].map(teamSize)).toEqual([0, 1, 2, 3, 4, 5, 6]);
});
it("tracks the reported vehicle separately from an uncertain identification", () => {
  const w = new Wanted();
  w.report("service", plate, at, 600, [{ name: "Fleet alarm", quality: 0.18 }]);
  run(w, 2.2);
  expect(w.matches(plate, 30)).toBe(true);
  expect(w.matches("", 30)).toBe(false);
  run(w, 1, 22);
  run(w, 3);
  expect(w.matches("other", 18)).toBe(false);
  expect(w.phase).toBe("Searching");
});
it("advances one shield at a time and never escalates a handoff", () => {
  const w = start();
  run(w, 15, 10, 12, true);
  expect(w.level).toBe(1);
  for (const [i, seconds] of [9, 11.25, 18, 21, 30].entries()) {
    run(w, seconds - 0.1, 30);
    expect(w.level).toBe(i + 1);
    run(w, 0.1, 30);
    expect(w.level).toBe(i + 2);
    expect(w.progress).toBe(0);
  }
  expect(w.cases[0]?.offence).toBe("flee");
  run(w, 55, 30);
  expect(w.level).toBe(6);
});
it("cancels escalation on a stop or a lost sighting, even after stacked reports", () => {
  const w = start();
  w.report("serious", plate, at, 600, driver);
  run(w, 8, 10);
  expect(w.progress).toBeGreaterThan(0.8);
  run(w, 2);
  expect(w.progress).toBe(0);
  run(w, 7, 10);
  run(w, 1, 10, 0);
  expect(w.level).toBe(1);
  expect(w.progress).toBe(0);
  w.reset();
  w.report("damage", plate, at, 600, driver);
  expect(w.interval).toBe(12);
  expect(w.progress).toBe(0);
});
it("searches only the last sighting, then drops one level at a time", () => {
  const w = start();
  run(w, 20.25, 32);
  w.tick(0.1, { x: 10, z: 60 }, "", 0, 600, Infinity, false, false);
  expect(w.last).toEqual(at);
  run(w, 14);
  expect(w.level).toBe(3);
  expect(w.seconds).toBe(15);
  run(w, 15);
  expect(w.level).toBe(2);
  expect(w.seconds).toBe(12);
  run(w, 12.1);
  expect(w.level).toBe(1);
  run(w, 10.1);
  expect(w.phase).toBe("Clear");
  expect(w.cases[0]?.status).toBe("Under review");
});
it("requires a continuous stop, accepts voluntary yield and releases in place", () => {
  const w = start();
  run(w, 5, 7, 0, true);
  expect(w.canYield).toBe(false);
  run(w, 3, 8, 0);
  expect(w.canYield).toBe(true);
  run(w, 0.5, 8, 5);
  run(w, 2, 8, 0);
  expect(w.custody).toBe(0);
  w.tick(0.1, at, plate, 0, 601, 7, false, true);
  expect(w.phase).toBe("Questioning");
  expect(w.report("theft", "other", at, 602, driver)).toBe(false);
  run(w, 5.1);
  expect(w.level).toBe(0);
  expect(w.cases[0]?.status).toBe("Questioned");
});
it("stops automatically after four seconds unless sight is lost", () => {
  const w = start();
  run(w, 3, 8, 0);
  run(w, 0.1);
  expect(w.canYield).toBe(false);
  run(w, 3, 8, 0);
  expect(w.canYield).toBe(true);
  run(w, 1.1, 8, 0);
  expect(w.phase).toBe("Questioning");
});
it("keeps case history across resets and reloads with weak leads going unresolved", () => {
  let data = "";
  const store = {
    getItem: () => data,
    setItem: (_: string, v: string) => {
      data = v;
    },
  };
  const w = new Wanted(store);
  for (let i = 0; i < 26; i++)
    w.report("theft", "v" + i, at, 600, [{ name: "Anu", quality: 0.38 }]);
  w.reset();
  const next = new Wanted(store);
  expect(next.level).toBe(0);
  expect(next.cases).toHaveLength(24);
  expect(next.cases[0]?.status).toBe("Under review");
  const later = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 121000);
  try {
    run(next, 11);
    expect(next.cases[0]?.status).toBe("Unresolved");
  } finally {
    later.mockRestore();
  }
});
it("continues in memory without overwriting damaged or inaccessible records", () => {
  const setItem = vi.fn();
  const w = new Wanted({ getItem: () => '[{"actor":"wrong"}]', setItem });
  w.report("hijack", plate, at, 600, driver);
  expect(w.level).toBe(1);
  expect(w.cases[0]?.severity).toBe(3);
  expect(setItem).not.toHaveBeenCalled();
  const full = new Wanted({
    getItem: () => null,
    setItem: () => {
      throw Error("quota");
    },
  });
  full.report("service", plate, at, 600, driver);
  expect(full.stored).toBe(false);
});
it("dispatches from clear road segments and brakes before contact", () => {
  const roads = new PatrolRoads();
  expect(roads.dispatch(at, () => false, [])).toBeUndefined();
  const first = roads.dispatch(at, () => true, [])!;
  const second = roads.dispatch(at, () => true, [first])!;
  expect(distance(first, at)).toBeGreaterThan(54);
  expect(distance(first, second)).toBeGreaterThan(50);
  const aim = roads.aim(first, at, 3, false);
  expect(distance(aim, at)).toBeLessThan(distance(first, at));
  expect(pursuitInput(first, first.yaw, 0, aim, 63, 0, false).forward).toBe(1);
  expect(pursuitInput(first, first.yaw, 6, aim, 5, 6, false).brake).toBe(true);
});
it("allows a voluntary statement at the police counter during an open report", () => {
  const w = new Wanted();
  expect(w.volunteer()).toBe(false);
  w.report("damage", plate, at, 600, driver);
  expect(w.volunteer()).toBe(true);
  run(w, 5.2);
  expect(w.level).toBe(0);
  expect(w.cases[0]?.status).toBe("Questioned");
});
