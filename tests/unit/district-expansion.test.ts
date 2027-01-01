import { it, expect } from "vitest";
import * as T from "three";
import {
  quote,
  desk,
  purchase,
  newVitals,
  exert,
  nourish,
  paceLimit,
  wound,
  wallPlant,
} from "../../src/gameplay/kalos/explore/districtRules";
import { places } from "../../src/gameplay/kalos/explore/places";
import { roadSignals } from "../../src/gameplay/kalos/explore/roadSignals";
import { trading } from "../../src/gameplay/kalos/explore/economy";
import {
  readIsland,
  writeIsland,
  type IslandSave,
} from "../../src/gameplay/kalos/explore/checkpoint";
import {
  applyImpact,
  freshCondition,
} from "../../src/gameplay/vehicles/vehicle-condition";
import { rainBed } from "../../src/engine/tyron/sound";
import { batch } from "../../src/gameplay/kalos/street";
import { lots } from "../../src/gameplay/kalos/blocks";
import { capitalTypes } from "../../src/gameplay/kalos/capital-types";

it("connects a serious crash to desk treatment, mobile repair, rest and a checkpoint", () => {
  const wallet = trading(),
    v = newVitals(),
    car = {
      condition: applyImpact(freshCondition(), { zone: "front", speed: 13 }),
      wrecked: true,
    };
  wound(v, 10);
  exert(v, 12, 4);
  const snapshot: IslandSave = {
    version: 1,
    actor: "charles",
    x: 928,
    y: 1,
    z: 4120,
    yaw: 0,
    minute: 1000,
    rain: true,
    seen: [],
    pin: "",
    wallet: wallet.snapshot(),
    vitals: v,
    recovery: 3,
    personalWrecked: true,
  };
  let raw: string | null = null;
  const store = {
    getItem: () => raw,
    setItem: (_: string, value: string) => {
      raw = value;
    },
  };
  writeIsland(store, snapshot);
  expect(readIsland(store).data.vitals?.health).toBe(70);
  expect(() =>
    writeIsland(store, { ...snapshot, vitals: { ...v, health: 120 } }),
  ).toThrow();
  for (const service of [
    "Treatment",
    "Mobile repair",
    "Rest 6 hours",
  ] as const) {
    const p = places.find((p) => desk(p.kind, p.category) === service)!;
    expect(p).toBeDefined();
    const q = quote(desk(p.kind, p.category), v, car, "west")!;
    const result = purchase(q, v, car, wallet.charge);
    expect(result.minutes).toBe(service === "Rest 6 hours" ? 360 : 0);
  }
  expect(wallet.balance).toBe(550);
  expect(v).toEqual(newVitals());
  expect(car).toEqual({ condition: freshCondition(), wrecked: false });
  expect(wallet.basket).toHaveLength(0);
  expect(readIsland(store).data.vitals?.health).toBe(70);
});
it("rejects unaffordable services and never charges a healthy player", () => {
  const v = newVitals(),
    car = { condition: freshCondition(), wrecked: false },
    wallet = trading();
  expect(wallet.charge(-3)).toBe(false);
  purchase(quote("Treatment", v, car, "west")!, v, car, wallet.charge);
  expect(wallet.balance).toBe(1000);
  wallet.charge(980);
  wound(v, 15);
  purchase(quote("Treatment", v, car, "west")!, v, car, wallet.charge);
  expect(v.health).toBe(55);
  expect(wallet.balance).toBe(20);
  exert(v, 58, 4);
  expect(paceLimit(v)).toBeLessThan(3);
  nourish(v);
  expect(v.health).toBe(67);
  expect(paceLimit(v)).toBeGreaterThan(4);
});
it("keeps rain deterministic, bounded and free of loop clicks", () => {
  const a = rainBed();
  expect(Math.abs(a[0]!)).toBe(0);
  expect(Math.abs(a.at(-1)!)).toBe(0);
  expect(a[512]).toBe(rainBed()[512]);
  expect(a.some((x) => Math.abs(x) > 0.12)).toBe(true);
  expect(a.every((x) => Math.abs(x) < 1)).toBe(true);
});
it("bounds signal and smoke draw calls, clearing both on the next frame", () => {
  const scene = new T.Scene(),
    pool = roadSignals(scene),
    root = new T.Group();
  pool.begin(0);
  for (let i = 0; i < 160; i++)
    pool.car(root, 2, 1.5, 4, 1, 0.3, true, 0.85, false);
  pool.end();
  expect(scene.children.map((o) => (o as T.InstancedMesh).count)).toEqual([
    192, 48,
  ]);
  pool.begin(1);
  pool.end();
  expect(scene.children.every((o) => !o.visible)).toBe(true);
  pool.dispose();
  expect(scene.children.length).toBe(0);
});
it("uses shared service equipment on West and Old Town lots without street obstructions", () => {
  for (const district of ["west", "old"] as const) {
    const group = new T.Group(),
      b = batch(group);
    for (const l of lots.filter((l) =>
      district === "west" ? l.x < 1710 : l.x > 2100 && l.z > 2950,
    )) {
      b.set(l.x, l.z, l.r);
      wallPlant(
        b,
        district,
        Math.round(l.x * 27 + l.z * 43),
        l.w / 2,
        l.l / 2,
        capitalTypes[l.id]!.family,
      );
    }
    b.finish();
    expect(group.children.length).toBeGreaterThan(0);
  }
});

import { deliveryDesk } from "../../src/gameplay/kalos/explore/errands";
import { streetIndex } from "../../src/gameplay/kalos/explore/streetIndex";
import { networks } from "../../src/gameplay/kalos/roads";
import {
  localLanes,
  localLinks,
} from "../../src/gameplay/kalos/explore/parcelPlan";
import { mind, perceive, think } from "../../src/gameplay/kalos/explore/minds";
import {
  advancePeople,
  resident,
} from "../../src/gameplay/kalos/explore/publicLife";

it("resumes a courier job and pays the right character exactly once", () => {
  const wallet = trading(),
    desks = deliveryDesk(places, wallet);
  const hub = places.find((p) => desks.offer(p))!;
  expect(desks.use(hub)).toMatch(/full/);
  wallet.charge(350);
  let pin = "";
  desks.use(hub, (p) => (pin = p.code));
  expect(pin).toBeTruthy();
  const store = new Map<string, string>();
  const port = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  writeIsland(port, {
    version: 1,
    actor: "reggie",
    x: 928,
    y: 1,
    z: 4120,
    yaw: 0,
    minute: 900,
    rain: true,
    seen: [],
    pin,
    wallet: wallet.snapshot(),
    delivery: desks.save(),
  });
  expect(() => readIsland(port, "charles")).toThrow();
  const save = readIsland(port, "reggie").data;
  const resumed = deliveryDesk(places, wallet);
  expect(resumed.accepts(save.delivery)).toBe(true);
  resumed.restore(save.delivery);
  const destination = places.find((p) => p.code === pin)!;
  expect(resumed.use(destination)).toContain("delivered");
  expect(resumed.use(destination)).toBeUndefined();
  expect(wallet.balance).toBe(810);
});
it("matches the original nearest-street lookup in two districts and at grid seams", () => {
  for (const district of ["west", "old"]) {
    const roads = networks.filter((r) => r.district === district);
    const lanes = district === "west" ? [...localLanes, ...localLinks] : [];
    const nearest = streetIndex(district, networks, lanes);
    const points = [
      ...roads.flatMap((r) => r.v.map(([x, z]) => ({ x, z, name: r.name }))),
      ...lanes.flatMap((l) => l.points.map((p) => ({ ...p, name: l.name }))),
    ];
    expect(points.length).toBeGreaterThan(50);
    for (let i = 0; i < 60; i++) {
      const probe = points[(i * 239) % points.length]!,
        x = Math.round(probe.x / 50) * 50,
        z = probe.z;
      let best = 2500,
        label;
      for (const p of points) {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < best) {
          best = d;
          label = p.name;
        }
      }
      expect(nearest(x, z)).toBe(label);
    }
  }
});
it("slows a driver who hears a crash and resumes the route when clear", () => {
  const driver = mind(22, "citizen", true);
  perceive(
    driver,
    { x: 0, z: 0, strength: 1, heard: true, kind: "collision" },
    3,
    1,
    () => true,
  );
  think(driver, 0.8);
  expect(driver.action).toBe("yield");
  think(driver, 30);
  expect(driver.action).toBe("routine");
});
it("serves a shopper once and waits through the conversation", () => {
  const seller = resident(0, "sell", { x: 0, z: 0 }, { x: 0, z: 0 });
  const customer = resident(1, "shop", { x: 5, z: 0 }, { x: 1, z: 0 }, 1);
  seller.market = customer.market = 0;
  for (let i = 0; i < 30; i++)
    advancePeople(
      [seller, customer],
      1 / 60,
      seller,
      undefined,
      [],
      true,
      "busy",
    );
  expect(customer.shopping).toBe(true);
  expect(customer.back).toBe(true);
  expect(customer.talk).toBeGreaterThan(0);
  expect(customer.pace).toBe(0);
});
import { afterDrive } from "../../src/gameplay/kalos/explore/districtRules";
it("uses fuel only in motion, accounts for tank damage and charges for a refill", () => {
  const v = newVitals(),
    wallet = trading();
  const car = {
    condition: freshCondition(),
    wrecked: false,
    fuel: afterDrive(1, 14, 300, 0),
  };
  expect(car.fuel).toBeCloseTo(0.9);
  expect(afterDrive(1, 0, 360, 1)).toBe(1);
  expect(afterDrive(1, -14, 300, 0.5)).toBeCloseTo(0.8);
  expect(afterDrive(0.1, 14, 1000, 1)).toBe(0);
  const q = quote("Mobile repair", v, car, "west")!;
  expect(q.label).toMatch(/Refuel/);
  purchase(q, v, car, wallet.charge);
  expect(car.fuel).toBe(1);
  expect(wallet.balance).toBe(990);
  expect(quote("Mobile repair", v, car, "west")!.price).toBe(0);
});
