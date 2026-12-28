import { controller } from "./controller";
import { bindings, actionHelp, lateralHelp, movementCode, releaseInput } from "./bindings";
import { StreetSound } from "../../../engine/tyron/sound";
import { WantedHUD, CaseLog } from "./WantedHUD";
import { destinations as directory } from "./navigation";
import { range, stations } from "./places";
import { HeldKeys } from "../../../engine/input/held-keys";
import { driveButton } from "../../vehicles/drive-buttons";
import { markets, policeBond } from "./economy";
import { routes, stops } from "./flow";
import { useEffect, useRef, useState } from "react";
import { initializePhysics } from "../../../engine/physics/physics-world";
import { play, type Controls, type Display } from "./island";
import { networks, westShore, type XY } from "../roads";
import { marks, sample } from "../trip";
import "./west.css";

const path = (points: XY[]) => points.map((p) => p.join(",")).join(" ");
const shore = path(westShore);
const grid = networks.filter((r) => r.district === "west");
const causeway = path(
  Array.from({ length: 110 }, (_, i) => {
    const p = sample((marks[2]! * i) / 109);
    return [p.x, p.z];
  }),
);

export default function West({ back }: { back?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new HeldKeys()).current;
  const controls = useRef<Controls>({
    keys,
    tone: (hz) => {
      const ctx = audio.current;
      if (!ctx || ctx.state !== "running") return;
      const o = ctx.createOscillator(),
        amp = ctx.createGain(),
        t = ctx.currentTime;
      o.type = hz < 200 ? "triangle" : "sine";
      o.frequency.setValueAtTime(hz, t);
      o.frequency.exponentialRampToValueAtTime(hz * 0.24, t + 0.17);
      amp.gain.setValueAtTime(0.09 * (controls.volume ?? 0.72), t);
      amp.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(amp).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.21);
    },
    look: 0,
    pitch: 0.084,
    action: false,
    jump: false,
    reset: false,
    paused: false,
  }).current;
  const [display, setDisplay] = useState<Display>(),
    [error, setError] = useState(""),
    [menu, setMenu] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  function checkpoint(restore: boolean, route?: string) {
    try {
      if (!controls.checkpoint) throw Error("Wait for the island to load");
      setSaveStatus(controls.checkpoint(restore));
      if (route) location.hash = route;
      if (restore) {
        setPin(controls.pin ?? "");
        const place = directory.find(p => p.code === controls.pin);
        if (place) setCategory(place.category);
      }
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : "Storage unavailable");
    }
  }
  const [pin, setPin] = useState(""),
    [category, setCategory] = useState("Emergency");
  const position = {
    x: Number(canvas.current?.dataset.x ?? 928),
    z: Number(canvas.current?.dataset.z ?? 4121),
  };
  const options = menu
    ? directory
        .filter((p) => p.category === category)
        .sort((a, b) => range(a.door, position) - range(b.door, position))
    : [];
  const selected = pin ? directory.find((p) => p.code === pin) : undefined;
  const route = menu ? controls.route?.(pin) : display?.route;
  const trace = route?.points.map(p=>p.x+","+p.z).join(" ");
  const interact = useRef<string>("KeyF");
  const [actionKey, setActionKey] = useState("KeyF");
  const [stickSize, setStickSize] = useState(100);
  const zoom = selected ? Math.max(400, (route?.metres ?? range(position,selected.door))*1.25) : Infinity;
  const detail = selected && zoom < 1150;
  const [layout,setLayout] = useState("auto");
  const [touch,setTouch] = useState(() => navigator.maxTouchPoints > 0);
  const compact = layout === "keyboard" || (layout === "auto" && !touch);
  const [actions, setActions] = useState(false);
  const [sensitivity, setSensitivity] = useState(1);
  const onFoot =
    display &&
    !["Exit", "Boarding", "Riding"].includes(display.action) &&
    (!display.field || display.field === "Foot pursuit");
  const equipped = display?.device;
  const ranged = display?.ranged;
  useEffect(() => {
    if (!onFoot) setActions(false);
  }, [onFoot]);
  const driving = display?.action === "Exit";
  const audio = useRef<AudioContext | undefined>(undefined);
  // Unlock audio only on a gesture. One shared siren follows the nearest
  // responding car, fading while paused, searching or at a stop.
  const siren = useRef<GainNode | undefined>(undefined);
  function enableAudio() {
    if (!window.AudioContext) return;
    const ctx = (audio.current ??= new AudioContext());
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    if (siren.current) return;
    const tone = ctx.createOscillator(),
      sweep = ctx.createOscillator(),
      depth = ctx.createGain();
    const volume = ctx.createGain();
    tone.frequency.value = 775;
    sweep.frequency.value = 0.61;
    depth.gain.value = 238;
    volume.gain.value = 0;
    sweep.connect(depth).connect(tone.frequency);
    tone.connect(volume).connect(ctx.destination);
    sweep.start();
    tone.start();
    siren.current = volume;
  }
  useEffect(() => {
    const gain = siren.current;
    if (!gain) return;
    const law = display?.law;
    let level = 0;
    if (!menu && law && (law.phase === "Pursuit" || law.phase === "Responding"))
      for (const unit of law.units)
        level = Math.max(level, 1 - range(unit, position) / 90);
    gain.gain.setTargetAtTime(0.031 * level * (controls.volume ?? 0.72), gain.context.currentTime, 0.12);
  }, [display, menu]);
  function honk() {
    controls.horn = true;
  }
  function toggle() {
    releaseInput(controls);
    setSaveStatus("");
    controls.paused = !controls.paused;
    controls.audio?.pause(controls.paused);
    setMenu(controls.paused);
  }
  useEffect(() => {
    let dead = false,
      stop: (() => void) | undefined;
    // Browsers require a real gesture, including for direct #play links.
    const unlock = () => {
      if (!window.AudioContext || controls.paused) return;
      try {
        controls.audio ??= new StreetSound();
        controls.audio.unlock();
      } catch {
        // Keep the game playable if this browser has no audio output.
      }
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    initializePhysics()
      .then(() => {
        if (!dead) stop = play(canvas.current!, controls, setDisplay);
      })
      .catch((e) => setError(String(e)));
    const key = (e: KeyboardEvent) => {
      if (e.type === "keydown" && !controls.paused && !e.repeat && ["KeyA","KeyS","KeyD","KeyW"].includes(e.code)) setTouch(false);
      const code = movementCode(e.code);
      if (controls.paused && code !== "Escape" && code !== "KeyM") return;
      if (e.type === "keyup") {
        keys.release(e.code);
        return;
      }
      if (code === bindings.jumpBrake || e.code.startsWith("Arrow")) e.preventDefault();
      if (e.repeat) return;
      if (code === "Escape" || code === "KeyM") toggle();
      else if (!controls.paused) {
        if (code === "KeyH" && canvas.current?.dataset.mode === "drive") honk();
        if (code === "KeyO") controls.rearPassenger = true;
        if (code === "KeyP") controls.passenger = true;
        if (code === bindings.pickup) controls.item = "pick";
        if (code === "KeyG") controls.item = "drop";
        if (code === "KeyT") controls.item = "throw";
        if (code === interact.current || (code === "Enter" && !(e.target instanceof HTMLButtonElement))) controls.action = true;
        if (code === "KeyB") controls.bond = true;
        if (code === "KeyY") controls.surrender = true;
        if (code === "KeyR") controls.reset = true;
        if (code === bindings.jumpBrake) controls.jump = true;
        keys.press(e.code, code);
      }
    };
    const blur = () => {
      releaseInput(controls);
      if (document.hidden && !controls.paused) toggle();
    };
    const sample = controller(keys);
    let frame = 0;
    function pollPad() {
      frame = requestAnimationFrame(pollPad);
      const pad = document.hasFocus() && navigator.getGamepads?.().find(p=>p?.mapping==="standard");
      const state = sample(pad || undefined, controls.paused);
      if (state.toggle) return toggle();
      if (!controls.paused) {
        if (state.confirm) controls.action = true;
        if (state.jump) controls.jump = true;
        return;
      }
      const elements = Array.from(document.querySelectorAll<HTMLElement>(
        ".westPlay article :is(button,select,input):enabled"));
      const focused = document.activeElement as HTMLElement;
      if (state.focus && elements.length) {
        const i = elements.indexOf(focused);
        elements[(i<0 ? 0 : i+state.focus+elements.length)%elements.length]?.focus();
      }
      if (!elements.includes(focused)) return;
      if (state.confirm && focused instanceof HTMLButtonElement) focused.click();
      if (state.adjust && focused instanceof HTMLSelectElement) {
        focused.selectedIndex = Math.min(focused.options.length-1,Math.max(0,focused.selectedIndex+state.adjust));
        focused.dispatchEvent(new Event("change",{bubbles:true}));
      }
    }
    if (typeof navigator.getGamepads === "function") frame = requestAnimationFrame(pollPad);
    window.addEventListener("pointerdown", enableAudio);
    window.addEventListener("keydown", enableAudio);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", blur);
    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("pointerdown", enableAudio);
      window.removeEventListener("keydown", enableAudio);
      void audio.current?.close();
      audio.current = undefined;
      siren.current = undefined;
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      controls.audio?.dispose();
      controls.audio = undefined;
      stop?.();
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", blur);
    };
  }, [controls, keys]);
  const hold = (code: string, label: string, title: string) => (
    <button
      aria-label={title}
      {...driveButton(keys, code, () => {
        if (code === bindings.jumpBrake) controls.jump = true;
      })}
    >
      {label}
    </button>
  );
  const drag = useRef([0, 0]);
  const stick = (e: React.PointerEvent<HTMLDivElement>) => {
    const pad = e.currentTarget;
    if (!pad.hasPointerCapture(e.pointerId)) return;
    const r = pad.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) / (r.width * 0.38),
      z = (r.top + r.height / 2 - e.clientY) / (r.height * 0.38);
    const d = Math.hypot(x, z);
    const amount =
      Math.min(1, Math.max(0, (d - 0.12) / 0.88)) / Math.max(d, 0.001);
    controls.stick = { right: x * amount, forward: z * amount };
    pad.style.setProperty("--sx", x * amount * 31 + "%");
    pad.style.setProperty("--sz", -z * amount * 31 + "%");
  };
  return (
    <main style={{"--pad-size":stickSize/100} as React.CSSProperties} className={"westPlay " + (compact ? "keyboard" : "touch") + (layout==="left" ? " swapped" : "")}
      onPointerDownCapture={e=>{if(e.pointerType==="touch")setTouch(true);}} onContextMenu={(e) => e.preventDefault()}>
      <canvas
        aria-label="West Island free roam"
        ref={canvas}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          controls.look -=
            (e.clientX - drag.current[0]!) *
            0.008 *
            sensitivity *
            (display?.aim && display.aim > 0.5 ? 0.62 : 1);
          controls.pitch = Math.max(
            -0.12,
            Math.min(
              0.72,
              controls.pitch +
                (e.clientY - drag.current[1]!) * 0.004 * sensitivity,
            ),
          );
          drag.current = [e.clientX, e.clientY];
        }}
      />
      {!display && (
        <div className="wLoad">
          {error || "Arriving at Kalos Grand…"}
          {error && back && <button onClick={back}>Back</button>}
        </div>
      )}
      {display && (
        <>
          <WantedHUD
            law={display.law}
            field={display.field}
            yieldNear={display.yieldNear}
            onYield={() => {
              controls.surrender = true;
            }}
          />
          <header>
            <div>
              <small>
                WEST ISLAND · {display.time}
                {display.light ? " · LIGHT 3D" : ""}
              </small>
              <strong>{display.road}</strong>
            </div>
            {driving && !display.passenger && !display.rearPassenger && (
              <button onClick={honk}>Horn</button>
            )}
            {display.passenger && (
              <button
                onClick={() => {
                  controls.passenger = true;
                }}
              >
                {display.passenger}
              </button>
            )}
            {display.rearPassenger && (
              <button
                onClick={() => {
                  controls.rearPassenger = true;
                }}
              >
                {display.rearPassenger}
              </button>
            )}
            {display.item && (
              <button onClick={() => (controls.item = "pick")}>
                {display.item}
              </button>
            )}
            {display.item === "Place" && (
              <>
                <button onClick={() => (controls.item = "drop")}>Drop</button>
                <button onClick={() => (controls.item = "throw")}>Throw</button>
              </>
            )}
            {display.field === "Detention" && (
              <button onClick={() => (controls.bond = true)}>
                Bail · ₦{policeBond}
              </button>
            )}
            <button onClick={toggle}>Map & pause</button>
          </header>
          {!menu && trace && !display.law.level && (
            <svg className="routeInset" aria-label="Route ahead" viewBox={`${position.x-100} ${position.z-100} 200 200`}>
              <polyline points={trace} fill="none" stroke="#ffb758" strokeWidth="6" strokeLinejoin="round" />
              <path transform={`translate(${position.x} ${position.z}) rotate(${-(display.heading??0)*180/Math.PI})`}
                d="M0 -17 L12 12 L0 7 L-12 12 Z" fill="#80ffe1" stroke="#102426" strokeWidth="3" />
            </svg>
          )}
          <aside>
            {display.mode} · {display.time}　<b>{display.speed}</b>
            {display.guide && (
              <span className="westGuide">{display.guide}</span>
            )}
            {display.device && <span>{display.device}</span>}
            {display.combat && <span>{display.combat}</span>}
            {display.hint && <span>{display.hint}</span>}
          </aside>
          {(!display.field || display.field === "Foot pursuit") && (
            <>
              {display.action !== "Exit" &&
                display.action !== "Boarding" &&
                display.action !== "Riding" && (
                  <div
                    className="wStick"
                    role="group"
                    aria-label="Movement joystick"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      stick(e);
                    }}
                    onPointerMove={stick}
                    onLostPointerCapture={(e) => {
                      controls.stick = undefined;
                      e.currentTarget.style.removeProperty("--sx");
                      e.currentTarget.style.removeProperty("--sz");
                    }}
                  >
                    <span />
                  </div>
                )}
              <div className="wPad">
                {hold(bindings.left, "‹", "Left")}
                {hold(bindings.right, "›", "Right")}
              </div>
              {onFoot && (
                <div className={"westTools" + (actions ? " open" : "")}>
                  <button
                    className="westToggle"
                    onClick={() => {
                      keys.clear();
                      setActions(!actions);
                    }}
                  >
                    {actions ? "Explore" : "Actions"}
                  </button>
                  {actions && (
                    <>
                      {hold("KeyV", "Switch", "Next device")}
                      {equipped
                        ? hold("KeyX", "Stow", "Holster device")
                        : hold("KeyH", "Grapple", "Grapple")}
                      {ranged
                        ? hold("KeyN", "Charge", "Recharge")
                        : hold("KeyI", "Push", "Push")}
                      {ranged
                        ? hold("KeyC", "Low", "Crouch while aiming")
                        : hold("KeyU", "Kick", "Kick")}
                      {ranged
                        ? hold("KeyZ", "Aim", "Aim")
                        : hold("KeyL", "Block", "Block")}
                      {hold(bindings.dodge, "Dodge", "Dodge")}
                      {!ranged && hold("KeyK", "Heavy", "Heavy attack")}
                      {hold(
                        "KeyJ",
                        ranged ? "Fire" : "Strike",
                        ranged ? "Fire" : "Light attack",
                      )}
                      {hold("ShiftLeft", "Run", "Run")}
                      {hold(bindings.jumpBrake, "Jump", "Jump or brake")}
                    </>
                  )}
                </div>
              )}
              {!!display.aim && display.aim > 0.22 && (
                <div
                  aria-hidden="true"
                  className="westSight"
                  style={{
                    width: 2 * (display.spread ?? 8),
                    opacity: display.aim,
                  }}
                />
              )}
              {(!actions || !onFoot) && (
                <div className="wPad right">
                  <button
                    className="getIn"
                    data-action-key={display.action==="Map" || display.action==="Find car" ? "M" : actionKey.replace(/^Key/,"")}
                    onClick={() => {
                      if (
                        display.action === "Riding" ||
                        display.action === "Boarding"
                      )
                        return;
                      if (
                        display.action === "Find car" ||
                        display.action === "Map"
                      )
                        toggle();
                      else controls.action = true;
                    }}
                  >
                    {display.action}
                  </button>
                  {hold("KeyW", "↑", "Forward")}
                  {hold(
                    "ShiftLeft",
                    driving ? "Slide" : "Run",
                    "Sprint or handbrake",
                  )}
                  {hold(
                    bindings.jumpBrake,
                    driving
                      ? "Brake"
                      : display.traverse === "Hang"
                        ? "Pull up"
                        : display.traverse || "Jump",
                    "Jump or brake",
                  )}
                  {hold(
                    "KeyS",
                    display.traverse === "Hang" ? "Drop" : "↓",
                    "Reverse",
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
      {menu && (
        <section role="dialog" aria-label="Island map">
          <svg viewBox={detail
            ? [(position.x+selected.door.x-zoom)/2,(position.z+selected.door.z-zoom)/2,zoom,zoom].join(" ")
            : "130 2800 1650 2330"} aria-label="West Island roads">
            <polygon points={shore} fill="#426456" />
            {[...grid.map((r) => path(r.v)), causeway].map((v, i) => (
              <polyline
                key={i}
                points={v}
                stroke="#ccd2b1"
                strokeWidth={detail?6:15}
                fill="none"
              />
            ))}
            <g visibility={detail?"hidden":"visible"} fill="white" fontSize="66" fontWeight="600">
              <text x="560" y="3270">
                Palm Circus
              </text>
              <text x="516" y="4842">
                Marina
              </text>
              <text x="585" y="4040">
                Kalos Grand
              </text>
            </g>
            {routes.map((r, i) => (
              <polyline
                key={r.name}
                points={r.road
                  .filter((_, k) => k % 8 === 0)
                  .map((p) => p.x + "," + p.z)
                  .join(" ")}
                fill="none"
                stroke={["#58e3c3", "#8ad5ff", "#fee098", "#ed9fda"][i]}
                strokeWidth={detail?2:10}
              />
            ))}
            {!detail && stops.map((b) => (
              <rect
                key={b.id}
                x={b.x - 19}
                y={b.z - 19}
                width="38"
                height="38"
                fill="#fff"
              />
            ))}
            {!detail && markets.map((m) => (
              <circle key={m.id} cx={m.x} cy={m.z} r="19" fill="#f46550" />
            ))}
            {!detail && options.map((p) => (
              <circle
                key={p.code}
                cx={p.door.x}
                cy={p.door.z}
                r={category === "Emergency" ? 26 : 11}
                fill="#ff9065"
              />
            ))}
            {display?.law.last && (
              <circle
                cx={display.law.last.x}
                cy={display.law.last.z}
                r={86}
                fill="#ffac4538"
                stroke="#ffbe5e"
                strokeWidth="9"
                strokeDasharray="18 11"
              />
            )}
            {!detail && display?.cars.map(([x, z], i) => (
              <circle key={i} cx={x} cy={z} r="34" fill="#ffbd47" />
            ))}
            {display?.law.units.map((p, i) => (
              <rect
                key={i}
                x={p.x - 25}
                y={p.z - 36}
                rx="11"
                width="50"
                height="72"
                fill="#2673f4"
                stroke="#c2ecff"
                strokeWidth="11"
              />
            ))}
            <circle
              cx={canvas.current?.dataset.x}
              cy={canvas.current?.dataset.z}
              r={detail?8:39}
              fill="#17eec9"
              stroke="white"
              strokeWidth={detail?2:13}
            />
            {selected && (
              <g fill="none" stroke="#ff8658">
                {trace && <polyline aria-label="Road route" points={trace} stroke="#ffad48" strokeWidth={detail?5:17} strokeLinejoin="round" />}
                <circle
                  cx={selected.door.x}
                  cy={selected.door.z}
                  r={detail?12:53}
                  strokeWidth={detail?4:12}
                />
              </g>
            )}
          </svg>
          <article>
            <small>KALOS CAPITAL　 /　 01</small>
            <h2>West Island</h2>
            {display && <CaseLog law={display.law} />}
            <div className="westDirectory">
              <label className="westQuality">
                Places
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {[...new Set(directory.map((p) => p.category))].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              <label className="westQuality">
                Pin
                <select
                  value={selected?.category === category ? pin : ""}
                  onChange={(e) => {
                    controls.pin = e.target.value;
                    setPin(controls.pin);
                  }}
                >
                  <option value="">Choose an entrance</option>
                  {options.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} · {Math.round(range(position, p.door))} m direct
                    </option>
                  ))}
                </select>
              </label>
              {selected && <p role="note">{route
                ? route.metres+" m · "+(route.driving ? "Road access · park safely and walk" : "Roads to entrance · watch for traffic")
                : "No clear road route. Arrow shows bearing only."}
                {selected.category==="Bus stops" && " · ₦100 per ride"}</p>}
              {selected && (
                <button
                  onClick={() => {
                    controls.pin = "";
                    setPin("");
                  }}
                >
                  Clear · {selected.name}
                </button>
              )}
              <small>
                {canvas.current?.dataset.visited ?? 0} discovered ·{" "}
                {stations.length} emergency services
              </small>
            </div>
            <p>
              Green marks your location. Gold marks cars you can drive. Take the
              hotel lift to floor 6. The causeways and Lagoon Bridge are closed.
            </p>
            <p>
              Controller · left stick move, right stick turn, A interact, B jump, X run, Start pause. D-pad browses menu choices.
              Drag to look. Use the stick or WASD to move. Left and right arrow
              keys turn or steer. Use {actionKey.replace(/^Key/,"")} or Enter at the driver's door. Steal a
              parked car or hijack stopped traffic. Tap Greet near a neighbour.
            </p>
            <p>
              WASD · Move　 F · Car, lift or greeting
              <br />
              C · Walk　 Shift · Run / slide　 Space · Jump / brake
              <br />{lateralHelp} · Sidestep or steer　 Shift + S · Jog backwards
              <br />{actionHelp[0]} · Dodge　 {actionHelp[1]} · Pick up object
              <br />H · Horn　 P · Front seat　 O · Rear seat. Stop to pick up
              or drop off. Pull up beside a waiting passenger on the passenger
              side.
            </p>
            <p>
              White squares mark bus stops. Board for ₦100 and tap Stop on the
              way. Red dots mark fruit stands. Save on foot before leaving to keep your wallet.
            </p>
            <label className="westQuality">
              Volume
              <input type="range" min="0" max="100" step="1"
                defaultValue={Math.round((controls.volume ?? 0.72) * 100)}
                onChange={(e) => { controls.volume = e.currentTarget.valueAsNumber / 100; }} />
            </label>
            {!display?.light && (
              <label className="westQuality">
                Graphics
                <select
                  defaultValue={controls.highGraphics ? "high" : "balanced"}
                  onChange={(event) => {
                    controls.highGraphics =
                      event.currentTarget.value === "high";
                  }}
                >
                  <option value="balanced">Balanced</option>
                  <option value="high">High</option>
                </select>
              </label>
            )}
            <label className="westQuality">
              Physics
              <select
                defaultValue={controls.physicsQuality ?? "auto"}
                onChange={(e) => {
                  const value = e.currentTarget.value;
                  controls.physicsQuality =
                    value === "low" || value === "high" ? value : undefined;
                }}
              >
                <option value="auto">Automatic</option>
                <option value="low">One nearby fall</option>
                <option value="high">Three nearby falls</option>
              </select>
            </label>
            <label className="westQuality">
              Time of day
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value)
                    controls.setMinute = Number(e.target.value);
                }}
              >
                <option value="">Continue · {display?.time}</option>
                <option value="361">Dawn</option>
                <option value="900">Afternoon</option>
                <option value="1065">Sunset</option>
                <option value="1140">Evening</option>
                <option value="1340">Night</option>
              </select>
            </label>
            <label className="westQuality">
              Weather
              <select
                defaultValue={controls.weather ?? "day"}
                onChange={(e) => {
                  controls.weather =
                    e.currentTarget.value === "rain" ? "rain" : "day";
                }}
              >
                <option value="day">Clear</option>
                <option value="rain">Light rain</option>
              </select>
            </label>
            <label className="westQuality">
              Street activity
              <select
                defaultValue={controls.density ?? "normal"}
                onChange={(event) => {
                  const choice = event.currentTarget.value;
                  if (
                    choice === "quiet" ||
                    choice === "normal" ||
                    choice === "busy"
                  )
                    controls.density = choice;
                }}
              >
                <option value="quiet">Quiet</option>
                <option value="normal">Normal</option>
                <option value="busy">Busy</option>
              </select>
            </label>
            <p>
              Activity changes as you travel. Reset at hotel to apply it
              immediately.
            </p>
            <label className="westQuality">Controls
              <select value={layout} onChange={e=>setLayout(e.target.value)}>
                <option value="auto">Automatic</option>
                <option value="keyboard">Keyboard</option>
                <option value="touch">Touch</option>
                <option value="left">Touch · left-handed</option>
              </select>
            </label>
            <label className="westQuality">Interact key
              <select value={actionKey} onChange={e=>{ interact.current=e.target.value;setActionKey(e.target.value); }}>
                <option value="KeyF">F</option>
                <option value="Backslash">Backslash</option>
                <option value="Numpad0">Numpad 0</option>
              </select>
            </label>
            <label className="westQuality">Joystick size
              <input type="range" min="80" max="120" value={stickSize} onChange={e=>setStickSize(e.target.valueAsNumber)}/>
            </label>
            <h3>West Island checkpoint</h3>
            <p>Save position, personal car, time, weather, wallet, purchases and map on this device.
              Hotel reset clears the session. Your checkpoint, case history and Chapter One saves stay separate.</p>
            <button onClick={() => checkpoint(false)}>Save West Island</button>
            <button onClick={() => checkpoint(true)}>Restore West Island</button>
            <button onClick={() => checkpoint(false, "#mega-park")}>Save &amp; ride to Mega Park</button>
            <p role="status">{saveStatus}</p>
            <button className="getIn" onClick={toggle}>
              Resume
            </button>
            <button
              onClick={() => {
                controls.reset = true;
                toggle();
              }}
            >
              Reset at hotel
            </button>
            <button
              onClick={() => {
                controls.suite = true;
                toggle();
              }}
            >
              Start in 601
            </button>
            <label>
              Look sensitivity{" "}
              <input
                aria-label="Look sensitivity"
                type="range"
                min=".4"
                max="1.6"
                step=".1"
                value={sensitivity}
                onChange={(e) => setSensitivity(Number(e.target.value))}
              />
            </label>
            <p>
              J strike / fire · K heavy · L cover · Q dodge · H grapple · U kick
              · I push · 1–0 select · V cycle · Z aim · N recharge · X holster
            </p>
            {back && <button onClick={back}>Capital drives</button>}
            <button onClick={() => { location.hash = "#new"; }}>Chapter One · Kalagun</button>
            <button onClick={() => { location.hash = ""; }}>Main menu</button>
          </article>
        </section>
      )}
    </main>
  );
}
