import { contactMix } from "../../src/engine/tyron/kalos-fx";
import { beforeAll, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { revMix } from "../../src/engine/tyron/sound";
import { FootfallClock } from "../../src/engine/tyron/FootfallClock";
import { atHome, inShop, plots, works } from "../../src/world/kalagun";
import { PhysicsWorld, initializePhysics } from "../../src/engine/physics/physics-world";
import { mindful } from "../../src/gameplay/kalagun/quarter";
import { stride } from "../../src/gameplay/kalagun/cast/stride";
beforeAll(initializePhysics);
it("covers idle through redline without volume dips or silent engine gaps", () => {
  for (let rpm = 820; rpm <= 7060; rpm += 53) {
    const a = revMix(rpm);
    expect(a.reduce((v, k) => v + k.level ** 2, 0)).toBeCloseTo(1, 6);
    expect(a.filter((x) => x.level > 0.001).length).toBeLessThanOrEqual(2);
    for (const l of a) expect(l.rate).toBeGreaterThan(0.45);
  }
  expect(revMix(1800)[1]?.level).toBe(1);
});
it("builds 49 audible mono cues within a 5 MB transfer budget", () => {
  const base = "public/kalagun/audio/";
  const all = readdirSync(base).filter((x) => x.endsWith(".wav"));
  expect(all).toHaveLength(49);
  let size = 0;
  for (const f of all) {
    const buf = readFileSync(base + f);
    expect(buf.readUInt16LE(22)).toBe(1);
    expect(buf.readUInt32LE(24)).toBe(24000);
    expect(buf.readUInt32LE(40)).toBe(buf.length - 44);
    expect(buf.subarray(44).some(byte => byte !== 0)).toBe(true);
    size += buf.length;
  }
  expect(size).toBeLessThan(5000000);
});
it("alternates ten walking contacts in five complete strides", () => {
  const clock = new FootfallClock(),
    steps: string[] = [];
  for (let i = 0; i < 310; i++) {
    const h = clock.advance("walk", 1 / 60, 1);
    if (h) steps.push(h.foot);
  }
  expect(steps.join(" ")).toBe("left right ".repeat(5).trim());
});
it("walks in every interior by default and allows a held jog without retaining outdoor sprint momentum", () => {
  const env = new PhysicsWorld({ x: 0, y: 0.86, z: 0 });
  for (const p of [atHome(7, 2), inShop(2, 3), works, ...plots]) {
    for (const requested of [true, false]) {
      const v = { x: 3, z: 4, jump: true };
      mindful(p, env, v, requested);
      expect(Math.hypot(v.x, v.z)).toBeCloseTo(requested ? 2.65 : 1.5);
      expect(v.jump).toBe(false);
    }
    const idle = { x: 0, z: 0, jump: true };
    mindful(p, env, idle);
    expect(idle.jump).toBe(false);
  }
  const motion = stride(() => {});
  for (let i = 0; i < 60; i++) motion.advance(1 / 60, { x: 5.3, z: 0, jump: false }, true);
  expect(motion.advance(1 / 60, { x: 1.5, z: 0, jump: false, limit: 1.5 }, true).x).toBeCloseTo(1.5);
  const field = { x: 0, z: 5.3, jump: true };
  mindful({ x: 138, z: 268 }, env, field);
  expect(field.jump).toBe(true);
  env.dispose();
});

it("ships audible alternating contacts and recorded event layers without local files", () => {
  const mix = contactMix();
  for (const floor of ["grass","stone","grit","mud","wet","board","tile","soft","sand","metal"]) {
    expect(mix.has(floor + 0) && mix.has(floor + 1)).toBe(true);
    expect(mix.get(floor + 0)?.slice(0, 500)).not.toEqual(mix.get(floor + 1)?.slice(0, 500));
  }
  for (const name of ["open","close","cloth","splash","car-door"]) expect(mix.has(name)).toBe(true);
  for (const samples of mix.values()) {
    expect(samples.every(x => Number.isFinite(x) && Math.abs(x) <= 1)).toBe(true);
    expect(samples.some(x => Math.abs(x) > 0.05)).toBe(true);
  }
});
