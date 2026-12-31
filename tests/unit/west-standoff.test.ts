import { it, expect } from "vitest";
import { Vector3 } from "three";
import {
  createSkin,
  neighbourRecipe,
  boneNames,
} from "../../src/gameplay/kalagun/cast/model";
import { look } from "../../src/gameplay/kalos/explore/identity";
import {
  StandoffPose,
  capturedCover,
} from "../../src/gameplay/kalos/explore/standoff";
import {
  startPursuit,
  blockedByCar,
  relative,
} from "../../src/gameplay/kalos/explore/pursuit";
import { kalaMotion } from "../../src/gameplay/kalagun/cast/kalos-rig";
it("keeps the cover takes separate from the player motion assignments", () => {
  expect(kalaMotion.sources.StandoffCrouchIdle?.[0]).toBe(
    capturedCover ? 397 : undefined,
  );
  expect(kalaMotion.sources.StandoffCrouchAim?.[0]).toBe(
    capturedCover ? 398 : undefined,
  );
  expect(kalaMotion.sources.Idle).not.toContain(397);
});
it.runIf(capturedCover)(
  "keeps the feet grounded through stance changes and restores the base pose",
  () => {
    for (let i = 0; i < 4; i++) {
      const g = createSkin(
        neighbourRecipe(look("WI-ROGUE-" + i, "Driver")),
        "fixture",
      ).root;
      const p = { x: 0, z: 0, yaw: 0 },
        a = startPursuit([p, p, p], 0, 0.2).people[0]!;
      const pose = new StandoffPose(),
        bones = boneNames.map((n) => g.getObjectByName(n)!);
      const before = bones.map((b) => b.quaternion.clone());
      const height = () =>
        g.getObjectByName("head")!.getWorldPosition(new Vector3()).y;
      let low = 0,
        high = 0;
      for (let j = 0; j < 60; j++) {
        g.position.set(9, 0, 12);
        a.role = j < 12 ? "cover" : "peek";
        a.crouch = j < 12;
        a.aim = j < 12 ? -1 : 1;
        a.flash = j === 40 ? 0.105 : 0;
        expect(pose.sample(g, a, 1 / 60, 0, true)).toBe(true);
        const soles = ["footL", "footR"].flatMap((name) =>
          [0.026, -0.143].map(
            (z) =>
              g.getObjectByName(name)!.localToWorld(new Vector3(0, -0.091, z))
                .y,
          ),
        );
        expect(Math.min(...soles)).toBeCloseTo(0, 4);
        expect(g.position.x).toBe(9);
        expect(g.position.z).toBe(12);
        if (j === 10) low = height();
        if (j === 39) high = height();
        if (j === 44) expect(g.userData.motionSource).toBe("388");
        pose.restore();
      }
      expect(high - low).toBeGreaterThan(0.24);
      for (const [j, b] of bones.entries())
        expect(b.quaternion.angleTo(before[j]!)).toBeLessThan(0.0001);
    }
  },
);
it("allows a raised sightline over the bonnet but blocks the cabin and low shots", () => {
  const p = { x: 928, z: 4144, yaw: 1.3 },
    c = startPursuit([p, p, p], 0, 0.31).cars[0]!;
  const hood = relative(c, 1.83);
  expect(blockedByCar(hood, c.y + 0.8, c)).toBe(true);
  expect(blockedByCar(hood, c.y + 1.29, c)).toBe(false);
  expect(blockedByCar(c, c.y + 1.29, c)).toBe(true);
});
