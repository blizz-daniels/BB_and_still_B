import { districtUses, markerKinds, routeKinds } from "../../world/world-blueprint";
import type { District, Point, WorldAsset, WorldMarker, WorldRoute } from "../../world/world-blueprint";
import { AssetField, Choice, NumberField, PointField } from "./world-fields";

export const tools = ["Select", "Terrain", "Place", "Road", "District", "Layout", "Marker", "Route"] as const;
export type Tool = typeof tools[number];
export type AuthoringTool = Exclude<Tool, "Select">;

export interface ToolSettings {
  at: Point;
  start: Point;
  end: Point;
  height: number;
  asset: string;
  width: number;
  use: District["use"];
  marker: WorldMarker["kind"];
  route: WorldRoute["kind"];
  rows: number;
  columns: number;
  spacing: Point;
  jitter: number;
}

export const initialToolSettings: ToolSettings = {
  at: [0, 0], start: [-10, -6], end: [10, 6], height: 0.8, asset: "BLD-KALAGOS-STALL-001@1",
  width: 6, use: "Market", marker: "NPC spawn", route: "Traffic", rows: 1, columns: 4, spacing: [6, 6], jitter: 0.35,
};

export function hasTwoPoints(tool: Tool): boolean {
  return tool === "Road" || tool === "District" || tool === "Route";
}

export function toolHelp(tool: Tool, pending: boolean): string {
  if (tool === "Select") return "Select a feature on the map. Drag to orbit, right-drag to pan, scroll to zoom.";
  if (tool === "Terrain") return "Click the terrain to set the nearest 4 m grid node to the chosen height.";
  if (hasTwoPoints(tool)) return pending ? "Choose the second point on the map, or cancel the first point."
    : "Choose two points on the map or enter both coordinates.";
  return "Click the terrain or enter coordinates to place the selected feature.";
}

export function AuthoringTools({ tool, settings, assets, pending, change, apply, clearHeight, cancel }: {
  tool: AuthoringTool;
  settings: ToolSettings;
  assets: ReadonlyMap<string, WorldAsset>;
  pending: boolean;
  change: (settings: ToolSettings) => void;
  apply: () => void;
  clearHeight: () => void;
  cancel: () => void;
}) {
  return (
    <form className="world-form" onSubmit={(event) => { event.preventDefault(); apply(); }}>
      <h2>{tool === "Place" ? "Place asset" : `${tool} tool`}</h2>
      {hasTwoPoints(tool) ? <>
        <PointField name="Start position (m)" value={settings.start} change={(start) => change({ ...settings, start })} />
        <PointField name="End position (m)" value={settings.end} change={(end) => change({ ...settings, end })} />
      </> : <PointField name={tool === "Layout" ? "Layout origin (m)" : "Position (m)"} value={settings.at}
        change={(at) => change({ ...settings, at })} />}
      {tool === "Terrain" && <NumberField name="Node height (m)" step={0.25} value={settings.height}
        change={(height) => change({ ...settings, height })} />}
      {(tool === "Place" || tool === "Layout") && <AssetField value={settings.asset} assets={assets}
        change={(asset) => change({ ...settings, asset })} />}
      {tool === "Road" && <NumberField name="Road width (m)" step={0.5} value={settings.width}
        change={(width) => change({ ...settings, width })} />}
      {tool === "District" && <Choice name="Land use" value={settings.use} options={districtUses}
        change={(use) => change({ ...settings, use })} />}
      {tool === "Marker" && <Choice name="Marker type" value={settings.marker} options={markerKinds}
        change={(marker) => change({ ...settings, marker })} />}
      {tool === "Route" && <Choice name="Route type" value={settings.route} options={routeKinds}
        change={(route) => change({ ...settings, route })} />}
      {tool === "Layout" && <>
        <div className="world-pair">
          <NumberField name="Rows" value={settings.rows} change={(rows) => change({ ...settings, rows })} />
          <NumberField name="Columns" value={settings.columns} change={(columns) => change({ ...settings, columns })} />
        </div>
        <PointField name="Spacing (m)" value={settings.spacing} change={(spacing) => change({ ...settings, spacing })} />
        <NumberField name="Seeded jitter (m)" step={0.1} value={settings.jitter} change={(jitter) => change({ ...settings, jitter })} />
      </>}
      <button type="submit" className="primary">{tool === "Terrain" ? "Apply height" : `Add ${tool === "Place" ? "placement" : tool.toLowerCase()}`}</button>
      {tool === "Terrain" && <button type="button" className="secondary" onClick={clearHeight}>Clear height override</button>}
      {pending && <button type="button" className="secondary" onClick={cancel}>Cancel first point</button>}
    </form>
  );
}
