import { freshCondition } from "../../src/gameplay/vehicles/vehicle-condition";
import { it, expect } from "vitest";
import { week, validWeek } from "../../src/gameplay/kalos/explore/week";
import { buildWeek } from "../../src/gameplay/kalos/explore/weekPlan";
import { resident } from "../../src/gameplay/kalos/explore/publicLife";
import {
  relationships,
  recall,
  rememberWitnesses,
} from "../../src/gameplay/kalos/explore/routines";
import {
  readIsland,
  writeIsland,
  type IslandSave,
} from "../../src/gameplay/kalos/explore/checkpoint";
it("preserves two same-name staff and reads earlier name keys", () => {
  const a = resident(0, "door", { x: 1, z: 1 }, { x: 2, z: 2 }),
    b = { ...a, id: 901 };
  a.enabled = b.enabled = true;
  rememberWitnesses([a, b], [{ name: a.name, residentId: b.id }], "theft");
  expect([a.wary, b.wary]).toEqual([0, 1]);
  a.visits = 4;
  b.visits = 9;
  b.wary = 3;
  const save = relationships([a, b]);
  a.visits = b.visits = b.wary = 0;
  recall([a, b], save);
  expect([a.visits, b.visits, a.wary, b.wary]).toEqual([4, 9, 0, 3]);
  recall([a], { contacts: { [a.name]: 7 } });
  expect(a.visits).toBe(7);
});
it("runs seven days observed, reloaded in motion and off-screen", () => {
  const l = buildWeek(),
    live = week(l),
    distant = week(l);
  const phases = new Set<string>();
  for (let i = 0; i < 10080; i++) {
    live.advance(1);
    const v = live.view();
    phases.add(v.phase);
    if (v.driving && i < 1440) {
      const copy = week(l);
      copy.restore(JSON.parse(JSON.stringify(live.save())), 0);
      expect(copy.view()).toEqual(v);
      expect(v.bay).toBeNull();
      copy.advance(10080 - i - 1);
      expect(copy.view().returned).toBe(5);
    }
    if (i === 899) expect(v.bay).toBe(l.b.id);
    if (i === 1440 * 5 + 599) expect(v.phase).toBe("toCourt");
  }
  distant.advance(10080);
  expect(distant.view()).toEqual(live.view());
  expect(live.view()).toMatchObject({
    returned: 5,
    completed: 9,
    pending: 1,
    practices: 2,
    bay: l.a.id,
  });
  expect(phases.size).toBe(15);
  const start = performance.now();
  const soak = week(l);
  soak.advance(365 * 1440);
  console.log(
    "365 days, ms",
    performance.now() - start,
    "save bytes",
    JSON.stringify(soak.save()).length,
  );
  expect(soak.view().returned).toBe(261);
});
it("recovers previous generation and leaves old saves valid", () => {
  const sim = week(buildWeek(), 900);
  let raw: string | null = null;
  const store = {
    getItem: () => raw,
    setItem: (_: string, v: string) => {
      raw = v;
    },
  };
  const legacy: IslandSave = {
    version: 1,
    actor: "charles",
    x: 928,
    y: 1,
    z: 4120,
    yaw: 0,
    minute: 900,
    rain: true,
    seen: [],
    pin: "",
    wallet: { balance: 500, bond: 0, basket: [], visited: [] },
  };
  writeIsland(store, legacy);
  writeIsland(store, { ...legacy, pilotWeek: sim.save() });
  expect(readIsland(store).data.pilotWeek).toEqual(sim.save());
  expect(validWeek({ ...sim.save(), end: -1 })).toBe(false);
  raw = String(raw).replace('"phase":"finish"', '"phase":"invalid"');
  expect(readIsland(store)).toEqual({ data: legacy, recovered: true });
});
it("delays discovery until the driver reaches the empty bay and retains the stolen sedan", () => {
  const l = buildWeek(),
    sim = week(l, 900);
  const pose = { x: 941, y: 1, z: 4111, yaw: 2 };
  sim.observeCar(pose, true);
  expect(sim.view()).toMatchObject({
    phase: "finish",
    bay: null,
    car: pose,
    desk: l.office.unit,
  });
  expect(sim.view().discovered).toBeUndefined();
  sim.advance(185);
  expect(sim.view().mode).toBe("searching");
  const snapshot = JSON.parse(JSON.stringify(sim.save()));
  const reload = week(l);
  reload.restore(snapshot, 0);
  sim.advance(16);
  reload.advance(16);
  expect(reload.view()).toEqual(sim.view());
  expect(sim.view().mode).toBe("jogging");
  sim.advance(1440 + 500 - 1101);
  expect(sim.view()).toMatchObject({
    phase: "jogOut",
    returned: 1,
    car: pose,
    bay: null,
  });
  sim.advance(10080 - 1940);
  expect(sim.view()).toMatchObject({ returned: 5, practices: 2, car: pose });
  expect(
    validWeek({
      ...snapshot,
      displaced: { ...pose, x: Infinity, taken: true },
    }),
  ).toBe(false);
  expect(validWeek({ ...snapshot, displaced: undefined })).toBe(false);
});
it("ignores suspension drift but detects a displaced car without treating it as theft", () => {
  const l = buildWeek(),
    sim = week(l, 429);
  const pose = sim.view().car;
  sim.observeCar({ ...pose, x: pose.x + 0.08 }, false);
  expect(sim.save().displaced).toBeUndefined();
  sim.observeCar({ ...pose, x: pose.x + 6 }, false);
  expect(sim.view().bay).toBeNull();
  sim.advance(51);
  expect(sim.view()).toMatchObject({
    phase: "searchHome",
    displaced: { taken: false },
  });
});
it("round-trips displaced car damage and recovers from a corrupt pilot vehicle", () => {
  const pilot = week(buildWeek(), 900);
  const car = { x: 1100, y: 1, z: 4054, yaw: 2 };
  pilot.observeCar(car, true);
  const condition = freshCondition();
  condition.parts.doors = 0.5;
  let raw: string | null = null;
  const store = {
    getItem: () => raw,
    setItem: (_: string, v: string) => {
      raw = v;
    },
  };
  const record: IslandSave = {
    version: 1,
    actor: "charles",
    x: 928,
    y: 1,
    z: 4120,
    yaw: 0,
    minute: 900,
    rain: true,
    seen: [],
    pin: "",
    wallet: { balance: 500, bond: 0, basket: [], visited: [] },
    pilotWeek: pilot.save(),
    pilotVehicle: { condition, wrecked: false },
  };
  writeIsland(store, record);
  writeIsland(store, record);
  const saved = readIsland(store).data;
  expect(saved.pilotVehicle?.condition.parts.doors).toBe(0.5);
  expect(saved.pilotWeek?.discovered).toBeUndefined();
  const reloaded = week(buildWeek());
  reloaded.restore(saved.pilotWeek, 900);
  reloaded.advance(185);
  expect(reloaded.view()).toMatchObject({
    phase: "searchOffice",
    car,
    bay: null,
  });
  const invalid = JSON.parse(String(raw));
  invalid.current.pilotVehicle.condition.parts.doors = 8;
  raw = JSON.stringify(invalid);
  expect(readIsland(store)).toEqual({ data: record, recovered: true });
});
