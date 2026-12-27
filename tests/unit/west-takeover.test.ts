import * as T from "three";
import { expect, it } from "vitest";
import { createLead, boneNames } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { creatorRig, platform } from "../../src/gameplay/kalos/models/creator";
import {
  pairedMotion,
  releaseAt,
  takeoverPhase,
  entryTime,
  sharedDoor,
} from "../../src/gameplay/kalos/explore/takeover";
import {
  carTake,
  doorTravel,
  travelSeconds,
} from "../../src/gameplay/kalos/explore/carTake";
import {
  boardingPose,
  boardSeconds,
} from "../../src/gameplay/kalos/explore/boarding";
const V = T.Vector3;

it.each([12, 30, 60])(
  "holds one opening through the driver exchange at %i fps",
  (fps) => {
    for (const captured of [true, false]) {
      const angles: number[] = [];
      for (let i = 0; i / fps <= releaseAt; i++) {
        const phase = takeoverPhase(i / fps);
        angles.push(phase.open);
        if (phase.catchArm > 0.5) expect(phase.open).toBe(1);
        if (phase.open > 0 && phase.open < 0.3) expect(phase.latch).toBe(1);
      }
      const length = captured ? 4.95 : boardSeconds;
      for (let i = 0; i / fps <= length; i++) {
        const time = entryTime(i / fps, length);
        const angle = captured
          ? doorTravel(time, false).door
          : boardingPose(time, new V(), new V(), 1.8).door;
        angles.push(sharedDoor(angle, time / length));
      }
      // Exactly one rise and one fall, with no dip or reopen in between.
      expect(angles[0]).toBe(0);
      expect(angles.at(-1)).toBe(0);
      expect(
        angles.reduce(
          (sum, a, i) => sum + Math.abs(a - (angles[i - 1] ?? a)),
          0,
        ),
      ).toBeCloseTo(2, 6);
    }
  },
);

it.each([1, 2, 3, 4, 5, 8, 11, 13])(
  "aligns the reach and restores both rigs on platform %i",
  (model) => {
    const rig = creatorRig(model, "#886633", true, undefined, true);
    const hinge = rig.doors.find((d) => d.door.name === "door_front_left")!;
    const car = new T.Group(),
      width = platform(model).width;
    rig.root.rotation.y = Math.PI;
    car.position.set(932, 1, 4132);
    car.rotation.y = -1.25;
    car.add(rig.root);
    const lead = createLead("charles", defaultWardrobe.charles).root;
    const driver = createLead("reggie", defaultWardrobe.reggie).root;
    const take = carTake(driver);
    const out = new V(width / 2 + 1.82, 0, -0.35);
    car.add(driver);
    lead.position.copy(car.localToWorld(new V(width / 2 + 1.05, 0, -0.45)));
    lead.rotation.y = car.rotation.y + 1.1;
    const pair = pairedMotion(lead, driver, car, hinge, out);
    const all = [lead, driver].flatMap((r) =>
      boneNames.map((n) => r.getObjectByName(n)!),
    );
    const rest = all.map((b) => ({
      p: b.position.clone(),
      q: b.quaternion.clone(),
    }));
    const point = (b: T.Object3D) => b.getWorldPosition(new V());
    const hand = lead.getObjectByName("handR")!;
    const gaps: number[] = [],
      contacts: number[] = [];
    const seat = platform(model).drive.seat;
    for (let i = 0; i <= 75; i++) {
      const t = Math.min(i * 0.05, releaseAt),
        phase = takeoverPhase(t);
      hinge.door.rotation.y = phase.open * T.MathUtils.degToRad(hinge.angle);
      if (take && rig.cabin)
        take.apply(
          car,
          rig.cabin,
          rig.cabin.hip,
          hinge.door,
          (travelSeconds * phase.source) / 5.8,
          true,
          out,
          0,
          0.05,
          true,
          0,
          false,
          true,
        );
      pair.driverPose(
        t,
        take && rig.cabin
          ? undefined
          : new V(-seat[0]!, seat[1]! - 0.977, -seat[2]! + 0.085),
      );
      pair.playerPose(t, 1);
      if (phase.latch === 1)
        gaps.push(
          point(hand).distanceTo(
            hinge.door.localToWorld(hinge.door.userData.grip.clone()),
          ),
        );
      if (phase.catchArm === 1) {
        const target = point(driver.getObjectByName("shoulderR")!).lerp(
          point(driver.getObjectByName("elbowR")!),
          0.32,
        );
        contacts.push(point(hand).distanceTo(target));
      }
      expect(
        all.every(
          (b, j) =>
            b.position.equals(rest[j]!.p) &&
            Math.abs(b.quaternion.length() - 1) < 1e-5,
        ),
      ).toBe(true);
      pair.restore();
      take?.restore();
      expect(all.every((b, j) => b.quaternion.angleTo(rest[j]!.q) < 1e-5)).toBe(
        true,
      );
    }
    expect(Math.max(...gaps)).toBeLessThan(0.1);
    expect(Math.min(...contacts)).toBeLessThan(0.08);
    expect(driver.position.distanceTo(out)).toBeLessThan(0.01);
  },
);
