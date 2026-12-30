import { test, expect } from "vitest";
import { mind, perceive, think } from "../../src/gameplay/kalos/explore/minds";
import {
  resident,
  advancePeople,
} from "../../src/gameplay/kalos/explore/publicLife";
const noise = { kind: "pulse", strength: 1.22, x: 0, z: 0, heard: false };
test("occlusion and hearing are distinct", () => {
  const b = mind(1, "ambient");
  perceive(b, noise, 17, 1, () => false);
  expect(b.remaining).toBe(0);
  perceive(b, noise, 3, -1, () => false);
  expect(b.memories[0]?.heard).toBe(true);
  think(b, 0.05);
  expect(b.action).toBe("routine");
  think(b, 1);
  expect(b.action).toBe("escape");
  think(b, 12);
  expect(b.memories).toHaveLength(0);
  expect(b.action).toBe("routine");
});
test("blocked and unobstructed drivers choose different responses", () => {
  const driver = mind(3, "citizen", true);
  driver.courage = 0.1;
  perceive(driver, noise, 2, 1, () => true);
  think(driver, 0.8);
  expect(driver.action).toBe("escape");
  think(driver, 0.1, true);
  expect(driver.action).toBe("evacuate");
});
test("escape interrupts a walk then resumes the same destination", () => {
  const p = resident(3, "walk", { x: 0, z: 0 }, { x: 10, z: 0 }, 0.4);
  p.back = true;
  perceive(p.brain, noise, 4, 1, () => true);
  const step = () =>
    advancePeople([p], 0.05, noise, undefined, [], false, "normal");
  for (let i = 0; i < 30; i++) step();
  expect(p.x).toBeGreaterThan(4);
  expect(p.back).toBe(true);
  for (let i = 0; i < 220; i++) step();
  expect(p.brain.action).toBe("routine");
  expect(p.x).toBeLessThan(10);
});

import { nextAisle } from "../../src/gameplay/kalos/explore/grandWalk";
test("a guest changes aisles when the direct route is closed", () => {
  const lobby = { x: 914, z: 4103.8 };
  expect(nextAisle(lobby, 1, [], [])).toEqual({ x: 914, z: 4130 });
  expect(nextAisle(lobby, 1, [{ x: 914, z: 4118, radius: 1 }], [])).toEqual({
    x: 918,
    z: 4103.8,
  });
  expect(
    nextAisle(lobby, 1, [{ x: 914, z: 4105, radius: 2 }], []),
  ).toBeUndefined();
});

import {
  traffic,
  pose,
  signals,
  delta,
} from "../../src/gameplay/kalos/explore/flow";
test("a blocked exit at Court Avenue changes the route without jumping", () => {
  const line = traffic("busy");
  const c = line.cars.find((c) => c.dir === 1 && c.model !== 8)!;
  for (const other of line.cars)
    if (other !== c) {
      other.claimed = true;
      other.enabled = false;
    }
  c.s = signals[1]! - 8;
  Object.assign(c, pose(c.s));
  const obstacle = { ...pose(signals[1]! + 17), radius: 1, halfLength: 2 };
  const focus = { x: c.x, z: c.z };
  for (let i = 0; i < 120; i++) {
    const { x, z } = c;
    line.update(1 / 30, [obstacle], focus, "busy", false);
    expect(Math.hypot(c.x - x, c.z - z)).toBeLessThan(0.5);
  }
  expect(Math.abs(delta(c.s - signals[0]!))).toBeLessThan(20);
});

import {
  rememberWitnesses,
  relationships,
  recall,
  routine,
} from "../../src/gameplay/kalos/explore/routines";
import { greet } from "../../src/gameplay/kalos/explore/publicLife";
test("staff remember witnessed theft across saves, legacy saves stay neutral", () => {
  const staff = resident(0, "door", noise, noise);
  const passer = resident(5, "walk", noise, noise);
  rememberWitnesses([staff, passer], [staff], "hijack");
  const saved = JSON.parse(JSON.stringify(relationships([staff, passer])));
  const restored = resident(0, "door", noise, noise);
  recall([restored], saved);
  expect(greet(restored)).toContain("give me space");
  expect(passer.wary).toBe(0);
  recall([restored], {});
  expect(restored.wary).toBe(0);
  expect(restored.visits).toBe(0);
});
test("lunch changes pace and dwell time", () => {
  const morning = routine(480, 2, "walk"),
    lunch = routine(780, 2, "walk");
  expect(morning.pace).toBeGreaterThan(lunch.pace);
  expect(morning.stay).toBeLessThan(lunch.stay);
});
test("a reserved aisle is bypassed", () => {
  expect(
    nextAisle({ x: 914, z: 4103.8 }, 1, [], [], [{ x: 914, z: 4130 }]),
  ).toBeUndefined();
});
