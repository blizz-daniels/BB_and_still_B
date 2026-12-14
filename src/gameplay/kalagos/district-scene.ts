import {
  CanvasTexture, Color, DirectionalLight, Euler, Fog, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Quaternion, Scene, SRGBColorSpace, Vector3,
} from "three";
import type { BufferGeometry, Texture } from "three";
import { componentGeometry, patternTexture } from "../../engine/assets/procedural-model";
import type { Component, Shape } from "../../engine/assets/asset-definition";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import type { CompiledWorld } from "../../world/compile-world";
import { addRoadSurfaces, appendSurfaceRibbon, makeGround, makeSurface } from "../../world/surface-mesh";
import type { Point } from "../../world/world-blueprint";
import { buildingShell, buildingSites } from "./buildings";
import type { BuildingSite } from "./buildings";
import { crossings, marketQuarter, shopSigns } from "./market-quarter";
import { danfoStops, serviceBay } from "./vehicle-definitions";

interface Part {
  shape: Shape;
  pattern: Component["material"]["pattern"];
  transform: Matrix4;
  color: Color;
}

function addBatches(parent: Group, parts: Part[]) {
  const buckets = new Map<string, Part[]>();
  const geometries = new Map<Shape, BufferGeometry>();
  const materials = new Map<Part["pattern"], MeshStandardMaterial>();
  const position = new Vector3();
  for (const part of parts) {
    position.setFromMatrixPosition(part.transform);
    const key = [Math.floor(position.x / 24), Math.floor(position.z / 24), part.shape, part.pattern].join("/");
    const bucket = buckets.get(key) ?? [];
    bucket.push(part);
    buckets.set(key, bucket);
  }
  for (const bucket of buckets.values()) {
    const { shape, pattern } = bucket[0]!;
    let geometry = geometries.get(shape);
    if (!geometry) {
      geometry = componentGeometry(shape, 8);
      geometries.set(shape, geometry);
    }
    let material = materials.get(pattern);
    if (!material) {
      material = new MeshStandardMaterial({ roughness: 0.92, map: pattern === "None" ? null : patternTexture(pattern) });
      materials.set(pattern, material);
    }
    const mesh = new InstancedMesh(geometry, material, bucket.length);
    for (const [index, part] of bucket.entries()) {
      mesh.setMatrixAt(index, part.transform);
      mesh.setColorAt(index, part.color);
    }
    mesh.computeBoundingSphere();
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}

const shopPaint: Record<string, string> = {
  "coast-print": "#6f9c8a", "kala-tailors": "#d9ae63", "mama-bisi": "#c38261",
};

function buildingPaint(component: Component, placementId: string) {
  if (component.id === "shop-walls") return shopPaint[placementId] ?? component.material.color;
  if (component.id.startsWith("stall-canvas") && component.material.color === "#285840") {
    const index = Number(placementId.slice(placementId.lastIndexOf(":") + 1));
    return ["#38785c", "#c77f35", "#a85342"][index % 3] ?? component.material.color;
  }
  return component.material.color;
}

function addPlacements(compiled: CompiledWorld, physics: PhysicsWorld, sites: BuildingSite[]) {
  const main: Part[] = [];
  const foliage: Part[] = [];
  const up = new Vector3(0, 1, 0);
  const position = new Vector3();
  const rotation = new Quaternion();
  const size = new Vector3();
  const localPosition = new Vector3();
  const localRotation = new Quaternion();
  const localSize = new Vector3();
  const buildings = new Map(sites.map((site) => [site.plan.placement, site.plan]));
  for (const placement of compiled.placements) {
    if (placement.hidden) continue;
    const asset = compiled.assets.get(placement.asset);
    if (!asset) continue;
    const basis = new Matrix4().compose(
      new Vector3(placement.at[0], placement.elevation, placement.at[1]),
      new Quaternion().setFromAxisAngle(up, MathUtils.degToRad(placement.yaw)),
      new Vector3().setScalar(placement.scale),
    );
    const plan = buildings.get(placement.id);
    if (plan) {
      for (const part of buildingShell(plan)) {
        const transform = new Matrix4().makeScale(...part.size).setPosition(...part.position).premultiply(basis);
        main.push({ shape: "Box", pattern: "None", transform, color: new Color(part.color) });
        transform.decompose(position, rotation, size);
        physics.addBox(position, size, rotation);
      }
    }
    for (const component of asset.data.content.components) {
      if (plan?.replacedParts.includes(component.id)) continue;
      const [rx, ry, rz] = component.rotation;
      localPosition.set(...component.position);
      localRotation.setFromEuler(new Euler(MathUtils.degToRad(rx), MathUtils.degToRad(ry), MathUtils.degToRad(rz)));
      const transform = new Matrix4().compose(localPosition, localRotation, localSize.set(...component.size)).premultiply(basis);
      const parts = asset.data.category === "Vegetation" && component.detail ? foliage : main;
      parts.push({ shape: component.shape, pattern: component.material.pattern, transform,
        color: new Color(buildingPaint(component, placement.id)) });
      if (component.collider || component.id === "tree-trunk" || component.id === "shop-awning") {
        transform.decompose(position, rotation, size);
        physics.addBox(position, size, rotation);
        if (component.id === "balcony") {
          // The rail's open silhouette still needs continuous clearance for the shoulder camera.
          position.y += 0.38 * placement.scale;
          size.y = 0.80 * placement.scale;
          physics.addBox(position, size, rotation);
        }
      }
    }
  }
  return { main, foliage };
}

function placeTerrainDetails(root: Group, compiled: CompiledWorld) {
  const gravel: number[] = [];
  const walk: number[] = [];
  const grass: number[] = [];
  const courtyard: number[] = [];
  const crossingPaint: number[] = [];
  const pavementJoints: number[] = [];
  const add = (into: number[], start: Point, end: Point, width: number, lift: number) => {
    appendSurfaceRibbon(into, compiled, start, end, width, lift);
  };
  add(grass, [28.5, -27], [28.5, -7.2], 23, 0.012);
  add(courtyard, [-20.5, -35], [-20.5, -23.5], 42, 0.017);
  add(courtyard, [-20, -16.4], [-20, -5.8], 34, 0.017);
  add(grass, [-19.5, 8], [-19.5, 32.5], 39, 0.013);
  add(courtyard, [28, 7.2], [28, 16], 22, 0.017);

  for (const route of marketQuarter.routes) {
    if (route.id.startsWith("crossing-")) continue;
    const street = route.id.startsWith("south-walk") || route.id.startsWith("north-walk") || route.id.startsWith("traders-sidewalk");
    const coastCrossing = street && Math.abs(route.start[0] - route.end[0]) === 9.5;
    const tradersCrossing = route.id === "market-link-2";
    if (coastCrossing || tradersCrossing) continue;
    add(street ? walk : gravel, route.start, route.end, street ? 1.7 : 2.05, street ? 0.044 : 0.028);
  }

  for (const { across, at: [x, z], width } of crossings) {
    for (let d = -width / 2 + 0.42; d < width / 2 - 0.18; d += 0.80) {
      if (across === "z") add(crossingPaint, [x - 0.99, z + d], [x + 0.99, z + d], 0.35, 0.071);
      else add(crossingPaint, [x + d, z - 0.99], [x + d, z + 0.99], 0.35, 0.071);
    }
  }
  for (let x = -41; x <= 41; x += 2.1) {
    if (Math.abs(x - 10) < 6 || Math.abs(x - 5.25) < 1.2) continue;
    for (const z of [-1, 1]) add(pavementJoints, [x, z * 4.36], [x, z * 6.04], 0.035, 0.056);
  }
  root.add(makeSurface(grass, 0x98a168, 1, 1), makeSurface(courtyard, 0xbc9f75, 1, 2), makeSurface(gravel, 0xd5bd92, 1, 3));
  addRoadSurfaces(root, marketQuarter, compiled, 3.0, 0.040);
  root.add(makeSurface(walk, 0xcfb895, 1, 6), makeSurface(pavementJoints, 0xb6a689, 1, 7),
    makeSurface(crossingPaint, 0xf1e2bb, 1, 9));
}

function addAwnings(parts: Part[], compiled: CompiledWorld) {
  const stripes = [0x65937f, 0x587e5f, 0xc28d50, 0xac624d];
  for (const [index, { at, yaw }] of shopSigns.entries()) {
    const face = new Matrix4().makeRotationY(yaw).setPosition(at[0], compiled.heightAt(at), at[1]);
    for (let stripe = 0; stripe < 11; stripe++) {
      const transform = new Matrix4().makeScale(0.64, 0.055, 1.53).setPosition((stripe - 5) * 0.645, 2.625, 3.06);
      parts.push({
        shape: "Box", pattern: "Corrugated metal", transform: transform.premultiply(face),
        color: new Color(stripe % 2 === 0 ? stripes[index]! : 0xf0dba8),
      });
    }
  }
}

function addLocalSigns(root: Group, compiled: CompiledWorld) {
  for (const sign of shopSigns) {
    const face = document.createElement("canvas");
    face.width = 512;
    face.height = 96;
    const ctx = face.getContext("2d");
    if (!ctx) continue;
    ctx.fillStyle = sign.color;
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = "#e7c66a";
    ctx.lineWidth = 4;
    ctx.strokeRect(7, 7, 498, 82);
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff1cb";
    ctx.font = "900 43px 'Arial Narrow', Arial, sans-serif";
    ctx.fillText(sign.name, 256, 53, 465);
    ctx.fillStyle = "#e7cf8c";
    ctx.font = "700 16px Arial, sans-serif";
    ctx.fillText(sign.sub, 256, 76, 429);
    const map: Texture = new CanvasTexture(face);
    map.colorSpace = SRGBColorSpace;
    const plaque = new Mesh(new PlaneGeometry(6.35, 0.64), new MeshBasicMaterial({ map }));
    const [x, z] = sign.at;
    plaque.position.set(x, compiled.heightAt(sign.at) + 2.94, z + Math.cos(sign.yaw) * 2.685);
    plaque.rotation.y = sign.yaw;
    root.add(plaque);
  }
}

function addTransportSigns(root: Group, compiled: CompiledWorld) {
  const signs = [
    ...danfoStops.map(({ curb, name }) => ({ at: [curb[0], curb[1] + 0.82] as Point, title: "DANFO STOP", caption: name })),
    { at: [serviceBay.at[0], 6.32] as Point, title: "KALA WORKS", caption: "SERVICE BAY" },
  ];
  const support = new MeshStandardMaterial({ color: 0x4e5041 });
  const poleGeometry = componentGeometry("Cylinder", 8);
  for (const { at, title, caption } of signs) {
    const [x, z] = at;
    const y = compiled.heightAt(at);
    const pole = new Mesh(poleGeometry, support);
    pole.scale.set(0.065, 1.62, 0.065);
    pole.position.set(x, y + 0.81, z);
    root.add(pole);
    const face = document.createElement("canvas");
    face.width = 256;
    face.height = 104;
    const ctx = face.getContext("2d");
    if (!ctx) continue;
    ctx.fillStyle = "#e3bd62";
    ctx.fillRect(0, 0, 256, 104);
    ctx.fillStyle = "#253c35";
    ctx.fillRect(5, 5, 246, 94);
    ctx.fillStyle = "#fff0bf";
    ctx.textAlign = "center";
    ctx.font = "900 31px Arial";
    ctx.fillText(title, 128, 46, 235);
    ctx.font = "700 19px Arial";
    ctx.fillText(caption, 128, 77, 232);
    const map = new CanvasTexture(face);
    map.colorSpace = SRGBColorSpace;
    const plaque = new Mesh(new PlaneGeometry(1.42, 0.58), new MeshBasicMaterial({ map }));
    plaque.position.set(x, y + 1.63, z - 0.048);
    plaque.rotation.y = Math.PI;
    root.add(plaque);
  }
}

function addPerimeter(parts: Part[], physics: PhysicsWorld) {
  function box(x: number, y: number, z: number, width: number, height: number, depth: number, color: number) {
    const transform = new Matrix4().makeScale(width, height, depth).setPosition(x, y, z);
    parts.push({ shape: "Box", pattern: "None", color: new Color(color), transform });
  }

  const rotation = new Quaternion();
  for (const x of [-44, 44]) physics.addBox({ x, y: 1.55, z: 0 }, { x: 0.4, y: 4.3, z: 72 }, rotation);
  for (const z of [-36, 36]) physics.addBox({ x: 0, y: 1.55, z }, { x: 88, y: 4.3, z: 0.4 }, rotation);

  for (const z of [-35.85, 35.85]) {
    box(-21, 0.65, z, 45.5, 1.4, 0.34, 0x958579);
    box(29, 0.65, z, 29, 1.4, 0.34, 0x958579);
    box(-21, 1.39, z, 45.5, 0.17, 0.47, 0xc3ad91);
    box(29, 1.39, z, 29, 0.17, 0.47, 0xc3ad91);
  }
  for (const x of [-43.85, 43.85]) {
    box(x, 0.61, 20.2, 0.40, 1.35, 30.7, 0xa79585);
    box(x, 0.61, -12, 0.40, 1.35, 13.0, 0xa79585);
    box(x, 0.61, -30.1, 0.40, 1.35, 11.7, 0xa79585);
  }

  // A lightweight skyline beyond the playable boundary keeps the streets visually connected to Kalagos.
  const palette = [0xc6aa91, 0xa3afa4, 0xc2b69a, 0xaab2a9];
  box(0, -0.22, 0, 145, 0.16, 130, 0xbdab84);
  for (let n = 0; n < 14; n++) {
    const x = -64 + n * 9.6;
    const height = [6, 10.5, 7.2, 11.5, 4.7][n % 5]!;
    const z = -45 - n % 3 * 6;
    box(x, height / 2, z, 6 + n % 3, height, 6, palette[n % 4]!);
    box(x, height + 0.15, z, 6.3 + n % 3, 0.32, 6.28, 0x9a9985);
  }
  for (let n = 0; n < 6; n++) {
    const x = 50 + n % 2 * 3;
    const z = -32 + n * 12.5;
    const height = 4 + n % 3 * 1.7;
    box(x, height / 2, z, 6.5, height, 8.4, palette[(n + 2) % 4]!);
  }
}

export function makeDistrictScene(compiled: CompiledWorld, physics: PhysicsWorld) {
  const scene = new Scene();
  const sky = 0xc1d9d8;
  scene.background = new Color(sky);
  scene.fog = new Fog(sky, 25, 65);
  const ambient = new HemisphereLight(0xfff1d0, 0x96a995, 2.0);
  scene.add(ambient);
  const sun = new DirectionalLight(0xffe5b5, 2.2);
  sun.position.set(-26, 38, 17);
  const shadow = sun.shadow.camera;
  shadow.left = shadow.bottom = -24;
  shadow.right = shadow.top = 24;
  shadow.near = 1;
  shadow.far = 92;
  sun.shadow.bias = -0.00025;
  sun.castShadow = true;
  scene.add(sun, sun.target);

  const terrain = makeGround(marketQuarter, compiled);
  terrain.receiveShadow = true;
  scene.add(terrain);
  physics.addTerrain(new Float32Array(terrain.geometry.getAttribute("position").array),
    new Uint32Array(terrain.geometry.index!.array));
  const surfaces = new Group();
  placeTerrainDetails(surfaces, compiled);
  const bayPaint: number[] = [];
  const [bayX, bayZ] = serviceBay.at;
  for (const z of [bayZ - 0.96, bayZ + 0.96]) {
    appendSurfaceRibbon(bayPaint, compiled, [bayX - 2.25, z], [bayX + 2.25, z], 0.11, 0.077);
  }
  surfaces.add(makeSurface(bayPaint, 0xe3c876, 1, 10));
  scene.add(surfaces);

  const sites = buildingSites(compiled);
  const parts = addPlacements(compiled, physics, sites);
  addPerimeter(parts.main, physics);
  addAwnings(parts.main, compiled);
  const geometry = new Group();
  const foliage = new Group();
  addBatches(geometry, parts.main);
  addBatches(foliage, parts.foliage);
  addLocalSigns(geometry, compiled);
  addTransportSigns(geometry, compiled);
  scene.add(geometry, foliage);
  return { scene, ambient, sun, foliage, sites };
}
