import { it, expect } from "vitest";
import * as T from "three";
import { createLead, boneNames } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { hasActions, pack } from "../../src/gameplay/kalagun/cast/layers";
import {
  actions,
  validateActions,
} from "../../src/gameplay/kalagun/cast/motion-pack";
import { contacts, solve } from "../../src/gameplay/kalos/explore/contact";
import { platform, creatorRig } from "../../src/gameplay/kalos/models/creator";
import {
  boardingPose,
  boardSeconds,
} from "../../src/gameplay/kalos/explore/boarding";
import {
  population,
  advancePeople,
} from "../../src/gameplay/kalos/explore/publicLife";
const V = T.Vector3;
it("restores the base pose after interruptions on each lead, including a backwards step", () => {
  if (process.env.EXPECT_KOK_PACK)
    expect(hasActions).toBe(process.env.EXPECT_KOK_PACK === "1");
  const source = pack;
  if (source) {
    expect(() =>
      validateActions({
        ...source,
        clips: {
          ...source.clips,
          Observe: { ...source.clips.Observe, keys: "" },
        },
      }),
    ).toThrow();
    expect(new Set(Object.values(source.clips).map((c) => c.keys)).size).toBe(
      actions.length,
    );
  }
  for (const id of ["charles", "reggie"] as const) {
    const { root, body } = createLead(id, defaultWardrobe[id]);
    const actor = perform(root, 0, 0.46);
    actor.reset();
    for (const name of actions) {
      for (let i = 0; i <= 16; i++) {
        const reverse = name === "Backstep";
        actor.update(
          0.05,
          reverse ? 0.76 : 0,
          true,
          reverse ? "Stroll" : undefined,
          undefined,
          reverse,
        );
        actor.layer(0.05, reverse ? undefined : name, i / 16);
        if (reverse)
          expect(root.userData.motion).toBe(hasActions ? "Backstep" : "Stroll");
        root.updateMatrixWorld(true);
        for (const b of body.skeleton.bones) {
          if (
            !Number.isFinite(b.matrixWorld.elements.reduce((a, b) => a + b)) ||
            Math.abs(b.quaternion.length() - 1) > 0.001
          )
            throw Error(name + b.name);
        }
      }
      actor.react("Flinch");
      actor.update(0.016, 0, true);
      actor.layer(0.016);
      actor.reset();
      expect(root.position.length()).toBe(0);
      expect(body.skeleton.bones.map((b) => b.name)).toEqual(boneNames);
    }
    actor.dispose();
  }
});
it("hits reachable hand targets and clamps extension without stretching the rig", () => {
  const [a, b, c] = [new T.Group(), new T.Group(), new T.Group()] as const;
  a.add(b);
  b.add(c);
  b.position.y = c.position.y = -0.3;
  const target = new V(0.15, -0.14, -0.35);
  solve(a, b, c, target, new V(0, -1, 0), 1);
  expect(c.getWorldPosition(new V()).distanceTo(target)).toBeLessThan(0.0001);
  solve(a, b, c, new V(5, 0, 0), new V(0, -1, 0), 1);
  expect(c.getWorldPosition(new V()).length()).toBeCloseTo(0.6, 3);
});
it("applies and releases hand contact through door travel on seven vehicle platforms", () => {
  const { root, body } = createLead("charles", defaultWardrobe.charles);
  const ik = contacts(root);
  for (const n of [1, 2, 3, 4, 5, 11, 13]) {
    const frame = new T.Group(),
      model = creatorRig(n, "#162727"),
      d = platform(n).drive;
    const door = model.doors.find((x) => x.door.name === "door_front_left")!;
    frame.add(root, model.root);
    model.root.rotation.y = Math.PI;
    frame.rotation.set(0.04, 2.1, -0.07);
    const seat = new V(-d.seat[0]!, d.seat[1]! - 0.977, -d.seat[2]! + 0.085);
    for (let i = 0; i <= 60; i++) {
      const t = boardSeconds * (1 - Math.abs(i / 30 - 1));
      const pose = boardingPose(
        t,
        new V(1.9, 0, 0.12),
        seat,
        d.dimensions.width,
      );
      root.position.copy(pose.pos);
      root.rotation.y = pose.yaw;
      door.door.rotation.y = ((door.angle * Math.PI) / 180) * pose.door;
      ik.vehicle(frame, seat, door.door, t, 0.3, true, 0.02);
      for (const b of body.skeleton.bones)
        if (!Number.isFinite(b.quaternion.length())) throw Error(b.name);
      ik.reset();
    }
    expect(door.door.rotation.y).toBe(0);
    expect(root.getObjectByName("shoulderR")!.quaternion.w).toBe(1);
  }
});
it("keeps reserved riders out of foot traffic and changes walking pace in rain", () => {
  const crowd = population(),
    p = crowd.find((n) => n.role === "walk")!;
  const shopper = crowd.at(-1)!;
  shopper.aboard = Number.MAX_SAFE_INTEGER;
  const a = shopper.x;
  const step = (w: "day" | "rain") =>
    advancePeople(
      crowd,
      0.02,
      p,
      undefined,
      [],
      false,
      "busy",
      true,
      undefined,
      w,
    );
  step("day");
  const speed = p.pace;
  step("rain");
  expect(p.pace).toBeGreaterThan(speed);
  expect(shopper.x).toBe(a);
});
