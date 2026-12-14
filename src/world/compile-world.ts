import { assetKey, generatedId, gridStep } from "./world-blueprint";
import type { Placement, Point, WorldBlueprint } from "./world-blueprint";

function hash(value: string, start = 2166136261): number {
  let result = start;
  for (let index = 0; index < value.length; index++) {
    result = Math.imul(result ^ value.charCodeAt(index), 16777619);
  }
  return result >>> 0;
}

function noise(value: string, seed: number): number {
  let bits = hash(value, seed ^ 2166136261);
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d);
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b);
  return ((bits ^ (bits >>> 16)) >>> 0) / 0xffffffff;
}

function round(value: number): number {
  return Math.round(value * 1000) / 1000 || 0;
}

/** Object keys are sorted for interchange. Feature array order is authored data. */
export function serializeWorld(world: WorldBlueprint, indentation = 0): string {
  return JSON.stringify(world, (_key, value: unknown) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return value;
    return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
  }, indentation);
}

export interface ResolvedPlacement extends Placement {
  elevation: number;
  layout?: string;
  hidden: boolean;
  overridden: boolean;
}

export function compileWorld(world: WorldBlueprint) {
  const { terrain, seed } = world;
  const left = -terrain.width / 2;
  const top = -terrain.depth / 2;
  const columns = terrain.width / gridStep + 1;
  const rows = terrain.depth / gridStep + 1;
  const edits = new Map(terrain.edits.map((edit) => [edit.at.join(","), edit.height]));
  const values: number[] = [];

  function baseHeight(x: number, z: number): number {
    const x0 = Math.floor(x / 16);
    const z0 = Math.floor(z / 16);
    const u = x / 16 - x0;
    const v = z / 16 - z0;
    const first = noise(`height:${x0}:${z0}`, seed) * (1 - u) + noise(`height:${x0 + 1}:${z0}`, seed) * u;
    const last = noise(`height:${x0}:${z0 + 1}`, seed) * (1 - u) + noise(`height:${x0 + 1}:${z0 + 1}`, seed) * u;
    return round((first * (1 - v) + last * v - 0.5) * terrain.relief * 2);
  }

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const x = left + column * gridStep;
      const z = top + row * gridStep;
      values.push(edits.get(`${x},${z}`) ?? baseHeight(x, z));
    }
  }

  function heightAt([x, z]: Point): number {
    const u = Math.max(0, Math.min(columns - 1, (x - left) / gridStep));
    const v = Math.max(0, Math.min(rows - 1, (z - top) / gridStep));
    const col = Math.min(columns - 2, Math.floor(u));
    const row = Math.min(rows - 2, Math.floor(v));
    const dx = u - col;
    const dz = v - row;
    const a = values[row * columns + col]!;
    const b = values[row * columns + col + 1]!;
    const c = values[(row + 1) * columns + col]!;
    const d = values[(row + 1) * columns + col + 1]!;
    return dx + dz <= 1 ? a + (b - a) * dx + (c - a) * dz
      : d + (c - d) * (1 - dx) + (b - d) * (1 - dz);
  }

  const overrides = new Map(world.overrides.map((item) => [item.id, item]));
  const placements: ResolvedPlacement[] = world.placements.map((placement) => ({
    ...placement, elevation: heightAt(placement.at), hidden: false, overridden: false,
  }));
  for (const layout of world.layouts) {
    for (let row = 0; row < layout.rows; row++) {
      for (let column = 0; column < layout.columns; column++) {
        const id = generatedId(layout.id, row, column);
        const baseline = {
          at: [
            round(layout.origin[0] + column * layout.spacing[0] + (noise(`x:${id}`, seed) * 2 - 1) * layout.jitter),
            round(layout.origin[1] + row * layout.spacing[1] + (noise(`z:${id}`, seed) * 2 - 1) * layout.jitter),
          ] as Point,
          yaw: round(layout.yaw + (noise(`yaw:${id}`, seed) * 2 - 1) * (layout.jitter ? 4 : 0)),
          scale: layout.scale,
        };
        const override = overrides.get(id);
        const transform = override?.transform ?? baseline;
        placements.push({
          id, name: `${layout.name} ${row + 1}.${column + 1}`, layout: layout.id, asset: override?.asset ?? layout.asset, ...transform,
          elevation: heightAt(transform.at), hidden: !!override?.hidden, overridden: !!override,
        });
      }
    }
  }
  const assets = new Map(world.assets.map((asset) => [assetKey(asset), asset]));
  const fingerprint = hash(serializeWorld(world)).toString(16).toUpperCase().padStart(8, "0");
  return { columns, rows, left, top, values, heightAt, placements, assets, fingerprint };
}

export type CompiledWorld = ReturnType<typeof compileWorld>;
