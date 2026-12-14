import {
  AnimationClip, BoxGeometry, ConeGeometry, CylinderGeometry, DataTexture, Euler, Group, MathUtils, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Quaternion, QuaternionKeyframeTrack, SphereGeometry, SRGBColorSpace, Vector3,
} from "three";
import type { Blueprint, Component, Shape } from "./asset-definition";

export type Detail = "Full" | "Reduced";

export function componentGeometry(shape: Shape, segments: number) {
  switch (shape) {
    case "Box": return new BoxGeometry(1, 1, 1);
    case "Cylinder": return new CylinderGeometry(0.5, 0.5, 1, segments);
    case "Cone": return new ConeGeometry(0.5, 1, segments);
    case "Sphere": return new SphereGeometry(0.5, segments, segments / 2);
  }
}

export function patternTexture(pattern: Exclude<Component["material"]["pattern"], "None">) {
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const offset = (y * size + x) * 4;
      const tone = pattern === "Wood" ? 211 + 39 * Math.sin(y * 0.91 + 0.4 * Math.sin(x * 0.5))
        : pattern === "Corrugated metal" ? 225 + 28 * Math.cos(y * Math.PI / 2)
        : (x + y) % 2 ? 214 : 253;
      data.set([tone, tone, tone, 255], offset);
    }
  }
  const texture = new DataTexture(data, size, size);
  texture.name = pattern;
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function buildProceduralModel(name: string, blueprint: Blueprint, detail: Detail, overlays = false) {
  const root = new Group();
  root.name = name;
  const tracks: QuaternionKeyframeTrack[] = [];
  const textures = new Map<Component["material"]["pattern"], DataTexture>();
  const colliders: Mesh[] = [];
  const segments = detail === "Full" ? 16 : 8;

  for (const component of blueprint.components) {
    const part = new Group();
    part.name = component.name;
    part.userData.componentId = component.id;
    part.userData.boxCollider = component.collider;
    const rotation = component.rotation.map(MathUtils.degToRad);
    part.rotation.set(rotation[0]!, rotation[1]!, rotation[2]!);
    const pivot = new Vector3(...(component.motion?.pivot ?? [0, 0, 0]));
    part.position.set(...component.position).add(pivot.clone().applyQuaternion(part.quaternion));
    root.add(part);

    if (detail !== "Reduced" || !component.detail) {
      const { color, roughness, metalness, pattern } = component.material;
      let map = textures.get(pattern);
      if (!map && pattern !== "None") {
        map = patternTexture(pattern);
        textures.set(pattern, map);
      }
      const surface = new MeshStandardMaterial({ color, roughness, metalness, map: map ?? null });
      surface.name = pattern === "None" ? "Paint" : pattern;
      const mesh = new Mesh(componentGeometry(component.shape, segments), surface);
      mesh.name = `${component.name} mesh`;
      mesh.scale.set(...component.size);
      mesh.position.copy(pivot).negate();
      part.add(mesh);
    }

    if (component.collider && overlays) {
      const box = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({
        color: 0xa2f2bc, wireframe: true, depthTest: false,
      }));
      box.scale.set(...component.size).multiplyScalar(1.015);
      box.position.copy(pivot).negate();
      box.visible = false;
      box.renderOrder = 5;
      box.userData.colliderOverlay = true;
      part.add(box);
      colliders.push(box);
    }

    if (component.motion) {
      const angle = MathUtils.degToRad(component.motion.degrees);
      const from = part.quaternion.toArray();
      const axis = component.motion.axis;
      const swing = new Quaternion().setFromEuler(new Euler(axis === "X" ? angle : 0, axis === "Y" ? angle : 0, axis === "Z" ? angle : 0));
      tracks.push(new QuaternionKeyframeTrack(
        `${part.uuid}.quaternion`, [0, 1.15, 2.3], [...from, ...part.quaternion.clone().multiply(swing).toArray(), ...from],
      ));
    }
  }

  const animations = tracks.length ? [new AnimationClip("Swing test", 2.3, tracks)] : [];
  return { root, animations, colliders };
}
