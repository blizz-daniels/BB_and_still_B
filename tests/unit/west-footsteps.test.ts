import { expect, it } from "vitest";
import { Scene, Vector3 } from "three";
import { weatherFX } from "../../src/gameplay/kalos/explore/weatherFX";
import { climate } from "../../src/gameplay/kalos/explore/climate";
import {
  beachShelter,
  lodges,
  shorePoint,
} from "../../src/gameplay/kalos/explore/beachPlan";
import { shoeContacts } from "../../src/gameplay/kalos/explore/shoeContact";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import {
  defaultWardrobe,
  protagonistIds,
} from "../../src/gameplay/characters/wardrobe-schema";
import { strideRate } from "../../src/gameplay/kalagun/cast/direction";

it("uses the visible puddle footprint, water depth and floor height", () => {
  const fx = weatherFX(new Scene(), true);
  const weather = { ...climate(), rain: 1, water: 1 };
  const origin = new Vector3();
  const update = (indoors = false) =>
    fx.update(0.03, weather, origin, indoors, undefined, [], () => 0);
  update();
  const p = new Vector3();
  for (let i = -50; i <= 50; i++) {
    p.x = i / 10;
    if (fx.puddleAt(p)) break;
  }
  expect(fx.puddleAt(p)).toBe(true);
  expect(fx.puddleAt(p.clone().setY(3.3))).toBe(false);
  expect(
    Array.from({ length: 101 }, (_, i) =>
      fx.puddleAt(new Vector3(i / 10 - 5, 0, 0)),
    ).includes(false),
  ).toBe(true);
  update(true);
  expect(fx.puddleAt(p)).toBe(false);
  weather.water = 0;
  update();
  expect(fx.puddleAt(p)).toBe(false);
  for (const l of lodges) {
    expect(beachShelter(shorePoint(l, -10, -2))).toBe(true);
    expect(beachShelter(shorePoint(l, 5, -3))).toBe(false);
  }
});
for (const id of protagonistIds)
  for (const speed of [1.4, 2.7, 4.35]) {
    it("samples " + id + " shoe landings at " + speed + " m/s", () => {
      const { root } = createLead(id, defaultWardrobe[id]);
      const actor = perform(root, 0),
        sample = shoeContacts(root);
      const hits: string[] = [];
      let phase = 0.89;
      for (let i = 0; i < 120; i++) {
        const dt = 1 / 30;
        phase =
          (phase +
            dt *
              strideRate(speed, id === "reggie", root.userData.cadenceTake)) %
          1;
        root.position.z -= speed * dt;
        actor.update(dt, speed, true, undefined, phase, false, {
          x: 0,
          z: -speed,
          control: { x: 0, z: -speed, aim: 0, gaze: 0 },
          terrain: () => 0,
        });
        sample(
          dt,
          true,
          (hit, p) => {
            expect(p.y - root.position.y).toBeLessThanOrEqual(0.014);
            expect(p.x).toBeCloseTo(
              root
                .getObjectByName(hit.foot === "left" ? "footL" : "footR")!
                .getWorldPosition(new Vector3()).x,
            );
            hits.push(hit.foot);
          },
          speed,
        );
      }
      expect(hits.length).toBeGreaterThanOrEqual(6);
      expect(
        hits.every((h, i) => i === 0 || hits[i - 1] !== h),
        hits.join(","),
      ).toBe(true);
      sample(
        0.1,
        false,
        () => {
          throw Error("idle step");
        },
        0,
      );
      actor.dispose();
    });
  }
