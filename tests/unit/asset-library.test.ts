import { AnimationMixer } from "three";
import { describe, expect, it } from "vitest";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
import { newComponent, readArchive, validateDefinition } from "../../src/studio/asset-library/asset-definition";
import type { AssetData } from "../../src/studio/asset-library/asset-definition";
import { AssetRegistry, latest } from "../../src/studio/asset-library/asset-registry";
import { validateGlbContainer } from "../../src/studio/asset-library/glb-container";
import { inspectModel } from "../../src/studio/asset-library/model-inspection";
import { validateFullModel } from "../../src/studio/asset-library/model-io";
import { buildProceduralModel } from "../../src/studio/asset-library/procedural-model";
import { starterAssets } from "../../src/studio/asset-library/starter-assets";
import { glb } from "../fixtures/glb";

const asset: AssetData = {
  name: "Fixture", category: "Prop", source: "Project", license: "Project use",
  content: { kind: "procedural", components: [newComponent("fixture")] },
};

function memoryRegistry(initial?: unknown) {
  let value = initial;
  return new AssetRegistry({
    async read() { return structuredClone(value); },
    async update(_key, change) {
      const result = change(structuredClone(value));
      value = structuredClone(result);
      return result;
    },
  }, starterAssets, new Set(["ui.kala-state-lion"]), () => new Date("2026-12-12T12:00:00Z"));
}

describe("asset definitions", () => {
  it("rejects duplicate IDs, invalid dimensions and missing licensing", () => {
    const errors = validateDefinition({
      ...asset, license: "",
      content: { kind: "procedural", components: [newComponent("shared"), { ...newComponent("shared"), size: [0, 1, 1] }] },
    });
    expect(errors).toEqual(expect.arrayContaining([
      expect.stringContaining("licensing"), expect.stringContaining("unique ID"), expect.stringContaining("dimensions"),
    ]));
  });

  it("reads a versioned blueprint and preserves its stable ID", () => {
    const archive = { format: "bb-asset", version: 1, id: "PROP-FIXTURE-001", data: asset };
    expect(readArchive(JSON.parse(JSON.stringify(archive)))).toEqual(archive);
    expect(() => readArchive({ ...archive, version: 3 })).toThrow("version 1");
  });
});

describe("asset registry", () => {
  it("saves revisions and restores an earlier version as a new revision", async () => {
    const registry = memoryRegistry();
    const [starter] = starterAssets;
    if (!starter) throw new Error("Missing starter asset");
    await registry.commit(starter.id, { ...latest(starter).data, name: "Modified" }, 1);
    await registry.commit(starter.id, latest(starter).data, 2, 1);
    const entry = (await registry.list()).find((item) => item.id === starter.id);
    expect(entry?.revisions.map(({ data, restoredFrom }) => [data.name, restoredFrom])).toEqual([
      [latest(starter).data.name, undefined], ["Modified", undefined], [latest(starter).data.name, 1],
    ]);
  });

  it("rejects stale writes and preserves reserved image IDs", async () => {
    const registry = memoryRegistry();
    await registry.commit("user.fixture", asset, 0);
    await expect(registry.commit("user.fixture", { ...asset, name: "Stale" }, 0)).rejects.toThrow("changed");
    await expect(registry.commit("ui.kala-state-lion", asset, 0)).rejects.toThrow("reserved");
    expect((await registry.list()).find((entry) => entry.id === "user.fixture")?.revisions).toHaveLength(1);
  });

  it("reports unknown stored versions instead of overwriting them", async () => {
    const registry = memoryRegistry({ version: 99, assets: [] });
    await expect(registry.list()).rejects.toThrow("unsupported");
    await expect(registry.commit("user.fixture", asset, 0)).rejects.toThrow("unsupported");
  });
});

describe("asset geometry", () => {
  it("reduces the actual triangle count while keeping declared colliders", () => {
    const data = latest(starterAssets[0]!).data;
    if (data.content.kind !== "procedural") throw new Error("Expected procedural model");
    const full = buildProceduralModel(data.name, data.content, "Full", true);
    const reduced = buildProceduralModel(data.name, data.content, "Reduced", true);
    try {
      const first = inspectModel(full.root, full.animations);
      const second = inspectModel(reduced.root, reduced.animations);
      expect(first.errors).toEqual([]);
      expect(first.triangles).toBeGreaterThan(second.triangles);
      expect(first.textures).toHaveLength(2);
      expect(full.colliders.length).toBeGreaterThan(0);
      expect(reduced.colliders).toHaveLength(full.colliders.length);
    } finally {
      disposeMeshScene(full.root);
      disposeMeshScene(reduced.root);
    }
  });

  it("animates the barrier component around its declared pivot", () => {
    const data = latest(starterAssets[2]!).data;
    if (data.content.kind !== "procedural") throw new Error("Expected procedural model");
    const model = buildProceduralModel(data.name, data.content, "Full");
    const [clip] = model.animations;
    const arm = model.root.children.find((part) => part.userData.componentId === "gate-arm");
    if (!clip || !arm) throw new Error("Missing gate clip or component");
    try {
      const mixer = new AnimationMixer(model.root);
      mixer.clipAction(clip).play();
      mixer.update(1.15);
      expect(arm.rotation.z).toBeCloseTo(52 * Math.PI / 180);
      expect(arm.position.x).toBeCloseTo(-0.94);
      expect(inspectModel(model.root, model.animations).errors).toEqual([]);
    } finally {
      disposeMeshScene(model.root);
    }
  });

  it("rejects an oversized assembled model even when each component fits", async () => {
    await expect(validateFullModel({ kind: "procedural", components: [
      { ...newComponent("left"), size: [29, 1, 1], position: [-49, 0, 0] },
      { ...newComponent("right"), size: [29, 1, 1], position: [49, 0, 0] },
    ] })).rejects.toThrow("120 m asset dimension");
  });
});

it("rejects malformed GLBs and external resources before loading", () => {
  const base = { asset: { version: "2.0" }, scenes: [{}], buffers: [{ byteLength: 0 }] };
  expect(() => validateGlbContainer(new ArrayBuffer(32))).toThrow("glTF 2.0 binary");
  expect(() => validateGlbContainer(glb({ ...base, buffers: [{ byteLength: 0, uri: "buffer.bin" }] }))).toThrow("embedded");
  expect(() => validateGlbContainer(glb({ ...base, images: [{ uri: "pic.png" }] }))).toThrow("embedded");
  expect(() => validateGlbContainer(glb({ ...base, nodes: [{ children: [0] }] }))).toThrow("circular");
  expect(() => validateGlbContainer(glb({ ...base, extensionsRequired: ["MSFT_lod"] }))).toThrow("required GLB extension");
});
