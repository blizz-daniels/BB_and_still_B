import { expect, it } from "vitest";
import * as T from "three";
import {
  createLead,
  createSkin,
  neighbourRecipe,
} from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { neighbours } from "../../src/gameplay/kalagun/neighbours";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import {
  kalaMotion,
  mixamoActive, westActive,
  cycles,
  accents,
} from "../../src/gameplay/kalagun/cast/kalos-rig";
import { accent } from "../../src/gameplay/kalagun/cast/layers";
import { PoseLayer } from "../../src/gameplay/kalos/explore/pose";

it("selects the requested build and leaves the physics transform under game control", () => {
  expect(kalaMotion.sources.InL).toEqual([32]);
  const { root } = createLead("charles", defaultWardrobe.charles);
  const actor = perform(root, 0);
  root.position.set(3, 1.2, -4);
  root.rotation.y = 0.25;
  actor.reset();
  expect(root.userData.animationSet).toBe("kala-glb-v2");
  for (const speed of [0, 0.7, 1.4, 2.35, 4, 5.3, 3.2, 0]) {
    for (let i = 0; i < 18; ++i)
      actor.update(1 / 60, speed, true, undefined, undefined, false, {
        x: 0,
        z: -speed,
      });
    expect(root.position.toArray()).toEqual([3, 1.2, -4]);
    expect(root.rotation.y).toBeCloseTo(0.25);
  }
  actor.dispose();
});

it("closes every baked cycle and restores all action masks", () => {
  const { body, layers } = kalaMotion!;
  expect(Object.keys(body.clips)).toHaveLength(westActive ? 115 : mixamoActive ? 113 : 79);
  expect(Object.keys(layers.clips)).toHaveLength(30);
  for (const key of cycles) {
    const raw = atob(body.clips[key]!.keys);
    expect(raw.slice(-182), key).toEqual(raw.slice(0, 182));
  }
  const { root } = createLead("reggie", defaultWardrobe.reggie);
  const pose = new PoseLayer();
  const leg = root.getObjectByName("hipR")!;
  const arm = root.getObjectByName("shoulderL")!;
  const q = arm.quaternion.clone();
  for (const name of accents) {
    const hip = leg.quaternion.clone();
    expect(accent(root, pose.saved, name, 0.51, 0.9, true)).toBe(true);
    expect(leg.quaternion.equals(hip)).toBe(true);
    expect(arm.quaternion.length()).toBeCloseTo(1, 4);
    pose.restore();
    expect(arm.quaternion.equals(q)).toBe(true);
  }
});

it("selects authored gaits by actor, local travel and measured speed", () => {
  const seen = new Set<string>();
  for (const id of ["charles", "reggie"] as const) {
    const { root } = createLead(id, defaultWardrobe[id]);
    const actor = perform(root, 0);
    const move = (x: number, z: number, frames = 30) => {
      for (let i = 0; i < frames; ++i) {
        const speed = Math.hypot(x, z);
        actor.update(1 / 60, speed, true, undefined, (i / 30) % 1, false, {
          x,
          z,
        });
        seen.add(root.userData.motionTake);
      }
      return root.userData.motionTake;
    };
    actor.reset();
    move(0, -0.7, 6);
    expect(move(0, -1.4)).toBe(id === "reggie" ? "QuickWalk" : "Stroll");
    expect(move(0, -2.35)).toBe("Walk");
    expect(move(0, -4.35)).toBe(id === "reggie" ? "StreetRun" : "Run");
    expect(move(0, -5.3)).toBe(id === "reggie" ? "StreetRun" : "Run");
    expect(root.userData.motion).toBe("Run");
    expect(move(0, 1.3)).toBe("Backstep");
    expect(move(0, 3)).toBe("ReverseJog");
    for (const side of [-1, 1]) {
      expect(move(side * 1.2, 0)).toBe(side < 0 ? "StepL" : "StepR");
      expect(move(side * 4, 0)).toBe(side < 0 ? "StrafeL" : "StrafeR");
    }
    actor.dispose();
  }
  expect(seen.has("Start")).toBe(true);
  for (let id = 6; id < 9; id++) {
    const { root } = createSkin(neighbourRecipe(neighbours[0]!), "Tester");
    const actor = perform(root, id * 0.23);
    for (const speed of [0, 1.4, 2.35, 4.35]) {
      for (let i = 0; i < 30; i++) actor.update(1 / 60, speed, true);
      seen.add(root.userData.motionTake);
    }
    actor.dispose();
  }
  for (const name of cycles) expect(seen.has(name), name).toBe(true);
  expect(seen.has("Waiting")).toBe(true);
});

it("preserves the landing event and follows prop and wheel phases", () => {
  const { root } = createLead("charles", defaultWardrobe.charles);
  const actor = perform(root, 0);
  for (const air of [0.35, 0.75]) {
    actor.reset();
    for (let i = 0; i < Math.round(air * 60); i++)
      actor.update(1 / 60, 0, false);
    for (let i = 0; i < 6; i++) actor.update(1 / 60, 0, true);
    expect(root.userData.motion).toBe("Land");
    expect(root.userData.motionTake).toBe(air < 0.54 ? "SoftLand" : "Land");
  }
  for (const [name, t, take] of [
    ["Call", 0.1, "PhoneIn"],
    ["Call", 0.4, "Call"],
    ["Call", 0.91, "PhoneOut"],
    ["Steer", -0.65, "SteerLeft"],
    ["Steer", 0, "Steer"],
    ["Steer", 0.76, "SteerRight"],
  ] as const) {
    actor.update(1 / 60, 0, true, name === "Steer" ? "Sit" : undefined);
    actor.layer(1 / 60, name, t);
    expect(root.userData.motionLayer).toBe(take);
    expect(
      root
        .getObjectByName("head")!
        .getWorldPosition(new T.Vector3())
        .toArray()
        .every(Number.isFinite),
    ).toBe(true);
  }
  actor.dispose();
});

it.each([
  ["charles", mixamoActive ? ["332", "334", "335", "335"] : ["272", "200", "237", "237"]],
  ["reggie", mixamoActive ? ["333", "334", "336", "336"] : ["298", "200", "230", "230"]],
] as const)("selects %s's original locomotion clips by speed", (lead, sources) => {
  const { root } = createLead(lead, defaultWardrobe[lead]);
  const actor = perform(root, 0);
  try {
    for (const [i, speed] of [1.4, 2.35, 4.35, 5.3].entries()) {
      const travel = { x: 0, z: -speed, control: { x: 0, z: -speed, aim: 0, gaze: 0 } };
      for (let frame = 0; frame < 60; ++frame)
        actor.update(1 / 60, speed, true, undefined, undefined, false, travel);
      expect(root.userData.motionTake).toBe(root.userData.cadenceTake);
      expect(root.userData.motionSource).toBe(sources[i]);
    }
  } finally {
    actor.dispose();
  }
});

it("keeps new assignments aligned with the private supplement and the original role IDs", async () => {
  const { default: selection } = await import("../../motion/mixamo.json");
  const { default: west } = await import("../../motion/west-actions.json");
  const active = westActive ? { ...selection, BatSlash: west.BatSlash, BatonSlash: west.BatonSlash } : selection;
  const used = new Set();
  for (const [role, [id, key, start, period]] of Object.entries(active)) {
    expect(typeof key).toBe("string");
    expect(start).toBeGreaterThanOrEqual(0);
    expect(id).toBeGreaterThan(330);
    expect(used.has(id)).toBe(false);
    used.add(id);
    const clip = kalaMotion.body.clips[role]!;
    if (!mixamoActive && (role.startsWith("Hurt") || Number(id) >= 354)) {
      expect(clip).toBeUndefined();
      continue;
    }
    expect(clip, role).toBeDefined();
    if (!mixamoActive) {
      expect(kalaMotion.sources[role]!.every(n => n <= 330)).toBe(true);
      continue;
    }
    expect(kalaMotion.sources[role]).toEqual([id]);
    expect(clip.length).toBeCloseTo(clip.frames / 30, 5);
    const packed = atob(clip.keys);
    expect(packed.length).toBe((clip.frames + 1) * 182);
    if (period && !role.endsWith("Slash")) {
      expect(clip.frames, role).toBe(period);
      expect(packed.slice(0, 182),role).toEqual(packed.slice(-182));
    }
  }
});

it.each(["charles","reggie"] as const)("plays %s impact recovery on the active footfall clock and releases it", (lead) => {
  const {root} = createLead(lead, defaultWardrobe[lead]);
  const controller = perform(root, 0);
  const control = {x: 0, z: 0, gaze: 0, aim: 0, hurt: 1};
  for (const [speed, take] of [[0,"HurtIdle"], [1.4,"HurtWalk"], [2.35,"HurtRun"]] as const) {
    control.z = -speed;
    for (let i = 0; i < 25; i++) {
      root.position.z -= speed/60;
      controller.update(1/60, speed, true, undefined, i/40, false, {x:0,z:-speed,control});
    }
    if (mixamoActive) expect(root.userData.motionTake).toBe(take);
    else expect(root.userData.motionTake).not.toMatch(/^Hurt/);
    if (speed) expect(root.userData.stridePhase % 1).toBeCloseTo(0.6);
  }
  control.hurt = 0;
  for (let i = 0; i < 35; i++) {
    controller.update(1/60, 2.35, true, undefined, undefined, false, {x:0,z:-2.35,control});
  }
  expect(root.userData.motionTake).toBe("Walk");
  controller.dispose();
});

it("uses measured travel speed even when the player requests a sprint", () => {
  const { root } = createLead("charles", defaultWardrobe.charles);
  const actor = perform(root, 0);
  try {
    for (const [speed, expected] of [
      [1.87, "Stroll"], [1.88, "Walk"], [3.35, "Run"], [4.83, "Run"],
      [3.34, "Walk"], [1.4, "Stroll"],
    ] as const) {
      actor.update(1 / 60, speed, true, undefined, undefined, false, {
        x: 0, z: -speed, control: { x: 0, z: -5.3, aim: 0, gaze: 0 },
      });
      expect(root.userData.cadenceTake).toBe(expected);
    }
  } finally {
    actor.dispose();
  }
});
