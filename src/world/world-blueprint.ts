import { record, validId, validateDefinition } from "../studio/asset-library/asset-definition";
import type { AssetData, Blueprint } from "../studio/asset-library/asset-definition";

export const gridStep = 4;
export const districtUses = ["Market", "Residential", "Mixed use", "Green space"] as const;
export const markerKinds = ["NPC spawn", "Navigation point", "Utility node", "Interior anchor"] as const;
export const routeKinds = ["Traffic", "Pedestrian", "Utility"] as const;
export const lightModes = ["Daylight", "Golden hour", "Overcast"] as const;
export const terrainSurfaces = ["Laterite", "Grass", "Packed sand"] as const;
export const maxWorldFileBytes = 1024 * 1024;
export type Point = readonly [number, number];

export interface NamedFeature {
  id: string;
  name: string;
}

export interface Terrain {
  width: number;
  depth: number;
  relief: number;
  surface: typeof terrainSurfaces[number];
  edits: { at: Point; height: number }[];
}

export interface WorldAsset {
  id: string;
  revision: number;
  data: AssetData & { content: Blueprint };
}

export interface Transform {
  at: Point;
  yaw: number;
  scale: number;
}

export interface Placement extends NamedFeature, Transform {
  asset: string;
}

export interface Layout extends NamedFeature {
  asset: string;
  origin: Point;
  spacing: Point;
  rows: number;
  columns: number;
  yaw: number;
  scale: number;
  jitter: number;
}

export interface PlacementOverride {
  id: string;
  asset?: string;
  transform?: Transform;
  hidden?: boolean;
}

export interface Road extends NamedFeature {
  start: Point;
  end: Point;
  width: number;
}

export interface District extends NamedFeature {
  start: Point;
  end: Point;
  use: typeof districtUses[number];
}

export interface WorldMarker extends NamedFeature {
  at: Point;
  kind: typeof markerKinds[number];
}

export interface WorldRoute extends NamedFeature {
  start: Point;
  end: Point;
  kind: typeof routeKinds[number];
}

export interface WorldBlueprint extends NamedFeature {
  format: "bb-world";
  version: 1;
  seed: number;
  terrain: Terrain;
  lighting: typeof lightModes[number];
  assets: WorldAsset[];
  roads: Road[];
  districts: District[];
  placements: Placement[];
  layouts: Layout[];
  overrides: PlacementOverride[];
  markers: WorldMarker[];
  routes: WorldRoute[];
}

export function assetKey(asset: Pick<WorldAsset, "id" | "revision">): string {
  return `${asset.id}@${asset.revision}`;
}

export function generatedId(layout: string, row: number, column: number): string {
  return `generated:${layout}:${row}:${column}`;
}

export function inTerrain(terrain: Pick<Terrain, "width" | "depth">, [x, z]: Point): boolean {
  return Math.abs(x) <= terrain.width / 2 && Math.abs(z) <= terrain.depth / 2;
}

function finite(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function integer(value: unknown, min: number, max: number): value is number {
  return finite(value, min, max) && Number.isInteger(value);
}

function point(value: unknown): value is Point {
  return Array.isArray(value) && value.length === 2 && finite(value[0], -128, 128) && finite(value[1], -128, 128);
}

function name(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 80;
}

function member(values: readonly string[], value: unknown): boolean {
  return typeof value === "string" && values.includes(value);
}

function items(input: Record<string, unknown>, key: string, limit: number): Record<string, unknown>[] {
  const value = input[key];
  if (!Array.isArray(value) || value.length > limit || !value.every(record)) {
    throw new Error(`Use a valid ${key} collection with up to ${limit} entries.`);
  }
  return value;
}

export function readWorldBlueprint(input: unknown): WorldBlueprint {
  if (!record(input) || input.format !== "bb-world" || input.version !== 1) {
    throw new Error("Choose a version 1 BB world blueprint.");
  }
  if (!validId(input.id) || !name(input.name) || !integer(input.seed, 0, 0xffffffff) || !member(lightModes, input.lighting)) {
    throw new Error("The world needs a valid ID, name, seed and lighting preset.");
  }
  const terrain = input.terrain;
  if (!record(terrain) || !integer(terrain.width, 32, 256) || !integer(terrain.depth, 32, 256) ||
      terrain.width % (gridStep * 2) || terrain.depth % (gridStep * 2) ||
      !finite(terrain.relief, 0, 3) || !member(terrainSurfaces, terrain.surface)) {
    throw new Error("Terrain width and depth must be 32–256 m in 8 m increments, with relief of 0–3 m.");
  }
  const bounds = { width: terrain.width, depth: terrain.depth };
  const contained = (value: unknown): value is Point => point(value) && inTerrain(bounds, value);
  const edited = new Set<string>();
  for (const edit of items(terrain, "edits", 4096)) {
    if (!contained(edit.at) || edit.at.some((axis) => axis % gridStep) || !finite(edit.height, -8, 8)) {
      throw new Error("Terrain edits need in-bounds 4 m grid coordinates and a height of −8 to 8 m.");
    }
    const key = edit.at.join(",");
    if (edited.has(key)) throw new Error("A terrain node has more than one height.");
    edited.add(key);
  }
  const assets = new Set<string>();
  for (const asset of items(input, "assets", 48)) {
    if (!validId(asset.id) || !integer(asset.revision, 1, Number.MAX_SAFE_INTEGER) ||
        !record(asset.data) || !record(asset.data.content) || asset.data.content.kind !== "procedural" ||
        validateDefinition(asset.data).length) {
      throw new Error("World asset snapshots must contain a valid procedural asset and its revision.");
    }
    const key = assetKey({ id: asset.id, revision: asset.revision });
    if (assets.has(key)) throw new Error(`Duplicate world asset snapshot ${key}.`);
    assets.add(key);
  }
  const ids = new Set<string>();
  function feature(value: Record<string, unknown>): string {
    if (!validId(value.id) || ids.has(value.id) || !name(value.name)) throw new Error("World features need unique IDs and names.");
    ids.add(value.id);
    return value.id;
  }
  function checkAsset(value: Record<string, unknown>) {
    if (typeof value.asset !== "string" || !assets.has(value.asset)) {
      throw new Error(`${value.name} refers to an asset revision missing from this blueprint.`);
    }
  }
  function transform(value: Record<string, unknown>) {
    if (!contained(value.at) || !finite(value.yaw, -360, 360) || !finite(value.scale, 0.2, 4)) {
      throw new Error("Placement requires an in-bounds position, rotation of ±360° and scale of 0.2–4.");
    }
  }
  function segment(value: Record<string, unknown>) {
    feature(value);
    if (!contained(value.start) || !contained(value.end) ||
        Math.hypot(value.start[0] - value.end[0], value.start[1] - value.end[1]) < 2) {
      throw new Error(`${value.name} requires distinct in-bounds endpoints at least 2 m apart.`);
    }
  }
  for (const road of items(input, "roads", 80)) {
    segment(road);
    if (!finite(road.width, 3, 18)) throw new Error("Road width must be 3–18 m.");
  }
  for (const district of items(input, "districts", 24)) {
    feature(district);
    if (!contained(district.start) || !contained(district.end) || !member(districtUses, district.use) ||
        district.end[0] - district.start[0] < 4 || district.end[1] - district.start[1] < 4) {
      throw new Error(`${district.name} requires an in-bounds rectangle at least 4 × 4 m and a land use.`);
    }
  }
  const placements = items(input, "placements", 256);
  for (const placement of placements) {
    feature(placement);
    checkAsset(placement);
    transform(placement);
  }
  const layouts = new Set<string>();
  let placed = placements.length;
  for (const layout of items(input, "layouts", 24)) {
    layouts.add(feature(layout));
    checkAsset(layout);
    if (!contained(layout.origin) || !point(layout.spacing) || !layout.spacing.every((step) => step >= 1 && step <= 40) ||
        !integer(layout.rows, 1, 12) || !integer(layout.columns, 1, 12) ||
        !finite(layout.yaw, -356, 356) || !finite(layout.scale, 0.2, 4) ||
        !finite(layout.jitter, 0, Math.min(...layout.spacing) / 2)) {
      throw new Error(`${layout.name} has invalid layout dimensions, spacing, jitter or transform.`);
    }
    const [x, z] = layout.origin;
    const edge: Point = [x + (layout.columns - 1) * layout.spacing[0] + layout.jitter,
      z + (layout.rows - 1) * layout.spacing[1] + layout.jitter];
    if (!contained(edge) || !contained([x - layout.jitter, z - layout.jitter])) {
      throw new Error(`${layout.name} extends outside the terrain.`);
    }
    placed += layout.rows * layout.columns;
  }
  if (placed > 256) throw new Error("Keep the total manual and generated placements at 256 or fewer.");
  const overridden = new Set<string>();
  for (const override of items(input, "overrides", 288)) {
    const match = typeof override.id === "string" && /^generated:([A-Za-z0-9._-]+):([0-9]|1[01]):([0-9]|1[01])$/.exec(override.id);
    if (!match || !layouts.has(match[1]!) || overridden.has(match[0]) ||
        (override.hidden !== undefined && typeof override.hidden !== "boolean") ||
        (override.transform !== undefined && !record(override.transform))) {
      throw new Error("A generated-placement override is invalid or duplicated.");
    }
    overridden.add(match[0]);
    if (override.asset !== undefined && (typeof override.asset !== "string" || !assets.has(override.asset))) {
      throw new Error("A generated placement refers to a missing asset revision.");
    }
    if (record(override.transform)) transform(override.transform);
  }
  for (const marker of items(input, "markers", 100)) {
    feature(marker);
    if (!contained(marker.at) || !member(markerKinds, marker.kind)) throw new Error(`${marker.name} has an invalid marker position or type.`);
  }
  for (const route of items(input, "routes", 100)) {
    segment(route);
    if (!member(routeKinds, route.kind)) throw new Error(`${route.name} has an invalid route type.`);
  }
  return input as unknown as WorldBlueprint;
}
