import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useStore } from "zustand";
import type { createSettingsService } from "../../app/settings";
import kalaLion from "../../assets/kala-state-lion.svg";
import { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { initializePhysics } from "../../engine/physics/physics-world";
import { createPedestrianNetwork, distanceBetween } from "../../world/pedestrian-network";
import type { Point } from "../../world/world-blueprint";
import { defaultWardrobe, protagonists } from "../characters/protagonist-definitions";
import { WardrobeStore } from "../characters/wardrobe-store";
import { CitizenStore, defaultSociety } from "./citizen-store";
import { ConversationPanel } from "./conversation-panel";
import { DistrictMap } from "./district-map";
import { openDistrict } from "./district-runtime";
import type { DistrictSample } from "./district-runtime";
import { destinations, marketQuarter } from "./market-quarter";
import type { DestinationId } from "./market-quarter";
import { defaultProperties, PropertyStore } from "./property-store";
import { defaultVehicles, VehicleStore } from "./vehicle-store";
import { VehiclePanel } from "./vehicle-panel";
import "./district.css";

const documents = new IndexedDbDocumentStore("bb-and-still-b");
const wardrobe = new WardrobeStore(documents);
const properties = new PropertyStore(documents);
const citizens = new CitizenStore(documents);
const garage = new VehicleStore(documents);
const walks = createPedestrianNetwork(marketQuarter.routes);
const guidance = new Map(destinations.map(({ id, at }) => [id, walks.guideTo(at)]));
const motionQuery = "(prefers-reduced-motion: reduce)";
const readReducedMotion = () => matchMedia(motionQuery).matches;
function listenForReducedMotion(notify: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function compass(angle: number) {
  const index = ((Math.round(-angle / (Math.PI / 4)) % 8) + 8) % 8;
  return ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][index];
}

function neighborhood([x, z]: Point) {
  const area = marketQuarter.districts.find(({ start, end }) => x >= start[0] && x <= end[0] && z >= start[1] && z <= end[1]);
  if (area) return area.name;
  if (Math.abs(z) < 7) return "Market Avenue";
  if (Math.abs(x - 10) < 6) return "Coast Road";
  if (x < 10 && Math.abs(z + 20) < 4) return "Traders Lane";
  return undefined;
}

export default function DistrictScreen({ settingsService }: { settingsService: ReturnType<typeof createSettingsService> }) {
  const preferences = useStore(settingsService.store, (state) => state.settings);
  const systemMotion = useSyncExternalStore(listenForReducedMotion, readReducedMotion);
  const options = useMemo(() => ({ preset: preferences.graphicsPreset, reducedMotion: preferences.reduceMotion || systemMotion }),
    [preferences.graphicsPreset, preferences.reduceMotion, systemMotion]);
  const currentOptions = useRef(options);
  const canvas = useRef<HTMLCanvasElement>(null);
  const runtime = useRef<ReturnType<typeof openDistrict>>(null);
  const [sample, setSample] = useState<DistrictSample>();
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const [destination, setDestination] = useState<DestinationId>();
  const [plainDialogue, setPlainDialogue] = useState(false);

  useEffect(() => {
    currentOptions.current = options;
    runtime.current?.configure(options);
  }, [options]);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let cancelled = false;
    let running: ReturnType<typeof openDistrict> | undefined;
    const savedProperties = properties.load().then((records) => ({ records, store: properties }))
      .catch(() => ({ records: defaultProperties }));
    const savedSociety = citizens.load().then((state) => ({ state, store: citizens }))
      .catch(() => ({ state: defaultSociety }));
    const savedGarage = garage.load().then((records) => ({ records, store: garage }))
      .catch(() => ({ records: defaultVehicles() }));
    void Promise.all([initializePhysics(), wardrobe.load().catch(() => defaultWardrobe), savedProperties, savedSociety, savedGarage])
      .then(([, savedWardrobe, property, society, vehicles]) => {
        if (cancelled) return;
        running = openDistrict(target, savedWardrobe, currentOptions.current, property, society, vehicles, setSample, () => {
          running?.dispose();
          runtime.current = null;
          setSample(undefined);
          setError("The browser lost its graphics context.");
        });
        runtime.current = running;
      }).catch((failure: unknown) => {
        if (!cancelled) setError(failure instanceof Error ? failure.message : "Market Quarter could not load.");
      });
    return () => {
      cancelled = true;
      running?.dispose();
      runtime.current = null;
    };
  }, [attempt]);

  const active = sample?.active ?? "charles";
  const position = sample?.actors[active];
  const at: Point | undefined = position && [position.x, position.z];
  const building = sample?.building;
  const society = sample?.society;
  const vehicle = sample?.vehicle;
  const riding = vehicle?.mode === "driving" || vehicle?.mode === "passenger";
  const area = at && neighborhood(at);
  const selected = destinations.find(({ id }) => id === destination);
  const route = at && destination && !riding ? guidance.get(destination)?.(at) : undefined;
  const arrived = selected && at && distanceBetween(selected.at, at) < 1.75;

  return (
    <main className="district-screen" data-text-size={preferences.textSize}>
      <div className="district-stage">
        <canvas className="district-viewport" key={attempt} ref={canvas} tabIndex={0}
          aria-label="Market Quarter viewport" aria-describedby="district-controls" />
        {(!sample || error) && (
          <div className="district-loading">
            {error ? <>
              <p role="alert">{error}</p>
              <button className="primary" onClick={() => {
                setError(undefined);
                setAttempt((current) => current + 1);
              }}>Reload district</button>
            </> : <p role="status">Loading Market Quarter…</p>}
          </div>
        )}
      </div>

      <header className="district-heading">
        <a className="district-back" href="#">← Main menu</a>
        <div className="district-location">
          <img src={kalaLion} alt="" width="46" height="46" />
          <div><span>Kalagos</span><h1>Market Quarter</h1></div>
        </div>
        {area && <p className="district-area">{area}</p>}
        {society && <div className="district-time">
          <time aria-label="District time">{society.time}</time>
          <button type="button" onClick={(event) => {
            runtime.current?.waitHour();
            if (event.detail > 0) canvas.current?.focus({ preventScroll: true });
          }}>Wait an hour</button>
        </div>}
      </header>

      <aside className="district-navigation" aria-labelledby="district-nav-heading">
        <div className="district-navigation-header">
          <h2 id="district-nav-heading">District map</h2>
          <span className="district-compass" aria-label={`View heading ${sample ? compass(sample.cameraHeading) : "N"}`}>
            ↑ N
          </span>
        </div>
        <DistrictMap sample={sample} route={arrived ? undefined : route} destination={destination} choose={setDestination} />
        <label className="district-destination">
          <span>Destination</span>
          <select disabled={!sample} value={destination ?? ""} onChange={(event) => {
            const next = destinations.find(({ id }) => id === event.target.value);
            setDestination(next?.id);
          }}>
            <option value="">None selected</option>
            {destinations.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        {selected && (
          <p className="district-route" aria-label="Route status">
            {arrived ? <span role="status">Arrived at {selected.name}</span> : route
              ? <><strong>{Math.ceil(route.distance)} m</strong> <span>on foot</span></>
              : <span>{riding ? "Walking route paused" : "Route unavailable"}</span>}
          </p>
        )}
      </aside>

      {building && (
        <aside className="district-building" aria-label="Building details" data-indoors={building.indoors}>
          <div className="district-building-title">
            <h2>{building.name}</h2>
            <span>{building.tenure}</span>
          </div>
          {building.indoors && <p className="district-utilities" aria-label="Room utilities">
            <span>{building.powered ? "Light on" : "Light off"}</span>
            <span>{building.runningWater ? "Tap running" : "Tap off"}</span>
          </p>}
          {building.action && <button type="button" className="district-interact" disabled={!building.canInteract}
            onClick={(event) => {
              runtime.current?.interact();
              if (event.detail > 0) canvas.current?.focus({ preventScroll: true });
            }}>
            {building.action} <kbd aria-hidden="true">E</kbd>
          </button>}
          {building.message && <p className="district-building-message" role="status">{building.message}</p>}
        </aside>
      )}

      <footer className="district-hud">
        {vehicle && <VehiclePanel vehicle={vehicle} action={(service, pointer) => {
          runtime.current?.vehicleAction(service);
          if (pointer) canvas.current?.focus({ preventScroll: true });
        }} />}
        {sample?.vehicleNotice && <p role="status">{sample.vehicleNotice}</p>}
        {society?.ambient && !society.conversation && <p className="district-overheard">
          {plainDialogue ? (society.ambient.plain ?? society.ambient.original) : society.ambient.original}
        </p>}
        {!riding && society?.contact && !society.conversation && <button type="button" className="district-contact"
          onClick={() => runtime.current?.talk()}>
          <span><strong>Talk to {society.contact.name}</strong><small>{society.contact.activity}</small></span><kbd aria-hidden="true">T</kbd>
        </button>}
        <button type="button" aria-label="Switch protagonist" className="district-actor"
          disabled={!sample || riding} onClick={() => runtime.current?.switchProtagonist()}>
          <span aria-label="Active protagonist">{protagonists[active].name}</span><kbd>Q</kbd>
        </button>
        <p id="district-controls">
          {vehicle?.mode === "driving" ? <>
            <span><kbd>W/S</kbd> Accelerate / reverse</span> <span><kbd>A/D</kbd> Steer</span> <span><kbd>Space</kbd> Brake</span>
          </> : !riding && <>
            <span><kbd>WASD</kbd> Move</span> <span><kbd>Shift</kbd> Sprint</span> <span><kbd>Space</kbd> Jump</span>
            <span><kbd>E</kbd> Interact</span> <span><kbd>T</kbd> Talk</span>
          </>}
          <span><kbd>Drag</kbd> Look</span>
        </p>
      </footer>
      {society?.conversation && <ConversationPanel key={society.conversation.id} conversation={society.conversation}
        plain={plainDialogue} setPlain={setPlainDialogue}
        choose={(topic) => runtime.current?.speak(topic)} close={() => {
          runtime.current?.endConversation();
          canvas.current?.focus({ preventScroll: true });
        }} />}
    </main>
  );
}
