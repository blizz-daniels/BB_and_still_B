import { it, expect } from "vitest";
import { Vector3 } from "three";
import {
  createSkin,
  neighbourRecipe,
} from "../../src/gameplay/kalagun/cast/model";
import { performResident } from "../../src/gameplay/kalagun/cast/performance";
import { look } from "../../src/gameplay/kalos/explore/identity";
import { seconds } from "../../src/gameplay/kalagun/cast/source-time";
import { mouths } from "../../src/gameplay/kalagun/cast/speech";
function actor(seed: number) {
  const { root, body } = createSkin(
    neighbourRecipe(look("WI-STREET-" + seed, "walk")),
    "resident",
  );
  const pose = performResident(root, seed);
  pose.reset();
  return { root, body, pose };
}
it.each([0, 0.23, 0.46])(
  "matches the active NPC stride to its source clock at seed %s",
  (seed) => {
    const { root, pose } = actor(seed);
    root.position.set(3, 0, 2);
    for (const speed of [1.27, 2.85, 4.6]) {
      const dt = 1 / 60;
      const samples: number[] = [];
      for (let frame = 0; frame < 110; frame++) {
        pose.update(dt, speed, true, "Stroll");
        if (frame > 32) {
          const feet = ["footL", "footR"].map(
            (n) => root.getObjectByName(n)!.getWorldPosition(new Vector3()).z,
          );
          samples.push(feet[0]! - feet[1]!);
        }
      }
      const name = root.userData.motionTake;
      expect(
        speed < 1.88
          ? ["Stroll", "QuickWalk"]
          : speed < 3.35
            ? ["Walk"]
            : ["Run", "StreetRun"],
      ).toContain(name);
      expect(root.userData.cadenceTake).toBe(name);
      const before = root.userData.takeSeconds;
      pose.update(dt, speed, true, "Stroll");
      expect(
        (root.userData.takeSeconds - before + seconds(name)) % seconds(name),
      ).toBeCloseTo(dt, 4);
      expect(Math.min(...samples)).toBeLessThan(-0.12);
      expect(Math.max(...samples)).toBeGreaterThan(0.12);
      expect(root.position.toArray()).toEqual([3, 0, 2]);
    }
    for (let i = 0; i < 40; i++) pose.update(1 / 60, 0, true, "Stroll");
    expect(["Idle", "Waiting", "Breathe"]).toContain(root.userData.motionTake);
    pose.dispose();
  },
);
it("uses one talk take and restores only the speaker's facial vertices after each phrase", () => {
  const { root, body, pose } = actor(0.46);
  const pos = body.geometry.getAttribute("position");
  const original = Array.from(pos.array);
  const parts = mouths.get(body.geometry)!;
  expect(parts.length).toBeGreaterThan(0);
  let change = 0;
  for (let i = 0; i < 120; i++) {
    pose.update(1 / 60, 0, true, "Talk");
    pose.layer(1 / 60, "Converse");
    for (const p of parts)
      for (let j = p.first; j < p.first + p.count; j++)
        change = Math.max(change, original[j * 3 + 1]! - pos.getY(j));
  }
  expect(change).toBeGreaterThan(0.002);
  expect(change).toBeLessThan(0.012);
  expect(root.userData.motionTake).toBe("Talk");
  expect(root.userData.motionLayer).toBeUndefined();
  for (let i = 0; i < 36; i++) pose.update(1 / 60, 0, true, "Nod");
  expect(Array.from(pos.array)).toEqual(original);
  pose.speech(0.15, true);
  pose.reset();
  expect(Array.from(pos.array)).toEqual(original);
  pose.dispose();
});

it("keeps unsupported hotel and queue idles upright", () => {
  for (const seed of [0, 0.23, 0.46]) {
    const { root, pose } = actor(seed);
    for (let n = 0; n < 125; n++) pose.update(1 / 60, 0, true, "Fold");
    expect(["Idle", "Waiting", "Breathe"]).toContain(root.userData.motionTake);
    const head = root.getObjectByName("head")!.getWorldPosition(new Vector3());
    const foot = root.getObjectByName("footL")!.getWorldPosition(new Vector3());
    expect(head.y - foot.y).toBeGreaterThan(1.15);
    pose.dispose();
  }
});
