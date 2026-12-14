import { useEffect, useRef, useState } from "react";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { canReduce, validateDefinition } from "../../engine/assets/asset-definition";
import type { AssetData } from "../../engine/assets/asset-definition";
import { createInspectorViewport, defaultView } from "./inspector-viewport";
import type { ViewOptions } from "./inspector-viewport";
import { loadModel } from "./model-io";
import type { Detail } from "../../engine/assets/procedural-model";
import { outfitChoices, protagonists } from "../../gameplay/characters/protagonist-definitions";
import type { Appearance } from "../../gameplay/characters/protagonist-definitions";

type Model = Awaited<ReturnType<typeof loadModel>>;

export function ModelPreview({ content, title }: { content: AssetData["content"]; title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewport = useRef<ReturnType<typeof createInspectorViewport>>(null);
  const activeModel = useRef<Model>(undefined);
  const framed = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [model, setModel] = useState<Model>();
  const [message, setMessage] = useState<string>();
  const [viewerError, setViewerError] = useState<string>();
  const [view, setView] = useState(defaultView);
  const [detail, setDetail] = useState<Detail>("Full");
  const [appearance, setAppearance] = useState<Appearance>({ outfit: "signature", accessory: true });
  const hasReduced = content.kind === "procedural" && canReduce(content);
  const activeDetail = hasReduced ? detail : "Full";
  const viewRef = useRef(view);

  useEffect(() => {
    viewRef.current = view;
    viewport.current?.configure(view);
  }, [view]);

  useEffect(() => {
    model?.character?.dress(appearance);
    viewport.current?.invalidate();
  }, [model, appearance]);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let cancelled = false;
    let current: ReturnType<typeof createInspectorViewport> | undefined;
    void Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        current = createInspectorViewport(target, () => {
          current?.dispose();
          current = undefined;
          viewport.current = null;
          setViewerError("The WebGL context was lost.");
        });
        viewport.current = current;
        current.show(activeModel.current, true);
        framed.current = Boolean(activeModel.current);
        current.configure(viewRef.current);
      } catch (error) {
        setViewerError(error instanceof Error ? error.message : "The 3D viewer could not start.");
      }
    });
    return () => {
      cancelled = true;
      current?.dispose();
      viewport.current = null;
      framed.current = false;
    };
  }, [attempt]);

  useEffect(() => {
    let cancelled = false;
    let current: Model | undefined;
    setModel(undefined);
    setMessage(undefined);
    const errors = validateDefinition({ name: "Preview", category: "Other", source: "Preview", license: "Preview", content });
    if (errors.length) {
      setMessage(errors[0]);
      return;
    }
    void loadModel(content, activeDetail).then((next) => {
      if (cancelled) {
        disposeMeshScene(next.root);
        return;
      }
      current = next;
      activeModel.current = next;
      viewport.current?.show(next, !framed.current);
      if (viewport.current) framed.current = true;
      viewport.current?.configure(viewRef.current);
      setModel(next);
    }).catch((error: unknown) => {
      if (!cancelled) setMessage(error instanceof Error ? error.message : "The asset could not be opened.");
    });
    return () => {
      cancelled = true;
      viewport.current?.show(undefined, false);
      activeModel.current = undefined;
      if (current) disposeMeshScene(current.root);
    };
  }, [content, activeDetail]);

  const metrics = model?.metrics;
  const character = model?.character ? protagonists[model.character.id] : undefined;

  function check(key: "wireframe" | "collision" | "skeleton", label: string) {
    return (
      <label className="asset-toggle">
        <input type="checkbox" checked={view[key]} onChange={(event) => {
          const enabled = event.target.checked;
          setView((previous) => ({ ...previous, [key]: enabled }));
        }} />
        {label}
      </label>
    );
  }

  return (
    <section className="asset-preview" aria-label="Asset inspector">
      <header className="asset-preview-header">
        <h2>{title || "Untitled asset"}</h2>
        <span>{content.kind === "procedural" ? "Procedural model" : content.kind === "glb" ? "Imported GLB" : "Game character"}</span>
      </header>
      <div className="asset-view-tools" aria-label="Preview controls">
        {check("wireframe", "Wireframe")}
        {content.kind === "procedural" && content.components.some((part) => part.collider) && check("collision", "Collision")}
        {!!metrics?.bones.length && check("skeleton", "Skeleton")}
        <label>Light <select value={view.light} onChange={(event) => {
          setView({ ...view, light: event.target.value as ViewOptions["light"] });
        }}>
          <option>Daylight</option><option>Neutral</option><option>Warm</option>
        </select></label>
        {hasReduced && <label>LOD <select value={activeDetail} onChange={(event) => {
          setDetail(event.target.value === "Reduced" ? "Reduced" : "Full");
        }}><option>Full</option><option>Reduced</option></select></label>}
        {!!model?.animations.length && <label>Animation <select
          value={model.animations.some((clip) => clip.uuid === view.animation) ? view.animation : ""}
          onChange={(event) => setView({ ...view, animation: event.target.value })}
        >
          <option value="">Stopped</option>
          {model.animations.map((clip) => <option key={clip.uuid} value={clip.uuid}>
            {clip.name || "Clip"} ({clip.duration.toFixed(2)} s)
          </option>)}
        </select></label>}
        <button type="button" className="secondary" onClick={() => viewport.current?.fit()} disabled={!model || !!viewerError}>
          Frame model
        </button>
        {character && <>
          <button type="button" className="secondary" onClick={() => viewport.current?.fit(true)} disabled={!!viewerError}>
            Frame face
          </button>
          <label>Outfit <select value={appearance.outfit} onChange={(event) => {
            setAppearance({ ...appearance, outfit: event.target.value === "alternate" ? "alternate" : "signature" });
          }}>
            {outfitChoices.map((choice) => <option key={choice} value={choice}>{character.outfits[choice].name}</option>)}
          </select></label>
          <label className="asset-toggle"><input type="checkbox" checked={appearance.accessory}
            onChange={(event) => setAppearance({ ...appearance, accessory: event.target.checked })} />{character.accessory}</label>
        </>}
      </div>
      <div className="asset-viewport">
        <canvas key={attempt} ref={canvas} tabIndex={0} aria-label="3D asset preview" aria-describedby="asset-view-help" />
        {viewerError ? <div className="asset-preview-status" role="status">
          <p>{viewerError}</p>
          <button className="secondary" onClick={() => { setViewerError(undefined); setAttempt((count) => count + 1); }}>
            Restart preview
          </button>
        </div> : !model && <p className="asset-preview-status" role="status">{message ?? "Preparing model…"}</p>}
      </div>
      {metrics && <>
        <dl className="asset-metrics">
          <div><dt>Dimensions</dt><dd>{metrics.dimensions.map((axis) => axis.toFixed(2)).join(" × ")} m</dd></div>
          <div><dt>Triangles</dt><dd data-testid="asset-triangles">{metrics.triangles.toLocaleString()}</dd></div>
          <div><dt>Textures</dt><dd>{metrics.textures.length} · {(metrics.textureBytes / 1024).toFixed(1)} KiB est.</dd></div>
          <div><dt>LOD availability</dt><dd>{hasReduced ? "Full and Reduced" : "Full only"}</dd></div>
        </dl>
        <p className="asset-view-help" id="asset-view-help">Drag to orbit, right-drag or use arrow keys to pan, scroll to zoom.</p>
        {(metrics.errors.length > 0 || metrics.warnings.length > 0) &&
          <ul className="asset-notice">{[...metrics.errors, ...metrics.warnings].map((issue) => <li key={issue}>{issue}</li>)}</ul>}
        <details className="asset-detail-list">
          <summary>Mesh hierarchy</summary>
          <ul>
            {metrics.hierarchy.map((item) => (
              <li key={item.id} style={{ paddingLeft: `${Math.min(item.depth, 5)}em` }}>
                <strong>{item.label}</strong>
                {item.materials.map((material, index) => (
                  <span key={index}>
                    {material.name}{material.color ? ` · ${material.color} · Roughness ${material.roughness?.toFixed(2)} · Metalness ${material.metalness?.toFixed(2)}` : ""}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </details>
        {!!metrics.textures.length && <details className="asset-detail-list">
          <summary>Texture details</summary>
          <ul>{metrics.textures.map((texture, index) => <li key={index}>
            {texture.name} · {texture.width} × {texture.height} px · {(texture.bytes / 1024).toFixed(1)} KiB est.
          </li>)}</ul>
        </details>}
        {!!metrics.bones.length && <details className="asset-detail-list">
          <summary>Skeleton · {metrics.bones.length} bones</summary>
          <ul>{metrics.bones.map((bone, index) => <li key={index}>{bone}</li>)}</ul>
        </details>}
      </>}
      {!metrics && <p className="asset-view-help" id="asset-view-help">The preview appears when the model is ready.</p>}
    </section>
  );
}
