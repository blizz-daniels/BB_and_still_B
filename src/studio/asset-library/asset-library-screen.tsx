import { useEffect, useRef, useState } from "react";
import kalaLion from "../../assets/kala-state-lion.svg";
import { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { categories, maxBlueprintBytes, maxGlbBytes, newComponent, readArchive, validateDefinition } from "../../engine/assets/asset-definition";
import type { AssetData, AssetRevision, GlbSource } from "../../engine/assets/asset-definition";
import { ImagePreview, registeredImages } from "./asset-images";
import { AssetRegistry, latest } from "./asset-registry";
import { ComponentEditor } from "./component-editor";
import { exportGlb, readGlb, validateFullModel } from "./model-io";
import { ModelPreview } from "./model-preview";
import { starterAssets } from "../../assets/starter-assets";
import { kalagosAssets } from "../../assets/kalagos-assets";
import { neighbourAssets } from "../../gameplay/kalagun/neighbours";
import { protagonistAssets } from "../../assets/protagonist-assets";
import { vehicleAssets } from "../../assets/vehicle-assets";
import "./asset-library.css";

const registry = new AssetRegistry(
  new IndexedDbDocumentStore("bb-and-still-b"), [...starterAssets, ...kalagosAssets, ...protagonistAssets, ...vehicleAssets, ...neighbourAssets],
  new Set(registeredImages.map((image) => image.id)),
);
const initialId = starterAssets[0]!.id;

interface Draft {
  data: AssetData;
  base: number;
}

function download(name: string, bytes: Blob) {
  const href = URL.createObjectURL(bytes);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1500);
}

function versionLabel(revision: AssetRevision) {
  if (revision.restoredFrom) return `v${revision.number} · Restored v${revision.restoredFrom}`;
  return revision.savedAt ? `v${revision.number} · ${new Date(revision.savedAt).toLocaleDateString()}` : `v${revision.number} · Bundled`;
}

export default function AssetLibraryScreen() {
  const [entries, setEntries] = useState(() => registry.initial());
  const [drafts, setDrafts] = useState(() => new Map<string, Draft>());
  const [selectedId, choose] = useState(initialId);
  const [revisionNumber, setRevisionNumber] = useState("");
  const [sourceOpen, setSourceOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const importer = useRef<HTMLInputElement>(null);
  const replacer = useRef<HTMLInputElement>(null);
  const entry = entries.find((candidate) => candidate.id === selectedId);
  const image = registeredImages.find((candidate) => candidate.id === selectedId);
  const current = entry ? latest(entry) : undefined;
  const historical = revisionNumber && entry?.revisions.find((revision) => String(revision.number) === revisionNumber);
  const draft = drafts.get(selectedId);
  const data = historical ? historical.data : draft?.data ?? current?.data;
  const issues = data ? validateDefinition(data) : [];
  const latestNumber = current?.number ?? image?.revision ?? 0;

  useEffect(() => {
    let cancelled = false;
    void registry.list().then((assets) => {
      if (!cancelled) setEntries(assets);
    }).catch((failure: unknown) => {
      if (!cancelled) setError(failure instanceof Error ? failure.message : "The local asset library could not be read.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  function select(id: string) {
    choose(id);
    setRevisionNumber("");
    setSourceOpen(false);
    setStatus("");
    setError("");
  }

  function putDraft(id: string, next: Draft) {
    setDrafts((previous) => new Map(previous).set(id, next));
  }

  function clearDraft(id: string) {
    setDrafts((previous) => {
      const updated = new Map(previous);
      updated.delete(id);
      return updated;
    });
  }

  function edit(updated: AssetData) {
    putDraft(selectedId, { base: draft?.base ?? latestNumber, data: updated });
    setStatus("");
  }

  function create() {
    const id = `asset.${crypto.randomUUID()}`;
    putDraft(id, { base: 0, data: {
      name: "Untitled Asset", category: "Prop", source: "Asset Library procedural builder", license: "BB and Still B project use",
      content: { kind: "procedural", components: [newComponent(crypto.randomUUID())] },
    } });
    setSearch("");
    select(id);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await action();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The asset operation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function importFile(file: File, replace = false) {
    if (file.name.toLowerCase().endsWith(".json") && !replace) {
      if (file.size > maxBlueprintBytes) throw new Error("Choose an asset blueprint up to 256 KiB.");
      const archive = readArchive(JSON.parse(await file.text()));
      if (registeredImages.some((item) => item.id === archive.id)) throw new Error("That image ID is reserved.");
      if (drafts.has(archive.id)) throw new Error("Save or discard the existing draft for this asset before importing it.");
      const saved = entries.find((entry) => entry.id === archive.id);
      putDraft(archive.id, { base: saved ? latest(saved).number : 0, data: archive.data });
      select(archive.id);
      setSearch("");
      setStatus(saved ? "Blueprint staged as a new draft revision." : "Blueprint imported as a draft.");
      return;
    }

    if (!file.name.toLowerCase().endsWith(".glb") || file.size > maxGlbBytes) {
      throw new Error("Choose an embedded GLB up to 16 MiB or a BB asset blueprint.");
    }
    const content: GlbSource = { kind: "glb", fileName: file.name.slice(0, 180), bytes: file };
    const model = await readGlb(content);
    disposeMeshScene(model.root);
    if (replace && data?.content.kind === "glb") {
      edit({ ...data, content });
      setStatus("Replacement GLB staged. Review its source and license before saving.");
      return;
    }
    const id = `asset.${crypto.randomUUID()}`;
    putDraft(id, { base: 0, data: {
      name: file.name.slice(0, -4).trim().slice(0, 80) || "Imported model", category: "Other",
      source: `Local file · ${file.name}`.slice(0, 160), license: "", content,
    } });
    setSearch("");
    select(id);
    setSourceOpen(true);
    setStatus("GLB imported as a draft. Add its license before saving.");
  }

  async function save(restore?: AssetRevision) {
    if (restore && current) {
      await validateFullModel(restore.data.content);
      setEntries(await registry.commit(selectedId, restore.data, current.number, restore.number));
      setRevisionNumber("");
      setStatus(`Restored v${restore.number} as v${current.number + 1}.`);
    } else if (draft) {
      await validateFullModel(draft.data.content);
      setEntries(await registry.commit(selectedId, draft.data, draft.base));
      clearDraft(selectedId);
      setStatus(`Saved revision ${draft.base + 1}.`);
    }
  }

  const items = [
    ...entries.map((item) => ({ id: item.id, name: drafts.get(item.id)?.data.name ?? latest(item).data.name,
      category: drafts.get(item.id)?.data.category ?? latest(item).data.category, label: drafts.has(item.id) ? "Draft" : `v${latest(item).number}` })),
    ...[...drafts].filter(([id]) => !entries.some((item) => item.id === id)).map(([id, item]) => ({
      id, name: item.data.name, category: item.data.category, label: "Draft",
    })),
    ...registeredImages.map((item) => ({ id: item.id, name: item.name, category: "Image", label: `v${item.revision}` })),
  ].filter((item) => `${item.name} ${item.category} ${item.id}`.toLowerCase().includes(search.trim().toLowerCase()));

  const controlsDisabled = loading || busy;

  return (
    <main className="asset-library">
      <header className="asset-library-heading">
        <div>
          <img src={kalaLion} width="46" height="46" alt="" />
          <h1>Asset Library</h1>
        </div>
        <a className="asset-menu-link" href="#" onClick={(event) => {
          if (drafts.size && !window.confirm("Leave the Asset Library and discard unsaved drafts?")) event.preventDefault();
        }}>← Back to menu</a>
      </header>
      <div className="asset-workspace">
        <aside className="asset-catalog" aria-label="Asset catalog">
          <label className="asset-field">Find assets
            <input type="search" placeholder="Name, category or ID" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <div className="asset-catalog-actions">
            <button type="button" className="primary" disabled={controlsDisabled} onClick={create}>New asset</button>
            <button type="button" className="secondary" disabled={controlsDisabled} onClick={() => importer.current?.click()}>Import</button>
            <input ref={importer} data-testid="asset-import" type="file" accept=".json,.glb" hidden onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void run(() => importFile(file));
            }} />
          </div>
          {loading && <p role="status">Reading saved assets…</p>}
          {!items.length && !loading && <p>No assets match this search.</p>}
          <ul className="asset-list">
            {items.map((item) => <li key={item.id}><button type="button" disabled={busy}
              aria-pressed={selectedId === item.id} onClick={() => select(item.id)}>
              <strong>{item.name || "Untitled asset"}</strong>
              <span>{item.category}<small>{item.label}</small></span>
            </button></li>)}
          </ul>
        </aside>

        {image && <ImagePreview image={image} key={image.id} />}
        {data && <ModelPreview content={data.content} title={data.name} key={selectedId} />}

        <aside className="asset-properties" aria-label="Asset properties">
          <h2>Asset details</h2>
          <div className="asset-reference">
            <label className="asset-field">Asset ID<input readOnly value={selectedId} onFocus={(event) => event.target.select()} /></label>
            <button type="button" className="secondary" disabled={busy} onClick={() => void run(async () => {
              await navigator.clipboard.writeText(selectedId);
              setStatus("Asset reference copied.");
            })}>Copy ID</button>
          </div>
          {status && <p className="asset-positive" role="status">{status}</p>}
          {error && <p className="asset-notice" role="alert">{error}</p>}
          {image && <dl className="asset-image-meta">
            <div><dt>Version</dt><dd>{image.revision}</dd></div>
            <div><dt>Source</dt><dd>{image.provenance}</dd></div>
            <div><dt>License</dt><dd>{image.sourceLicense ?? "Source license field is empty."}</dd></div>
          </dl>}
          {data && <>
            <div className="asset-revisions">
              <label className="asset-field">Version history
                <select value={revisionNumber} disabled={busy || !entry} onChange={(event) => setRevisionNumber(event.target.value)}>
                  <option value="">{draft ? "Current draft" : `Latest · v${latestNumber}`}</option>
                  {entry && [...entry.revisions].reverse().map((revision) => (
                    <option key={revision.number} value={revision.number}>{versionLabel(revision)}</option>
                  ))}
                </select>
              </label>
              {historical ? <button type="button" className="primary" disabled={controlsDisabled || !!draft || historical.number === latestNumber}
                onClick={() => void run(() => save(historical))}>Restore as revision</button> :
                <button type="button" className="primary" disabled={controlsDisabled || !draft || !!issues.length}
                  onClick={() => void run(() => save())}>Save revision</button>}
            </div>
            {draft && <button type="button" className="asset-discard" disabled={busy} onClick={() => {
              clearDraft(selectedId);
              select(entry?.id ?? initialId);
            }}>Discard draft</button>}
            {issues.length > 0 && <ul className="asset-notice" aria-label="Validation errors">
              {issues.map((issue) => <li key={issue}>{issue}</li>)}
            </ul>}
            <fieldset className="asset-metadata" disabled={controlsDisabled || Boolean(historical)}>
              <legend className="sr-only">Metadata</legend>
              <label className="asset-field">Asset name<input maxLength={80} value={data.name} onChange={(event) => edit({ ...data, name: event.target.value })} /></label>
              <label className="asset-field">Category<select value={data.category} onChange={(event) => edit({
                ...data, category: event.target.value as AssetData["category"],
              })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
              <details className="asset-inline-detail" open={sourceOpen} onToggle={(event) => setSourceOpen(event.currentTarget.open)}>
                <summary>Source and license</summary>
                <label className="asset-field">Source<input maxLength={160} value={data.source} onChange={(event) => edit({ ...data, source: event.target.value })} /></label>
                <label className="asset-field">License<input maxLength={160} value={data.license} onChange={(event) => edit({ ...data, license: event.target.value })} /></label>
              </details>
            </fieldset>
            {data.content.kind === "procedural" ? <ComponentEditor key={selectedId} blueprint={data.content}
              disabled={controlsDisabled || Boolean(historical)} change={(content) => edit({ ...data, content })} /> :
              data.content.kind === "bundled-model" ? <div className="asset-imported">
                <p>{data.category} · {data.content.modelId}</p>
              </div> :
              <div className="asset-imported">
                <p>{data.content.fileName}</p>
                <button type="button" className="secondary" disabled={controlsDisabled || Boolean(historical)}
                  onClick={() => replacer.current?.click()}>Replace GLB</button>
                <input ref={replacer} type="file" accept=".glb" hidden onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void run(() => importFile(file, true));
                }} />
              </div>}
            <div className="asset-export">
              {data.content.kind === "procedural" && <button type="button" className="secondary" disabled={busy || !!issues.length}
                onClick={() => void run(async () => {
                  await validateFullModel(data.content);
                  download(`${selectedId}.bbasset.json`, new Blob([JSON.stringify({
                    format: "bb-asset", version: 1, id: selectedId, data,
                  }, null, 2)], { type: "application/json" }));
                })}>Export blueprint</button>}
              <button type="button" className="secondary" disabled={busy || !!issues.length}
                onClick={() => void run(async () => download(`${selectedId}.glb`, await exportGlb(selectedId, data)))}>Export GLB</button>
            </div>
          </>}
        </aside>
      </div>
    </main>
  );
}
