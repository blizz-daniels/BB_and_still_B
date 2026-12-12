import { newComponent } from "./asset-definition";
import type { AssetData, AssetEntry, Component, Shape, Vector } from "./asset-definition";

function piece(
  id: string, name: string, size: Vector, position: Vector, color: string,
  options: { shape?: Shape; pattern?: Component["material"]["pattern"]; collider?: boolean; detail?: boolean } = {},
): Component {
  const component = newComponent(id, options.shape);
  return {
    ...component, name, size, position,
    material: { ...component.material, color, pattern: options.pattern ?? "None" },
    collider: options.collider ?? false, detail: options.detail ?? false,
  };
}

function original(id: string, name: string, category: AssetData["category"], components: Component[]): AssetEntry {
  return { id, revisions: [{ number: 1, data: {
    name, category, source: "Original BB and Still B procedural model", license: "BB and Still B project use",
    content: { kind: "procedural", components },
  } }] };
}

const wood = "#aa7045";
const forest = "#285840";
const cream = "#e9d6a6";
const rust = "#b95438";
const amber = "#e9ae4d";

const stall = original("BLD-KALAGOS-STALL-001", "Kalagos Market Stall", "Building", [
  piece("stall-base", "Timber counter", [2.5, 0.77, 0.8], [0, 0.415, 0.25], wood, { pattern: "Wood", collider: true }),
  piece("stall-top", "Countertop", [2.67, 0.1, 0.92], [0, 0.85, 0.25], cream),
  piece("stall-stripe", "Painted counter band", [2.46, 0.12, 0.04], [0, 0.24, 0.657], forest, { detail: true }),
  piece("stall-post-left", "Left awning post", [0.13, 2.25, 0.13], [-1.18, 1.125, -0.54], forest, { collider: true }),
  piece("stall-post-right", "Right awning post", [0.13, 2.25, 0.13], [1.18, 1.125, -0.54], forest, { collider: true }),
  piece("stall-beam", "Canopy support", [2.67, 0.1, 0.15], [0, 2.15, -0.54], forest),
  ...Array.from({ length: 5 }, (_, index) => {
    const color = index % 2 ? cream : forest;
    return {
      ...piece(`stall-canvas-${index + 1}`, `Canopy panel ${index + 1}`,
        [0.55, 0.058, 1.57], [(index - 2) * 0.55, 2.17, 0.13], color, { pattern: "Canvas" }),
      rotation: [8, 0, 0] as const,
    };
  }),
  piece("stall-basket", "Produce tray", [0.65, 0.11, 0.49], [-0.65, 0.947, 0.26], rust, { detail: true, pattern: "Wood" }),
  ...Array.from({ length: 4 }, (_, index) => piece(
    `stall-produce-${index + 1}`, `Orange ${index + 1}`, [0.16, 0.16, 0.16],
    [-0.85 + (index % 2) * 0.28, 1.05, 0.13 + Math.floor(index / 2) * 0.21], amber,
    { shape: "Sphere", detail: true },
  )),
]);

const crate = original("PROP-KALA-CRATE-001", "Kala Works Crate", "Prop", [
  piece("crate-box", "Crate shell", [0.84, 0.84, 0.84], [0, 0.42, 0], rust, { pattern: "Wood", collider: true }),
  ...[-1, 1].flatMap((side, index) => [
    piece(`crate-face-${index + 1}`, `Face rail ${index + 1}`, [0.85, 0.12, 0.034], [0, 0.68, side * 0.43], cream, { detail: true }),
    piece(`crate-foot-${index + 1}`, `Foot rail ${index + 1}`, [0.85, 0.12, 0.034], [0, 0.16, side * 0.43], cream, { detail: true }),
    piece(`crate-trim-${index + 1}`, `Corner trim ${index + 1}`, [0.1, 0.81, 0.041], [side * 0.32, 0.42, 0.433], cream, { detail: true }),
  ]),
]);

const gate = original("PROP-KALA-BARRIER-001", "Kala Works Swing Barrier", "Prop", [
  piece("gate-base", "Concrete footing", [0.58, 0.15, 0.56], [-0.94, 0.075, 0], "#9eab96", { collider: true }),
  piece("gate-post", "Steel post", [0.2, 1.05, 0.23], [-0.94, 0.65, 0], forest, { pattern: "Corrugated metal", collider: true }),
  piece("gate-pivot", "Pivot hub", [0.34, 0.16, 0.34], [-0.94, 1.18, 0], wood, { shape: "Cylinder" }),
  { ...piece("gate-arm", "Swing arm", [2.15, 0.145, 0.115], [0.02, 1.18, 0], amber),
    motion: { axis: "Z", degrees: 52, pivot: [-0.96, 0, 0] } },
]);

export const starterAssets = [stall, crate, gate];
