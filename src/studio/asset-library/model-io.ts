import { LoadingManager } from "three";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import type { AssetData, GlbSource } from "../../engine/assets/asset-definition";
import { validateGlbContainer } from "./glb-container";
import { inspectModel } from "./model-inspection";
import { buildProceduralModel } from "../../engine/assets/procedural-model";
import type { Detail } from "../../engine/assets/procedural-model";

export async function loadModel(content: AssetData["content"], detail: Detail) {
  if (content.kind === "procedural") {
    const model = buildProceduralModel("Asset", content, detail, true);
    return { ...model, metrics: inspectModel(model.root, model.animations) };
  }
  return readGlb(content);
}

export async function validateFullModel(content: AssetData["content"]): Promise<void> {
  const model = await loadModel(content, "Full");
  try {
    if (model.metrics.errors.length) throw new Error(model.metrics.errors.join(" "));
  } finally {
    disposeMeshScene(model.root);
  }
}

export async function readGlb(source: GlbSource) {
  const bytes = await source.bytes.arrayBuffer();
  validateGlbContainer(bytes);
  const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
  const manager = new LoadingManager();
  manager.setURLModifier((url) => {
    if (url.startsWith("blob:")) return url;
    throw new Error("External resources are unavailable in the Asset Library.");
  });
  const gltf = await new GLTFLoader(manager).parseAsync(bytes, "");
  try {
    const metrics = inspectModel(gltf.scene, gltf.animations);
    if (metrics.errors.length) throw new Error(metrics.errors.join(" "));
    return { root: gltf.scene, animations: gltf.animations, colliders: [], metrics };
  } catch (error) {
    disposeMeshScene(gltf.scene);
    throw error;
  }
}

export async function exportGlb(id: string, asset: AssetData): Promise<Blob> {
  if (asset.content.kind === "glb") return asset.content.bytes;
  const model = buildProceduralModel(asset.name, asset.content, "Full");
  try {
    const { errors } = inspectModel(model.root, model.animations);
    if (errors.length) throw new Error(errors.join(" "));
    model.root.userData.bbAssetId = id;
    const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");
    const contents = await new GLTFExporter().parseAsync(model.root, { binary: true, animations: model.animations });
    if (!(contents instanceof ArrayBuffer)) throw new Error("The GLB exporter did not return binary data.");
    validateGlbContainer(contents);
    return new Blob([contents], { type: "model/gltf-binary" });
  } finally {
    disposeMeshScene(model.root);
  }
}
