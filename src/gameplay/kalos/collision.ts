import { elevation, type XY } from "./roads";
import { Matrix4, Vector3 } from "three";

// Instance centres and yaw come from placement. Sizes are physical metres,
// independent of mesh scale. Missing entries retain legacy collision.
export interface StreetBox {
  version: 1;
  shape: "box";
  size: [number, number, number];
  material: "wood" | "metal" | "masonry";
  layer: "solid";
  walkable: boolean;
  climbable: boolean;
  vaultable: boolean;
}
export function streetBox(material: StreetBox["material"], ...size: StreetBox["size"]): StreetBox {
  if (!size.every(n => Number.isFinite(n) && n > 0)) throw Error("Invalid street collider size");
  return { version: 1, shape: "box", size, material, layer: "solid",
    walkable: false, vaultable: false, climbable: false };
}
export function physicalBox(matrix: Matrix4, spec: StreetBox) {
  const centre = new Vector3().setFromMatrixPosition(matrix);
  const yaw = Math.atan2(matrix.elements[8]!, matrix.elements[10]!);
  return { centre, yaw, size: new Vector3(...spec.size) };
}

// Carry the masonry below the lowest quay. Raise the cap and rails together
// above the highest terrain sample so a hillside cannot swallow the fence.
export function shoreBarrier([x,z]: XY, [u,v]: XY) {
  const span = Math.hypot(u-x, v-z);
  const steps = Math.ceil(span / 2);
  let grade = 0;
  for (let j = 0; j <= steps; j++)
    grade = Math.max(grade, elevation(x+(u-x)*j/steps, z+(v-z)*j/steps));
  return { grade, length: span + 0.25, yaw: Math.atan2(u-x, v-z),
    height: 3.36 + grade, centreY: 1.02 + grade/2 };
}
