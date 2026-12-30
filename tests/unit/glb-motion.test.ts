import { expect, it } from "vitest";
import { SkinnedMesh, Vector3 } from "three";
import { kalaMotion } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
import { createGripSolver } from "../../src/gameplay/characters/grips";
import {
  createHumanoidRig,
  humanoidJoints,
} from "../../src/gameplay/characters/humanoid-rig";
import {
  animateProtagonist,
  gestures,
  sharedLocomotion,
} from "../../src/gameplay/characters/locomotion";
import { adapt } from "../../src/gameplay/kalagun/cast/performance";
import {
  handArticulation,
  protagonistGestures,
  protagonistLocomotion,
} from "../../src/gameplay/characters/protagonist-hands";
import { createCitizen } from "../../src/gameplay/kalagos/citizen-model";
import { defs, streetIdentity } from "../../src/gameplay/kalagun/people";

it("maps the twelve GLB motions by role and keeps Rapier in control of world movement", () => {
  const clips = Object.values({ ...sharedLocomotion, ...gestures });
  for (const clip of clips)
    expect(kalaMotion.sources[clip.name]?.length).toBeGreaterThan(0);
  expect(clips).toHaveLength(12);
  for (const clip of clips) {
    expect(clip.validate()).toBe(true);
    const [root, ...rotations] = clip.tracks;
    expect(root!.name).toBe("pelvis.position");
    for (let i = 0; i < root!.values.length; i += 3) {
      if (Math.hypot(root!.values[i]!, root!.values[i + 2]!) > 0.13)
        throw Error(clip.name + " root drift");
    }
    expect(rotations.map((track) => track.name)).toEqual(
      humanoidJoints.map(([j]) => j + ".quaternion"),
    );
    let maxError = 0;
    for (const track of rotations)
      for (let i = 0; i < track.values.length; i += 4) {
        maxError = Math.max(
          maxError,
          Math.abs(1 - Math.hypot(...track.values.subarray(i, i + 4))),
        );
      }
    expect(maxError).toBeLessThan(0.000001);
  }
  for (const clip of Object.values({
    ...protagonistLocomotion,
    ...protagonistGestures,
  })) {
    expect(clip.tracks).toHaveLength(48);
  }
});

it("aligns hand positions across standing gestures on the smaller rig", () => {
  const rig = createHumanoidRig(1);
  const animation = animateProtagonist(rig.root);
  animation.reset();
  for (const stance of ["Formal", "Fold", "Stroll", "Talk", "Fold"] as const) {
    animation.update(0.4, 1, true, stance);
    const left = rig.position("handL"),
      right = rig.position("handR");
    if (stance === "Fold") {
      expect(left.distanceTo(right)).toBeLessThan(0.15);
      expect(left.z).toBeLessThan(-0.14);
    } else if (stance === "Talk") {
      expect(left.z).toBeLessThan(-0.2);
    } else {
      expect(left.x).toBeLessThan(-0.18);
      expect(right.x).toBeGreaterThan(0.18);
      expect(left.y).toBeLessThan(1.02);
    }
  }
  animation.dispose();
});

it("samples the same stride as the audio clock and leaves room for running flight", () => {
  const rig = createHumanoidRig(1);
  const a = animateProtagonist(rig.root);
  for (const speed of [2.7, 5.3]) {
    a.update(0.28, speed, true, undefined, 0);
    expect(rig.position("footL").z).toBeLessThan(rig.position("footR").z);
    const duration = sharedLocomotion[speed === 2.7 ? "Walk" : "Run"].duration;
    a.update(duration * 0.32, speed, true, undefined, 0.32);
    expect(rig.root.position.y).toBeGreaterThan(0.87);
    a.update(duration * 0.18, speed, true, undefined, 0.5);
    expect(rig.position("footL").z).toBeGreaterThan(rig.position("footR").z);
  }
  a.dispose();
});

it("holds both hands to the order, trolley and wheel and releases the grip between frames", () => {
  for (const width of [0.95, 1.05]) {
    const rig = createHumanoidRig(width);
    const hands = createGripSolver(rig);
    const a = animateProtagonist(rig.root);
    a.reset();
    for (const kind of ["parcel", "wheel", "cart"] as const) {
      for (let i = 0; i < 24; i++) {
        a.update(
          0.1,
          kind === "wheel" ? 0 : 2.7,
          true,
          kind === "parcel" ? "Carry" : kind === "wheel" ? "Sit" : undefined,
          i / 24,
        );
        const original = rig.position("handL");
        hands.apply(kind);
        for (const side of ["L", "R"] as const) {
          const sign = side === "L" ? -1 : 1;
          const wrist = rig.position(`hand${side}`);
          const expected =
            kind === "wheel"
              ? new Vector3(sign * 0.163, 1.19, -0.319)
              : kind === "parcel"
                ? new Vector3(sign * 0.209, 1.109, -0.254)
                : new Vector3(sign * 0.245, 1.147, 0.213);
          expect(wrist.distanceTo(expected), kind + " at " + i).toBeLessThan(
            0.025,
          );
        }
        hands.release();
        expect(rig.position("handL").distanceTo(original)).toBeLessThan(1e-6);
      }
    }
    a.dispose();
  }
});

it("uses one skinned draw per resident and distinct silhouettes for shop, garage and dispatch", () => {
  const actors = defs
    .slice(0, 3)
    .map(([name, , color, style]) =>
      createCitizen(streetIdentity(name, color, style), 0),
    );
  const vertices = new Set<number>();
  for (const a of actors) {
    const mesh = a.root.children[0] as SkinnedMesh;
    expect(mesh.isSkinnedMesh).toBe(true);
    expect(mesh.skeleton.bones).toHaveLength(22);
    expect(a.root.userData.rig).toBe("KoK-22");
    expect(mesh.geometry.groups).toHaveLength(0);
    expect(mesh.geometry.getAttribute("color").count).toBe(
      mesh.geometry.getAttribute("position").count,
    );
    vertices.add(mesh.geometry.getAttribute("position").count);
    a.animate(0.25, 0, true);
    expect(a.root.userData.motion).toBe("Talk");
    a.animate(0.25, 1.15, false);
    expect(a.root.userData.motion).toBe("Stroll");
    a.dispose();
    disposeMeshScene(a.root);
  }
  expect(vertices.size).toBe(3);
});

it("exports the GLB body and the 30 studio finger channels together", () => {
  for (const clip of [
    ...Object.values(protagonistLocomotion),
    ...Object.values(protagonistGestures),
    handArticulation,
  ]) {
    const exported = adapt(clip);
    expect(exported.tracks).toHaveLength(53);
    expect(exported.tracks[0]!.name).toBe("sway.position");
    expect(exported.validate()).toBe(true);
    if (clip === handArticulation) {
      expect(exported.tracks[0]!.times[1]).toBeCloseTo(1 / 24, 5);
      expect(exported.duration).toBeCloseTo(3.2);
    }
  }
});
