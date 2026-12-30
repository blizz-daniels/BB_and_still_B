import { expect, it } from "vitest";
import { Vector3 } from "three";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { westActive } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { strideRate } from "../../src/gameplay/kalagun/cast/direction";

it.runIf(westActive).each(["charles", "reggie"] as const)(
  "swings the opposite hand forward on both of %s's steps", lead => {
    const { root } = createLead(lead, defaultWardrobe[lead], true);
    const stage = perform(root, 0);
    const z = (name: string) =>
      root.worldToLocal(root.getObjectByName(name)!.getWorldPosition(new Vector3())).z;
    for (const speed of [1.25, 2.35, 4.35, 5.3]) {
      stage.reset();
      const dt = 1 / (48 * strideRate(speed, lead === "reggie"));
      let opposed = 0;
      const splits = [{feet:0,hands:0},{feet:0,hands:0}];
      for (let i = 0; i < 192; i++) {
        root.position.z -= speed * dt;
        stage.update(dt, speed, true, undefined, (i % 48) / 48, false, {
          x: 0, z: -speed, control: { x: 0, z: -speed, aim: 0, gaze: 0 },
        });
        if (i < 144) continue;
        const feet = z("footL") - z("footR");
        const hands = z("handL") - z("handR");
        if (feet * hands < 0) opposed++;
        // Allow the wrist to trail slightly through mid-swing, never at contact.
        if (root.userData.sourceRun) {
          // Authored flight cycles lead with the knee before the foot.
          const peak = splits[feet > 0 ? 1 : 0]!;
          if (Math.abs(feet)>Math.abs(peak.feet)) Object.assign(peak,{feet,hands});
        } else if (i % 24 === 0) expect(feet * hands).toBeLessThan(-.045);
      }
      if (root.userData.sourceRun) {
        for (const {feet,hands} of splits) expect(feet*hands).toBeLessThan(-.045);
      } else expect(opposed).toBeGreaterThanOrEqual(42);
    }
    stage.dispose();
  },
);
