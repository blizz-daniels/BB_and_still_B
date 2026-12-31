import { it, expect } from "vitest";
import * as T from "three";
import {
  dispatch,
  sceneAt,
  validDispatch,
  type Encounter,
} from "../../src/gameplay/kalos/explore/bystander";
import { SeededRandom } from "../../src/engine/tyron/random";
import {
  createSkin,
  neighbourRecipe,
} from "../../src/gameplay/kalagun/cast/model";
import { look } from "../../src/gameplay/kalos/explore/identity";
import {
  sitAt,
  seats,
  type SeatKind,
} from "../../src/gameplay/kalos/explore/pose";
import { watchPlay } from "../../src/gameplay/kalos/explore/courtMotion";
import { onWest } from "../../src/gameplay/kalos/explore/parcelPlan";
const eye = { x: 928, z: 4144 };
const sample = (kind: number): Encounter => ({
  kind,
  who: 2,
  at: 100,
  elapsed: 0,
  speed: 10,
  drive: 8,
  pause: 0,
  seed: 0.25,
});
it("spaces calls, never shares a player pursuit and keeps most away from the observer", () => {
  const r = new SeededRandom(120);
  const sim = dispatch(() => r.next());
  let last = -1,
    near = 0;
  const kinds = new Set(),
    waits = new Set();
  for (let i = 0; i < 150; i++) {
    const wait = sim.state.wait;
    expect(wait).toBeGreaterThanOrEqual(240);
    waits.add(wait);
    sim.step(wait + 1, eye, true);
    expect(sim.state.active).toBeUndefined();
    sim.step(wait + 1, eye, false);
    for (let tries = 0; tries < 10 && !sim.state.active; tries++)
      sim.step(sim.state.wait + 1, eye, false);
    const e = sim.state.active!;
    expect(e).toBeDefined();
    expect(e.who).not.toBe(last);
    last = e.who;
    kinds.add(e.kind);
    expect(onWest(sceneAt(e).cars[0]!)).toBe(true);
    e.chase!.ended = "detained";
    const end = sceneAt(e).cars[0]!;
    if (Math.hypot(end.x - eye.x, end.z - eye.z) < 180) near++;
    sim.step(0.04, { x: 0, z: 0 }, false);
  }
  expect(waits.size).toBe(150);
  expect(kinds.size).toBe(4);
  expect(near).toBeLessThan(75);
  expect(sim.state.total).toBe(150);
});
it("preserves decisions, vehicle damage and independent steering on save", () => {
  const sim = dispatch();
  sim.restore({ wait: 0, total: 0, last: 2, active: sample(2) });
  for (let j = 0; j < 22; j++) sim.step(0.1, eye, false);
  const saved = sim.save(),
    q = saved.active!.chase!;
  expect(q.cars[1]!.role).not.toBe(q.cars[2]!.role);
  expect(validDispatch(saved)).toBe(true);
  const copy = dispatch();
  copy.restore(JSON.parse(JSON.stringify(saved)));
  for (let j = 0; j < 14; j++) {
    sim.step(0.1, eye, false);
    copy.step(0.1, eye, false);
  }
  expect(copy.save()).toEqual(sim.save());
  expect(q.age).toBeCloseTo(2.2);
  q.people[1]!.aim = 99;
  expect(validDispatch(saved)).toBe(false);
  expect(
    validDispatch({
      wait: 0,
      last: -1,
      total: 0,
      active: { ...sample(0), at: NaN },
    }),
  ).toBe(false);
});
it("takes damage at a blocked step and chooses a different response from a free run", () => {
  const sim = dispatch(),
    free = dispatch();
  const e = sample(2);
  e.speed = 17;
  const before = sceneAt(e).cars[0]!;
  const saved = { last: 2, total: 0, active: e, wait: 0 };
  sim.restore(saved);
  free.restore(saved);
  const stages = new Set(),
    roles = new Set();
  for (let j = 0; j < 420; j++) {
    sim.step(0.1, before, false, {
      items: [],
      sweep: (id) => id !== "ambient-car-0",
    });
    if (j < 85) free.step(0.1, before, false);
    const q = sceneAt(sim.state.active!);
    stages.add(q.stage);
    roles.add(q.people[0]!.role);
    expect(q.cars[0]!.x).toBeCloseTo(before.x);
    expect(q.cars[0]!.z).toBeCloseTo(before.z);
  }
  const q = sceneAt(sim.state.active!);
  expect(q.cars[0]!.damage.panels.front).toBeGreaterThan(0.3);
  expect(q.impacts).toBeGreaterThan(0);
  expect(stages.has("exit")).toBe(true);
  expect(roles.has("seek cover")).toBe(true);
  expect(stages.has("surrender")).toBe(true);
  expect(stages.has("detained")).toBe(true);
  const open = sceneAt(free.state.active!);
  expect(
    Math.hypot(open.cars[0]!.x - before.x, open.cars[0]!.z - before.z),
  ).toBeGreaterThan(50);
  expect(open.stage).toBe("pursuit");
});
it("places both knees beyond each cushion across body sizes and rotations", () => {
  for (let i = 0; i < 5; i++) {
    const g = createSkin(
      neighbourRecipe(look("WI-HOME-F" + i, "Student")),
      "fixture",
    ).root;
    const parent = new T.Group();
    parent.position.set(200, 3, 4);
    parent.rotation.y = 0.75;
    parent.add(g);
    const at = new T.Vector3(2, 0, -9);
    const local = (name: string) =>
      parent
        .worldToLocal(
          g.getObjectByName(name)!.getWorldPosition(new T.Vector3()),
        )
        .sub(at)
        .applyQuaternion(g.quaternion.clone().invert());
    for (const key of Object.keys(seats) as SeatKind[]) {
      const [h, front] = seats[key];
      g.rotation.y = i * 0.79;
      sitAt(g, key, at, 7);
      for (const side of ["L", "R"]) {
        expect(local("hip" + side).y, key).toBeGreaterThan(h + 0.095);
        expect(-local("knee" + side).z, key).toBeGreaterThan(front + 0.045);
        expect(-local("foot" + side).z, key).toBeGreaterThan(front + 0.045);
        expect(local("foot" + side).y, key).toBeGreaterThan(0.045);
      }
    }
  }
});
it("keeps the spectator hands lowered", () => {
  const g = createSkin(
    neighbourRecipe(look("WI-N323", "Student athlete")),
    "spectator",
  ).root;
  watchPlay(g, 3);
  for (const side of ["L", "R"])
    expect(
      g.getObjectByName("hand" + side)!.getWorldPosition(new T.Vector3()).y,
    ).toBeLessThan(1.2);
});
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
import { places, local } from "../../src/gameplay/kalos/explore/places";
import { occupants } from "../../src/gameplay/kalos/explore/venueLife";
it("maps each lunch visitor to an actual distinct chair and keeps the player table available", () => {
  const plan = neighbourhoodPlan(),
    v = places.find((v) => v.code === plan.sites.food)!;
  const diners = plan.residents.filter((p) => p.dining);
  expect(diners.length).toBe(4);
  const slots = occupants(v, 750).filter((s) => s.job === "Diner" && s.z <= 1);
  expect(slots.length).toBe(4);
  for (const s of slots)
    expect(
      diners.filter((p) => {
        const at = local(v, p.dining!);
        return Math.hypot(at.x - s.x, at.z - s.z) < 0.01;
      }),
    ).toHaveLength(1);
});
it("allows an older save with no local dispatch to start quietly", () => {
  const sim = dispatch();
  sim.restore();
  expect(sim.state.active).toBeUndefined();
  expect(sim.state.wait).toBeGreaterThanOrEqual(240);
});
