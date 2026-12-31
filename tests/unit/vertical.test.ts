import { beforeAll, expect, it, vi } from "vitest";
import { Scene, Vector3 } from "three";
import {
  initializePhysics,
  PhysicsWorld,
  characterFootOffset,
} from "../../src/engine/physics/physics-world";
import {
  grand,
  grandX,
  grandY,
  grandZ,
  passengerLift,
} from "../../src/gameplay/kalos/explore/grand";
import { plan, stops } from "../../src/gameplay/kalos/explore/storeys";
import { places } from "../../src/gameplay/kalos/explore/places";
beforeAll(initializePhysics);
it("assigns every West Island upper storey unique stable units", () => {
  const units = places.flatMap((p) => plan(p).flatMap((f) => f.units));
  expect(new Set(units.map((u) => u.id)).size).toBe(units.length);
  const floors = places.flatMap(plan);
  expect(floors.length).toBe(
    places.reduce((n, p) => n + Math.round(p.h / 3.3), 0),
  );
  console.log(
    "West inventory",
    places.length,
    floors.length,
    units.length,
    units.filter((u) => u.use === "Flat").length,
  );
});
it("climbs both flights and calls all Grand landings", () => {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  });
  const physics = new PhysicsWorld({
    x: grandX + 21.88,
    y: grandY + 1,
    z: grandZ,
  });
  try {
    const hotel = grand(new Scene(), physics),
      lift = passengerLift(hotel, physics);
    function step(n: number, x = 0, z = 0) {
      for (let i = 0; i < n; i++) {
        lift.update(1 / 60);
        physics.step(1 / 60, { x, z, jump: false });
      }
      return new Vector3()
        .copy(physics.probe.translation())
        .sub(hotel.root.position);
    }
    step(25);
    function walk(axis: "x" | "z", target: number) {
      let p = step(1);
      for (let i = 0; i < 270 && Math.abs(p[axis] - target) > 0.05; i++) {
        const v = 2 * Math.sign(target - p[axis]);
        p = step(1, axis === "x" ? v : 0, axis === "z" ? v : 0);
      }
      expect(p[axis], JSON.stringify(p)).toBeCloseTo(target, 0);
    }
    for (let i = 1; i <= 9; i++) {
      walk("z", 5.42);
      walk("x", 23.62);
      walk("z", 0);
      walk("x", 21.88);
      expect(step(8).y).toBeCloseTo(i * 3.15 + characterFootOffset, 1);
    }
    lift.reset(stops[9]!);
    physics.primary.setSeated(false, {
      x: grandX,
      y: grandY + stops[9]! + characterFootOffset + 0.02,
      z: grandZ - 4,
    });
    step(45);
    for (let i = 8; i >= 0; i--) {
      expect(lift.board(i)).toBe(true);
      expect(step(400).y).toBeCloseTo(
        stops[i]! + characterFootOffset + 0.02,
        1,
      );
    }
  } finally {
    physics.dispose();
    vi.unstubAllGlobals();
  }
}, 60000);
import { interiors } from "../../src/gameplay/kalos/explore/interiors";
import { address, local } from "../../src/gameplay/kalos/explore/places";
import { InstancedMesh } from "three";
it("streams rotated flats, rides a service lift, walks into a unit and steps onto the balcony", () => {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  });
  const p = places.find((v) => v.code === "WI-1142-3948")!;
  const f = p.l / 2;
  const physics = new PhysicsWorld({
    ...address(p, -3.3, -f - 1.75),
    y: p.floor + characterFootOffset + 0.02,
  });
  physics.primary.useStairRamps();
  try {
    const scene = new Scene(),
      rooms = interiors(scene, physics);
    function step(n: number, v = 0) {
      for (let i = 0; i < n; i++) {
        rooms.update(physics.probe.translation(), 1 / 60, 0);
        for (const s of rooms.services) s.lift.update(1 / 60);
        physics.step(1 / 60, {
          x: Math.sin(p.r) * v,
          z: Math.cos(p.r) * v,
          jump: false,
        });
      }
      return physics.probe.translation();
    }
    step(30);
    expect(
      scene
        .getObjectByName(p.code)
        ?.children.some((c) => c instanceof InstancedMesh && c.count > 100),
    ).toBe(true);
    const cab = [...rooms.services].find((s) => s.title === p.code)!;
    expect(cab.lift.board(1)).toBe(true);
    expect(step(400).y).toBeCloseTo(p.floor + 3.3 + characterFootOffset, 1);
    physics.moveProbe({
      ...address(p, p.w / 4, -f + 1.5),
      y: p.floor + 3.3 + characterFootOffset + 0.04,
    });
    step(40);
    const end = step(650, 2);
    expect(local(p, end).z).toBeGreaterThan(f + 0.45);
    expect(end.y).toBeCloseTo(p.floor + 3.3 + characterFootOffset, 1);
    rooms.update({ x: 0, z: 0 }, 1 / 60, 0);
    expect(rooms.services.size).toBe(0);
    rooms.dispose();
  } finally {
    physics.dispose();
    vi.unstubAllGlobals();
  }
}, 60000);

import { intersects } from "../../src/gameplay/kalos/explore/parcelPlan";
import { rearOffset } from "../../src/gameplay/kalos/explore/storeys";
it("keeps West stairs, service lifts and balconies clear of neighbouring footprints", () => {
  const lots = places.map((p) => ({ ...p, d: p.l }));
  for (const p of places) {
    const floors = plan(p);
    if (floors.length < 2) continue;
    const lift = floors.length >= 3;
    const bounds = [
      {
        ...address(p, rearOffset(p) + (lift ? 0.7 : 2.625), -p.l / 2 - 1.75),
        r: p.r,
        w: lift ? 11.7 : 7.85,
        d: 3.5,
      },
    ];
    if (floors[1]!.sleep)
      bounds.push({ ...address(p, 0, p.l / 2 + 1.2), r: p.r, w: p.w, d: 2.4 });
    for (const rect of bounds)
      expect(
        lots.find((b) => b.code !== p.code && intersects(rect, b))?.code,
        p.code,
      ).toBeUndefined();
  }
});

it("can walk from the Grand galleries into every front and rear room, including level 6", () => {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  });
  const physics = new PhysicsWorld({ x: grandX, y: grandY + 1, z: grandZ });
  try {
    const hotel = grand(new Scene(), physics),
      lift = passengerLift(hotel, physics);
    let count = 0;
    for (let i = 1; i <= 8; i++) {
      const y = stops[i]!;
      lift.reset(y);
      for (const d of [-1, 1]) {
        if (i === 1 && d === 1) continue;
        const centers =
          d === 1 ? [5.25, 15.75] : i === 6 ? [8, 16.45] : [6.675, 16.225];
        for (const center of centers)
          for (const sign of [-1, 1]) {
            physics.primary.setSeated(false, {
              x: grandX + sign * center,
              y: grandY + y + characterFootOffset + 0.03,
              z: grandZ,
            });
            for (let j = 0; j < 120; j++) {
              lift.update(1 / 60);
              physics.step(1 / 60, {
                x: 0,
                z: j < 18 ? 0 : 3 * d,
                jump: false,
              });
            }
            const end = physics.probe.translation();
            expect(
              d * (end.z - grandZ),
              JSON.stringify([i, d, sign * center, end]),
            ).toBeGreaterThan(4.25);
            expect(end.y - grandY).toBeCloseTo(y + characterFootOffset, 1);
            count++;
          }
      }
    }
    expect(count).toBe(60);
  } finally {
    physics.dispose();
    vi.unstubAllGlobals();
  }
}, 90000);

it("holds the selected ground and upper windows through streaming and keeps levels independent", () => {
  vi.stubGlobal("document", {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  });
  const p = places.find((v) => v.code === "WI-1142-3948")!;
  const physics = new PhysicsWorld({ ...address(p), y: p.floor + 1 });
  const rooms = interiors(new Scene(), physics);
  try {
    const at = (x: number, y: number) =>
      rooms.update(
        {
          ...address(p, x, p.l / 2 - 1.15),
          y: p.floor + y + characterFootOffset,
        },
        0.7,
        0,
      );
    at(4, 0);
    expect(rooms.windowControl?.label).toBe("Open window");
    rooms.windowControl?.use();
    at(4, 0);
    expect(rooms.windowControl?.openness).toBe(1);
    at(3, 3.3);
    expect(rooms.windowControl?.label).toBe("Open window");
    rooms.windowControl?.use();
    at(3, 3.3);
    rooms.update({ x: 0, z: 0 }, 0.1, 0);
    expect(rooms.windowControl).toBeUndefined();
    at(3, 3.3);
    expect(rooms.windowControl?.openness).toBe(1);
    rooms.windowControl?.use();
    at(3, 3.3);
    expect(rooms.windowControl?.openness).toBe(0);
    at(4, 0);
    expect(rooms.windowControl?.label).toBe("Close window");
  } finally {
    rooms.dispose();
    physics.dispose();
    vi.unstubAllGlobals();
  }
}, 60000);

import { construction } from "../../src/gameplay/kalos/explore/storeys";
import { batch } from "../../src/gameplay/kalos/street";
import { Group } from "three";

it("keeps a clear centre aisle in every generated West Island upper unit", () => {
  const blocked: string[] = [];
  let checked = 0;
  for (const p of places) {
    for (const level of plan(p))
      for (const unit of level.units) {
        const root = new Group(),
          x = (unit.side * p.w) / 4;
        const build = construction(
          root,
          batch(root),
          (u, h, v, w, height, depth) => {
            if (
              !Number.isFinite(u + h + v + w + height + depth) ||
              w <= 0 ||
              height <= 0 ||
              depth <= 0 ||
              Math.abs(x - u) - w / 2 < 0.5 ||
              Math.abs(x - u) + w / 2 > p.w / 4 ||
              Math.abs(v - 1.5) + depth / 2 > (p.l - 3) / 2
            )
              blocked.push(unit.id);
            return undefined;
          },
          p.r,
        );
        build.suite(
          x,
          level.y,
          1.5,
          p.w / 2,
          p.l - 3.3,
          p.accent,
          level.sleep,
          unit.layout,
        );
        checked++;
        root.traverse((o) => {
          if (o instanceof InstancedMesh) o.dispose();
        });
      }
  }
  expect(blocked.slice(0, 12)).toEqual([]);
  expect(checked).toBe(
    places.reduce((n, p) => n + 2 * (Math.round(p.h / 3.3) - 1), 0),
  );
}, 60000);
