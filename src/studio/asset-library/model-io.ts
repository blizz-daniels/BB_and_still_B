import { LoadingManager, Vector3 } from "three";
import type { AnimationClip, Object3D } from "three";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import type { AssetData, GlbSource } from "../../engine/assets/asset-definition";
import { validateGlbContainer } from "./glb-container";
import { inspectModel } from "./model-inspection";
import { buildProceduralModel } from "../../engine/assets/procedural-model";
import type { Detail } from "../../engine/assets/procedural-model";
import type { Appearance, ProtagonistId } from "../../gameplay/characters/protagonist-definitions";
import { vehicleModels } from "../../gameplay/kalagos/vehicle-definitions";

interface LoadedModel {
  root: Object3D;
  animations: AnimationClip[];
  colliders: Object3D[];
  metrics: ReturnType<typeof inspectModel>;
  character?: { id: ProtagonistId; dress(appearance: Appearance): void; portrait: Vector3 };
}

export async function loadModel(content: AssetData["content"], detail: Detail): Promise<LoadedModel> {
  if (content.kind === "procedural") {
    const model = buildProceduralModel("Asset", content, detail, true);
    return { ...model, metrics: inspectModel(model.root, model.animations) };
  }
  if (content.kind === "bundled-model") {
    if(content.modelId.startsWith("CHR-KALAGUN-")){
      const [{neighbours},{createSkin,neighbourRecipe},{sharedLocomotion,gestures},{adapt}]=await Promise.all([
        import("../../gameplay/kalagun/neighbours"),import("../../gameplay/kalagun/cast/model"),
        import("../../gameplay/characters/locomotion"),import("../../gameplay/kalagun/cast/performance")
      ]);
      const n=neighbours.find(n=>n.assetId===content.modelId);
      if(!n) throw Error("Missing resident");
      const {root}=createSkin(neighbourRecipe(n),n.name);
      root.userData.assetId=n.assetId;
      root.updateMatrixWorld(true);
      const animations=Object.values({...sharedLocomotion,...gestures}).map(adapt);
      return {root,animations,colliders:[],metrics:inspectModel(root,animations)};
    }
    const vehicle = Object.values(vehicleModels).find((entry) => entry.assetId === content.modelId);
    if (vehicle) {
      const { buildVehicle } = await import("../../gameplay/vehicles/vehicle-model");
      const { body: root } = buildVehicle(vehicle.kind, vehicle.color);
      root.name = vehicle.name;
      return { root, animations: [], colliders: [], metrics: inspectModel(root, []) };
    }
    const { defaultWardrobe, protagonistIds, protagonists } = await import("../../gameplay/characters/protagonist-definitions");
    const id = protagonistIds.find((key) => protagonists[key].assetId === content.modelId);
    if (!id) throw new Error("This bundled model is unavailable.");
    const [{ createProtagonistModel }, { handArticulation, protagonistGestures, protagonistLocomotion },{adapt}] = await Promise.all([
      import("../../gameplay/characters/protagonist-model"), import("../../gameplay/characters/protagonist-hands"),import("../../gameplay/kalagun/cast/performance"),
    ]);
    const { root, dress } = createProtagonistModel(id, defaultWardrobe[id]);
    const animations = [...Object.values(protagonistLocomotion), ...Object.values(protagonistGestures), handArticulation].map(adapt);
    return {
      root, animations, colliders: [], metrics: inspectModel(root, animations),
      character: { id, dress, portrait: new Vector3(0, 1.66 * root.scale.y, 0) },
    };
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
  const model = asset.content.kind === "procedural"
    ? buildProceduralModel(asset.name, asset.content, "Full")
    : await loadModel(asset.content, "Full");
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
