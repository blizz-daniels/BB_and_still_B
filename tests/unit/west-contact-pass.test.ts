import { expect, it } from "vitest";
import { writeFileSync } from "node:fs";
import R from "@dimforge/rapier3d-compat";
import { initializePhysics } from "../../src/engine/physics/physics-world";
import { bodySpace } from "../../src/gameplay/kalos/explore/bodySpace";
import { week } from "../../src/gameplay/kalos/explore/week";
import { buildWeek, fixture } from "../../src/gameplay/kalos/explore/weekPlan";
import { neighbourhoodPlan } from "../../src/gameplay/kalos/explore/neighbourPlan";
import { look } from "../../src/gameplay/kalos/explore/identity";
import {
  census,
  itinerary,
  meet,
  emptyStreet,
} from "../../src/gameplay/kalos/explore/westCensus";
it("sweeps whole steps against fixed walls and pedestrians, ignoring self", async () => {
  await initializePhysics();
  const w = new R.World({ x: 0, y: 0, z: 0 }),
    b = bodySpace(w);
  const a = { id: "a", x: 0, y: 0, z: 0, yaw: 0 };
  w.createCollider(R.ColliderDesc.cuboid(2, 2, 0.1).setTranslation(0, 1, 5));
  b.update([a]);
  w.step();
  expect(b.sweep("a", a, { ...a, z: 3 }, false)).toBe(true);
  expect(b.sweep("a", a, { ...a, z: 9 }, false)).toBe(false);
  b.update([a, { ...a, id: "b", z: 3 }]);
  w.step();
  for (const car of [false, true])
    expect(b.sweep("a", a, { ...a, z: 4 }, car)).toBe(false);
  b.dispose();
  expect(b.count).toBe(0);
  w.free();
});
it("allocates unique residents, shared homes and stable appearances, with round trip visits", () => {
  const plan = neighbourhoodPlan(),
    d = census(plan);
  const all = [
    ...plan.residents,
    ...d.people,
    {
      id: fixture.id,
      name: "Emeka Okafor",
      home: fixture.home + "/F1/U1",
      role: "Bank employee",
    },
  ];
  const unique = new Set(
    all.map((p) => JSON.stringify(look(p.id, p.role).appearance)),
  );
  console.log(
    "Residents, excluded flats, visitors, unique appearances",
    d.local,
    d.excluded,
    d.visitors,
    unique.size,
  );
  expect(new Set(all.map((p) => p.id)).size).toBe(d.local + d.visitors);
  expect(new Set(all.map((p) => p.home)).size).toBe(d.homes.size + 1);
  expect(unique.size).toBeGreaterThan(all.length * 0.98);
  for (const p of d.people.filter((p) => p.visitor)) {
    expect(itinerary(p, p.start + p.minutes + 1).state).toBe("hotel");
    expect(itinerary(p, p.start + p.minutes * 1.5 + p.stay).state).toBe("back");
    expect(itinerary(p, p.start + p.minutes * 2 + p.stay + 1).state).toBe(
      "away",
    );
  }
  if (process.env.CENSUS_OUT)
    writeFileSync(
      process.env.CENSUS_OUT,
      JSON.stringify(
        all.map((p) => ({
          id: p.id,
          name: p.name,
          home: p.home,
          role: p.role,
          origin: "origin" in p ? p.origin : "West Island",
        })),
      ),
    );
});
it("reserves only a pair during a greeting", () => {
  const j = emptyStreet();
  expect(meet(j, "a", "b", 10)).toBe(true);
  expect(meet(j, "a", "c", 11)).toBe(false);
  expect(meet(j, "c", "d", 11)).toBe(true);
  expect(meet(j, "a", "c", 140)).toBe(true);
});
it("plays both entry and exit on both journeys", () => {
  const s = week(buildWeek(), 420),
    events: string[] = [];
  let last = "";
  for (let t = 420; t < 1400; t += 0.1) {
    s.advance(0.1);
    const q = s.view();
    if (q.transfer && q.phase !== last) {
      events.push(q.transfer.exit ? "out" : "in");
      last = q.phase;
    }
  }
  expect(events).toEqual(["in", "out", "in", "out"]);
});
import { localStep } from "../../src/gameplay/kalos/explore/westCensus";
import {
  district,
  validDistrict,
} from "../../src/gameplay/kalos/explore/neighbour";
it("rotates home activities with continuous travel and a real partner", () => {
  const d = census(neighbourhoodPlan());
  const p = d.people.find((x) => x.rooms?.partner)!;
  const mate = d.people.find((x) => x.id === p.rooms!.partner)!;
  const activities = new Set<string>();
  let a = itinerary(p, 0);
  for (let t = 1; t < 2880; t++) {
    const b = itinerary(p, t);
    activities.add(b.state);
    const step = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (step > 1.2)
      throw Error(
        "jump at " + t + " " + a.state + " to " + b.state + " " + step,
      );
    a = b;
  }
  for (const state of [
    "Preparing food",
    "Eating",
    "Resting by bed",
    "Watching a film",
    "Hall conversation",
    "out",
    "back",
  ])
    expect(activities.has(state), state).toBe(true);
  const left = itinerary(p, 1260),
    right = itinerary(mate, 1260);
  expect(left.state).toEqual("Hall conversation");
  expect(right.state).toEqual(left.state);
  expect(Math.hypot(left.x - right.x, left.z - right.z)).toBeCloseTo(1.74);
});
it("keeps a blocked resident in place and resumes on clearance", () => {
  const plan = neighbourhoodPlan(),
    p = census(plan).people[0]!,
    t = p.start + 1;
  const at = itinerary(p, t),
    j = emptyStreet();
  for (let i = 0; i < 10; i++)
    localStep([p], j, t + i * 0.1, 0.1, at, { items: [], sweep: () => false });
  expect(j.motions[p.id]?.lag).toBeCloseTo(1);
  const q = localStep([p], j, t + 1, 0.1, at, {
    items: [],
    sweep: () => true,
  })[0]!;
  expect(q.q.x).toBeCloseTo(at.x);
  expect(q.q.z).toBeCloseTo(at.z);
  expect(q.m.rate).toBeGreaterThan(0);
  const sim = district(plan, t + 1);
  sim.state.street = j;
  const snapshot = sim.save();
  expect(validDistrict(snapshot)).toBe(true);
  const copy = district(plan);
  copy.restore(snapshot, 0);
  expect(copy.state.street).toEqual(j);
});
it("takes a long social break before returning for practice", () => {
  const sim = district(neighbourhoodPlan(), 720);
  expect(sim.state.match).toBe("playing");
  for (const t of [760, 790, 830, 840]) {
    sim.advance(t - sim.state.time);
    expect(sim.state.match).toBe(t < 835 ? "finished" : "playing");
  }
});
