import { it, expect, beforeAll } from "vitest";
import { catalogue, model } from "../../src/gameplay/kalos/explore/equipment";
import * as T from "three";
import { Arsenal } from "../../src/gameplay/kalos/explore/arsenal";
import { Fight } from "../../src/gameplay/kalos/explore/combat";
import {
  initializePhysics,
  PhysicsWorld,
} from "../../src/engine/physics/physics-world";
import { uniformed } from "../../src/gameplay/kalos/explore/custody";
import type { streets } from "../../src/gameplay/kalos/explore/streets";
beforeAll(initializePhysics);
it("provides ten unique devices with reachable sockets, positive speed and finite geometry", () => {
  expect(new Set(catalogue.map((d) => d.name)).size).toBe(10);
  for (const d of catalogue) {
    const b = new T.Box3().setFromObject(model(d).g);
    expect(b.isEmpty()).toBe(false);
    expect(b.min.z).toBeLessThanOrEqual(d.muzzle.z + 0.015);
    expect(d.support?.length() ?? 0).toBeLessThan(0.4);
    expect(d.speed).toBeGreaterThan(0.6);
    if (!d.melee) expect(d.energy).toBeGreaterThan(0);
  }
});
function setup() {
  const p = new PhysicsWorld({ x: 0, y: 0.9, z: 0 });
  const car = { frame: new T.Group() };
  car.frame.position.z = -4;
  const fight = new Fight(
    { people: [] } as unknown as ReturnType<typeof streets>,
    () => {},
    () => true,
    () => {},
  );
  const g = new Arsenal(
    new T.Scene(),
    p,
    fight,
    [car],
    () => {},
    () => {},
  );
  return { p, car, g };
}
it("interrupts a charge, stows for a climb and accepts a fresh press after release", () => {
  const { p, g } = setup();
  g.choose(8);
  const keys = new Set(["KeyJ"]);
  for (let i = 0; i < 28; i++) g.tick(1 / 60, keys, true);
  expect(g.charge).toBeGreaterThan(0);
  g.tick(0.1, keys, false);
  expect(g.shot).toBe(false);
  expect(g.charge).toBe(0);
  for (let i = 0; i < 40; i++) g.tick(1 / 60, keys, true);
  expect(g.energy).toBe(75);
  g.tick(0.1, new Set(["KeyN"]), true);
  g.tick(1, new Set(), true);
  expect(g.energy).toBe(100);
  g.dispose();
  p.dispose();
});
it("clips bolts at a wall, clears smoke and restores vehicle controls after EMP", () => {
  const { p, g, car } = setup();
  p.addBox({ x: 0, y: 1, z: -2 }, { x: 4, y: 2, z: 0.2 }, new T.Quaternion());
  p.world.step();
  const fire = (slot: number) => {
    g.bolts.push({
      d: catalogue[slot]!,
      pos: new T.Vector3(0, 1, 0),
      dir: new T.Vector3(0, 0, -1),
      left: 25,
    });
    g.update(0.12);
  };
  fire(7);
  expect(g.mist[0]?.p.z).toBeCloseTo(-1.9);
  fire(8);
  expect(g.emp.has(car)).toBe(true);
  g.tick(5, new Set(), true);
  g.update(5);
  expect(g.emp.size + g.mist.length + g.fx.length).toBe(0);
  g.dispose();
  p.dispose();
});
it.each([1, 3])(
  "keeps arm lengths stable across all ten grips on rig %i",
  (i) => {
    const { p, g } = setup(),
      a = uniformed(i);
    const cam = new T.PerspectiveCamera();
    cam.position.set(0.55, 1.56, 3);
    const bones = ["handL", "handR", "elbowL", "elbowR"].map(
      (n) => a.root.getObjectByName(n)!,
    );
    const original = bones.map((b) => b.position.clone());
    for (let slot = 0; slot < 10; slot++) {
      g.choose(slot);
      for (let j = 0; j < 8; j++) {
        g.layer.restore();
        g.tick(0.09, new Set(["KeyZ"]), true);
        g.draw(0.09, a.root, cam, true, 3);
        expect(
          bones.every(
            (b, k) =>
              b.position.equals(original[k]!) &&
              Number.isFinite(b.quaternion.w),
          ),
        ).toBe(true);
      }
    }
    g.dispose();
    a.anim.dispose();
    p.dispose();
  },
);

it("renders a queued shot twice without firing, then fires once on the simulation tick", () => {
  const { p, g } = setup();
  const { root } = uniformed(1);
  const camera = new T.PerspectiveCamera();
  camera.position.set(0, 1.6, 3);
  g.choose(3);
  for (let i = 0; i < 30; i++) g.tick(1 / 60, new Set(), true);
  g.tick(1 / 60, new Set(["KeyJ"]), true);
  expect(g.shot).toBe(true);
  const energy = g.energy;
  for (let i = 0; i < 2; i++) {
    g.layer.restore();
    g.draw(1 / 30, root, camera, true, 0);
  }
  expect(g.bolts).toHaveLength(0);
  for (let i = 0; i < 2; i++) g.fire(new T.Vector3(), 0, 0, 0);
  expect(g.bolts).toHaveLength(1);
  expect(g.energy).toBe(energy);
  expect(g.shot).toBe(false);
  g.dispose();
  p.dispose();
});
