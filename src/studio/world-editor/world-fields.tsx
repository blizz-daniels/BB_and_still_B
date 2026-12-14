import type { Point, WorldAsset, WorldBlueprint } from "../../world/world-blueprint";
import { assetKey } from "../../world/world-blueprint";

export function NumberField({ name, value, change, step = 1 }: {
  name: string;
  value: number;
  change: (value: number) => void;
  step?: number;
}) {
  return <label className="world-field">{name}
    <input type="number" step={step} value={Number.isFinite(value) ? value : ""} onChange={(event) => change(event.target.valueAsNumber)} />
  </label>;
}

export function PointField({ name, value, change }: { name: string; value: Point; change: (value: Point) => void }) {
  return (
    <fieldset className="world-point"><legend>{name}</legend>
      <NumberField name="X" step={0.1} value={value[0]} change={(x) => change([x, value[1]])} />
      <NumberField name="Z" step={0.1} value={value[1]} change={(z) => change([value[0], z])} />
    </fieldset>
  );
}

export function Choice<T extends string>({ name, value, options, change }: {
  name: string; value: T; options: readonly T[]; change: (value: T) => void;
}) {
  return <label className="world-field">{name}
    <select value={value} onChange={(event) => change(event.target.value as T)}>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  </label>;
}

export function AssetField({ value, assets, change }: {
  value: string;
  assets: ReadonlyMap<string, WorldAsset>;
  change: (value: string) => void;
}) {
  return <label className="world-field">Asset revision
    <select value={value} onChange={(event) => change(event.target.value)}>
      {[...assets].map(([key, item]) => <option key={key} value={key}>{item.data.name} · v{item.revision}</option>)}
    </select>
  </label>;
}

export function withAsset(world: WorldBlueprint, key: string, assets: ReadonlyMap<string, WorldAsset>): WorldBlueprint {
  if (world.assets.some((asset) => assetKey(asset) === key)) return world;
  const asset = assets.get(key);
  if (!asset) throw new Error("Select a procedural asset revision.");
  return { ...world, assets: [...world.assets, asset] };
}
