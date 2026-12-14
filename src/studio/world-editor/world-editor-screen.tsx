import { useEffect, useMemo, useRef, useState } from "react";
import kalaLion from "../../assets/kala-state-lion.svg";
import { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { compileWorld } from "../../world/compile-world";
import { assetKey, gridStep, inTerrain, maxWorldFileBytes, readWorldBlueprint } from "../../world/world-blueprint";
import type { Point, WorldAsset, WorldBlueprint } from "../../world/world-blueprint";
import { AssetRegistry, latest } from "../asset-library/asset-registry";
import { starterAssets } from "../../assets/starter-assets";
import { kalagosAssets } from "../../assets/kalagos-assets";
import { withAsset } from "./world-fields";
import { marketQuarter } from "./world-fixture";
import { FeatureInspector, WorldProperties } from "./world-inspector";
import { WorldPreview } from "./world-preview";
import { featurePosition, features, pickFeature } from "./world-selection";
import type { Feature } from "./world-selection";
import { encodeWorldFile, WorldStore } from "./world-store";
import { AuthoringTools, hasTwoPoints, initialToolSettings, toolHelp, tools } from "./world-tools";
import type { AuthoringTool, Tool, ToolSettings } from "./world-tools";
import type { ViewportPick } from "./world-viewport";
import "./world-editor.css";

const documents = new IndexedDbDocumentStore("bb-and-still-b");
const store = new WorldStore(documents, marketQuarter);
const registry = new AssetRegistry(documents, [...starterAssets, ...kalagosAssets]);
const groups = [
  ["district", "Districts"], ["road", "Roads"], ["layout", "Generated layouts"],
  ["placement", "Placements"], ["marker", "Markers"], ["route", "Planning routes"],
] as const;

function snap([x, z]: Point, step = 1): Point {
  return [Math.round(x / step) * step || 0, Math.round(z / step) * step || 0];
}

function downloadWorld(world: WorldBlueprint) {
  const blob = new Blob([encodeWorldFile(world)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${world.id}.bbworld.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function WorldLayers({ items, id, select }: { items: Feature[]; id?: string; select: (id: string) => void }) {
  const [query, search] = useState("");
  const [expanded, setExpanded] = useState(() => new Set<string>(["district", "road"]));
  const term = query.trim().toLowerCase();
  return (
    <aside className="world-layers" aria-label="World layers">
      <h2>Layers</h2>
      <label className="world-field">Find a feature
        <input type="search" value={query} placeholder="Name or ID" onChange={(event) => search(event.target.value)} />
      </label>
      {groups.map(([kind, label]) => {
        const matches = items.filter((feature) => feature.kind === kind &&
          `${feature.item.name} ${feature.item.id}`.toLowerCase().includes(term));
        return (
          <details key={kind} className="world-layer-group" open={term ? matches.length > 0 : expanded.has(kind)}
            onToggle={(event) => {
              const open = event.currentTarget.open;
              if (term) return;
              setExpanded((previous) => {
                if (previous.has(kind) === open) return previous;
                const next = new Set(previous);
                if (open) next.add(kind);
                else next.delete(kind);
                return next;
              });
            }}>
            <summary>{label} <span>{matches.length}</span></summary>
            <ul>
              {matches.map((feature) => (
                <li key={feature.item.id}><button type="button" aria-pressed={id === feature.item.id} onClick={() => select(feature.item.id)}>
                  {feature.item.name}
                  {feature.kind === "placement" && feature.item.overridden && <small>{feature.item.hidden ? "Hidden" : "Override"}</small>}
                </button></li>
              ))}
            </ul>
          </details>
        );
      })}
    </aside>
  );
}

export default function WorldEditorScreen() {
  const [world, setWorld] = useState(marketQuarter);
  const [revision, setRevision] = useState(0);
  const [library, setLibrary] = useState<WorldAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [libraryWarning, setLibraryWarning] = useState("");
  const [selection, setSelection] = useState<string>();
  const [tool, setTool] = useState<Tool>("Select");
  const [toolSettings, setToolSettings] = useState(initialToolSettings);
  const [pending, setPending] = useState<Point>();
  const [plan, setPlan] = useState(false);
  const [districts, setDistricts] = useState(true);
  const [planning, setPlanning] = useState(false);
  const importer = useRef<HTMLInputElement>(null);

  const compiled = useMemo(() => compileWorld(world), [world]);
  const items = useMemo(() => features(world, compiled), [world, compiled]);
  const palette = useMemo(() => {
    const assets = new Map(world.assets.map((asset) => [assetKey(asset), asset]));
    for (const asset of library) {
      const key = assetKey(asset);
      if (!assets.has(key)) assets.set(key, asset);
    }
    return assets;
  }, [world.assets, library]);
  const selected = items.find((feature) => feature.item.id === selection);
  const visiblePlacements = compiled.placements.filter((item) => !item.hidden).length;
  const view = useMemo(() => ({ plan, districts, planning, pending, selected: featurePosition(selected) }),
    [plan, districts, planning, pending, selected]);
  const settings = palette.has(toolSettings.asset) ? toolSettings
    : { ...toolSettings, asset: palette.keys().next().value ?? "" };

  useEffect(() => {
    let cancelled = false;
    void store.load().then((saved) => {
      if (cancelled) return;
      setWorld(saved.world);
      setRevision(saved.revision);
    }).catch((failure: unknown) => {
      if (!cancelled) setError(failure instanceof Error ? failure.message : "The saved world could not be read.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    void registry.list().then((assets) => {
      if (cancelled) return;
      setLibrary(assets.flatMap((entry) => {
        const current = latest(entry);
        const { data } = current;
        return data.content.kind === "procedural" ? [{ id: entry.id, revision: current.number, data: { ...data, content: data.content } }] : [];
      }));
    }).catch(() => {
      if (!cancelled) setLibraryWarning("The local Asset Library could not be read. Embedded asset revisions are available.");
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!dirty) return;
    function protect(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);

  function report(failure: unknown) {
    setError(failure instanceof Error ? failure.message : "The world operation failed.");
    setStatus("");
  }

  function apply(next: WorldBlueprint, message: string): boolean {
    try {
      setWorld(readWorldBlueprint(next));
      setDirty(true);
      setStatus(message);
      setError("");
      return true;
    } catch (failure) {
      report(failure);
      return false;
    }
  }

  function choose(id: string) {
    setSelection(id);
    setTool("Select");
    setPending(undefined);
    const feature = items.find((entry) => entry.item.id === id);
    if (feature?.kind === "marker" || feature?.kind === "route") setPlanning(true);
    if (feature?.kind === "district") setDistricts(true);
  }

  function sculpt(at: Point, height: number | undefined): boolean {
    const node = snap(at, gridStep);
    if (!inTerrain(world.terrain, node)) {
      report(new Error("Enter terrain grid coordinates within the current bounds."));
      return false;
    }
    const edits = world.terrain.edits.filter((entry) => entry.at[0] !== node[0] || entry.at[1] !== node[1]);
    if (height !== undefined) edits.push({ at: node, height });
    return apply({ ...world, terrain: { ...world.terrain, edits } },
      height === undefined ? "Terrain node restored to its seeded height." : `Terrain node ${node.join(", ")} set to ${height} m.`);
  }

  function author(active: AuthoringTool, values: ToolSettings): boolean {
    if (active === "Terrain") return sculpt(values.at, values.height);
    const id = `${active.toLowerCase()}.${crypto.randomUUID()}`;
    let next: WorldBlueprint;
    try {
      switch (active) {
        case "Place": {
          const prepared = withAsset(world, values.asset, palette);
          const name = palette.get(values.asset)?.data.name ?? "Asset";
          next = { ...prepared, placements: [...world.placements, { id, name, asset: values.asset, at: values.at, yaw: 0, scale: 1 }] };
          break;
        }
        case "Layout": {
          const prepared = withAsset(world, values.asset, palette);
          const name = palette.get(values.asset)?.data.name ?? "Asset";
          next = { ...prepared, layouts: [...world.layouts, {
            id, name: `${name.slice(0, 76)} row`, asset: values.asset, origin: values.at, spacing: values.spacing,
            rows: values.rows, columns: values.columns, jitter: values.jitter, yaw: 0, scale: 1,
          }] };
          break;
        }
        case "Road":
          next = { ...world, roads: [...world.roads, { id, name: "New road", start: values.start, end: values.end, width: values.width }] };
          break;
        case "District": {
          const start: Point = [Math.min(values.start[0], values.end[0]), Math.min(values.start[1], values.end[1])];
          const end: Point = [Math.max(values.start[0], values.end[0]), Math.max(values.start[1], values.end[1])];
          next = { ...world, districts: [...world.districts, { id, name: `${values.use} district`, start, end, use: values.use }] };
          break;
        }
        case "Marker":
          next = { ...world, markers: [...world.markers, { id, name: values.marker, at: values.at, kind: values.marker }] };
          break;
        case "Route":
          next = { ...world, routes: [...world.routes, { id, name: `${values.route} route`, start: values.start, end: values.end, kind: values.route }] };
          break;
      }
      if (!apply(next, active === "Place" ? "Placement added." : `${active} added.`)) return false;
      choose(id);
      if (active === "Marker" || active === "Route") setPlanning(true);
      if (active === "District") setDistricts(true);
      return true;
    } catch (failure) {
      report(failure);
      return false;
    }
  }

  function onPick(pick: ViewportPick) {
    if (loading || busy) return;
    if (tool === "Select") {
      const id = pick.id ?? pickFeature(world, pick.at, planning, districts);
      if (id) choose(id);
      else setSelection(undefined);
      return;
    }
    const at = snap(pick.at, tool === "Terrain" ? gridStep : 1);
    if (!hasTwoPoints(tool)) {
      const values = { ...settings, at };
      setToolSettings(values);
      author(tool, values);
    } else if (!pending) {
      setPending(at);
      setToolSettings({ ...settings, start: at });
      setError("");
    } else {
      const values = { ...settings, start: pending, end: at };
      setToolSettings(values);
      author(tool, values);
    }
  }

  async function importFile(file: File) {
    setBusy(true);
    try {
      if (file.size > maxWorldFileBytes) throw new Error("Choose a world blueprint up to 1 MiB.");
      const next = readWorldBlueprint(JSON.parse(await file.text()));
      encodeWorldFile(next);
      if (dirty && !window.confirm("Replace the current unsaved draft with this blueprint?")) return;
      apply(next, "Blueprint imported as a draft. Save world to keep it here.");
      setSelection(undefined);
      setTool("Select");
      setPending(undefined);
    } catch (failure) {
      report(failure);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    setBusy(true);
    try {
      const stored = await store.save(world, revision);
      setRevision(stored.revision);
      setDirty(false);
      setError("");
      setStatus(`World saved as revision ${stored.revision}.`);
    } catch (failure) {
      report(failure);
    } finally {
      setBusy(false);
    }
  }

  const disabled = loading || busy;
  return (
    <main className="world-editor">
      <header className="world-header">
        <div className="world-brand"><img src={kalaLion} width="46" height="46" alt="" /><h1>World Editor</h1></div>
        <div className="world-file-actions">
          <span className="world-save-label">{dirty ? "Unsaved draft" : revision ? `Saved · v${revision}` : "Sample blueprint"}</span>
          <button type="button" className="secondary" disabled={disabled} onClick={() => importer.current?.click()}>Import blueprint</button>
          <button type="button" className="secondary" disabled={disabled} onClick={() => {
            try { downloadWorld(world); } catch (failure) { report(failure); }
          }}>Export blueprint</button>
          <button type="button" className="primary" disabled={disabled || (!dirty && revision > 0)} onClick={() => void save()}>Save world</button>
          <input type="file" accept=".json,application/json" hidden ref={importer} data-testid="world-import" onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void importFile(file);
          }} />
          <a className="world-back" href="#" onClick={(event) => {
            if (dirty && !window.confirm("Leave the World Editor and discard the unsaved draft?")) event.preventDefault();
          }}>Back to menu</a>
        </div>
      </header>

      <div className="world-workspace">
        <WorldLayers items={items} id={selection} select={choose} />
        <section className="world-stage" aria-label="World map">
          <div className="world-toolbar" aria-label="World tools">
            {tools.map((mode) => <button type="button" key={mode} disabled={disabled} aria-pressed={mode === tool} onClick={() => {
              setTool(mode);
              setSelection(undefined);
              setPending(undefined);
            }}>{mode}</button>)}
          </div>
          <WorldPreview world={world} compiled={compiled} options={view} onPick={onPick} help={toolHelp(tool, !!pending)} />
          <div className="world-map-controls">
            <div className="world-views" aria-label="Camera view">
              <button type="button" aria-pressed={!plan} onClick={() => setPlan(false)}>Overview</button>
              <button type="button" aria-pressed={plan} onClick={() => setPlan(true)}>Plan view</button>
            </div>
            <label className="world-toggle"><input type="checkbox" checked={districts} onChange={(event) => setDistricts(event.target.checked)} />District boundaries</label>
            <label className="world-toggle"><input type="checkbox" checked={planning} onChange={(event) => setPlanning(event.target.checked)} />Planning overlays</label>
          </div>
          <dl className="world-metrics">
            <div><dt>Terrain</dt><dd>{world.terrain.width} × {world.terrain.depth} m</dd></div>
            <div><dt>Placements</dt><dd>{visiblePlacements}</dd></div>
            <div><dt>Roads</dt><dd>{world.roads.length}</dd></div>
            <div><dt>Blueprint fingerprint</dt><dd><output aria-label="Blueprint fingerprint">{compiled.fingerprint}</output></dd></div>
          </dl>
        </section>

        <aside className="world-inspector" aria-label="World inspector">
          {loading && <p className="world-notice" role="status">Reading the saved world…</p>}
          {error && <p className="world-notice world-error" role="alert">{error}</p>}
          {status && <p className="world-notice" role="status">{status}</p>}
          {libraryWarning && <p className="world-notice">{libraryWarning}</p>}
          <fieldset disabled={disabled} className="world-inspector-fields">
            <legend className="sr-only">World editing controls</legend>
            {tool !== "Select" ?
              <AuthoringTools tool={tool} settings={settings} assets={palette} pending={!!pending} change={setToolSettings}
                apply={() => author(tool, settings)} clearHeight={() => sculpt(settings.at, undefined)} cancel={() => setPending(undefined)} /> :
              selected ?
                <FeatureInspector key={`${selected.item.id}/${compiled.fingerprint}`} feature={selected} world={world} assets={palette}
                  onApply={apply} onError={report} onDeselect={() => setSelection(undefined)} /> :
                <WorldProperties key={compiled.fingerprint} world={world} onApply={apply} />}
          </fieldset>
        </aside>
      </div>
    </main>
  );
}
