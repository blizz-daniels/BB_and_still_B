import {
  graphicsPresetNames,
  isGraphicsPresetName,
} from "../engine/rendering/graphics-presets";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useStore } from "zustand";
import { defaultSettings } from "../app/settings";
import type { createSettingsService, MenuSettings } from "../app/settings";
import { Backdrop } from "./rooftop/backdrop";
import { Wordmark } from "./rooftop/title";
import kalaLion from "../assets/kala-state-lion.svg";
import { recordStartupTiming } from "../engine/core/performance";

type SettingsService = ReturnType<typeof createSettingsService>;
type PanelName = "settings" | "credits";

const marks = {
  play: "M6 3v18l15-9Z",
  market:
    "M3 10v11h18V10M2 10l2-7h16l2 7q-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0-2.5 4-5 0ZM9 21v-6h6v6",
  car: "M3 17v3h3v-3h12v3h3v-3M2 17v-5l2-2 2-5h12l2 5 2 2v5ZM4 10h16M6 13.5h2M16 13.5h2",
  road: "M8 3 2 21M16 3l6 18M12 3v2M12 9v3M12 17v4",
  city: "M2 21h20M4 21V8h6v13M10 21V3h7v18M17 11h4v10M7 12v1m0 3v1M13.5 7v1m0 3v1m0 3v1",
  settings:
    "M10 2h4l.6 2.5L17 6l2.5-.8 2 3.5-1.9 1.9v2.8l1.9 1.9-2 3.5-2.5-.8-2.4 1.5L14 22h-4l-.6-2.5L7 18l-2.5.8-2-3.5 1.9-1.9v-2.8L2.5 8.7l2-3.5L7 6l2.4-1.5ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0",
  credits:
    "M3 6h18v14H3ZM8 6l3-3M14 6l3-3M3 11h18M7 6l-2 5M13 6l-2 5M19 6l-2 5",
  view: "M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5M9 12h6",
  close: "M5 5l14 14M5 19 19 5",
  sun: "M2 17h20M6 21h12M6 14a6 6 0 0 1 12 0M12 2v2M4 6l1.5 1.5M20 6l-1.5 1.5M1 13h1M22 13h1",
  pause: "M8 5v14m8-14v14",
  next: "M4 12h15m-5-5 5 5-5 5",
};
function Icon({ name }: { name: keyof typeof marks }) {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={name === "pause" ? 3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={marks[name]} />
    </svg>
  );
}
function Modal({
  title,
  close,
  children,
  saving = false,
}: {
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
      onCancel={(event) => {
        if (saving) event.preventDefault();
      }}
    >
      <div className="panel-heading">
        <h2 id="panel-title">{title}</h2>
        <button
          className="close-panel"
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
          disabled={saving}
        >
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

function SettingsPanel({
  service,
  close,
}: {
  service: SettingsService;
  close: () => void;
}) {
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
      <form
        onSubmit={(event) => {
          void apply(event);
        }}
      >
        <fieldset disabled={storage === "loading" || pending}>
          <legend className="sr-only">Menu accessibility</legend>
          <label className="setting-row">
            Menu text size
            <select
              value={draft.textSize}
              onChange={(event) => {
                const textSize =
                  event.target.value === "large" ? "large" : "standard";
                setEdited({ ...draft, textSize });
              }}
            >
              <option value="standard">Standard</option>
              <option value="large">Large</option>
            </select>
          </label>
          <label className="setting-row">
            Graphics quality
            <select
              value={draft.graphicsPreset}
              onChange={(event) => {
                const graphicsPreset = event.target.value;
                if (isGraphicsPresetName(graphicsPreset))
                  setEdited({ ...draft, graphicsPreset });
              }}
            >
              {graphicsPresetNames.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label className="setting-row">
            Reduce menu motion
            <input
              type="checkbox"
              checked={draft.reduceMotion}
              onChange={(event) => {
                setEdited({ ...draft, reduceMotion: event.target.checked });
              }}
            />
          </label>
          <div className="panel-actions">
            <button
              className="secondary"
              type="button"
              onClick={() =>
                setEdited({
                  ...defaultSettings,
                })
              }
            >
              Restore defaults
            </button>
            <button className="primary" type="submit">
              Apply settings
            </button>
          </div>
        </fieldset>
        {storage === "loading" && <p role="status">Reading saved settings…</p>}
        {storage === "invalid" && (
          <p role="status">
            Saved settings could not be read. Apply settings to replace them.
          </p>
        )}
        {storage === "unavailable" && (
          <p role="status">
            Browser storage could not be read. The menu is using defaults.
          </p>
        )}
        {pending && <p role="status">Saving settings…</p>}
        {error && (
          <p role="alert">
            Couldn’t save settings. Check that your browser allows local storage
            and try again.
          </p>
        )}
      </form>
    </Modal>
  );
}

function CreditsPanel({ close }: { close: () => void }) {
  return (
    <Modal title="Credits" close={close}>
      <dl className="credits">
        <div>
          <dt>Creative direction</dt>
          <dd>Kings of Kala project owner</dd>
        </div>
        <div>
          <dt>Game development</dt>
          <dd>Kings of Kala development team</dd>
        </div>
        <div>
          <dt>Rooftop scene</dt>
          <dd>
            Original composition by the Kings of Kala project owner. Charles and
            Reggie rendered in Tyron.
          </dd>
        </div>
        <div>
          <dt>Engine &amp; audio</dt>
          <dd>
            Tyron engine, KoK sound design and owner-supplied footsteps.
            Temporary Flite guide voices.
          </dd>
        </div>
        <div>
          <dt>Movement</dt>
          <dd>KoK Character Creator, Adobe Mixamo and Quaternius</dd>
        </div>
        <div>
          <dt>Kala State lion</dt>
          <dd>Original emblem created for Kings of Kala</dd>
        </div>
      </dl>
    </Modal>
  );
}

export function MainMenu({
  settingsService,
}: {
  settingsService: SettingsService;
}) {
  const settings = useStore(settingsService.store, (state) => state.settings);
  const [panel, setPanel] = useState<PanelName>();
  useEffect(() => {
    if (performance.getEntriesByName("bb:app-ready").length === 0)
      recordStartupTiming();
  }, []);

  const [cinema, setCinema] = useState(false);
  const [paused, setPaused] = useState(false);
  const links = useRef<HTMLElement>(null);
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (panel || e.ctrlKey || e.altKey || e.metaKey) return;
      if (e.key === "Escape" && cinema) setCinema(false);
      if (cinema || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault();
      const rows = Array.from(links.current!.querySelectorAll("a"));
      const i = rows.findIndex((r) => r === document.activeElement);
      rows[
        i < 0
          ? e.key === "ArrowDown"
            ? 0
            : rows.length - 1
          : (i + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length
      ]?.focus();
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [panel, cinema]);
  function closePanel() {
    setPanel(undefined);
  }
  return (
    <main
      className="main-menu"
      data-cinema={cinema}
      data-text-size={settings.textSize}
      data-reduced-motion={settings.reduceMotion}
    >
      <div className="sky-window">
        <Backdrop settings={settings} paused={paused || !!panel} />
      </div>
      <div className="cinema-tools">
        {!settings.reduceMotion && !cinema && (
          <button
            className="motion-switch"
            aria-label={paused ? "Resume scene" : "Pause scene"}
            title={paused ? "Resume scene" : "Pause scene"}
            onClick={() => setPaused(!paused)}
          >
            <Icon name={paused ? "play" : "pause"} />
          </button>
        )}
        <button
          aria-label={cinema ? "Show menu" : "Hide menu"}
          title={cinema ? "Show menu" : "Hide menu"}
          onClick={() => setCinema(!cinema)}
        >
          <Icon name={cinema ? "close" : "view"} />
        </button>
      </div>
      <section
        className="menu-column"
        aria-labelledby="game-title"
        inert={cinema}
        aria-hidden={cinema}
      >
        <Wordmark />
        <nav ref={links} className="menu-navigation" aria-label="Main menu">
          <a className="menu-row play-link" href="#play">
            <Icon name="play" />
            Play Kalos
            <Icon name="next" />
          </a>
          <a className="menu-row" href="#kalagun">
            <Icon name="market" />
            Kalagun <small>Road 8 market</small>
          </a>
          <a className="menu-row" href="#drive">
            <Icon name="car" />
            Free Drive
          </a>
          <a className="menu-row" href="#west-island">
            <Icon name="road" />
            Capital drives
          </a>
          <a className="menu-row" href="#kalagos">
            <Icon name="city" />
            Explore Kalagos
          </a>
        </nav>
        <div className="menu-options">
          <button type="button" onClick={() => setPanel("settings")}>
            <Icon name="settings" />
            Settings
          </button>
          <button type="button" onClick={() => setPanel("credits")}>
            <Icon name="credits" />
            Credits
          </button>
        </div>
      </section>
      {import.meta.env.MODE !== "player" && (
        <section
          className="studio-menu"
          aria-labelledby="studio-label"
          inert={cinema}
          aria-hidden={cinema}
        >
          <h2 id="studio-label">Development tools</h2>
          <a href="#assets">Asset Library</a>
          <a href="#world">World Editor</a>
          <a href="#sandbox">Development Sandbox</a>
          <a href="#characters">Charles &amp; Reggie</a>
          <span>Development build · Kalos Capital</span>
        </section>
      )}
      <footer className="menu-place" aria-hidden={cinema}>
        <img src={kalaLion} width="26" height="26" alt="" />
        Kalos Capital
        <i />
        <Icon name="sun" />
        17:32
      </footer>
      {panel === "settings" && (
        <SettingsPanel service={settingsService} close={closePanel} />
      )}
      {panel === "credits" && <CreditsPanel close={closePanel} />}
    </main>
  );
}
