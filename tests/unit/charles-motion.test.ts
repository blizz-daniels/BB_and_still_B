import { it, expect } from "vitest";
import { Vector3 } from "three";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { stride } from "../../src/gameplay/kalagun/cast/stride";
import { travelIntent } from "../../src/gameplay/kalagun/cast/direction";

function setup() {
  const actor = createLead("charles", defaultWardrobe.charles, true);
  const { root, body } = actor;
  const anim = perform(root, 0);
  const motor = stride(() => {}, true);
  const rest = body.skeleton.bones.map((b) => b.position.clone());
  let camera = 0;
  let worst = 0,
    norm = 0;
  function tick(
    side: number,
    forward: number,
    sprint = false,
    walk = false,
    turn = 0,
    aim = 0,
    dt = 1 / 60,
    gaze = 0,
    grade = 0,
  ) {
    camera += turn * dt;
    const goal = travelIntent(side, forward, camera, walk, sprint);
    const next = motor.travel(
      dt,
      { ...goal, jump: false },
      true,
      root.rotation.y,
    );
    root.rotation.y = next.heading;
    const v = next.motion;
    if (Math.abs(next.lead) >= 0.22) goal.x = goal.z = 0;
    root.position.x += v.x * dt;
    root.position.z += v.z * dt;
    root.position.y = -grade * root.position.z;
    const p = root.position.clone();
    anim.update(dt, Math.hypot(v.x, v.z), true, undefined, undefined, false, {
      ...v,
      terrain: (_x, z) => -grade * z,
      control: { ...goal, aim, gaze: gaze + next.lead },
    });
    anim.layer(dt, aim ? "Observe" : undefined);
    root.updateMatrixWorld(true);
    worst = Math.max(worst, p.distanceTo(root.position));
    body.skeleton.bones.forEach((b, i) => {
      worst = Math.max(
        worst,
        b.position.distanceTo(rest[i]!),
        Math.abs(b.scale.lengthSq() - 3),
      );
      norm = Math.max(norm, Math.abs(b.quaternion.lengthSq() - 1));
      if (!b.matrixWorld.elements.every(Number.isFinite))
        throw new Error(b.name + " invalid transform");
    });
    return root.userData.cadenceTake || root.userData.motion;
  }
  function finish() {
    expect(worst).toBeLessThan(1e-7);
    expect(norm).toBeLessThan(0.0001);
    anim.dispose();
    body.geometry.dispose();
    body.material.dispose();
    body.skeleton.dispose();
  }
  return { tick, root, anim, finish };
}
it("turns the entire rig into the camera-relative command and always strides forward", () => {
  const { tick, root, finish } = setup();
  for (const [x, z, sprint, walk, expected] of [
    [0, 1, false, true, "Stroll"],
    [0, 1, false, false, "Walk"],
    [0, 1, true, false, "Run"],
    [-1, 0, true, false, "Run"],
    [1, 0, true, false, "Run"],
    [0, -1, false, false, "Stroll"],
    [0, -1, true, false, "Run"],
    [-1, 0, false, true, "Stroll"],
    [1, 0, false, true, "Stroll"],
    [1, 1, false, false, "Walk"],
    [-1, -1, false, false, "Walk"],
  ] as const) {
    let name;
    for (let i = 0; i < 56; i++) {
      const before = root.position.clone();
      name = tick(x, z, sprint, walk);
      const delta = root.position.clone().sub(before);
      const dir = new Vector3(
        -Math.sin(root.rotation.y),
        0,
        -Math.cos(root.rotation.y),
      );
      expect(delta.dot(dir)).toBeCloseTo(delta.length(), 6);
      expect(name).not.toMatch(/Strafe|Step|Reverse|Backstep|Turn|Pivot|Bank/);
    }
    expect(name).toBe(expected);
    const len = Math.hypot(x, z);
    expect(-Math.sin(root.rotation.y)).toBeCloseTo(x / len, 4);
    expect(Math.cos(root.rotation.y)).toBeCloseTo(z / len, 4);
    expect(Math.abs(root.getObjectByName("pelvis")!.rotation.y)).toBeLessThan(
      0.35,
    );
  }
  finish();
});
it("interrupts an about-face on the next tick and retains heading after release", () => {
  const { tick, root, finish } = setup();
  for (let j = 0; j < 6; j++) tick(0, -1);
  const halfway = root.rotation.y;
  expect(halfway).toBeGreaterThan(0.5);
  expect(halfway).toBeLessThan(Math.PI - 0.5);
  tick(0, 1);
  expect(root.rotation.y).toBeLessThan(halfway);
  for (let j = 0; j < 55; j++) tick(0, -1);
  const stop = root.rotation.y;
  for (let j = 0; j < 80; j++) tick(0, 0, false, false, 2.15);
  expect(root.rotation.y).toBeCloseTo(stop, 7);
  expect(Math.cos(root.rotation.y)).toBeCloseTo(-1);
  finish();
});
it("keeps both support choices, steps in place, tracks the camera and yields to seats and jumps", () => {
  const { tick, root, anim, finish } = setup();
  const sides = new Set<number>();
  const head = root.getObjectByName("head")!;
  const ankle = root.getObjectByName("footL")!;
  for (let i = 0; i < 40; i++) tick(0, 0);
  const start = ankle.getWorldPosition(new Vector3()),
    q = head.quaternion.clone();
  for (let i = 0; i < 14; i++) tick(0, 0, false, false, 0, 0, 1 / 60, 0.32);
  expect(head.quaternion.angleTo(q)).toBeGreaterThan(0.1);
  expect(ankle.getWorldPosition(new Vector3()).distanceTo(start)).toBeLessThan(
    0.01,
  );
  for (let i = 0; i < 90; i++) {
    tick(0, -1);
    sides.add(root.userData.turnStep);
  }
  expect(sides.has(1) && sides.has(-1)).toBe(true);
  for (let i = 0; i < 46; i++) tick(0, 1, true);
  for (let i = 0; i < 22; i++) tick(0, 0);
  expect(root.userData.support).toMatch(/^(left|right)$/);
  anim.update(1 / 60, 1, false);
  expect(root.userData.motion).toBe("Jump");
  expect(root.userData.stance).toBe(false);
  anim.update(1 / 60, 0, true, "Sit");
  expect(root.userData.motion).toBe("Sit");
  expect(root.userData.cadenceTake).toBeUndefined();
  finish();
});
it("preserves bind lengths, unit rotations and hand joints through interrupted turns and slopes", () => {
  const { tick, root, finish } = setup();
  expect(root.userData.rig).toContain("hands");
  for (const dt of [1 / 60, 1 / 30, 1 / 20]) {
    for (let i = 0; i < 300; i++) {
      const t = dt * i;
      tick(
        Math.sign(Math.sin(4 * t)),
        Math.cos(t * 3),
        i % 39 < 27,
        false,
        2 * Math.cos(t),
        i % 70 < 18 ? 1 : 0,
        dt,
        Math.sin(t) * 0.3,
        0.15,
      );
    }
  }
  finish();
});

it("chooses either support foot by stride phase and settles both shoes on a ramp", () => {
  const { tick, root, anim, finish } = setup();
  for (const [phase, side] of [
    [0.1, "left"],
    [0.6, "right"],
  ] as const) {
    anim.reset();
    const control = { x: 0, z: -4, gaze: 0, aim: 0 };
    const v = { x: 0, z: -4, control };
    anim.update(1 / 60, 4, true, undefined, phase, false, v);
    control.z = 0;
    anim.update(1 / 60, 3.7, true, undefined, phase, false, v);
    expect(root.userData.support).toBe(side);
  }
  anim.reset();
  for (let j = 0; j < 80; j++) tick(0, 0, false, false, 0, 0, 1 / 60, 0, 0.17);
  for (const name of ["footL", "footR"]) {
    const foot = root.getObjectByName(name)!;
    const ankle = foot.getWorldPosition(new Vector3());
    expect(ankle.y + 0.17 * ankle.z).toBeCloseTo(0.094, 2);
    const toe = foot.localToWorld(new Vector3(0, 0, -0.14));
    expect(toe.y).toBeGreaterThan(ankle.y + 0.01);
  }
  finish();
});

it.each([false, true])("keeps the recovery foot clear and drives the opposite arm, sprint=%s", sprint => {
  const { tick, root, finish } = setup();
  const point = (name:string) =>
    root.worldToLocal(root.getObjectByName(name)!.getWorldPosition(new Vector3()));
  let contacts = 0;
  for (let i=0; i<144; i++) {
    tick(0,1,sprint);
    if (i<60) continue;
    const phase = root.userData.stridePhase % 1;
    if (root.userData.sourceRun) {
      // A narrow natural crossover is present in the FBX. Check opposition
      // at peak knee drive instead of projecting the feet onto fixed lanes.
      const knees=point("kneeL").z-point("kneeR").z;
      if (Math.abs(knees)>(sprint ? .4 : .27)) {
        contacts++;
        expect(knees*(point("handL").z-point("handR").z)).toBeLessThan(0);
      }
      continue;
    }
    expect(point("footL").x).toBeLessThan(-.045);
    expect(point("footR").x).toBeGreaterThan(.045);
    if (phase % .5 < .04) {
      contacts++;
      const lead = phase < .5 ? "R" : "L";
      const rear = phase < .5 ? "L" : "R";
      expect(point("hand"+lead).z).toBeLessThan(point("hand"+rear).z - .17);
    }
  }
  expect(contacts).toBeGreaterThan(2);
  finish();
});
