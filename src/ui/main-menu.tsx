import { graphicsPresetNames, isGraphicsPresetName } from "../engine/rendering/graphics-presets";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useStore } from "zustand";
import { defaultSettings } from "../app/settings";
import type { createSettingsService, MenuSettings } from "../app/settings";
import kalagosMenu from "../assets/kalagos-menu.webp";
import kalaLion from "../assets/kala-state-lion.svg";
import { listSlots } from "../simulation/checkpoints";
import { recordStartupTiming } from "../engine/core/performance";

type SettingsService = ReturnType<typeof createSettingsService>;
type PanelName = "settings" | "credits";

function Arrow() {
  return <svg className="menu-arrow" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 13 13 3M4 3h9v9" fill="none" stroke="currentColor" strokeWidth="1.75"/></svg>;
}

function Unavailable({ name, reason }: { name: string; reason: string }) {
  return (
    <div className="menu-row unavailable" aria-disabled="true">
      <span>{name}</span>
      <small>{reason}</small>
    </div>
  );
}

function Modal({ title, close, children, saving = false }: {
  title: string;
  close: () => void;
  children: ReactNode;
  saving?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      className="panel"
      ref={dialog}
      aria-labelledby="panel-title"
      onClose={close}
      onCancel={(event) => { if (saving) event.preventDefault(); }}
    >
      <div className="panel-heading">
        <h2 id="panel-title">{title}</h2>
        <button
          className="close-panel"
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
          disabled={saving}
        >×</button>
      </div>
      {children}
    </dialog>
  );
}

function SettingsPanel({ service, close }: { service: SettingsService; close: () => void }) {
  const { settings, storage } = useStore(service.store);
  const [edited, setEdited] = useState<MenuSettings>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const draft = edited ?? settings;

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const dialog = event.currentTarget.closest("dialog");
    setPending(true);
    setError(false);
    try {
      await service.save(draft);
      dialog?.close();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <Modal title="Settings" close={close} saving={pending}>
      <form onSubmit={(event) => { void apply(event); }}>
        <fieldset disabled={storage === "loading" || pending}>
          <legend className="sr-only">Menu accessibility</legend>
          <label className="setting-row">
            Menu text size
            <select value={draft.textSize} onChange={(event) => {
              const textSize = event.target.value === "large" ? "large" : "standard";
              setEdited({ ...draft, textSize });
            }}>
              <option value="standard">Standard</option>
              <option value="large">Large</option>
            </select>
          </label>
          <label className="setting-row">
            Graphics quality
            <select value={draft.graphicsPreset} onChange={event=>{
              const graphicsPreset=event.target.value;
              if(isGraphicsPresetName(graphicsPreset)) setEdited({...draft,graphicsPreset});
            }}>
              {graphicsPresetNames.map(name=><option key={name}>{name}</option>)}
            </select>
          </label>
          <label className="setting-row">
            Reduce menu motion
            <input type="checkbox" checked={draft.reduceMotion} onChange={(event) => {
              setEdited({ ...draft, reduceMotion: event.target.checked });
            }} />
          </label>
          <div className="panel-actions">
            <button className="secondary" type="button" onClick={() => setEdited({
              ...defaultSettings,
            })}>
              Restore defaults
            </button>
            <button className="primary" type="submit">Apply settings</button>
          </div>
        </fieldset>
        {storage === "loading" && <p role="status">Reading saved settings…</p>}
        {storage === "invalid" && <p role="status">Saved settings could not be read. Apply settings to replace them.</p>}
        {storage === "unavailable" && <p role="status">Browser storage could not be read. The menu is using defaults.</p>}
        {pending && <p role="status">Saving settings…</p>}
        {error && <p role="alert">Couldn’t save settings. Check that your browser allows local storage and try again.</p>}
      </form>
    </Modal>
  );
}

function CreditsPanel({ close }: { close: () => void }) {
  return (
    <Modal title="Credits" close={close}>
      <dl className="credits">
        <div><dt>Creative direction</dt><dd>Kings of Kala project owner</dd></div>
        <div><dt>Game development</dt><dd>Kings of Kala development team</dd></div>
        <div><dt>Kalagos menu concept art</dt><dd>Created for this project with OpenAI ImageGen</dd></div>
        <div><dt>Engine &amp; audio</dt><dd>Tyron engine, KoK sound design and owner-supplied footsteps. Temporary Flite guide voices.</dd></div>
        <div><dt>Movement</dt><dd>KoK Character Creator, Adobe Mixamo and Quaternius</dd></div>
        <div><dt>Kala State lion</dt><dd>Original emblem created for Kings of Kala</dd></div>
      </dl>
    </Modal>
  );
}

export function MainMenu({ settingsService }: { settingsService: SettingsService }) {
  const settings = useStore(settingsService.store, (state) => state.settings);
  const [slots,setSlots]=useState<Awaited<ReturnType<typeof listSlots>>>([]);
  useEffect(()=>{ void listSlots().then(setSlots).catch(()=>{}); },[]);
  const [panel, setPanel] = useState<PanelName>();
  useEffect(() => {
    if (performance.getEntriesByName("bb:app-ready").length === 0) recordStartupTiming();
  }, []);

  function closePanel() {
    setPanel(undefined);
  }

  return (
    <main className="main-menu" data-text-size={settings.textSize} data-reduced-motion={settings.reduceMotion}>
      <section className="menu-column" aria-labelledby="game-title">
        <header className="state-brand">
          <img src={kalaLion} width="52" height="52" alt="" />
          <span>Kala State</span>
        </header>

        <div className="menu-content">
          <div className="game-title">
            <h1 id="game-title" aria-label="Kings of Kala">
              <span aria-hidden="true">KINGS <b>OF</b></span>
              <span aria-hidden="true">KALA</span>
            </h1>
            <p>Kalos Capital · West Island</p>
          </div>

          <nav className="menu-navigation" aria-label="Main menu">
            <a className="menu-row play-link" href="#play">Play Kalos <small>Free roam</small></a>
            <a className="menu-row preview-link" href="#new">New Game <small>Chapter One</small></a>
            {slots.length ? <a href={"#day/"+slots[0]!.id} className="menu-row preview-link">Continue Game <Arrow /></a>
              : <Unavailable name="Continue Game" reason="No saved day" />}
            <a className="menu-row preview-link" href="#drive">Free Drive <small>Kalagun</small></a>
            <a className="menu-row preview-link" href="#west-island">Capital drives <small>Guided routes</small></a>
            <a className="menu-row preview-link" href="#kalagos">Explore Kalagos <small>Market preview</small></a>
            <button type="button" className="menu-row" onClick={() => setPanel("settings")}>
              Settings <Arrow />
            </button>
            <button type="button" className="menu-row" onClick={() => setPanel("credits")}>
              Credits <Arrow />
            </button>
          </nav>
          {import.meta.env.MODE !== "player" && (
            <section className="studio-menu" aria-labelledby="studio-label">
              <h2 id="studio-label">Development tools</h2>
              <a className="menu-row studio-link" href="#assets">Asset Library <Arrow /></a>
              <a className="menu-row studio-link" href="#world">World Editor <Arrow /></a>
              <a className="menu-row studio-link" href="#sandbox">Development Sandbox <Arrow /></a>
              <a className="menu-row studio-link" href="#characters">Charles &amp; Reggie <Arrow /></a>
            </section>
          )}
        </div>

        <footer className="build-info">
          {import.meta.env.MODE === "player" ? "Kings of Kala · Kalos Capital" : "Development build · Chapter One"}
        </footer>
      </section>
      <figure className="menu-scene">
        <img
          className="menu-art"
          src={kalagosMenu}
          alt="Charles tells a story while Reggie listens on a balcony overlooking Kalos Capital."
          width="1536"
          height="1024"
          fetchPriority="high"
        />
        <figcaption>
          <span className="location"><strong>Kalos Capital</strong><span>The City of Opportunity</span></span>
          <blockquote>“as far say you dey active, way dey”</blockquote>
        </figcaption>
      </figure>
      {panel === "settings" && <SettingsPanel service={settingsService} close={closePanel} />}
      {panel === "credits" && <CreditsPanel close={closePanel} />}
    </main>
  );
}
