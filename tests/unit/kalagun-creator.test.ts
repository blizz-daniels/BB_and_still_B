import { beforeAll, expect, it } from "vitest";
import { Scene, Vector3 } from "three";
import { initializePhysics, PhysicsWorld } from "../../src/engine/physics/physics-world";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
import { createProtagonistParty } from "../../src/gameplay/characters/protagonist-party";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { createLead, createSkin, neighbourRecipe, signature } from "../../src/gameplay/kalagun/cast/model";
import { hasPerformance, perform, type Reaction } from "../../src/gameplay/kalagun/cast/performance";
import { stride } from "../../src/gameplay/kalagun/cast/stride";
import { neighbours, routine } from "../../src/gameplay/kalagun/neighbours";
import { streetLife } from "../../src/gameplay/kalagun/crowd";
import { newDay } from "../../src/simulation/day";

beforeAll(initializePhysics);
const dt = 1 / 60,
  still = { x: 0, z: 0, jump: false };
it("keeps the navy and cream signature, original IDs and independent clocks after a wardrobe change", () => {
  expect(signature("charles", defaultWardrobe.charles)).toMatchObject({
    fabric: "#25262e",
    detail: "#d0a967",
    trouserDye: "#eae2d0",
    shoeStyle: 2,
    leftWrist: 1,
    rightWrist: 3,
    badge: 1,
    beltStyle: 1,
    hair: 25,
  });
  expect(signature("reggie", defaultWardrobe.reggie)).toMatchObject({ shirt: 8, audio: 1 });
  const m = createLead("charles", defaultWardrobe.charles);
  const before = m.body.geometry.getAttribute("position").count;
  m.dress({ outfit: "alternate", accessory: false });
  expect(m.body.geometry.getAttribute("position").count).toBeLessThan(before);
  m.dress(defaultWardrobe.charles);
  expect(m.body.geometry.getAttribute("position").count).toBe(before);
  expect(m.root.userData.assetId).toBe("CHR-CHARLES-001");
  disposeMeshScene(m.root);
});

it("builds and poses 50 deterministic single-draw skins with valid joint weights", () => {
  const recipes = neighbours.map(neighbourRecipe);
  expect(new Set(recipes.map((p) => JSON.stringify(p))).size).toBe(50);
  for (const [i, recipe] of recipes.entries()) {
    expect(recipe).toEqual(neighbourRecipe(neighbours[i]!));
    const { root, body } = createSkin(recipe, neighbours[i]!.name);
    expect(body.skeleton.bones).toHaveLength(22);
    expect(body.geometry.groups).toHaveLength(0);
    const weights = body.geometry.getAttribute("skinWeight"),
      idx = body.geometry.getAttribute("skinIndex");
    for (let j = 0; j < weights.count; j++) {
      if (idx.getX(j) > 21 || idx.getY(j) > 21 || !(Math.abs(weights.getX(j) + weights.getY(j) - 1) < 1e-5))
        throw Error(root.name);
    }
    const a = perform(root, i / 7);
    a.reset();
    a.update(0.24, 1, true, "Stroll");
    root.updateMatrixWorld(true);
    expect(body.skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite))).toBe(true);
    expect(Math.abs(body.skeleton.bones[7]!.quaternion.x)).toBeGreaterThan(0.001);
    a.update(0.3, 0, true, "Talk");
    expect(root.userData.motion).toBe("Talk");
    a.dispose();
    disposeMeshScene(root);
  }
}, 20000);

it("registers nearby collision capsules and frees them after leaving the market", () => {
  const day = newDay(),
    scene = new Scene(),
    here = routine(neighbours[0]!, day.minute);
  const physics = new PhysicsWorld(new Vector3(200, 0.85, 380));
  const cast = streetLife(scene, day, "Potato", physics);
  try {
    cast.update(dt, here);
    expect(physics.world.bodies.len()).toBeGreaterThan(1);
    expect(cast.greet()).toContain(neighbours[0]!.name);
    cast.update(dt, { x: 330, z: 345 });
    cast.dispose();
    expect(physics.world.bodies.len()).toBe(1);
  } finally {
    disposeMeshScene(scene);
    physics.dispose();
  }
});
it("limits acceleration, sheds speed against a wall and distinguishes braking from an impact", () => {
  const actions: Reaction[] = [];
  const s = stride((a) => actions.push(a)),
    run = { ...still, x: 5.3 };
  expect(s.advance(dt, run, true).x).toBeCloseTo(14 * dt);
  for (let t = 0; t < 30; t++) s.advance(dt, run, true);
  expect(s.advance(dt, still, true).x).toBeGreaterThan(4);
  expect(actions).toEqual(["Stop"]);
  s.reset();
  for (let t = 0; t < 30; t++) s.advance(dt, run, true);
  s.resolved(0, 0, true);
  expect(actions.at(-1)).toBe("Brace");
  expect(s.advance(dt, run, true).x).toBeLessThan(0.3);
  s.reset();
  s.strike(1, 0);
  expect(s.recoiling).toBe(false);
  s.strike(7, 0);
  expect(s.advance(dt, { ...run, jump: true }, true).jump).toBe(false);
  expect(actions.at(-1)).toBe("Down");
});

it("moves both friends through Rapier and recovers an inactive character without a teleport", () => {
  const pos = new Vector3(0, 0.85, 4),
    world = new PhysicsWorld(pos);
  world.addBox({ x: 0, y: -0.1, z: 0 }, { x: 24, y: 0.2, z: 40 }, { x: 0, y: 0, z: 0, w: 1 });
  const party = createProtagonistParty(world, pos, defaultWardrobe, {
    secondSpawn: new Vector3(2, 0.85, 4),
    heading: 0,
    momentum: true,
  });
  const seen = new Set<string>();
  try {
    for (let i = 0; i < 260; i++) {
      if (i === 10) party.strike("reggie", 8, 0);
      party.step(dt, { x: 0, z: i > 4 && i < 130 ? -5.3 : 0, jump: i === 48 });
      party.draw(1, dt, false);
      for (const root of party.roots) seen.add(root.userData.motion);
    }
    const { actors } = party.sample();
    expect(actors.reggie.x).toBeGreaterThan(2.5);
    expect(actors.reggie.y).toBeCloseTo(0.85, 1);
    expect(actors.charles.z).toBeLessThan(-4);
    expect(actors.reggie.gait).toBe("Idle");
    expect([...seen]).toEqual(expect.arrayContaining(["Run", "Jump", "Walk", "Idle"]));
    expect([...seen]).toEqual(expect.arrayContaining(["Land", "Stop", "Down", "Rise"]));
    if (hasPerformance) expect(seen.has("Breathe")).toBe(true);
    party.toggle();
    expect(party.sample().active).toBe("reggie");
    party.seatActive(true, new Vector3(3, 1, 2), 0);
    party.draw(1, 0.1, false, { reggie: { grip: "wheel" } });
    expect(party.activeRoot.userData.motion).toBe("Sit");
  } finally {
    party.dispose();
    party.roots.forEach(disposeMeshScene);
    world.dispose();
  }
});

it("walks, jogs and sprints by resolved speed in both directions", () => {
  const model = createLead("charles", defaultWardrobe.charles);
  const player = perform(model.root, 0.22);
  player.reset();
  try {
    const samples = [
      [0, "Idle"], [1.5, "Stroll"], [1.99, "Stroll"], [2, "Walk"],
      [2.65, "Walk"], [2.7, "Walk"], [3.89, "Walk"], [3.9, "Run"],
      [5.3, "Run"], [2.7, "Walk"], [1.72, "Stroll"], [0, "Idle"],
    ] as const;
    for (const [speed, clip] of samples) {
      player.update(dt, speed, true, undefined, 0.3);
      expect(model.root.userData.motion).toBe(clip);
    }
    player.update(dt, 1.5, false, undefined, 0.4);
    expect(model.root.userData.motion).toBe("Jump");
  } finally {
    player.dispose();
    disposeMeshScene(model.root);
  }
});
