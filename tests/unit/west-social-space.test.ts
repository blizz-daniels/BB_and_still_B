import { it, expect, beforeAll, afterEach } from "vitest";
import { Quaternion } from "three";
import {
  PhysicsWorld,
  initializePhysics,
} from "../../src/engine/physics/physics-world";
import { elevation } from "../../src/gameplay/kalos/roads";
import {
  streetSpace,
  canConverse,
} from "../../src/gameplay/kalos/explore/socialSpace";
import {
  advancePeople,
  resident,
  closest,
  type Resident,
} from "../../src/gameplay/kalos/explore/publicLife";
import {
  worldPoint,
  allParcels,
} from "../../src/gameplay/kalos/explore/parcelPlan";

beforeAll(initializePhysics);
let physics: PhysicsWorld;
afterEach(() => physics.dispose());
const parcel = allParcels.find((p) => p.key === "WI-975-4172")!;
const pos = (x: number, z = 0) =>
  worldPoint(parcel.building, x, parcel.front - 4 + z);
const floor = (p: { x: number; z: number }) => ({
  ...p,
  y: elevation(p.x, p.z),
});
function setup() {
  physics = new PhysicsWorld({ x: 0, y: 0, z: 0 });
  const space = streetSpace(physics);
  const tick = (ps: Resident[]) =>
    advancePeople(
      ps,
      1 / 60,
      pos(0),
      undefined,
      [],
      false,
      "busy",
      false,
      undefined,
      "day",
      undefined,
      780,
      space,
    );
  const block = (w: number, h: number, d: number, dynamic = false) => {
    const { x, y, z } = floor(pos(0));
    const body = physics.addBox(
      { x, y: y + h / 2, z },
      { x: w, y: h, z: d },
      new Quaternion().setFromAxisAngle(
        { x: 0, y: 1, z: 0 },
        parcel.building.r,
      ),
      dynamic,
    );
    physics.world.step();
    return body;
  };
  return { space, tick, block };
}
it("requires a clear approach for greetings and ends both sides on obstruction", () => {
  const { space, tick, block } = setup();
  const a = pos(-0.76),
    b = pos(0.76);
  const pair = () => [resident(0, "walk", a, b), resident(3, "walk", b, a)];
  const ps = pair();
  tick(ps);
  expect(ps.every((p) => p.hello > 0)).toBe(true);
  const wall = block(0.22, 1.66, 4);
  tick(ps);
  expect(ps.every((p) => !p.hello && !p.talk)).toBe(true);
  expect(closest([ps[1]!], a, space.sight)).toBeUndefined();
  const blocked = pair();
  tick(blocked);
  expect(blocked.every((p) => !p.hello)).toBe(true);
  physics.world.removeRigidBody(wall);
  physics.world.step();
  tick(blocked);
  expect(blocked.every((p) => p.hello > 0)).toBe(true);
});
it("allows eye contact above a counter but never through a parked vehicle or between floors", () => {
  const { block } = setup();
  const a = floor(pos(-1)),
    b = floor(pos(1));
  block(0.5, 1.1, 1);
  expect(canConverse(physics, a, b, true)).toBe(true);
  expect(canConverse(physics, a, b)).toBe(false);
  expect(canConverse(physics, a, { ...b, y: b.y + 3.3 }, true)).toBe(false);
  block(0.85, 1.9, 2, true);
  expect(canConverse(physics, a, b, true)).toBe(false);
});
it("takes turns with live partners, stops when split and keeps queue occupants out", () => {
  const { space, block } = setup();
  const a = pos(-0.8),
    b = pos(0.8);
  const ps = [
    resident(0, "chat", a, b),
    resident(1, "chat", b, a),
    resident(2, "wait", pos(0.65, 0.44), a),
  ];
  space.prepare(ps, 0.1);
  expect(ps.map((p) => p.speaking)).toEqual([true, false, false]);
  space.prepare(ps, 2.7);
  expect(ps.map((p) => p.speaking)).toEqual([false, true, false]);
  block(0.22, 1.8, 3);
  space.prepare(ps, 0.1);
  expect(ps.every((p) => !p.speaking && !p.socialTarget)).toBe(true);
});
it.each(["planter", "group", "parked car"])(
  "walks past a %s and rejoins the original destination",
  (kind) => {
    const { space, tick, block } = setup();
    const a = pos(-4.8),
      b = pos(4.8);
    const p = resident(27, "walk", a, b);
    const others =
      kind === "group"
        ? [
            resident(11, "chat", pos(-0.8), pos(0.8)),
            resident(14, "chat", pos(0.8), pos(-0.8)),
            resident(21, "chat", pos(0, -1.38), pos(0)),
          ]
        : [];
    if (kind === "planter") block(1.32, 1.14, 1.02);
    else if (kind === "parked car") block(4.1, 1.55, 1.82);
    let nearest = Infinity;
    for (let i = 0; i < 900 && Math.hypot(p.x - b.x, p.z - b.z) > 0.06; i++) {
      const last = { x: p.x, z: p.z };
      tick([...others, p]);
      expect(space.clear(last, p)).toBe(true);
      for (const q of others)
        nearest = Math.min(nearest, Math.hypot(q.x - p.x, q.z - p.z));
    }
    expect(nearest).toBeGreaterThan(0.75);
    expect(Math.hypot(p.x - b.x, p.z - b.z)).toBeLessThan(0.07);
  },
);
it("keeps a doorway free and restores a displaced passenger only to a free queue slot", () => {
  const { space, tick } = setup();
  const a = pos(0),
    b = pos(1.5);
  const p = resident(8, "wait", a, b);
  Object.assign(p, pos(-1));
  const occupied = resident(9, "wait", a, b);
  tick([p, occupied]);
  expect(p.regroup).toBeUndefined();
  expect(space.canStop(pos(0, 4))).toBe(false);
  for (let i = 0; i < 100; i++) tick([p]);
  expect(Math.hypot(p.x - a.x, p.z - a.z)).toBeLessThan(0.19);
});
it("turns a three-person group toward the current speaker without shifting the meeting", () => {
  const { space } = setup();
  const a = pos(-0.8),
    b = pos(0.8);
  const ps = [
    resident(11, "chat", a, b),
    resident(14, "chat", b, a),
    resident(21, "chat", pos(0, -1.38), pos(0)),
  ];
  for (const speaker of ps) {
    space.prepare(ps, 0.01);
    expect(ps.filter((p) => p.speaking).map((p) => p.id)).toEqual([speaker.id]);
    for (const p of ps)
      if (p !== speaker)
        expect(p.socialTarget).toEqual({ x: speaker.x, z: speaker.z });
    space.prepare(ps, 2.6);
  }
});
