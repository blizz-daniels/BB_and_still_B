import { it, expect } from "vitest";
import {
  advance,
  view,
  relative,
  startPursuit,
  validChase,
  streetCars,
} from "../../src/gameplay/kalos/explore/pursuit";
import { routes } from "../../src/gameplay/kalos/explore/flow";

function sample(at: number) {
  const p = routes[0]!.pose(at);
  p.yaw += Math.PI;
  const q = startPursuit([p, relative(p, -15), relative(p, -29, -3)], 17, 0.34);
  return { q, p };
}

it("uses cover, checks sight and brings a flanking officer to a reachable arrest position", () => {
  const { q } = sample(100);
  const roles = new Set(),
    stages = new Set();
  for (let j = 0; j < 1150 && !q.ended; j++) {
    advance(q, 2, 0.04, { items: [], sweep: (id) => id !== "ambient-car-0" });
    const scene = view(q);
    for (const p of scene.people) roles.add(p.role);
    stages.add(scene.stage);
  }
  expect(q.shots).toBeGreaterThan(0);
  expect(roles.has("cover")).toBe(true);
  expect(roles.has("flank")).toBe(true);
  expect(stages.has("exchange")).toBe(true);
  expect(q.ended).toBe("detained");
  expect(validChase(q)).toBe(true);
}, 30000);

it("will not fire through scenery or turn an unarmed driver into a shooter", () => {
  for (const who of [0, 2]) {
    const { q } = sample(100);
    for (let j = 0; j < 470; j++)
      advance(q, who, 0.04, {
        items: [],
        sweep: (id) => id !== "ambient-car-0",
        clear: (a, b) => who === 0 || Math.hypot(a.x - b.x, a.z - b.z) < 1,
      });
    expect(q.shots).toBe(0);
    expect(q.people[0]!.exit).toBeGreaterThan(0);
  }
}, 30000);

it("can take the walkway when an otherwise identical open road is obstructed", () => {
  const { p, q } = sample(100),
    open = structuredClone(q);
  const items = [-6, -4, -2, 0, 2, 4].map((v) => ({
    ...relative(p, 18, v),
    id: "queue",
    radius: 1,
  }));
  let sidewalk = false;
  for (let j = 0; j < 225; j++) {
    advance(q, 2, 0.04, { items });
    advance(open, 2, 0.04, { items: [] });
    sidewalk ||= q.cars[0]!.sidewalk;
  }
  const a = q.cars[0]!,
    b = open.cars[0]!;
  expect(sidewalk).toBe(true);
  expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(15);
}, 30000);

it("can lose officers, with no compulsory shootout or arrest", () => {
  const { q, p } = sample(900);
  const items = [-6, -4, -2, 0, 2, 4].map((v) => ({
    ...relative(p, 18, v),
    id: "queue",
    radius: 1,
  }));
  for (let j = 0; j < 1000 && !q.ended; j++) advance(q, 2, 0.04, { items });
  expect(q.ended).toBe("escaped");
  expect(q.shots).toBe(0);
}, 30000);

it("remembers sightings independently, reacquires and can lose a nearby hidden driver", () => {
  const { q } = sample(900);
  const lead = q.cars[0]!,
    cop = q.cars[1]!;
  const start = lead.x;
  for (let j = 0; j < 22; j++)
    advance(q, 2, 0.04, {
      items: [],
      clear: (a, b) => a !== cop || b !== lead,
    });
  expect(q.intent!.reports[0]!.x).toBeCloseTo(start);
  expect(q.intent!.reports[1]!.missed).toBe(0);
  expect(cop.role).toBe("search");
  for (let j = 0; j < 8; j++)
    advance(q, 2, 0.04, { items: [], clear: () => true });
  expect(q.intent!.reports[0]!.missed).toBe(0);
  for (let j = 0; j < 180; j++)
    advance(q, 2, 0.04, { items: [], clear: (_a, b) => b !== lead });
  expect(q.ended).toBe("escaped");
});
it("diverts from a watched handoff and keeps that decision through a checkpoint", () => {
  const p = { x: 947, z: 4698, yaw: Math.PI };
  const q = startPursuit([p, { ...p, z: 4734 }, { ...p, z: 4676 }], 13, 0.6);
  const open = structuredClone(q);
  open.cars[1]!.z = 4681;
  advance(q, 2, 0.04);
  advance(open, 2, 0.04);
  expect(q.intent!.alternate).toBeGreaterThanOrEqual(0);
  expect(open.intent!.alternate).toBe(-1);
  expect(validChase(JSON.parse(JSON.stringify(q)))).toBe(true);
});
it("hands pursuit to another unit after disabling damage", () => {
  const { q } = sample(900);
  q.cars[1]!.damage.parts.engine = 0.99;
  advance(q, 1, 0.04);
  expect(q.intent!.point).toBe(2);
  expect(q.cars[2]!.role).toBe("pursue");
});

it("passes real closing speed to breakable lamps and receives damage only on failure", async () => {
  const { initializePhysics, PhysicsWorld } =
    await import("../../src/engine/physics/physics-world");
  const { physicalStreet } =
    await import("../../src/gameplay/kalos/explore/physicalStreet");
  const T = await import("three");
  await initializePhysics();
  const w = new PhysicsWorld(new T.Vector3(10, 1, 10)),
    scene = new T.Scene(),
    pole = new T.Group();
  pole.userData.fixture = { height: 6.55, side: 1 };
  scene.add(pole);
  const street = physicalStreet(scene, w),
    p = { x: -2.46, z: 0, yaw: -Math.PI / 2 },
    q = startPursuit([p, relative(p, -15), relative(p, -30)], 2, 0.4);
  const update = () => street.step(1 / 60, p, streetCars(q));
  update();
  expect(street.pieces[0]!.broken).toBe(false);
  expect(q.impacts).toBe(0);
  q.cars[0]!.x = -12;
  for (let j = 0; j < 30; j++) update();
  q.cars[0]!.x = -2.46;
  q.cars[0]!.speed = 17;
  update();
  expect(street.pieces[0]!.broken).toBe(true);
  expect(q.cars[0]!.damage.panels.front).toBeGreaterThan(0.5);
  expect(q.cars[0]!.speed).toBeLessThan(17);
  street.reset();
  w.world.free();
}, 30000);
