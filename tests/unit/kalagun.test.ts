import { beforeAll, describe, it, expect } from "vitest";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import {
  newDay,
  advance,
  powered,
  ready,
  transact,
  trading,
  prices,
  type Day,
  type Actor,
} from "../../src/simulation/day";
import { Checkpoints, listSlots, validDay } from "../../src/simulation/checkpoints";
import { supper } from "../../src/simulation/supper";
import { busStep, shuttle } from "../../src/gameplay/kalagun/transport";
import { terrainTile } from "../../src/gameplay/kalagun/street";
import { DayNight } from "../../src/engine/tyron/day-night";
import { TerrainStream } from "../../src/engine/tyron/terrain-stream";
import { ResidentMotion } from "../../src/engine/tyron/ResidentMotion";
import { FootfallClock } from "../../src/engine/tyron/FootfallClock";
import { PhysicsWorld, initializePhysics } from "../../src/engine/physics/physics-world";
import { workRoute } from "../../src/gameplay/kalagun/journey";
import { home, local, atHome, places, distance, elevation, sites } from "../../src/world/kalagun";
import { route } from "../../src/gameplay/kalagun/journey";

const job = (d: Day, who: Actor) => {
  d.active = who;
  transact(d, "decline");
  expect(d.delivery).toBe("available");
  transact(d, "offer");
  transact(d, "pickup");
  d.active = who === "reggie" ? "charles" : "reggie";
  transact(d, "offer");
  transact(d, "deliver");
  expect(d.entries.filter((e) => e.id === "payout")).toHaveLength(0);
  d.active = who;
  transact(d, "deliver");
  transact(d, "deliver");
  expect(d.entries.filter((e) => e.id === "payout")).toHaveLength(1);
};
describe("Chapter One", () => {
  for (const first of ["charles", "reggie"] as const)
    it("reconciles both wallets and supper with " + first + " first", () => {
      const d = newDay();
      const grocery = () => {
        d.active = "charles";
        transact(d, "rice");
        transact(d, "rice");
      };
      const gen = () => {
        d.active = "reggie";
        transact(d, first === "reggie" ? "credit" : "repairBill");
        transact(d, "collect");
        transact(d, "place");
      };
      if (first === "charles") {
        grocery();
        job(d, first);
        gen();
      } else {
        gen();
        job(d, first);
        grocery();
      }
      expect(ready(d)).toBe(true);
      expect(d.people.reggie.items).not.toContain(d.food);
      expect(d.people.charles.knows).not.toContain("install");
      expect(supper(d)).toContain(first === "reggie" ? "owed" : "paid");
      expect(supper(d)).toContain(first);
      expect(supper(d)).toContain("empty");
      transact(d, "finish");
      transact(d, "finish");
      expect(ready(d)).toBe(false);
      expect(d.people.charles.knows).toContain("install");
      expect(d.entries.filter((e) => e.id === "supper")).toHaveLength(1);
      for (const id of ["charles", "reggie"] as const)
        expect(d.people[id].cash).toBe(
          d.entries.filter((e) => e.actor === id).reduce((sum, e) => sum + e.amount, id === "charles" ? 80000 : 70000),
        );
      expect(validDay(d)).toBe(true);
    });
  it("can earn on foot after a failed purchase, and never debits the wrong buyer", () => {
    const d = newDay();
    d.people.charles.cash = 0;
    const before = structuredClone(d);
    expect(transact(d, "stew")).toMatch(/short/);
    expect(d).toEqual(before);
    job(d, "charles");
    transact(d, "stew");
    expect(d.people.charles.cash).toBe(prices.delivery - prices.stew);
    expect(d.people.reggie.cash).toBe(70000);
  });
  it("waits through closing and limits fuel to its connected circuit", () => {
    const d = newDay();
    d.active = "reggie";
    advance(d, 600);
    expect(trading(d.minute)).toBe(false);
    transact(d, "repairBill");
    expect(d.entries).toHaveLength(0);
    advance(d, 630);
    expect(trading(d.minute)).toBe(true);
    transact(d, "grid");
    expect(powered(d)).toBe(false);
    transact(d, "repairBill");
    transact(d, "collect");
    transact(d, "place");
    expect(transact(d, "start")).toMatch(/empty/);
    transact(d, "petrol");
    transact(d, "refuel");
    transact(d, "start");
    expect(powered(d)).toBe(true);
    expect(d.grid).toBe(false);
    expect(d.people.reggie.cash).toBe(0);
    expect(advance(d, 41)).toMatch(/quiet/);
    expect(d.running).toBe(false);
    expect(powered(d)).toBe(false);
  });
  it("charges once, yields to a walker, resumes at the same seat and returns", () => {
    const d = newDay();
    transact(d, "fare");
    transact(d, "fare");
    expect(d.people.charles.cash).toBe(70000);
    d.bus.wait = 0;
    busStep(d.bus, 1 / 60, [shuttle(2)]);
    expect(d.bus.distance).toBe(0);
    for (let i = 0; i < 120; i++) busStep(d.bus, 1 / 60, []);
    const save = structuredClone(d);
    expect(validDay(save)).toBe(true);
    expect(save.bus.distance).toBe(15);
    expect(save.bus.passenger).toBe("charles");
    for (let i = 0; i < 1100; i++) busStep(save.bus, 1 / 60, []);
    expect(distance(shuttle(save.bus.distance), sites.park)).toBeLessThan(4);
    save.bus.passenger = null;
    save.bus.requested = false;
    for (let i = 0; i < 1280; i++) busStep(save.bus, 1 / 60, []);
    expect(save.bus.distance).toBe(0);
  });
  it("retains previous good revisions and independent slots despite corrupt, interrupted and stale writes", async () => {
    let raw: unknown;
    let quota = false;
    const store = {
      read: async () => raw,
      update: async <T>(_: string, fn: (value: unknown) => T) => {
        const value = fn(raw);
        if (quota) throw Error("quota");
        raw = structuredClone(value);
        return value;
      },
    };
    const a = new Checkpoints("slot", 0, store),
      d = newDay();
    await a.save(d);
    transact(d, "offer");
    await a.save(d);
    transact(d, "pickup");
    quota = true;
    await expect(a.save(d)).rejects.toThrow("quota");
    quota = false;
    expect((await listSlots(store))[0]!.current.delivery).toBe("accepted");
    await expect(new Checkpoints("slot", 1, store).save(d)).rejects.toThrow(/tab/);
    await a.save(d);
    (raw as { slots: { current: Day }[] }).slots[0]!.current.people.charles.cash = NaN;
    expect((await listSlots(store))[0]).toMatchObject({ recovered: true, current: { delivery: "accepted" } });
    await new Checkpoints("second", 0, store).save(newDay());
    expect(await listSlots(store)).toHaveLength(2);
    expect(validDay({ ...d, version: 2 })).toBe(false);
    expect(validDay({ version: 1, wardrobe: {} })).toBe(false);
  });
});
describe("Tyron live services", () => {
  beforeAll(initializePhysics);
  it("resolves authored geometry, door normals and the gate before an errand", () => {
    expect(distance(places.home, places.works)).toBeGreaterThan(distance(places.home,places.shop)*3);
    expect(local(home, atHome(8, 4)).x).toBeCloseTo(8);
    expect(sites.door.x).toBeGreaterThan(places.home.x);
    const d = newDay();
    d.active = "reggie";
    expect(route(d).path).toEqual([sites.door, sites.gate, ...workRoute, sites.repair, sites.sodiq]);
  });
  it("keeps one owner for a sloped terrain seam, switches, and releases bodies", () => {
    const physics = new PhysicsWorld({ x: 264, y: 1.1, z: 394 });
    const stream = new TerrainStream(24, (x, z) => {
      const tile = terrainTile(x, z),
        body = physics.addTerrain(tile.vertices, tile.indices);
      return () => physics.world.removeRigidBody(body);
    });
    for (let i = 0; i < 10; i++) {
      stream.update([sites.door, sites.sodiq, sites.door]);
      const n = stream.keys.length;
      expect(physics.world.bodies.len()).toBe(n + 1);
      stream.update([sites.park]);
      expect(stream.keys).toHaveLength(9);
    }
    stream.update([{ x: 264, z: 394 }]);
    for (let i = 0; i < 80; i++) physics.step(1 / 60, { x: 0, z: 0, jump: false });
    expect(physics.probe.translation().y).toBeCloseTo(0.85 + elevation(264, 394), 2);
    for (let i = 0; i < 150; i++) physics.step(1 / 60, { x: 3, z: 0, jump: false });
    expect(physics.probe.translation().x).toBeGreaterThan(271);
    expect(physics.probe.translation().y).toBeGreaterThan(1.1);
    stream.dispose();
    expect(physics.world.bodies.len()).toBe(1);
    physics.dispose();
  });
  it("uses one clock for sky, lamps, midnight and restoration", () => {
    const scene = new T.Scene(),
      cycle = new DayNight(scene);
    cycle.setMinutes(720);
    expect(cycle.daylight).toBe(1);
    cycle.setMinutes(1080);
    expect(cycle.daylight).toBeGreaterThan(0);
    expect(cycle.daylight).toBeLessThan(1);
    cycle.setMinutes(1440);
    expect(cycle.daylight).toBe(0);
    const lamp = scene.children.find((c) => c instanceof T.PointLight) as T.PointLight;
    cycle.positionLights(new T.Vector3(), [new T.Vector3(2, 2, 2)]);
    expect(lamp.intensity).toBeGreaterThan(0);
    cycle.positionLights(new T.Vector3(), []);
    expect(lamp.intensity).toBe(0);
    cycle.setMinutes(2160);
    expect(cycle.minutes).toBe(720);
    cycle.dispose();
    expect(scene.children).toHaveLength(0);
  });
  it("sweeps a resident capsule, turns to talk and resumes without tunnelling", () => {
    const world = new PhysicsWorld({ x: 6, y: 1, z: 0 });
    world.addBox({ x: 2, y: 1, z: 0 }, { x: 0.2, y: 2, z: 3 }, new T.Quaternion());
    const root = new T.Group(),
      npc = new ResidentMotion({ root, animate() {}, dispose() {} }, 1.6, world.world, RAPIER, [[4, 0]]);
    const player = new T.Vector3(0, 1, -2);
    const tick = () => {
      npc.update(1 / 60, player);
      world.world.step();
    };
    for (let i = 0; i < 50; i++) tick();
    const x = root.position.x;
    expect(x).toBeGreaterThan(0.2);
    npc.talk(player);
    for (let i = 0; i < 90; i++) tick();
    expect(root.position.x).toBe(x);
    for (let i = 0; i < 220; i++) {
      tick();
      expect(root.position.x).toBeLessThan(1.72);
    }
    npc.dispose();
    world.dispose();
  });
  it("emits two footfalls per stride and no contact for a blocked foot", () => {
    const gait = new FootfallClock();
    let n = 0;
    for (let i = 0; i < 68; i++) if (gait.advance("jog", 0.01, 1)) n++;
    expect(n).toBe(2);
    expect(gait.advance("jog", 0.7, 0)).toBeUndefined();
  });
});
it("reserves groceries after the only payout and permits a shared purchase", () => {
  const d = newDay();
  d.people.charles.cash = 0;
  d.people.reggie.cash = 0;
  job(d, "reggie");
  transact(d, "repairBill");
  expect(transact(d, "petrol")).toMatch(/Keep/);
  expect(transact(d, "fare")).toMatch(/Keep/);
  for (let i = 0; i < 7; i++) transact(d, "lend");
  d.active = "charles";
  transact(d, "rice");
  expect(d.food).toBe("Rice & beans");
  expect(supper(d)).toContain("share");
  expect(validDay(d)).toBe(true);
});
it("rejects a lost package and corrupted intermediate ledger balances", () => {
  const d = newDay();
  transact(d, "offer");
  transact(d, "pickup");
  expect(validDay(d)).toBe(true);
  d.people.charles.items = [];
  expect(validDay(d)).toBe(false);
  d.people.charles.items = ["Sealed order"];
  d.entries[0]!.balance++;
  expect(validDay(d)).toBe(false);
});

it.each(["charles","reggie"] as const)("reloads the second parcel and pays only %s once", async courier => {
  const d = newDay();
  transact(d, "rice");
  job(d, "charles");
  d.active = "reggie";
  for (const a of ["repairBill", "collect", "place", "finish"] as const) transact(d, a);
  expect(d.finished).toBe(true);
  expect(validDay(JSON.parse(JSON.stringify(d)))).toBe(true);
  d.active = courier;
  transact(d, "offer");
  transact(d, "pickup");
  let raw: unknown;
  const store = {
    read: async () => structuredClone(raw),
    update: async <T>(_: string, fn: (v: unknown) => T) => {
      const next = fn(raw);
      raw = structuredClone(next);
      return next;
    },
  };
  await new Checkpoints("after", 0, store).save(d);
  const saved = (await listSlots(store))[0]!.current;
  expect(saved.extra?.delivery).toBe("carrying");
  const other = courier === "charles" ? "reggie" : "charles";
  saved.active = other;
  transact(saved, "deliver");
  expect(saved.people[other].cash).toBe(d.people[other].cash);
  saved.active = courier;
  transact(saved, "deliver");
  transact(saved, "deliver");
  expect(saved.people[courier].cash).toBe(d.people[courier].cash + prices.delivery);
  expect(saved.people[courier].items).not.toContain("Sealed order");
  expect(validDay(saved)).toBe(true);
  saved.extra!.courier = other;
  expect(validDay(saved)).toBe(false);
});
