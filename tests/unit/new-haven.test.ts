import { expect, it, beforeAll, vi } from "vitest";
import * as T from "three";
import { initializePhysics, PhysicsWorld } from "../../src/engine/physics/physics-world";
import { local, placed, plots, sites, distance, elevation } from "../../src/world/kalagun";
import plans from "../../src/world/haven.json";
import { newDay } from "../../src/simulation/day";
import { buildingOrigin, quarter, mindful } from "../../src/gameplay/kalagun/quarter";
import { passage } from "../../src/gameplay/kalagun/passage";
import { defect, pavedRoad, roadWear } from "../../src/gameplay/vehicles/roads";
import { workRoute } from "../../src/gameplay/kalagun/journey";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
beforeAll(initializePhysics);
it("keeps all templates, non-overlapping parcels, and the longer workshop run", () => {
  expect(plans).toHaveLength(20);
  expect(new Set(plots.filter((b) => !b.retro).map((b) => b.template)).size).toEqual(20);
  for (const [i, b] of plots.entries())
    for (const t of plots.slice(i + 1)) {
      expect(Math.abs(b.x - t.x) >= (b.w + t.w) / 2 || Math.abs(b.z - t.z) >= (b.d + t.d) / 2).toBeTruthy();
    }
  const line = [sites.gate, ...workRoute, sites.repair];
  const len = line.slice(1).reduce((n, p, i) => n + distance(p, line[i]!), 0);
  expect(len).toBeGreaterThan(4 * distance(sites.gate, sites.store));
});
it("samples wheel grip on terrain relief without adding the height twice", () => {
  for (const p of roadWear) {
    expect(defect(p.x, p.z)?.surface).toBe(p.kind);
    expect(pavedRoad(p.x, p.z).lift).toBeUndefined();
  }
  expect(elevation(160, 274) - elevation(244, 390)).toBeGreaterThan(3);
});
it("swings in either direction, moves the collider with the leaf, and waits for both players", () => {
  const physics = new PhysicsWorld({ x: 1, y: 0.86, z: 1 }),
    scene = new T.Scene(),
    day = newDay();
  const door = passage(scene, physics, day, { x: 0, z: 0, yaw: 0 }, 0, 1.5, 2.15, 0x111111);
  const sounds: boolean[] = [];
  door.listen((_, open) => sounds.push(open));
  for (const s of [-1, 1]) {
    Object.assign(day.people.reggie, { x: 0, z: s });
    door.update(0.4);
    expect(door.open).toBe(1);
    expect(door.body.translation().z).toBeCloseTo(-0.75 * s);
    Object.assign(day.people.charles, { x: 0, z: s * 0.14 });
    day.people.reggie.z = 6;
    door.update(1);
    expect(door.open).toBe(1);
    day.people.charles.z = 6;
    door.update(1.3);
    expect(door.open).toBe(0);
    expect(door.body.translation().z).toBeCloseTo(0);
  }
  expect(sounds).toEqual([true, false, true, false]);
  physics.dispose();
  disposeMeshScene(scene);
});
it("walks from the street into every converted lot, crosses each suite door and climbs every stair flight", () => {
  // Sign painting does not need WebGL. Bodies, door updates and movement use the runtime implementation.
  const noop = () => {};
  vi.stubGlobal("document", {
    createElement: () => ({ getContext: () => ({ scale: noop, fillRect: noop, strokeRect: noop, fillText: noop }) }),
  });
  const failures: string[] = [];
  for (let j = 0; j < plots.length; j += 4) {
    const physics = new PhysicsWorld({ x: 0, y: 0.86, z: 0 }),
      scene = new T.Scene(),
      day = newDay(),
      p = day.people.charles;
    const town = quarter(scene, physics, day, plots.slice(j, j + 4));
    physics.primary.useStairRamps();
    day.people.reggie.x = -20;
    for (const h of town.houses) {
      town.display(h.b,1/60,35);
      if(h.p.role){
        expect(h.staff?.root.userData.rig).toBe("KoK-22");
        expect((h.staff?.root.children[0] as T.SkinnedMesh).skeleton.bones).toHaveLength(22);
      }
      const { b, y } = h,
        o = buildingOrigin(b),
        { w, d, n } = b;
      const start = placed(o, w / 2, d + 2.1);
      physics.addBox({ ...start, y: y - 0.08 }, { x: 3, y: 0.16, z: 4 }, new T.Quaternion());
      physics.moveProbe({ ...start, y: y + 0.86 });
      Object.assign(p, { ...start, y: y + 0.86 });
      let ok = true;
      const go = (x: number, z: number, l: number) => {
        if (!ok) return;
        const target = placed(o, x, z);
        const limit = Math.round(distance(p, target) * 85 + 105);
        for (let k = 0; k < limit; k++) {
          for (const door of h.doors) door.update(1 / 60);
          const f = Math.min(10, 1.7 / Math.max(0.01, distance(p, target)));
          const motion = { x: (target.x - p.x) * f, z: (target.z - p.z) * f, jump: false };
          mindful(p, physics, motion);
          physics.step(1 / 60, motion);
          const a = physics.probe.translation();
          p.x = a.x;
          p.y = a.y;
          p.z = a.z;
          if (distance(p, target) < 0.052 && Math.abs(p.y - y - 0.86 - l * 3.15) < 0.14) return;
        }
        const u = local(o, p);
        failures.push(
          b.id +
            " " +
            b.name +
            " F" +
            l +
            " toward " +
            x +
            "," +
            z +
            " stopped " +
            [u.x, u.z, p.y - y].map((v) => v.toFixed(2)).join(","),
        );
        ok = false;
      };
      go(w / 2, d * 0.72, 0);
      for (let l = 0; l < n; l++) {
        go(w * 0.81, d * 0.72, l);
        go(w * 0.5, d * 0.72, l);
        if (l === n - 1) break;
        const bottom = (d - 4.8) / 2;
        go(2.88, d * 0.72, l);
        go(2.88, bottom - 1, l);
        go(1.55, bottom - 1, l);
        go(1.55, d - bottom + 0.89, l + 1);
        go(w * 0.5, d - bottom + 0.89, l + 1);
        go(w * 0.5, d * 0.72, l + 1);
      }
    }
    physics.dispose();
    town.dispose();
    disposeMeshScene(scene);
  }
  vi.unstubAllGlobals();
  expect(failures).toEqual([]);
}, 120000);
