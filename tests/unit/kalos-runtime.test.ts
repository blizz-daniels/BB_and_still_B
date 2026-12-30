import { expect, it } from "vitest";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { kalaMotion, mixamoActive, westActive } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { validatePack } from "../../src/gameplay/kalagun/cast/motion-pack";

it("validates the mandatory body, cabin and action libraries", () => {
  validatePack(kalaMotion.body);
  expect(Object.keys(kalaMotion.body.clips)).toHaveLength(westActive ? 115 : mixamoActive ? 113 : 79);
  expect(Object.keys(kalaMotion.layers.clips)).toHaveLength(30);
  expect(Object.keys(kalaMotion.cabin.clips)).toHaveLength(12);
  expect(Object.keys(kalaMotion.sources)).toHaveLength(westActive ? 157 : mixamoActive ? 155 : 121);
  for (const name of Object.keys(kalaMotion.body.clips))
    expect(kalaMotion.sources[name]!.length).toBeGreaterThan(0);
});

for (const lead of ["charles", "reggie"] as const) {
  it(
    lead + " can change direction and recover without moving the physics root",
    () => {
      const { root, body } = createLead(lead, defaultWardrobe[lead]);
      const actor = perform(root, 0);
      root.position.set(3, 4, 1);
      const sample = (
        speed: number,
        reverse = false,
        strafe = 0,
        sprint = false,
      ) => {
        for (let i = 0; i < 16; i++)
          actor.update(
            1 / 60,
            speed,
            true,
            undefined,
            undefined,
            reverse,
            strafe,
            sprint,
          );
        return root.userData.motion;
      };
      expect(sample(1.5, false, -1)).toBe("StepL");
      expect(sample(1.5, false, 1)).toBe("StepR");
      expect(sample(2.65, false, -1)).toBe("StrafeL");
      expect(sample(2.65, false, 1)).toBe("StrafeR");
      expect(sample(0.6, true)).toBe("CarefulBackstep");
      expect(sample(0.76, true)).toBe("Backstep");
      expect(sample(2.65, true)).toBe("ReverseJog");
      expect(sample(5.3, false, 0, true)).toBe("Dash");
      expect(sample(0)).toBe("Idle");
      for (let i = 0; i < 84; i++) actor.update(1 / 60, 1, false);
      // Time alone cannot turn a stationary, low fall into a knockdown.
      expect(sample(0)).toBe("Land");
      expect(actor.recovering).toBe(false);
      actor.react("FallForward");
      expect(sample(0)).toBe("FallForward");
      expect(actor.recovering).toBe(true);
      for (let i = 0; i < 75; i++) actor.update(1 / 60, 0, true);
      expect(root.userData.motion).toBe("FallForward");
      const duration = kalaMotion.body.clips.FallForward!.length;
      expect(duration).toBeCloseTo(124 / 60);
      for (let i = 91; i < Math.ceil(duration * 60) + 6; i++)
        actor.update(1 / 60, 0, true);
      expect(root.userData.motion).toBe("Rise");
      expect(body.position.y).toBeLessThan(-0.35);
      for (let i = 0; i < 360; i++) actor.update(1 / 60, 0, true);
      expect(actor.recovering).toBe(false);
      expect(root.userData.motion).toBe("Idle");
      expect(root.position.toArray()).toEqual([3, 4, 1]);
      expect(Math.abs(body.position.y)).toBeLessThan(0.1);
      actor.dispose();
      body.geometry.dispose();
    },
  );
}

it("changes an extended drop by actual height and lands without replaying a fall", () => {
  const { root, body } = createLead("charles", defaultWardrobe.charles);
  const actor = perform(root, 0);
  const takes = new Set<string>();
  for (let i = 0; i < 90; i++) {
    root.position.y = 6 - i / 18;
    actor.update(1 / 60, 0, false);
    takes.add(root.userData.motionTake);
  }
  expect(takes.has("AirDrift")).toBe(true);
  expect(takes.has("AirDrop")).toBe(true);
  for (let i = 0; i < 12; i++) actor.update(1 / 60, 0, true);
  expect(root.userData.motionTake).toBe("ImpactLand");
  expect(actor.recovering).toBe(false);
  actor.dispose();
  body.geometry.dispose();
  body.skeleton.dispose();
  body.material.dispose();
});
