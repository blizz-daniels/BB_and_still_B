import { it, expect } from "vitest";
import {
  createLead,
  createSkin,
  neighbourRecipe,
  boneNames,
} from "../../src/gameplay/kalagun/cast/model";
import {
  hasPerformance,
  perform,
} from "../../src/gameplay/kalagun/cast/performance";
import {
  requiredTakes,
  sourceJoints,
  validatePack,
} from "../../src/gameplay/kalagun/cast/motion-pack";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { neighbours } from "../../src/gameplay/kalagun/neighbours";

it("rejects wrong rigs, missing takes, malformed frames and unnormalised rotations", () => {
  const pack = {
    version: 1,
    bones: sourceJoints.slice(),
    clips: {} as Record<
      string,
      { length: number; frames: number; keys: string }
    >,
  };
  pack.bones.reverse();
  expect(() => validatePack(pack)).toThrow(/joint order/);
  pack.bones.reverse();
  expect(() => validatePack(pack)).toThrow(/Missing/);
  for (const name of requiredTakes)
    pack.clips[name] = { frames: 1, length: 1, keys: "" };
  expect(() => validatePack(pack)).toThrow(/frame size/);
  pack.clips.Idle!.keys = btoa("\0".repeat(364));
  expect(() => validatePack(pack)).toThrow(/rotation/);
});
it("samples every recovered action on both leads and a citizen without moving the physics root", () => {
  if (process.env.EXPECT_KOK_PACK)
    expect(hasPerformance).toBe(process.env.EXPECT_KOK_PACK === "1");
  const models = [
    createLead("charles", defaultWardrobe.charles),
    createLead("reggie", defaultWardrobe.reggie),
    createSkin(neighbourRecipe(neighbours[0]!), "Tester"),
  ];
  for (const { root, body } of models) {
    const seen = new Set<string>();
    root.position.set(1, 2, 3);
    for (const off of [0, 1.5]) {
      const actor = perform(root, off, 0.46);
      const sample = (speed = 0, ground = true) => {
        for (let i = 0; i < 18; i++) {
          actor.update(1 / 60, speed, ground);
          seen.add(root.userData.motion);
          root.updateMatrixWorld(true);
          for (const name of boneNames) {
            const bone = body.skeleton.getBoneByName(name)!;
            if (
              !bone.matrixWorld.elements.every(Number.isFinite) ||
              Math.abs(bone.quaternion.lengthSq() - 1) > 0.002
            )
              throw Error(root.userData.motion + " " + name);
          }
        }
      };
      actor.reset();
      sample();
      for (const speed of [1.4, 2.7, 5.3]) sample(speed);
      sample(3, false);
      sample();
      for (const take of [
        "TurnL",
        "TurnR",
        "BankL",
        "BankR",
        "Stop",
        "Brace",
        "Flinch",
        "Down",
        "Rise",
      ] as const) {
        actor.reset();
        actor.react(take);
        sample();
      }
      actor.dispose();
    }
    expect(root.position.toArray()).toEqual([1, 2, 3]);
    expect([...seen]).toEqual(
      expect.arrayContaining(
        requiredTakes.filter((n) => hasPerformance || n !== "Breathe"),
      ),
    );
    body.geometry.dispose();
    body.material.dispose();
    body.skeleton.dispose();
  }
});
