import { expect, it } from "vitest";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { kalosRig } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { validatePack, validateActions } from "../../src/gameplay/kalagun/cast/motion-pack";

it("decodes all shipped states, including the reverse gait without a local pack", () => {
  expect(Object.keys(kalosRig.body.clips)).toHaveLength(35);
  expect(new Set(Object.values(kalosRig.body.clips).map(c => c.keys)).size).toBe(35);
  validatePack(kalosRig.body);
  expect(Object.keys(kalosRig.layers!.clips)).toHaveLength(11);
  validateActions(kalosRig.layers);
  const keys = [kalosRig.body, kalosRig.layers!].flatMap(p => Object.values(p.clips).map(c => c.keys));
  expect(new Set(keys).size).toBe(46);
});

for (const lead of ["charles", "reggie"] as const) {
  it(lead + " can change direction and recover without moving the physics root", () => {
    const {root, body} = createLead(lead, defaultWardrobe[lead]);
    const actor = perform(root, 0);
    root.position.set(3, 4, 1);
    const sample = (speed: number, reverse = false, strafe = 0, sprint = false) => {
      for (let i = 0; i < 16; i++) actor.update(1/60, speed, true, undefined, undefined, reverse, strafe, sprint);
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
    for (let i = 0; i < 84; i++) actor.update(1/60, 1, false);
    expect(sample(0)).toBe("FallForward");
    expect(actor.recovering).toBe(true);
    for (let i = 0; i < 75; i++) actor.update(1/60, 0, true);
    expect(root.userData.motion).toBe("RecoverForward");
    expect(body.position.y).toBeLessThan(-0.35);
    for (let i = 0; i < 360; i++) actor.update(1/60, 0, true);
    expect(actor.recovering).toBe(false);
    expect(root.userData.motion).toBe("Idle");
    expect(root.position.toArray()).toEqual([3,4,1]);
    expect(Math.abs(body.position.y)).toBeLessThan(0.1);
    actor.dispose();
    body.geometry.dispose();
  });
}
