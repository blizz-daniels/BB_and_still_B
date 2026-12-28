import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { expect, it } from "vitest";
import { Vector3 } from "three";
import { seatFade } from "../../src/gameplay/kalos/explore/boarding";
import {
  doorTravel,
  travelSeconds,
  carTake,
} from "../../src/gameplay/kalos/explore/carTake";
import { creatorRig } from "../../src/gameplay/kalos/models/creator";
it("uses distinct entry, seated-close, exit and standing-close GLBs per side", () => {
  for (const driver of [true, false])
    for (const exit of [false, true]) {
      const seen = new Set<number>();
      for (let i = 0; i <= 240; i++) {
        const { clip, door, tick } = doorTravel(
          (i * travelSeconds) / 240,
          exit,
          driver,
        );
        expect(tick).toBeGreaterThanOrEqual(0);
        expect(tick).toBeLessThanOrEqual(clip.ticks);
        seen.add(clip.source);
        if (!i || i === 240) expect(door).toBe(0);
        expect(door).toBeGreaterThanOrEqual(0);
        expect(door).toBeLessThanOrEqual(1);
      }
      expect([...seen]).toEqual(
        driver
          ? exit
            ? [36, 21]
            : [49, 32, 19]
          : exit
            ? [37, 22]
            : [50, 33, 20],
      );
    }
});

it("blends from Reach through the hip drop before matching the regular seated pose", () => {
  const make = (fade: number) => {
    const { root } = createLead("charles", defaultWardrobe.charles);
    const animation = perform(root, 0, fade);
    const knee = () => root.getObjectByName("kneeR")!.quaternion.clone();
    for (let i = 0; i < 20; i++) animation.update(1 / 60, 0, true, "Reach");
    return { animation, knee };
  };
  const instant = make(0),
    driver = make(seatFade);
  const before = driver.knee();
  driver.animation.update(1 / 60, 0, true, "Sit");
  instant.animation.update(1 / 60, 0, true, "Sit");
  expect(before.angleTo(instant.knee())).toBeGreaterThan(0.3);
  expect(before.angleTo(driver.knee())).toBeLessThan(0.25);
  for (let i = 0; i < 45; i++) {
    instant.animation.update(1 / 60, 0, true, "Sit");
    driver.animation.update(1 / 60, 0, true, "Sit");
  }
  expect(driver.knee().angleTo(instant.knee())).toBeLessThan(0.002);
  instant.animation.dispose();
  driver.animation.dispose();
});

it("keeps Charles's shoes inside the sedan without accumulating a pose across frames", () => {
  const { root, body } = createLead("charles", defaultWardrobe.charles);
  const take = carTake(root);
  const animation = perform(root, 0, seatFade);
  const rig = creatorRig(1, "#223344", true, undefined, true);
  const c = rig.cabin!;
  const door = rig.doors.find((d) => d.door.name === "door_front_left")!.door;
  rig.root.add(root);
  const hip = root.getObjectByName("hipR")!;
  for (let i = 0; i < 90; i++) {
    animation.update(1 / 60, 0, true, "Sit");
    const original = hip.quaternion.clone();
    take.apply(
      rig.root,
      c,
      c.hip,
      door,
      travelSeconds,
      false,
      new Vector3(2, 0, 0.1),
      0,
      1 / 60,
      true,
    );
    for (const side of ["R", "L"]) {
      const ankle = body.skeleton.getBoneByName("foot" + side)!;
      const local = rig.root.worldToLocal(
        ankle.getWorldPosition(new Vector3()),
      );
      expect(local.y).toBeGreaterThan(c.floor);
      expect(local.y).toBeLessThan(c.hip.y);
    }
    take.restore();
    expect(hip.quaternion.equals(original)).toBe(true);
  }
  animation.dispose();
});

it("steps higher and ducks less at a raised sill, then settles on the marked seat", () => {
  const sample = (platform: number) => {
    const { root } = createLead("charles", defaultWardrobe.charles);
    const take = carTake(root);
    const rig = creatorRig(platform, "#223344", true, undefined, true);
    const c = rig.cabin!;
    const hinge = rig.doors.find((d) => d.door.name === "door_front_left")!;
    rig.root.add(root);
    const outside = new Vector3(1.9, 0, 0);
    const pose = (time: number) => {
      const path = doorTravel(time, false);
      hinge.door.rotation.y = path.door * hinge.angle * Math.PI / 180;
      take.apply(rig.root, c, c.hip, hinge.door, time, false, outside, 0, 1/60, true);
      const local = (bone: string) => rig.root.worldToLocal(
        root.getObjectByName(bone)!.getWorldPosition(new Vector3()),
      );
      const hips = local("pelvis");
      const foot = Math.max(local("footL").y, local("footR").y);
      take.restore();
      return { hips, foot, path };
    };
    const step = pose((38 + 34) / 60);
    expect(step.path.clip.source).toBe(32);
    const end = pose(travelSeconds);
    expect(end.hips.distanceTo(c.hip)).toBeLessThan(0.02);
    expect(end.path.door).toBe(0);
    return step;
  };
  const sedan = sample(1), truck = sample(12);
  expect(truck.foot).toBeGreaterThan(sedan.foot);
  expect(truck.hips.y).toBeGreaterThan(sedan.hips.y);
});
