import { Box3, InstancedMesh, Mesh, MeshStandardMaterial, PropertyBinding, SkinnedMesh, Vector3 } from "three";
import type { AnimationClip, Material, Object3D, Texture } from "three";
import { materialTextures } from "../../engine/rendering/dispose-scene";

function readMaterial(material: Material) {
  return material instanceof MeshStandardMaterial ? {
    name: material.name || material.type,
    color: `#${material.color.getHexString()}`,
    roughness: material.roughness,
    metalness: material.metalness,
  } : { name: material.name || material.type };
}

export interface HierarchyItem {
  id: string;
  label: string;
  depth: number;
  materials: ReturnType<typeof readMaterial>[];
}

export function inspectModel(root: Object3D, animations: AnimationClip[]) {
  const bounds = new Box3();
  const textures = new Set<Texture>();
  const bones = new Map<string, string>();
  const invalidSkins: string[] = [];
  const hierarchy: HierarchyItem[] = [];
  let triangles = 0;
  root.updateMatrixWorld(true);

  function visit(node: Object3D, depth: number) {
    if (node.userData.colliderOverlay) return;
    const label = node.name || node.type;
    const surface = node instanceof Mesh ? (Array.isArray(node.material) ? node.material : [node.material]) : [];
    const id = node.userData.componentId as string | undefined;
    hierarchy.push({ id: id ?? node.uuid, label, depth, materials: surface.map(readMaterial) });

    if (node instanceof Mesh) {
      const geometry = node.geometry;
      const positions = geometry.getAttribute("position");
      if (positions) {
        triangles += Math.floor((geometry.index?.count ?? positions.count) / 3) * (node instanceof InstancedMesh ? node.count : 1);
        const bounded = node instanceof InstancedMesh ? node : geometry;
        bounded.computeBoundingBox();
        if (bounded.boundingBox) bounds.union(bounded.boundingBox.clone().applyMatrix4(node.matrixWorld));
      }
      for (const material of surface) for (const texture of materialTextures(material)) textures.add(texture);
      if (node instanceof SkinnedMesh) {
        const skinIndex = geometry.getAttribute("skinIndex");
        const skinWeight = geometry.getAttribute("skinWeight");
        if (!node.skeleton.bones.length || !positions || skinIndex?.count !== positions.count ||
            skinWeight?.count !== positions.count || skinIndex.itemSize !== 4 || skinWeight.itemSize !== 4) {
          invalidSkins.push(label);
        }
        for (const bone of node.skeleton.bones) bones.set(bone.uuid, bone.name || "Unnamed bone");
      }
    }
    for (const child of node.children) visit(child, depth + 1);
  }

  for (const child of root.children) visit(child, 0);
  const dimensions = bounds.getSize(new Vector3()).toArray();
  const textureInfo = [...textures].map((texture) => {
    const image = texture.image as { width?: number; height?: number } | undefined;
    const width = image?.width ?? 0;
    const height = image?.height ?? 0;
    const levels = texture.generateMipmaps ? 4 / 3 : 1;
    return { name: texture.name || "Texture", width, height, bytes: Math.ceil(width * height * 4 * levels) };
  });
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!triangles || dimensions.some((axis) => !Number.isFinite(axis)) || Math.max(...dimensions) < 0.001) {
    errors.push("The model has no usable triangle geometry or finite dimensions.");
  }
  if (triangles > 120_000) errors.push("The model exceeds the 120,000 triangle import limit.");
  else if (triangles > 30_000) warnings.push("Review this model's triangle budget before placing copies in the world.");
  if (Math.max(...dimensions) > 120) errors.push("The model exceeds the 120 m asset dimension limit.");
  if (invalidSkins.length) errors.push(`Skin attributes do not match the skeleton on ${invalidSkins.join(", ")}.`);
  for (const clip of animations) {
    if (!clip.tracks.length || !clip.tracks.every((track) => {
      const target = PropertyBinding.parseTrackName(track.name);
      return track.validate() && Boolean(PropertyBinding.findNode(root, target.nodeName));
    })) errors.push(`Animation ${clip.name || "clip"} has incompatible tracks.`);
  }
  return {
    bounds, dimensions, triangles, textures: textureInfo, hierarchy, bones: [...bones.values()], errors, warnings,
    textureBytes: textureInfo.reduce((sum, texture) => sum + texture.bytes, 0),
  };
}

export type ModelInspection = ReturnType<typeof inspectModel>;
