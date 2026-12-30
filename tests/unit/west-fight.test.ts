import { expect, it } from "vitest";
import { Vector3 } from "three";
import {
  population,
  resident,
} from "../../src/gameplay/kalos/explore/publicLife";
import {
  Combination,
  connects,
  Fight,
} from "../../src/gameplay/kalos/explore/combat";
it("buffers a cross and heavy finisher during the recovery window", () => {
  const a = new Combination(),
    keys = new Set<string>(),
    moves = [];
  for (let i = 0; i < 85; i++) {
    keys.clear();
    if (i === 0 || i === 13) keys.add("KeyJ");
    if (i >= 34 && i < 46) keys.add("KeyK");
    if (a.tick(1 / 60, keys, 0)) moves.push(a.move);
  }
  expect(moves).toEqual(["Jab", "Cross", "Heavy"]);
  expect(a.strength).toBeGreaterThan(3.7);
});
it("requires fresh presses and cannot manufacture a counter by dodging empty space", () => {
  const a = new Combination(),
    keys = new Set(["KeyJ"]);
  expect(a.tick(0.01, keys, 0)).toBe(true);
  for (let i = 0; i < 45; i++) expect(a.tick(0.02, keys, 0)).toBe(false);
  keys.clear();
  keys.add("KeyQ");
  a.tick(0.016, keys, 0);
  keys.clear();
  a.tick(0.33, keys, 0);
  keys.add("KeyJ");
  a.tick(0.016, keys, 0);
  expect(a.move).not.toBe("Counter");
});
it("sweeps a fast hand and rejects vertical and sideways misses", () => {
  const v = new Vector3(-1, 1.2, 0),
    u = new Vector3(1, 1.2, 0);
  expect(connects(v, u, new Vector3())).toBe(true);
  expect(connects(v, u, new Vector3(0, 1.7, 0))).toBe(false);
  expect(connects(v, u, new Vector3(0, 0, 0.6))).toBe(false);
});
it("handles a stationary fist without a zero-length division", () => {
  const a = new Vector3(0, 1.25, -0.31);
  expect(connects(a, a, new Vector3())).toBe(true);
});

function encounter() {
  const at = { x: 936, z: 4114 };
  const group = population().filter(
    (a) => a.role === "chat" && Math.hypot(a.x - at.x, a.z - at.z) < 2,
  );
  expect(group).toHaveLength(3);
  const people = group.map((a, i) =>
    Object.assign(a, { x: [0, 1.1, -1.1][i]!, z: i === 0 ? -1 : -0.15 }),
  );
  const civilian = resident(3001, "wait", { x: 0, z: 1 }, at);
  const hits: number[] = [],
    received: number[] = [];
  let clear = true;
  const life = {
    people: [...people, civilian],
    crowd: {
      states: new Map(),
      held: new Set<number>(),
      adjust() {},
      strike(id: number) {
        hits.push(id);
      },
    },
  } as unknown as ConstructorParameters<typeof Fight>[0];
  const fight = new Fight(
    life,
    (h) => received.push(h.strength),
    () => clear,
    () => {},
  );
  const tick = (keys: string[] = [], x = 0, z = 0) =>
    fight.tick(1 / 60, new Set(keys), new Vector3(), 0, 0, { x, z });
  tick(["KeyJ"]);
  for (let n = 0; n < 27; n++) tick();
  return {
    fight,
    people,
    civilian,
    hits,
    received,
    tick,
    obscure() {
      clear = false;
    },
  };
}
it("keeps the friends at Grand Court separate from bystanders and redirects by intent", () => {
  const { fight, people, civilian, hits, tick } = encounter();
  expect(hits).toEqual([people[0]!.id]);
  expect(fight.rivals.size).toBe(3);
  expect(fight.rivals.has(civilian.id)).toBe(false);
  tick(["KeyJ"], -1);
  expect(fight.opponent).toBe(people[2]);
  for (let n = 0; n < 30; n++) tick();
  expect(hits.at(-1)).toBe(people[2]!.id);
  tick(["ShiftLeft"], 0, -1);
  expect(fight.engaged).toBe(false);
  expect(fight.opponent).toBeUndefined();
  expect(fight.guard).toBeGreaterThan(0);
  for (let n = 0; n < 24; n++) tick(["ShiftLeft"], 0, -1);
  expect(fight.guard).toBeLessThan(0.003);
});
it("counters the threatening opponent and releases attention after sustained occlusion", () => {
  const { fight, people, tick, obscure } = encounter();
  const incoming = fight.rivals.get(people[1]!.id)!;
  incoming.beat = 0.3;
  incoming.facing = Math.atan2(incoming.actor.x, incoming.actor.z);
  tick(["KeyL"]);
  expect(fight.combo.move).toBe("Counter");
  expect(fight.opponent).toBe(people[1]);
  expect(incoming.beat).toBe(-1);
  obscure();
  for (let n = 0; n < 22; n++) tick();
  expect(fight.engaged).toBe(true);
  for (let n = 0; n < 40; n++) tick();
  expect(fight.engaged).toBe(false);
});
it.each(["guard", "late", "heavy"])(
  "distinguishes %s defense from a timed counter",
  (defense) => {
    const { fight, people, tick, received } = encounter();
    const incoming = fight.rivals.get(people[0]!.id)!;
    incoming.beat = 0.485;
    incoming.facing = Math.PI;
    incoming.heavy = defense === "heavy";
    fight.combo.last.add("KeyL");
    tick(defense === "late" ? [] : ["KeyL"]);
    expect(fight.combo.move).not.toBe("Counter");
    expect(received.length).toBe(defense === "guard" ? 0 : 1);
    expect(fight.hitstop).toBe(defense === "guard" ? .017 : defense === "heavy" ? .058 : .043);
  },
);
