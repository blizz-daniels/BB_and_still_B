import {exterior} from '../kalos/models/facades';
import type { VehicleSpec } from "../vehicles/handling";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import type { XZ } from "../../world/kalagun";

export async function loadPack() {
  const loader = new GLTFLoader();
  async function metadata<T>(id: string) {
    const response = await fetch("./kalagun/" + id + ".json");
    if (!response.ok) throw Error(id + " metadata missing");
    return (await response.json()) as T;
  }
  async function blueprint(id: string) {
    const data = await metadata<{
      version: string;
      models: { complete: string };
      floors: { dimensions: { width: number; depth: number } }[];
    }>(id + ".kok-building");
    if (data.version !== "1.0.0" || data.models.complete !== id + ".glb" || !data.floors[0])
      throw Error("Incompatible building pack • " + id);
    return data.floors[0].dimensions;
  }
  const [models, flatSize, shopSize, busData, carData] = await Promise.all([
    Promise.all(
      ["kalagun-demo", "corner-grocer", "fleet-08-minibus", "fleet-01-hatchback"].map(async (name) => {
        const model = await loader.loadAsync("./kalagun/" + name + ".glb");
        return model.scene;
      }),
    ),
    blueprint("kalagun-demo"),
    blueprint("corner-grocer"),
    metadata<VehicleData>("fleet-08-minibus"),
    metadata<VehicleData>("fleet-01-hatchback"),
  ]);
  return {
    flatSize,
    shopSize,
    busData,
    carData,
    flat: models[0]!,
    grocer: models[1]!,
    bus: models[2]!,
    car: models[3]!,
  };
}
export type Pack = Awaited<ReturnType<typeof loadPack>>;
export function box(
  parent: T.Object3D,
  color: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  yaw = 0,
) {
  const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color }));
  m.position.set(x, y, z);
  m.rotation.y = yaw;
  parent.add(m);
  return m;
}
export function group(parent: T.Object3D, p: XZ, yaw = 0, y = 0) {
  const g = new T.Group();
  g.position.set(p.x, y, p.z);
  g.rotation.y = yaw;
  parent.add(g);
  return g;
}
export function solid(physics: PhysicsWorld, p: XZ, y: number, w: number, h: number, d: number, yaw = 0, pitch = 0) {
  return physics.addBox(
    { x: p.x, y, z: p.z },
    { x: w, y: h, z: d },
    new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, "YXZ")),
  );
}
export function sign(
  parent: T.Object3D,
  words: string,
  caption: string,
  x: number,
  y: number,
  z: number,
  width: number,
  yaw = 0,
  color = "#08644b",
) {
  const c = document.createElement("canvas");
  c.width = width < 4.5 ? 384 : 768;
  c.height = (c.width * 180) / 768;
  const ctx = c.getContext("2d")!;
  ctx.scale(c.width / 768, c.width / 768);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 768, 180);
  ctx.strokeStyle = "#f6d176";
  ctx.lineWidth = 6;
  ctx.strokeRect(7, 7, 754, 166);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff3d4";
  ctx.font = "900 82px sans-serif";
  ctx.fillText(words, 384, 98, 720);
  ctx.fillStyle = "#ffdc85";
  ctx.font = "bold 35px sans-serif";
  ctx.fillText(caption, 384, 149, 712);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, (width * 180) / 768),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  mesh.material.name = "Enamel sign";
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  parent.add(mesh);
  return mesh;
}
// Bake immutable subtrees into a single vertex-coloured batch. Keep hinge, wheel and seat roots separate.
export function batch(root: T.Object3D, keepSource = false) {
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const inv = root.matrixWorld.clone();
  root.updateWorldMatrix(true, true);
  inv.copy(root.matrixWorld).invert();
  const matrix = new T.Matrix4(),
    nm = new T.Matrix3(),
    v = new T.Vector3(),
    color = new T.Color();
  root.traverseVisible((m) => {
    if (!(m instanceof T.Mesh)) return;
    matrix.multiplyMatrices(inv, m.matrixWorld);
    nm.getNormalMatrix(matrix);
    const g = m.geometry as T.BufferGeometry;
    const pos = g.getAttribute("position"),
      normal = g.getAttribute("normal"),
      tint = g.getAttribute("color");
    const base = positions.length / 3;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if (mat.transparent && mat.opacity < 0.45) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(matrix);
      positions.push(v.x, v.y, v.z);
      if (normal) v.fromBufferAttribute(normal, i).applyNormalMatrix(nm);
      else v.set(0, 1, 0);
      normals.push(v.x, v.y, v.z);
      color.copy(mat.color);
      if (tint) color.multiply(new T.Color().fromBufferAttribute(tint as T.BufferAttribute, i));
      colors.push(color.r, color.g, color.b);
    }
    for (let i = 0; i < (g.index?.count ?? pos.count); i++) indices.push(base + (g.index?.getX(i) ?? i));
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.castShadow = mesh.receiveShadow = true;
  if (!keepSource) disposeMeshScene(root);
  root.add(mesh);
  return mesh;
}
export interface VehicleData extends VehicleSpec {
  doors: { nodeName: string; openAngleDegrees: number; openDistance: number }[];
  seats: { occupantPosition: [number, number, number] }[];
  interactionPoints: { position: [number, number, number] }[];
}

export function finishLot(group:T.Group,w:number,d:number,h:number,k:number,x=w/2,z=d/2){
 exterior({add:(a,y,b,W,H,D,c)=>box(group,Number('0x'+c.slice(1)),a,y,b,W,H,D)},w,d,h,k,'haven',x,z);
}
