import { test, expect } from "vitest";
import {
  population,
  advancePeople,
} from "../../src/gameplay/kalos/explore/publicLife";
import { traffic } from "../../src/gameplay/kalos/explore/flow";
test("Grand Court movement cost", () => {
  const focus = { x: 922, z: 4130 },
    people = population(),
    line = traffic();
  const t = performance.now();
  for (let i = 0; i < 600; i++) {
    advancePeople(people, 1 / 30, focus, focus, [], line.walking, "normal", !i);
    line.update(1 / 30, [], focus, "normal", false);
  }
  console.log("ms per movement tick", (performance.now() - t) / 600);
  expect(people.every((p) => Number.isFinite(p.x + p.z))).toBe(true);
});
