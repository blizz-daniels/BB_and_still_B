// Adapted from loft, cloth, piping and torso in Tyron's tools/build-nexus-characters.mjs
// (14a5022). Kala draws toward -Z. Use its indexed skin builder, articulated wrists and UVs.
import {
  BufferGeometry,
  CatmullRomCurve3,
  Float32BufferAttribute,
  Matrix4,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  type Material,
} from "three";
import type { SkinBuilder, SkinWeights } from "./skin-builder";

type Point = readonly [number, number, number];
type Ring = readonly [y: number, halfWidth: number, depth: number, z?: number, x?: number];
type Finish = Material | number;

export const torsoWeights: SkinWeights = ({ y }) => {
  const amount = Math.max(0, Math.min(1, (y - 0.96) / 0.33));
  const t = amount * amount * (3 - 2 * amount);
  return [
    ["pelvis", 1 - t],
    ["chest", t],
  ];
};

export function tailor(skin: SkinBuilder, dye: Material) {
  const identity = new Matrix4();
  function add(geometry: BufferGeometry, color: Finish, weights: SkinWeights) {
    const tinted = typeof color === "number";
    skin.append(geometry, tinted ? dye : color, identity, weights, tinted ? color : undefined);
  }
  function loft(rings: readonly Ring[], color: Finish, weights: SkinWeights, sides = 12, opening = 0) {
    const points = [],
      uv = [],
      indices = [];
    for (const [row, [y, w, d, z = 0, x = 0]] of rings.entries()) {
      for (let i = 0; i <= sides; i++) {
        const a = Math.PI + opening + (i / sides) * (Math.PI * 2 - 2 * opening);
        points.push(x + Math.sin(a) * w, y, z + Math.cos(a) * d);
        uv.push(i / sides, (y - rings[0]![0]) / (rings.at(-1)![0] - rings[0]![0]));
        if (row && i < sides) {
          const a = (row - 1) * (sides + 1) + i,
            b = a + sides + 1;
          indices.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    }
    if (!opening)
      for (let i = 1; i < sides - 1; i++) {
        const top = (rings.length - 1) * (sides + 1);
        indices.push(0, i + 1, i, top, top + i, top + i + 1);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    if (!opening) {
      const normal = g.getAttribute("normal");
      for (let i = 0; i < rings.length; i++) {
        const a = i * (sides + 1),
          b = a + sides;
        const n = new Vector3()
          .fromBufferAttribute(normal, a)
          .add(new Vector3().fromBufferAttribute(normal, b))
          .normalize();
        normal.setXYZ(a, n.x, n.y, n.z);
        normal.setXYZ(b, n.x, n.y, n.z);
      }
    }
    add(g, color, weights);
  }
  function cloth(corners: Point[], color: Finish, weights: SkinWeights, thickness = 0.005) {
    const center = new Vector3();
    for (const p of corners) center.add(new Vector3(...p));
    center.divideScalar(corners.length);
    center.z -= thickness;
    const points: number[] = [],
      uv: number[] = [];
    for (let i = 0; i < corners.length; i++) {
      const a = corners[i]!,
        b = corners[(i + 1) % corners.length]!;
      const both = [center.toArray(), a, b, center.toArray(), b, a];
      for (const p of both) {
        points.push(...p);
        uv.push(0.5 + p[0]!, p[1]!);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(points, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    add(g, color, weights);
  }
  function piping(path: Point[], radius: number, color: Finish, weights: SkinWeights) {
    const curve = new CatmullRomCurve3(path.map((p) => new Vector3(...p)));
    add(new TubeGeometry(curve, (path.length - 1) * 3, radius, 5), color, weights);
  }
  function oval(at: Point, size: Point, color: Finish, weights: SkinWeights, sides = 8) {
    add(new SphereGeometry(1, sides, 5).scale(...size).translate(...at), color, weights);
  }
  return { loft, cloth, piping, oval };
}
