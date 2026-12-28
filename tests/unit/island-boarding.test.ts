import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { expect, it } from "vitest";
import { Box3, Vector3 } from "three";
import {
  boardingPose,
  footwell,
  boardSeconds,
  seatFade,
} from "../../src/gameplay/kalos/explore/boarding";

it("holds the door open for the driver and transfers to the Creator seat", () => {
  const start = new Vector3(2.02, 0, 1);
  const seat = new Vector3(0.423, -0.375, -0.488);
  const pose = (t: number) => boardingPose(t, start, seat, 1.8);
  expect(pose(0).pos).toEqual(start);
  expect(pose(0).door).toBe(0);
  expect(pose(0.52).pos.x).toBeGreaterThan(0.9);
  for (let i = 0; i <= 126; i++) {
    const p = pose(i / 60);
    expect(p.door).toBeGreaterThanOrEqual(0);
    expect(p.door).toBeLessThanOrEqual(1);
    if (Math.abs(p.pos.x - 0.9) < 0.24) expect(p.door).toBeGreaterThan(0.98);
    if (i > 0)
      expect(p.pos.distanceTo(pose((i - 1) / 60).pos)).toBeLessThan(0.09);
  }
  const settled = pose(boardSeconds);
  expect(settled.seated).toBe(true);
  expect(settled.pos.distanceTo(seat)).toBeLessThan(1e-6);
  expect(settled.yaw).toBe(0);
  expect(settled.door).toBe(0);
  expect(pose(boardSeconds + 1).camera).toBe(0);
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
  const legs = footwell(root);
  const animation = perform(root, 0, seatFade);
  root.position.set(0.423, -0.375, -0.488);
  root.scale.setScalar(0.96);
  const hip = root.getObjectByName("hipR")!;
  for (let i = 0; i < 90; i++) {
    animation.update(1 / 60, 0, true, "Sit");
    const original = hip.quaternion.clone();
    legs.fit(boardSeconds);
    if (i % 10 === 0) {
      root.updateMatrixWorld();
      body.skeleton.update();
      const box = new Box3().setFromObject(root, true);
      expect(box.min.y).toBeGreaterThan(0.18);
      expect(box.min.y).toBeLessThan(0.38);
    }
    legs.reset();
    expect(hip.quaternion.equals(original)).toBe(true);
  }
  animation.dispose();
});

it("steps higher and ducks less at a raised sill, then settles on the marked seat", () => {
  const start = new Vector3(1.9,0,0);
  const low = new Vector3(0.4,-0.4,-0.2), high = new Vector3(0.44,-0.08,-0.25);
  const sample = (seat:Vector3,t:number) => boardingPose(t,start,seat,2);
  expect(sample(high,1.1).pos.y).toBeGreaterThan(0);
  expect(Math.abs(sample(high,1.1).lean)).toBeLessThan(Math.abs(sample(low,1.1).lean));
  for(const seat of [low, high]) {
    expect(sample(seat,boardSeconds).pos.distanceTo(seat)).toBeLessThan(1e-6);
    expect(sample(seat,boardSeconds).door).toBe(0);
  }
});
