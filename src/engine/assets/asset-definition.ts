export const categories = ["Prop", "Building", "Vegetation", "Character", "Vehicle", "Other"] as const;
export const shapes = ["Box", "Cylinder", "Cone", "Sphere"] as const;
export const patterns = ["None", "Wood", "Corrugated metal", "Canvas"] as const;
export type Vector = readonly [number, number, number];
export type Shape = typeof shapes[number];

export interface Component {
  id: string;
  name: string;
  shape: Shape;
  size: Vector;
  position: Vector;
  rotation: Vector;
  material: {
    color: string;
    roughness: number;
    metalness: number;
    pattern: typeof patterns[number];
  };
  collider: boolean;
  detail: boolean;
  motion?: { axis: "X" | "Y" | "Z"; degrees: number; pivot?: Vector };
}

export interface Blueprint {
  kind: "procedural";
  components: Component[];
}

export interface GlbSource {
  kind: "glb";
  fileName: string;
  bytes: Blob;
}

export interface BundledModel {
  kind: "bundled-model";
  modelId: string;
}

export interface AssetData {
  name: string;
  category: typeof categories[number];
  source: string;
  license: string;
  content: Blueprint | GlbSource | BundledModel;
}

export interface AssetRevision {
  number: number;
  savedAt?: string;
  restoredFrom?: number;
  data: AssetData;
}

export interface AssetEntry {
  id: string;
  revisions: AssetRevision[];
}

export const maxComponents = 64;
export const maxGlbBytes = 16 * 1024 * 1024;
export const maxBlueprintBytes = 256 * 1024;
const idPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validId(value: unknown): value is string {
  return typeof value === "string" && idPattern.test(value);
}

function listed<T>(values: readonly T[], input: unknown): input is T {
  return values.some((value) => value === input);
}

function between(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function vector(value: unknown, min: number, max: number): value is Vector {
  return Array.isArray(value) && value.length === 3 && value.every((axis: unknown) => between(axis, min, max));
}

function text(value: unknown, length: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= length;
}

export function validateDefinition(input: unknown): string[] {
  if (!record(input) || !record(input.content)) return ["The asset definition is missing."];
  const errors: string[] = [];
  if (!text(input.name, 80)) errors.push("Enter an asset name of 1–80 characters.");
  if (!listed(categories, input.category)) errors.push("Select a supported category.");
  if (!text(input.source, 160)) errors.push("Enter the asset's source or creator.");
  if (!text(input.license, 160)) errors.push("Enter the licensing or project usage terms.");

  const content = input.content;
  if (content.kind === "bundled-model") {
    if (!validId(content.modelId)) errors.push("The bundled model needs a valid ID.");
    return errors;
  }
  if (content.kind === "glb") {
    if (!(content.bytes instanceof Blob) || content.bytes.size < 20 || content.bytes.size > maxGlbBytes ||
        !text(content.fileName, 180)) {
      errors.push("Select a valid GLB file up to 16 MiB.");
    }
    return errors;
  }
  if (content.kind !== "procedural" || !Array.isArray(content.components)) {
    return [...errors, "Use a supported asset content type."];
  }
  if (content.components.length === 0 || content.components.length > maxComponents) {
    return [...errors, `Use 1–${maxComponents} components.`];
  }

  const ids = new Set<string>();
  for (const [index, component] of content.components.entries()) {
    const label = `Component ${index + 1}`;
    if (!record(component)) {
      errors.push(`${label} is missing.`);
      continue;
    }
    if (!validId(component.id) || ids.has(component.id)) errors.push(`${label} needs a unique ID.`);
    else ids.add(component.id);
    if (!text(component.name, 60)) errors.push(`${label} needs a name of 1–60 characters.`);
    if (!listed(shapes, component.shape)) errors.push(`${label} has an unsupported shape.`);
    if (!vector(component.size, 0.02, 30)) errors.push(`${label} dimensions must be 0.02–30 m.`);
    if (!vector(component.position, -50, 50)) errors.push(`${label} position must be within ±50 m.`);
    if (!vector(component.rotation, -360, 360)) errors.push(`${label} rotation must be within ±360°.`);
    const material = component.material;
    if (!record(material) || typeof material.color !== "string" || !/^#[0-9A-Fa-f]{6}$/.test(material.color) ||
        !between(material.roughness, 0, 1) || !between(material.metalness, 0, 1) ||
        !listed(patterns, material.pattern)) errors.push(`${label} has an invalid material.`);
    if (typeof component.collider !== "boolean" || typeof component.detail !== "boolean") {
      errors.push(`${label} needs collision and LOD settings.`);
    }
    const motion = component.motion;
    if (motion !== undefined && (!record(motion) || !listed(["X", "Y", "Z"], motion.axis) ||
        !between(motion.degrees, -170, 170) || (motion.pivot !== undefined && !vector(motion.pivot, -30, 30)))) {
      errors.push(`${label} has an invalid swing motion.`);
    }
  }
  if (content.components.every((component: unknown) => record(component) && component.detail)) {
    errors.push("Keep at least one component at reduced LOD.");
  }
  return errors;
}

export function assertAssetData(input: unknown): asserts input is AssetData {
  const errors = validateDefinition(input);
  if (errors.length) throw new Error(errors.join(" "));
}

export function canReduce(blueprint: Blueprint): boolean {
  return blueprint.components.some((part) => part.detail || part.shape !== "Box");
}

export interface AssetArchive {
  format: "bb-asset";
  version: 1;
  id: string;
  data: AssetData & { content: Blueprint };
}

export function readArchive(json: unknown): AssetArchive {
  if (!record(json) || json.format !== "bb-asset" || json.version !== 1 || !validId(json.id)) {
    throw new Error("Choose a version 1 BB asset blueprint with a valid asset ID.");
  }
  assertAssetData(json.data);
  if (json.data.content.kind !== "procedural") throw new Error("Blueprint files must contain procedural components.");
  return { format: "bb-asset", version: 1, id: json.id, data: { ...json.data, content: json.data.content } };
}

export function newComponent(id: string, shape: Shape = "Box"): Component {
  return {
    id, name: shape, shape, size: [1, 1, 1], position: [0, 0.5, 0], rotation: [0, 0, 0],
    material: { color: "#b77c4f", roughness: 0.82, metalness: 0, pattern: "None" },
    collider: true, detail: false,
  };
}
