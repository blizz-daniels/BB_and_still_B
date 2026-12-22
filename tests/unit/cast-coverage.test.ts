import { expect, it } from "vitest";
import { Scene, Group, SkinnedMesh, InstancedMesh, CircleGeometry } from "three";
import { neighbours, routine } from "../../src/gameplay/kalagun/neighbours";
import { createCitizen } from "../../src/gameplay/kalagos/citizen-model";
import { defs, road8Driver, streetIdentity } from "../../src/gameplay/kalagun/people";
import { residents } from "../../src/gameplay/kalagos/residents";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
import { newDay } from "../../src/simulation/day";
import { crowdRange, streetLife } from "../../src/gameplay/kalagun/crowd";
import { loadModel } from "../../src/studio/asset-library/model-io";

function check(root: Group) {
  expect(root.userData.rig).toBe("KoK-22");
  expect(root.userData.characterSource).toBe("KoK Character Creator");
  const mesh = root.children[0] as SkinnedMesh;
  expect(mesh.isSkinnedMesh).toBe(true);
  expect(mesh.skeleton.bones.length).toBe(22);
  return mesh;
}
it("uses creator figures for every scheduled pedestrian, trader, Market Quarter citizen and shuttle occupant", () => {
  const cast = [...defs.map(([id, , shirt, style]) => streetIdentity(id, shirt, style)), ...residents, road8Driver];
  for (const person of cast) {
    const a = createCitizen(person, 0.14);
    try {
      check(a.root);
      a.animate(0.17, 1, true);
      expect(a.root.userData.motion).toBe(person === road8Driver ? "Sit" : "Talk");
    } finally {
      a.dispose();
      disposeMeshScene(a.root);
    }
  }
  const rider = createCitizen(neighbours[3]!, 0, "passenger");
  try {
    check(rider.root);
    expect(rider.root.userData.motion).toBe("Sit");
  } finally {
    rider.dispose();
    disposeMeshScene(rider.root);
  }
});
it("keeps each walker on the same rig at distance on every preset, with only ground shadows instanced", () => {
  const d = newDay(),
    actor = neighbours[0]!,
    here = routine(actor, d.minute);
  for (const preset of Object.keys(crowdRange) as (keyof typeof crowdRange)[]) {
    const scene = new Scene(),
      crowd = streetLife(scene, d, preset);
    const find = () => scene.children.find((c) => c.userData.assetId === actor.assetId) as Group;
    try {
      crowd.update(0.15, here);
      const original = find();
      const body = check(original);
      crowd.update(0.15, { ...here, x: here.x + crowdRange[preset][1] - 1 });
      expect(find()).toBe(original);
      expect(body.castShadow).toBe(false);
      expect(scene.children.filter((c) => c.userData.rig)).toHaveLength(crowd.count);
      for (const c of scene.children) if (c instanceof InstancedMesh) expect(c.geometry).toBeInstanceOf(CircleGeometry);
      crowd.update(0.15, here);
      expect(check(find())).toBe(body);
      expect(body.castShadow).toBe(true);
      crowd.update(0.15, { x: 0, z: 0 });
      expect(crowd.count).toBe(0);
    } finally {
      crowd.dispose();
      disposeMeshScene(scene);
    }
  }
}, 20000);
it("exposes the gameplay body, colours and adapted clips in the Asset Library", async () => {
  const n = neighbours[8]!,
    actor = createCitizen(n, 0);
  const entry = await loadModel({ kind: "bundled-model", modelId: n.assetId }, "Full");
  try {
    const live = check(actor.root),
      preview = check(entry.root as Group);
    for (const attr of ["position", "color", "skinIndex", "skinWeight"]) {
      const actual = preview.geometry.getAttribute(attr).array;
      const expected = live.geometry.getAttribute(attr).array;
      expect(actual.length).toBe(expected.length);
      expect(actual.every((v, i) => v === expected[i])).toBe(true);
    }
    expect(entry.metrics.errors).toEqual([]);
    expect(entry.animations.find((t) => t.name === "Walk")?.tracks.some((t) => t.name === "sway.position")).toBe(true);
  } finally {
    actor.dispose();
    disposeMeshScene(actor.root);
    disposeMeshScene(entry.root);
  }
});
