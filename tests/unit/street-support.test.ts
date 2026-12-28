import { interiors } from "../../src/gameplay/kalos/explore/interiors";
import {
  stations,
  address,
  local,
} from "../../src/gameplay/kalos/explore/places";
import { beforeAll, expect, it, vi } from "vitest";
import { Group, Mesh, Scene } from "three";
import {
  PhysicsWorld,
  initializePhysics,
  characterFootOffset,
} from "../../src/engine/physics/physics-world";
import { physicsStep } from "../../src/engine/core/fixed-step";
import { terrain } from "../../src/gameplay/kalos/terrain";
import { elevation } from "../../src/gameplay/kalos/roads";
const rot = { x: 0, y: 0, z: 0, w: 1 };
const idle = { x: 0, z: 0, jump: false };
beforeAll(initializePhysics);
function walk(
  p: PhysicsWorld,
  x: number,
  z: number,
  y: number,
  vx: number,
  vz: number,
  distance: number,
) {
  p.moveProbe({ x, z, y: y + characterFootOffset + 0.02 });
  for (let i = 0; i < 30; i++) p.step(physicsStep, idle);
  let air = 0,
    longest = 0,
    impact = 0,
    change = 0,
    last = p.probe.translation().y;
  for (let i = 0; i < Math.ceil(distance / Math.abs(vz) / physicsStep); i++) {
    p.step(physicsStep, { x: vx, z: vz, jump: false });
    const q = p.probe.translation();
    air = p.primary.isGrounded ? 0 : air + 1;
    longest = Math.max(longest, air);
    impact = Math.max(impact, p.primary.landingSpeed);
    change = Math.max(change, Math.abs(q.y - last));
    last = q.y;
  }
  const q = p.probe.translation();
  return {
    longest,
    impact,
    change,
    travel: Math.abs(q.z - z),
    rise: q.y - characterFootOffset - y,
  };
}
function supported(result: ReturnType<typeof walk>) {
  expect(result.longest).toBeLessThan(6);
  expect(result.impact).toBeLessThan(2);
  expect(result.change).toBeLessThan(0.29);
}
it("crosses the Grand forecourt and overlapping road meshes in either direction without a fall", () => {
  const p = new PhysicsWorld({ x: 0, y: 2, z: 0 });
  try {
    addGround(p);
    const y = elevation(928, 4088);
    p.addBox({ x: 928, y: y - 0.04, z: 4119 }, { x: 61, y: 0.14, z: 35 }, rot);
    for (const x of [905, 912, 918, 925, 928, 936, 944, 951])
      for (const v of [1.5, 2.7, 5.3])
        for (const h of [-1, 1]) {
          const start = 4145 - 12 * h;
          const result = walk(
            p,
            x,
            start,
            Math.max(y + 0.03, elevation(x, start)) + 0.06,
            0,
            v * h,
            25,
          );
          supported(result);
          expect(result.travel).toBeGreaterThan(24);
        }
  } finally {
    p.dispose();
  }
}, 60000);
it("climbs and descends 20 cm steps across approach angles and world coordinates", () => {
  const p = new PhysicsWorld({ x: 0, y: 2, z: 0 });
  try {
    for (const z of [400, 4124]) {
      p.addBox({ x: 20, y: -0.1, z }, { x: 32, y: 0.2, z: 24 }, rot);
      for (let j = 0; j < 5; j++)
        p.addBox(
          { x: 20, y: (j + 1) * 0.1, z: z + j * 0.34 + 0.17 },
          { x: 22, y: (j + 1) * 0.2, z: 0.34 },
          rot,
        );
      for (const vx of [0, 1.4, 2.7, 4.1])
        for (const vz of [1.5, 2.7, 5.3]) {
          const result = walk(p, 16, z - 0.4, 0, vx, vz, 2.6);
          supported(result);
          expect(result.rise).toBeGreaterThan(0.8);
          expect(result.travel).toBeGreaterThan(1.4);
          const descent = walk(p, 16, z + 1.55, 1, vx, -vz, 2.6);
          supported(descent);
          expect(descent.rise).toBeLessThan(-0.85);
        }
    }
  } finally {
    p.dispose();
  }
});
it("still falls from a ledge too tall to step down", () => {
  const p = new PhysicsWorld({ x: 0, y: 2, z: 0 });
  try {
    p.addBox({ x: 0, y: -0.1, z: 0 }, { x: 10, y: 0.2, z: 14 }, rot);
    p.addBox({ x: 0, y: 1, z: -2 }, { x: 8, y: 2, z: 4 }, rot);
    const result = walk(p, 0, -1, 2, 0, 3, 4);
    expect(result.longest).toBeGreaterThan(18);
    expect(result.impact).toBeGreaterThan(6);
    expect(result.rise).toBeCloseTo(-2, 1);
  } finally {
    p.dispose();
  }
});
function addGround(p: PhysicsWorld) {
  const g = new Group();
  terrain(g);
  g.traverse((m) => {
    if (!(m instanceof Mesh) || !m.userData.ground) return;
    const b = m.geometry;
    b.computeBoundingBox();
    if (
      b.boundingBox.min.x > 1700 ||
      b.boundingBox.min.z > 5100 ||
      b.boundingBox.max.z < 2860
    )
      return;
    p.addTerrain(
      new Float32Array(b.attributes.position.array),
      new Uint32Array(b.index.array),
    );
  });
}

it("approaches West Island service buildings across the compound and through the doors", () => {
  const p = new PhysicsWorld({ x: 0, y: 2, z: 0 });
  try {
    const noop = () => {};
    vi.stubGlobal("document", {
      createElement: () => ({
        getContext: () => ({ scale: noop, fillRect: noop, fillText: noop }),
      }),
    });
    addGround(p);
    const rooms = interiors(new Scene(), p);
    for (const venue of stations)
      for (const side of [-1, 1]) {
        const start = address(venue, side * 1.5, venue.l / 2 + 7);
        const end = address(venue, 0, venue.l / 2 - 1);
        rooms.update(start, physicsStep, 0);
        p.moveProbe({ ...start, y: elevation(start.x, start.z) + 1 });
        for (let i = 0; i < 30; i++) p.step(physicsStep, idle);
        let air = 0,
          maximum = 0,
          impact = 0;
        for (let i = 0; i < 188; i++) {
          rooms.update(p.probe.translation(), physicsStep, 0);
          p.step(physicsStep, {
            x: (end.x - start.x) / 3,
            z: (end.z - start.z) / 3,
            jump: false,
          });
          air = p.primary.isGrounded ? 0 : air + 1;
          maximum = Math.max(air, maximum);
          impact = Math.max(impact, p.primary.landingSpeed);
        }
        const at = local(venue, p.probe.translation());
        expect(maximum).toBeLessThan(6);
        expect(impact).toBeLessThan(2);
        expect(at.z).toBeLessThan(venue.l / 2);
      }
  } finally {
    vi.unstubAllGlobals();
    p.dispose();
  }
}, 30000);
