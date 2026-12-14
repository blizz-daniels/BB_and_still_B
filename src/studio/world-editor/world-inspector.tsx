import { useState } from "react";
import { districtUses, lightModes, markerKinds, routeKinds, terrainSurfaces } from "../../world/world-blueprint";
import type { NamedFeature, PlacementOverride, WorldAsset, WorldBlueprint } from "../../world/world-blueprint";
import { AssetField, Choice, NumberField, PointField, withAsset } from "./world-fields";
import type { Feature } from "./world-selection";

function replace<T extends NamedFeature>(items: T[], item: T): T[] {
  return items.map((current) => current.id === item.id ? item : current);
}

function override(world: WorldBlueprint, value: PlacementOverride): WorldBlueprint {
  return { ...world, overrides: [...world.overrides.filter((entry) => entry.id !== value.id), value] };
}

function changeFeature(world: WorldBlueprint, feature: Feature, assets: ReadonlyMap<string, WorldAsset>): WorldBlueprint {
  switch (feature.kind) {
    case "placement": {
      const { id, asset, at, yaw, scale, name, layout, hidden } = feature.item;
      const prepared = withAsset(world, asset, assets);
      if (layout) return override(prepared, { id, asset, transform: { at, yaw, scale }, hidden });
      return { ...prepared, placements: replace(world.placements, { id, name, asset, at, yaw, scale }) };
    }
    case "layout": return { ...withAsset(world, feature.item.asset, assets), layouts: replace(world.layouts, feature.item) };
    case "road": return { ...world, roads: replace(world.roads, feature.item) };
    case "district": return { ...world, districts: replace(world.districts, feature.item) };
    case "marker": return { ...world, markers: replace(world.markers, feature.item) };
    case "route": return { ...world, routes: replace(world.routes, feature.item) };
  }
}

function removeFeature(world: WorldBlueprint, feature: Feature): WorldBlueprint {
  const id = feature.item.id;
  const keep = (item: { id: string }) => item.id !== id;
  switch (feature.kind) {
    case "placement": return { ...world, placements: world.placements.filter(keep) };
    case "layout": return { ...world, layouts: world.layouts.filter(keep),
      overrides: world.overrides.filter((item) => !item.id.startsWith(`generated:${id}:`)) };
    case "road": return { ...world, roads: world.roads.filter(keep) };
    case "district": return { ...world, districts: world.districts.filter(keep) };
    case "marker": return { ...world, markers: world.markers.filter(keep) };
    case "route": return { ...world, routes: world.routes.filter(keep) };
  }
}

export function WorldProperties({ world, onApply }: {
  world: WorldBlueprint;
  onApply: (world: WorldBlueprint, message: string) => void;
}) {
  const [name, setName] = useState(world.name);
  const [seed, setSeed] = useState(world.seed);
  const [terrain, setTerrain] = useState(world.terrain);
  const [lighting, setLighting] = useState(world.lighting);
  return (
    <form className="world-form" onSubmit={(event) => {
      event.preventDefault();
      onApply({ ...world, name, seed, terrain, lighting }, "Blueprint settings applied.");
    }}>
      <h2>Blueprint</h2>
      <label className="world-field">World name<input value={name} maxLength={80} onChange={(event) => setName(event.target.value)} /></label>
      <NumberField name="World seed" value={seed} change={setSeed} />
      <div className="world-pair">
        <NumberField name="Width (m)" value={terrain.width} step={8} change={(width) => setTerrain({ ...terrain, width })} />
        <NumberField name="Depth (m)" value={terrain.depth} step={8} change={(depth) => setTerrain({ ...terrain, depth })} />
      </div>
      <Choice name="Ground surface" value={terrain.surface} options={terrainSurfaces} change={(surface) => setTerrain({ ...terrain, surface })} />
      <NumberField name="Terrain relief (m)" value={terrain.relief} step={0.05} change={(relief) => setTerrain({ ...terrain, relief })} />
      <Choice name="Lighting" value={lighting} options={lightModes} change={setLighting} />
      <button type="submit" className="primary">Apply blueprint settings</button>
    </form>
  );
}

export function FeatureInspector({ feature, world, assets, onApply, onError, onDeselect }: {
  feature: Feature;
  world: WorldBlueprint;
  assets: ReadonlyMap<string, WorldAsset>;
  onApply: (world: WorldBlueprint, message: string) => void;
  onError: (error: unknown) => void;
  onDeselect: () => void;
}) {
  const [draft, setDraft] = useState(feature);
  const { kind, item } = draft;
  const generated = kind === "placement" && Boolean(item.layout);
  let editor;

  if (kind === "placement") {
    editor = <>
      <AssetField value={item.asset} assets={assets} change={(asset) => setDraft({ kind, item: { ...item, asset } })} />
      <PointField name="Placement position (m)" value={item.at} change={(at) => setDraft({ kind, item: { ...item, at } })} />
      <div className="world-pair">
        <NumberField name="Rotation (°)" value={item.yaw} change={(yaw) => setDraft({ kind, item: { ...item, yaw } })} />
        <NumberField name="Scale" step={0.05} value={item.scale} change={(scale) => setDraft({ kind, item: { ...item, scale } })} />
      </div>
      {generated && <label className="world-toggle">
        <input type="checkbox" checked={item.hidden} onChange={(event) => setDraft({ kind, item: { ...item, hidden: event.target.checked } })} />
        Hide generated placement
      </label>}
    </>;
  } else if (kind === "layout") {
    editor = <>
      <AssetField value={item.asset} assets={assets} change={(asset) => setDraft({ kind, item: { ...item, asset } })} />
      <PointField name="Layout origin (m)" value={item.origin} change={(origin) => setDraft({ kind, item: { ...item, origin } })} />
      <div className="world-pair">
        <NumberField name="Rows" value={item.rows} change={(rows) => setDraft({ kind, item: { ...item, rows } })} />
        <NumberField name="Columns" value={item.columns} change={(columns) => setDraft({ kind, item: { ...item, columns } })} />
      </div>
      <PointField name="Spacing (m)" value={item.spacing} change={(spacing) => setDraft({ kind, item: { ...item, spacing } })} />
      <NumberField name="Seeded jitter (m)" value={item.jitter} step={0.1} change={(jitter) => setDraft({ kind, item: { ...item, jitter } })} />
      <div className="world-pair">
        <NumberField name="Rotation (°)" value={item.yaw} change={(yaw) => setDraft({ kind, item: { ...item, yaw } })} />
        <NumberField name="Scale" step={0.05} value={item.scale} change={(scale) => setDraft({ kind, item: { ...item, scale } })} />
      </div>
    </>;
  } else if (kind === "marker") {
    editor = <>
      <Choice name="Marker type" value={item.kind} options={markerKinds} change={(type) => setDraft({ kind, item: { ...item, kind: type } })} />
      <PointField name="Marker position (m)" value={item.at} change={(at) => setDraft({ kind, item: { ...item, at } })} />
    </>;
  } else {
    editor = <>
      <PointField name="Start position (m)" value={item.start}
        change={(start) => setDraft({ ...draft, item: { ...item, start } } as Feature)} />
      <PointField name="End position (m)" value={item.end}
        change={(end) => setDraft({ ...draft, item: { ...item, end } } as Feature)} />
      {kind === "road" && <NumberField name="Road width (m)" step={0.5} value={item.width}
        change={(width) => setDraft({ kind, item: { ...item, width } })} />}
      {kind === "district" && <Choice name="Land use" value={item.use} options={districtUses}
        change={(use) => setDraft({ kind, item: { ...item, use } })} />}
      {kind === "route" && <Choice name="Route type" value={item.kind} options={routeKinds}
        change={(type) => setDraft({ kind, item: { ...item, kind: type } })} />}
    </>;
  }

  return (
    <form className="world-form" onSubmit={(event) => {
      event.preventDefault();
      try {
        onApply(changeFeature(world, draft, assets), generated ? "Generated placement override applied." : "Feature changes applied.");
      } catch (error) {
        onError(error);
      }
    }}>
      <div className="world-inspector-heading"><h2>{generated ? "Generated placement" : kind}</h2>
        <button type="button" className="world-text" onClick={onDeselect}>Blueprint</button>
      </div>
      <label className="world-field">Feature name<input value={item.name} disabled={generated} maxLength={80}
        onChange={(event) => setDraft({ ...draft, item: { ...item, name: event.target.value } } as Feature)} /></label>
      <p className="world-reference" title={item.id}>{item.id}</p>
      {editor}
      <button type="submit" className="primary">Apply changes</button>
      {generated ? <button type="button" className="secondary" disabled={kind !== "placement" || !item.overridden}
        onClick={() => onApply({ ...world, overrides: world.overrides.filter((entry) => entry.id !== item.id) }, "Generated placement reset.")}>
        Reset generated placement
      </button> : <button type="button" className="secondary" onClick={() => {
        onApply(removeFeature(world, feature), `Removed ${feature.item.name} from the draft.`);
        onDeselect();
      }}>Remove feature</button>}
    </form>
  );
}
