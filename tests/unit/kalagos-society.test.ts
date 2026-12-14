import { expect, it } from "vitest";
import { CitizenStore, defaultSociety, readSociety, recall, remembered } from "../../src/gameplay/kalagos/citizen-store";
import { crossings, marketQuarter } from "../../src/gameplay/kalagos/market-quarter";
import { residents } from "../../src/gameplay/kalagos/residents";
import { greeting } from "../../src/gameplay/kalagos/resident-dialogue";
import { clockLabel, dayMinutes, levelAt, minutesPerSecond, morning, planRoutine } from "../../src/gameplay/society/schedule";
import { createPedestrianNetwork, distanceBetween } from "../../src/world/pedestrian-network";
import { advanceLane, lanePosition, makeLane } from "../../src/world/traffic-lanes";

it("resolves the six authored routines on the district network, including travel and midnight", () => {
  const network = createPedestrianNetwork(marketQuarter.routes);
  expect(new Set(residents.map((person) => person.id)).size).toBe(6);
  for (const resident of residents) {
    const routine = planRoutine(resident.routine, resident.pace, (from, to) => network.guideTo(to)?.(from));
    expect(routine.at(0)).toEqual(routine.at(dayMinutes));
    for (const [index, leg] of routine.legs.entries()) {
      const until = routine.legs[index + 1]?.next.minute ?? dayMinutes;
      const elapsed = leg.path.length / resident.pace * minutesPerSecond;
      expect(leg.next.minute + elapsed).toBeLessThan(until);
      const settled = routine.at(leg.next.minute + elapsed + 0.01);
      expect(settled.at).toEqual(leg.next.anchor.at);
      expect(settled.pace).toBe(0);
    }
  }
  const tomi = residents[0];
  const plan = planRoutine(tomi.routine, tomi.pace, (from, to) => network.guideTo(to)?.(from));
  expect(plan.at(morning).activity).toBe("Waiting on a delivery");
  expect(plan.at(575).activity).toBe("Walking");
  expect(distanceBetween(plan.at(575).at, plan.at(575.1).at)).toBeLessThan(0.2);
  expect(plan.at(705).activity).toBe("At Coast Print");
  expect(clockLabel(dayMinutes + morning)).toBe("Day 2 · 08:10");
});

it("stabilizes near, far and active transitions without changing the citizen's schedule", () => {
  expect(levelAt(12, "distant")).toBe("active");
  expect(levelAt(14, "active")).toBe("active");
  expect(levelAt(15.1, "active")).toBe("nearby");
  expect(levelAt(32, "nearby")).toBe("nearby");
  expect(levelAt(34, "nearby")).toBe("distant");
  expect(levelAt(31, "distant")).toBe("distant");
  expect(levelAt(28.9, "distant")).toBe("nearby");
});

it("merges dated memories and clock writes, and recalls each protagonist independently", async () => {
  let raw: unknown;
  let pending: Promise<unknown> = Promise.resolve();
  const store = new CitizenStore({
    async read() { return structuredClone(raw); },
    update(_key, edit) {
      const writing = pending.then(() => {
        const next = edit(structuredClone(raw));
        raw = structuredClone(next);
        return next;
      });
      pending = writing;
      return writing;
    },
  });
  const tomi = residents[0];
  const fresh = await store.load();
  expect(fresh).toEqual(defaultSociety);
  await Promise.all([
    store.remember(tomi.id, "charles", "help", morning + 4),
    store.saveClock(morning + 120),
    store.remember(tomi.id, "reggie", "directions", morning + 9),
  ]);
  const loaded = await store.load();
  const history = loaded.people[tomi.id]!;
  expect(loaded.minute).toBe(morning + 120);
  expect(history.category).toBe("persistent");
  expect(greeting(tomi, "charles", remembered(history, "charles", loaded.minute)).original).toContain("offered");
  expect(greeting(tomi, "reggie", remembered(history, "reggie", loaded.minute)).original).toContain("Reggie");
  expect(remembered(history, "reggie", loaded.minute).map(({ topic }) => topic)).toEqual(["directions"]);
  const later = loaded.minute + dayMinutes * 5;
  expect(remembered(history, "charles", later)).toHaveLength(1);
  expect(remembered(history, "reggie", later)).toHaveLength(0);
  let repeated = loaded;
  for (let index = 0; index < 60; index++) {
    repeated = recall(repeated, tomi.id, "charles", "help", later + index);
  }
  expect(repeated.people[tomi.id]?.memories).toHaveLength(1);
  expect(() => readSociety({ version: 4, minute: morning, people: {} })).toThrow("unsupported");
});

it("uses opposing road lanes and yields ahead of an occupied marked crossing", () => {
  const avenue = marketQuarter.roads[0]!;
  const eastbound = makeLane(avenue, "forward", crossings);
  const westbound = makeLane(avenue, "reverse", crossings);
  const crosswalk = eastbound.crossings[0]!;
  expect(lanePosition(eastbound, crosswalk.along)).toEqual([5.25, 2.1]);
  expect(lanePosition(westbound, westbound.crossings[0]!.along)).toEqual([5.25, -2.1]);
  const start = { distance: crosswalk.along - 5, yielding: false };
  const length = 4.30;
  const stopped = advanceLane(eastbound, start, 1, 5, [[5.25, 0]], length);
  expect(stopped.yielding).toBe(true);
  expect(stopped.distance).toBeCloseTo(crosswalk.along - length / 2 - 1.5);
  expect(advanceLane(eastbound, stopped, 1, 5, [[5.25, 0]], length)).toEqual(stopped);
  const cleared = advanceLane(eastbound, stopped, 1, 5, [[5.25, 5.55]], length);
  expect(cleared.yielding).toBe(false);
  expect(cleared.distance).toBeGreaterThan(crosswalk.along);
});
