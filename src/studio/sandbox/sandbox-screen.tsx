import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import type { createSettingsService } from "../../app/settings";
import kalaLion from "../../assets/kala-state-lion.svg";
import { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { initializePhysics } from "../../engine/physics/physics-world";
import { graphicsPresetNames, isGraphicsPresetName } from "../../engine/rendering/graphics-presets";
import type { GraphicsPresetName } from "../../engine/rendering/graphics-presets";
import { defaultWardrobe, protagonistIds, protagonists } from "../../gameplay/characters/protagonist-definitions";
import type { Appearance, ProtagonistId } from "../../gameplay/characters/protagonist-definitions";
import { WardrobeStore } from "../../gameplay/characters/wardrobe-store";
import { ProtagonistPanel } from "./protagonist-panel";
import { createYardRuntime } from "./yard-runtime";
import type { YardOptions, YardSample } from "./yard-runtime";
import "./sandbox.css";

const motionQuery = "(prefers-reduced-motion: reduce)";
const wardrobeStore = new WardrobeStore(new IndexedDbDocumentStore("bb-and-still-b"));
const getSystemMotion = () => matchMedia(motionQuery).matches;
function watchSystemMotion(update: () => void) {
  const query = matchMedia(motionQuery);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

function PerformancePanel({ sample }: { sample: YardSample | undefined }) {
  return (
    <section className="yard-panel" aria-labelledby="yard-perf">
      <h2 id="yard-perf">Performance</h2>
      {sample ? (
        <>
          <div className="yard-rate">
            <div><b>{sample.fps.toFixed(1)}</b><span>FPS</span></div>
            <div><b>{sample.averageMs.toFixed(1)}</b><span>ms per frame</span></div>
          </div>
          <dl className="yard-metrics">
            <div><dt>Slowest frame</dt><dd>{sample.worstMs.toFixed(1)} ms</dd></div>
            <div><dt>Render size</dt><dd>{sample.width} × {sample.height}</dd></div>
            <div><dt>Draw calls</dt><dd>{sample.draws}</dd></div>
            <div><dt>Triangles</dt><dd>{sample.triangles.toLocaleString()}</dd></div>
            <div><dt>Physics bodies</dt><dd>{sample.bodies}</dd></div>
            <div><dt>Geometries / textures</dt><dd>{sample.geometries} / {sample.textures}</dd></div>
            {sample.heapMiB !== undefined && <div><dt>JS heap</dt><dd>{sample.heapMiB.toFixed(1)} MiB</dd></div>}
          </dl>
        </>
      ) : <p>Waiting for rendered frames.</p>}
    </section>
  );
}

export default function SandboxScreen({ settingsService, characters = false }: {
  settingsService: ReturnType<typeof createSettingsService>;
  characters?: boolean;
}) {
  const { settings, storage } = useStore(settingsService.store);
  const runtime = useRef<ReturnType<typeof createYardRuntime>>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sample, setSample] = useState<YardSample>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [temporaryPreset, setTemporaryPreset] = useState<GraphicsPresetName>();
  const [presetPending, setPresetPending] = useState(false);
  const [presetError, setPresetError] = useState(false);
  const [fieldOfView, setFieldOfView] = useState(58);
  const [sensitivity, setSensitivity] = useState(1);
  const [shoulder, setShoulder] = useState<YardOptions["shoulder"]>("Right");
  const [wardrobe, setWardrobe] = useState(defaultWardrobe);
  const [wardrobeLoading, setWardrobeLoading] = useState(characters);
  const [wardrobeSaving, setWardrobeSaving] = useState(false);
  const [wardrobeMessage, setWardrobeMessage] = useState("");
  const latestWardrobe = useRef(wardrobe);
  const systemReducedMotion = useSyncExternalStore(watchSystemMotion, getSystemMotion);
  const reducedMotion = systemReducedMotion || settings.reduceMotion;
  const preset = temporaryPreset ?? settings.graphicsPreset;
  const options: YardOptions = useMemo(() => ({
    preset, fieldOfView, sensitivity, shoulder, reducedMotion,
  }), [preset, fieldOfView, sensitivity, shoulder, reducedMotion]);
  const latestOptions = useRef(options);

  useEffect(() => {
    latestOptions.current = options;
    runtime.current?.configure(options);
  }, [options]);

  useEffect(() => {
    latestWardrobe.current = wardrobe;
    runtime.current?.setWardrobe(wardrobe);
  }, [wardrobe]);

  useEffect(() => {
    if (!characters) return;
    let cancelled = false;
    void wardrobeStore.load().then((saved) => {
      if (!cancelled) setWardrobe(saved);
    }).catch(() => {
      if (!cancelled) setWardrobeMessage("Could not read saved outfits. Showing the defaults.");
    }).finally(() => {
      if (!cancelled) setWardrobeLoading(false);
    });
    return () => { cancelled = true; };
  }, [characters]);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let cancelled = false;
    let active: ReturnType<typeof createYardRuntime> | undefined;
    const party = characters ? import("../../gameplay/characters/protagonist-party") : undefined;
    void Promise.all([initializePhysics(), party]).then(([, module]) => {
      if (cancelled) return;
      active = createYardRuntime(target, latestOptions.current, setSample, () => {
        active?.dispose();
        runtime.current = null;
        setSample(undefined);
        setError("The browser lost its WebGL context. Restart the yard to resume.");
      }, module ? { create: module.createProtagonistParty, wardrobe: latestWardrobe.current } : undefined);
      runtime.current = active;
    }).catch((failure: unknown) => {
      if (!cancelled) setError(failure instanceof Error ? failure.message : "The sandbox could not start.");
    });
    return () => {
      cancelled = true;
      active?.dispose();
      runtime.current = null;
    };
  }, [attempt, characters]);

  async function dress(id: ProtagonistId, appearance: Appearance) {
    setWardrobeSaving(true);
    setWardrobeMessage("");
    setWardrobe((current) => ({ ...current, [id]: appearance }));
    try {
      setWardrobe(await wardrobeStore.save(id, appearance));
      setWardrobeMessage(`${protagonists[id].name}'s outfit saved.`);
    } catch {
      setWardrobeMessage("Outfit applied for this visit. Browser storage could not save it.");
    } finally {
      setWardrobeSaving(false);
    }
  }

  async function changePreset(value: string) {
    if (!isGraphicsPresetName(value)) return;
    setTemporaryPreset(value);
    setPresetPending(true);
    setPresetError(false);
    try {
      await settingsService.save({ ...settings, graphicsPreset: value });
      setTemporaryPreset(undefined);
    } catch {
      setPresetError(true);
    } finally {
      setPresetPending(false);
    }
  }

  function restart() {
    setError(undefined);
    setAttempt((current) => current + 1);
  }

  return (
    <main className={characters ? "sandbox character-trial" : "sandbox"} data-text-size={settings.textSize}>
      <header className="sandbox-header">
        <a className="yard-back" href="#">← Back to menu</a>
        <a className="yard-back" href="#proving-ground">Vehicle testing</a>
        <div className="yard-brand">
          <img src={kalaLion} alt="" width="44" height="44" />
          <h1>{characters ? "Charles & Reggie" : "Development Sandbox"}</h1>
        </div>
      </header>

      <div className="yard-workspace">
        <section className="yard-scene" aria-label="Kalagos test yard">
          <div className="yard-view">
            <canvas key={attempt} ref={canvas} tabIndex={0} aria-label="Yard viewport" aria-describedby="yard-help" />
            <div className="yard-title"><span>Kalagos</span><h2>Kala Works</h2></div>
            {sample && (
              <div className="yard-telemetry">
                {sample.protagonists ? protagonistIds.map((id) => {
                  const actor = sample.protagonists!.actors[id];
                  const name = protagonists[id].name;
                  return <output key={id} aria-label={`${name} position`} data-active={sample.protagonists?.active === id}>
                    {name} · {actor.gait} · {actor.x.toFixed(2)}, {actor.y.toFixed(2)}, {actor.z.toFixed(2)}
                  </output>;
                }) : <output aria-label="Probe position">
                    {sample.probe.x.toFixed(2)}, {sample.probe.y.toFixed(2)}, {sample.probe.z.toFixed(2)}
                  </output>}
                <output aria-label="Crate height">{sample.loadHeight.toFixed(2)} m</output>
                <output aria-label="Camera clearance">{sample.cameraObstructed ? "Camera blocked" : "Camera clear"}</output>
              </div>
            )}
            {(error || !sample) && (
              <div className="yard-overlay">
                {error ? (
                  <div role="alert">
                    <p>{error}</p>
                    <button className="secondary" onClick={restart}>Restart yard</button>
                  </div>
                ) : <p role="status">Starting WebGL 2 and Rapier…</p>}
              </div>
            )}
          </div>
          <p className="yard-help" id="yard-help">
            Focus the yard to use <kbd>WASD</kbd> move, <kbd>Shift</kbd> sprint, <kbd>Space</kbd> jump,
            {characters && <> <kbd>Q</kbd> switch,</>} drag or <kbd>↑↓←→</kbd> orbit, scroll or <kbd>+ / −</kbd> zoom.
          </p>
        </section>

        <aside className="yard-sidebar" aria-label="Sandbox controls and performance">
          {characters && <ProtagonistPanel
            active={sample?.protagonists?.active ?? "charles"} wardrobe={wardrobe}
            ready={!!sample?.protagonists && !wardrobeLoading} saving={wardrobeSaving} message={wardrobeMessage}
            select={(id) => runtime.current?.selectProtagonist(id)}
            frame={(front) => runtime.current?.frameProtagonist(front)}
            dress={(id, appearance) => void dress(id, appearance)}
          />}
          <section className="yard-panel" aria-labelledby="yard-controls">
            <h2 id="yard-controls">Yard controls</h2>
            <label className="yard-setting">
              Graphics preset
              <select value={preset} disabled={presetPending || storage === "loading"} onChange={(event) => {
                void changePreset(event.target.value);
              }}>
                {graphicsPresetNames.map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            {presetError && <p role="status">Preset applied for this visit. Browser storage could not save it.</p>}
            <label className="yard-slider">
              <span>Field of view</span><output>{fieldOfView}°</output>
              <input type="range" min={45} max={85} value={fieldOfView} onChange={(event) => {
                setFieldOfView(event.target.valueAsNumber);
              }} />
            </label>
            <label className="yard-slider">
              <span>Camera sensitivity</span><output>{sensitivity.toFixed(2)}×</output>
              <input type="range" min={0.25} max={2} step={0.05} value={sensitivity} onChange={(event) => {
                setSensitivity(event.target.valueAsNumber);
              }} />
            </label>
            <label className="yard-setting">
              Camera shoulder
              <select value={shoulder} onChange={(event) => setShoulder(event.target.value === "Left" ? "Left" : "Right")}>
                <option>Left</option><option>Right</option>
              </select>
            </label>
            <div className="yard-actions">
              <button className="primary" disabled={!sample} onClick={() => runtime.current?.dropLoad()}>Drop crates</button>
              <button className="secondary" disabled={!sample} onClick={() => runtime.current?.reset()}>Reset yard</button>
            </div>
          </section>
          <PerformancePanel sample={sample} />
        </aside>
      </div>
    </main>
  );
}
