import {
  BufferGeometry, Color, Float32BufferAttribute, Matrix3, Matrix4, Uint16BufferAttribute, Vector3,
} from "three";
import type { Material } from "three";
import type { HumanoidRig, Joint } from "./humanoid-rig";

type Weight = readonly [joint: Joint, amount: number];
export type SkinWeights = Joint | ((point: Vector3) => readonly Weight[]);

/** Builds one indexed, two-bone-per-vertex skin with one render group per material. */
export class SkinBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uv: number[] = [];
  private readonly jointIndices: number[] = [];
  private readonly jointWeights: number[] = [];
  private readonly byMaterial = new Map<Material, number[]>();
  private colors?: number[];

  constructor(private readonly rig: HumanoidRig) {}

  append(geometry: BufferGeometry, material: Material, matrix: Matrix4, skin: SkinWeights, tint?: number) {
    const positions = geometry.getAttribute("position");
    const normals = geometry.getAttribute("normal");
    const uv = geometry.getAttribute("uv");
    const normalMatrix = new Matrix3().getNormalMatrix(matrix);
    const point = new Vector3();
    const normal = new Vector3();
    const start = this.positions.length / 3;
    if (tint !== undefined) this.colors ??= Array<number>(start * 3).fill(1);
    const color = this.colors ? new Color(tint ?? 0xffffff) : undefined;
    for (let vertex = 0; vertex < positions.count; vertex++) {
      point.fromBufferAttribute(positions, vertex).applyMatrix4(matrix);
      normal.fromBufferAttribute(normals, vertex).applyNormalMatrix(normalMatrix);
      this.positions.push(point.x, point.y, point.z);
      this.normals.push(normal.x, normal.y, normal.z);
      this.uv.push(uv.getX(vertex), uv.getY(vertex));
      if (color) this.colors!.push(color.r, color.g, color.b);
      const weights = typeof skin === "string" ? [[skin, 1]] as const : skin(point);
      for (let slot = 0; slot < 4; slot++) {
        const influence = weights[slot];
        this.jointIndices.push(influence ? this.rig.index.get(influence[0])! : 0);
        this.jointWeights.push(influence?.[1] ?? 0);
      }
    }
    const group = this.byMaterial.get(material) ?? [];
    const index = geometry.getIndex();
    for (let vertex = 0; vertex < (index?.count ?? positions.count); vertex++) {
      group.push(start + (index?.getX(vertex) ?? vertex));
    }
    this.byMaterial.set(material, group);
    geometry.dispose();
  }

  finish() {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("normal", new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute("uv", new Float32BufferAttribute(this.uv, 2));
    if (this.colors) geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute("skinIndex", new Uint16BufferAttribute(this.jointIndices, 4));
    geometry.setAttribute("skinWeight", new Float32BufferAttribute(this.jointWeights, 4));
    const indices: number[] = [];
    const materials: Material[] = [];
    for (const [material, order] of this.byMaterial) {
      geometry.addGroup(indices.length, order.length, materials.length);
      for (const index of order) indices.push(index);
      materials.push(material);
    }
    geometry.setIndex(indices);
    geometry.computeBoundingSphere();
    return { geometry, materials };
  }
}
