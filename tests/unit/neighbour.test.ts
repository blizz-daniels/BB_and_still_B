import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
const plan = neighbourhoodPlan();
it("uses unique flats, stations and connected commutes", () => {
  const people = plan.residents;
  for (const key of ["home", "id", "resource"] as const)
    expect(new Set(people.map((p) => p[key])).size).toBe(23);
  for (const p of people) {
    expect(p.start - p.minutes).toBeGreaterThan(0);
    expect(p.end - p.start + 2 * p.minutes).toBeLessThan(1440);
  }
  if (process.env.CENSUS)
    writeFileSync(process.env.CENSUS, JSON.stringify(plan));
});
import {
  district,
  validDistrict,
  locate,
  requestMeal,
  schedule,
} from "../../src/gameplay/kalos/explore/neighbour";
it("compares seven days with observation, save recovery and long time skips", () => {
  const sim = district(plan),
    fast = district(plan);
  let frames = 0;
  for (let m = 0; m < 10080; m += 5) {
    sim.advance(5);
    const slots = new Set<string>();
    for (const p of plan.residents) {
      const a = locate(p, sim.state.time);
      frames++;
      if (!Number.isFinite(a.x + a.y + a.z) || a.progress < 0 || a.progress > 1)
        throw Error(p.id);
      if (a.state === "site") {
        if (slots.has(p.resource)) throw Error("Duplicate");
        slots.add(p.resource);
      }
    }
    if (m % 120 === 0) {
      const save = JSON.parse(JSON.stringify(sim.save()));
      expect(validDistrict(save)).toBe(true);
      sim.restore(save, 0);
    }
  }
  fast.advance(10080);
  expect(fast.save()).toEqual(sim.save());
  const s = sim.state;
  console.log(
    "week",
    frames,
    s.approved,
    s.served,
    s.games,
    s.stays,
    s.purchases,
    s.handoffs,
    s.nightChecks,
  );
  expect(s.panels).toBe(6);
  expect(s.inspected).toBe(true);
  expect(s.approved).toBeGreaterThan(8);
  expect(s.games).toBe(7);
  expect(s.served + s.portions + s.stock).toBe(s.deliveries * 4);
  expect(s.tickets).toHaveLength(0);
  expect(s.handoffs).toBe(7);
  expect(s.nightChecks).toBeGreaterThan(30);
  expect(s.stays).toBeGreaterThan(2);
  const t = performance.now();
  fast.advance(525600);
  console.log(
    "year ms",
    performance.now() - t,
    "bytes",
    JSON.stringify(fast.save()).length,
  );
  expect(validDistrict(fast.save())).toBe(true);
  expect(JSON.stringify(fast.save()).length).toBeLessThan(10000);
});
it("keeps overnight guards continuous and movements within walking speed", () => {
  const guard = plan.residents.find((p) => p.role === "Guard")!;
  expect(schedule(guard, 1439).state).toBe("site");
  expect(schedule(guard, 1441).state).toBe("site");
  for (const p of plan.residents) {
    let a = locate(p, 0);
    for (let t = 1; t < 2880; t++) {
      const b = locate(p, t);
      if (
        Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y) >
        (a.driving || b.driving ? 5.19 : 1.16)
      )
        throw Error(p.id + " jump " + t);
      a = b;
    }
  }
});
it("pauses and resumes work without losing stock or progress", () => {
  const sim = district(plan, 580);
  const before = sim.save();
  sim.advance(60, { rain: true, absent: "WI-N313" });
  expect(sim.state.labor).toBe(before.labor);
  expect(sim.state.tray).toEqual(before.tray);
  const saved = sim.save();
  sim.restore(saved, 0);
  sim.advance(140);
  expect(sim.state.panels).toBeGreaterThan(0);
  expect(sim.state.match).toBe("finished");
  const dry = district(plan, 715);
  dry.advance(25, { rain: true });
  expect(dry.state.match).toBe("rain");
  dry.advance(70);
  expect(dry.state.games).toBe(1);
  const closed = district(plan);
  closed.advance(870, { lateSupply: true, shopClosed: true });
  expect(closed.state.served).toBe(0);
  expect(closed.state.turned).toBeGreaterThan(0);
  expect(closed.state.purchases).toBe(0);
});
it("bounds queue, suppresses duplicate orders and rejects corrupted reservations", () => {
  const s = district(plan, 720).save();
  for (let i = 0; i < 20; i++) requestMeal(s, "diner-" + i, 720);
  expect(s.tickets).toHaveLength(3);
  expect(s.turned).toBe(17);
  expect(requestMeal(s, "diner-0", 720)).toBe("duplicate");
  expect(validDistrict(s)).toBe(true);
  s.tickets[1]!.id = s.tickets[0]!.id;
  expect(validDistrict(s)).toBe(false);
});
import {
  claimBay,
  vehiclesAt,
  type BayChoice,
} from "../../src/gameplay/kalos/explore/neighbour";
it("allocates the final bay once, respects a blockage and expires abandoned claims", () => {
  const claims: BayChoice[] = [];
  expect(claimBay(claims, "a", ["B1"], 10, [])).toBe("B1");
  expect(claimBay(claims, "b", ["B1"], 10, [])).toBeUndefined();
  expect(claimBay(claims, "b", ["B1", "B2"], 11, ["B1"])).toBe("B2");
  expect(claimBay(claims, "c", ["B2"], 20, [])).toBe("B2");
  expect(claims).toHaveLength(1);
});
it("keeps two vehicles with one driver or bay through seven days", () => {
  const drivers = new Set();
  for (let i = 0; i < 10080; i++) {
    const fleet = vehiclesAt(plan, i);
    if (
      fleet.length !== 2 ||
      fleet[0]!.id === fleet[1]!.id ||
      (fleet[0]!.bay && fleet[0]!.bay === fleet[1]!.bay)
    )
      throw Error("Double allocation");
    for (const car of fleet)
      if (car.mode === "drive") {
        if (!car.driver || car.bay) throw Error("No driver");
        drivers.add(car.driver);
      }
  }
  expect(drivers.size).toBe(3);
});
import {
  readIsland,
  writeIsland,
  type IslandSave,
} from "../../src/gameplay/kalos/explore/checkpoint";
import { week } from "../../src/gameplay/kalos/explore/week";
import { buildWeek } from "../../src/gameplay/kalos/explore/weekPlan";
it("saves one coherent time for the neighbourhood and rejects corrupt work records", () => {
  const clock = week(buildWeek(), 742),
    life = district(plan, 742);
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
    minute: 742,
    rain: false,
    seen: [],
    pin: "",
    wallet: { balance: 500, bond: 0, basket: [], visited: [] },
    pilotWeek: clock.save(),
    neighbourhood: life.save(),
  };
  writeIsland(store, record);
  writeIsland(store, record);
  const restored = district(plan);
  restored.restore(readIsland(store).data.neighbourhood, 0);
  restored.advance(8640);
  life.advance(8640);
  expect(restored.save()).toEqual(life.save());
  const bad = JSON.parse(String(raw));
  bad.current.neighbourhood.materials = 40;
  raw = JSON.stringify(bad);
  expect(readIsland(store).recovered).toBe(true);
  expect(() =>
    writeIsland(store, { ...record, neighbourhood: life.save() }),
  ).toThrow();
  expect(() =>
    writeIsland(
      {
        ...store,
        setItem() {
          throw Error("quota");
        },
      },
      record,
    ),
  ).toThrow("quota");
  expect(readIsland(store).data.wallet.balance).toBe(500);
});
it("retains an interrupted kitchen batch across a checkpoint", () => {
  const sim = district(plan, 490);
  expect(sim.state.prep).toBe(15);
  sim.advance(20, { absent: "WI-N301" });
  expect(sim.state.prep).toBe(15);
  const reloaded = district(plan);
  reloaded.restore(sim.save(), 0);
  reloaded.advance(15);
  expect(reloaded.state.portions).toBe(2);
  expect(reloaded.state.stock).toBe(2);
});
