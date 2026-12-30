import { controller } from "./controller";
import { bindings, actionHelp, lateralHelp, movementCode, releaseInput } from "./bindings";
import { StreetSound } from "../../../engine/tyron/sound";
import { WantedHUD, CaseLog } from "./WantedHUD";
import { range, stations } from "./places";
import { HeldKeys } from "../../../engine/input/held-keys";
import { driveButton } from "../../vehicles/drive-buttons";
import {
  addresses,
  navigatorFor,
  meters,
  type Destination,
} from "./navigation";
import { StreetMap } from "./StreetMap";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { initializePhysics } from "../../../engine/physics/physics-world";
import { play, type Controls, type Display } from "./island";
import "./west.css";
import "./street-map.css";

export default function West({
  back,
  lead="charles",
  market = false,
}: {
  back?: () => void;
  lead?: "charles" | "reggie";
  market?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new HeldKeys()).current;
  const controls = useRef<Controls>({
    lead,keys,
    struggle:{taps:0,held:false,active:false,assist:false,visible:false},
    destination: market ? "kalagun" : undefined,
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
  const effort=controls.struggle!;
  const [display, setDisplay] = useState<Display>(),
    [error, setError] = useState(""),
    [menu, setMenu] = useState(false);
  const promptVisible=!!display?.breakFree && !menu;
  useLayoutEffect(()=>{
    effort.visible=promptVisible;
  },[effort,promptVisible]);
  const [saveStatus, setSaveStatus] = useState("");
  function checkpoint(restore: boolean, route?: string) {
    try {
      if (!controls.checkpoint) throw Error("Wait for the island to load");
      setSaveStatus(controls.checkpoint(restore));
      if (route) location.hash = route;
      if (restore) {

        const place = addresses[0]!.find(p => p.code === controls.pin);
        select(place);
      }
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : "Storage unavailable");
    }
  }
  const [target, setTarget] = useState<{
      market: boolean;
      place: Destination;
    }>(),
    [category, setCategory] = useState("Emergency");
  const inMarket = display?.market ?? market;
  const book = addresses[+inMarket]!;
  const selected = target?.market === inMarket ? target.place : undefined;
  function select(place?: Destination) {
    setTarget(place ? { market: inMarket, place } : undefined);
    if (place && place.code !== "custom" && place.category !== "Cars")
      setCategory(place.category);
  }
  controls.pinFood = select;
  controls.pin = !inMarket && selected && book.some(p=>p.code===selected.code) ? selected.code : undefined;
  const group = book.some((p) => p.category === category)
    ? category
    : book[0]!.category;
  useEffect(() => {
    setTarget(undefined);
    setCategory(inMarket ? "Landmarks" : "Emergency");
  }, [inMarket]);
  const position = controls.radar ?? {
    x: Number(canvas.current?.dataset.x ?? 928),
    z: Number(canvas.current?.dataset.z ?? 4121),
  };
  const options = menu
    ? book
        .filter((p) => p.category === group)
        .sort((a, b) => range(a.door, position) - range(b.door, position))
    : [];
  const interact = useRef<string>("KeyF");
  const [actionKey, setActionKey] = useState("KeyF");
  const [stickSize, setStickSize] = useState(100);
  const [layout,setLayout] = useState("auto");
  const [touch,setTouch] = useState(() => navigator.maxTouchPoints > 0);
  const compact = layout === "keyboard" || (layout === "auto" && !touch);
  const route = useMemo(
    () => (selected ? navigatorFor(inMarket, selected.door) : undefined),
    [selected, inMarket],
  );
  const trip = useMemo(
    () => route?.({ x: position.x, z: position.z }),
    [route, position.x, position.z],
  );
  controls.needsBearing = !!selected && !trip;
  const guide = selected
    ? trip
      ? (trip.arrived ? "Arrived · " : trip.instruction + "  /  ") +
        selected.name +
        " · " +
        meters(trip.meters)
      : display?.guide ?? ("No road access · " + selected.name)
    : undefined;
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
    if (law?.medical && !law.onScene && !menu)
      level = Math.max(level, 0.76 * (1 - range(law.medical, position) / 85));
    gain.gain.setTargetAtTime(
      0.031 * level * (controls.volume ?? 0.72),
      gain.context.currentTime,
      0.12,
    );
  }, [display, menu]);
  function honk() {
    controls.horn = true;
  }
  function toggle() {
    if(document.pointerLockElement===canvas.current)document.exitPointerLock?.();
    releaseInput(controls);
    setSaveStatus("");
    controls.choice = undefined;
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
      if(code==="KeyJ" && effort.active){
        e.preventDefault();
        if(e.type==="keyup"){effort.held=false;keys.release(e.code,true);}
        else if(!controls.paused && !e.repeat){
          controls.padLabel=undefined;
          effort.taps++;
          effort.held=true;
        }
        return;
      }
      if (controls.paused && code !== "Escape" && code !== "KeyM") return;
      if (e.type === "keyup") {
        keys.release(e.code);
        return;
      }
      if (code === bindings.jumpBrake || e.code.startsWith("Arrow")) e.preventDefault();
      if (e.repeat) return;
      if (code === "Escape" || code === "KeyM") toggle();
      else if (!controls.paused) {
        if(effort.active && !["KeyW","KeyA","KeyS","KeyD"].includes(code))return;
        if (
          /^Digit[123]$/.test(code) &&
          canvas.current?.parentElement?.querySelector(".westChat")
        ) {
          controls.choice = Number(code.slice(-1)) - 1;
          return;
        }
        if (code === "KeyH" && canvas.current?.dataset.mode === "drive") honk();
        if (code === "KeyO") controls.rearPassenger = true;
        if (code === "KeyP") controls.passenger = true;
        if (code === bindings.pickup) controls.item = "pick";
        if (code === "KeyG") controls.item = "drop";
        if (code === "KeyT") controls.item = "throw";
        if (code === interact.current || (code === "Enter" && !(e.target instanceof HTMLButtonElement))) controls.action = true;
        if (code === "KeyB") controls.firstPerson = !controls.firstPerson;
        if (code === "KeyY") controls.surrender = true;
        if (code === "KeyR") controls.reset = true;
        if (code === bindings.jumpBrake) controls.jump = true;
        keys.press(e.code, code);
      }
    };
    const blur = () => {
      releaseInput(controls);
      if ((document.hidden || effort.active) && !controls.paused) toggle();
    };
    const unlockMouse=()=>{
      if(document.pointerLockElement!==canvas.current) {
        keys.release("mouse-fire",true);
        keys.release("mouse-aim",true);
      }
    };
    document.addEventListener("pointerlockchange",unlockMouse);
    const sample = controller(keys);
    let frame = 0, lastSquare=false;
    function pollPad() {
      frame = requestAnimationFrame(pollPad);
      const pad = document.hasFocus() && navigator.getGamepads?.().find(p=>p?.mapping==="standard");
      const state = sample(pad || undefined, controls.paused,effort.active);
      if(pad && (pad.buttons.some(b=>b.pressed) || !controls.padLabel)){
        controls.padLabel=/sony|playstation|dualshock|dualsense|054c/i.test(pad.id)?"□":"X";
      }else if(!pad)controls.padLabel=undefined;
      if(effort.active && !controls.paused && pad){
        if(state.square){effort.taps++;effort.held=true;}
        if(!pad.buttons[2]?.pressed && lastSquare)effort.held=false;
      }
      lastSquare=!!pad && !!pad.buttons[2]?.pressed;
      if (state.toggle) return toggle();
      if (!controls.paused) {
        if(effort.active)return;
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
      document.removeEventListener("pointerlockchange",unlockMouse);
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
        aria-label={
          display?.market ? "Kalagun free roam" : "West Island free roam"
        }
        ref={canvas}
        onDoubleClick={(e) => {
          if (onFoot && !controls.paused && matchMedia("(pointer:fine)").matches)
            e.currentTarget.requestPointerLock?.()?.catch(() => {});
        }}
        onMouseDown={(e) => {
          if (!onFoot || controls.paused) return;
          if (e.button === 2) keys.press("mouse-aim", ranged ? "KeyZ" : "KeyL");
          if (e.button === 0 && (document.pointerLockElement === canvas.current || (e.buttons & 2)))
            keys.press("mouse-fire", "KeyJ");
        }}
        onMouseUp={e=>keys.release(e.button===2?"mouse-aim":"mouse-fire")}
        onPointerDown={(e) => {
          if(document.pointerLockElement!==canvas.current)e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          const locked=document.pointerLockElement===canvas.current;
          if (controls.paused||(!locked&&!e.currentTarget.hasPointerCapture(e.pointerId))) return;
          const dx=locked ? e.movementX : e.clientX-drag.current[0]!;
          const dy=locked ? e.movementY : e.clientY-drag.current[1]!;
          const gain = sensitivity * (locked ? 0.0028 : 0.006) * ((display?.aim ?? 0) > 0.9 ? 0.62 : 1);
          controls.look-=dx*gain;
          controls.pitch=Math.max(-1.36,Math.min(1.65,controls.pitch+dy*gain));
          drag.current=[e.clientX,e.clientY];
        }}
      />
      <div className="marketLoading" role="status">
        Arriving at Road 8 market…
      </div>
      {!display && (
        <div className="wLoad">
          {error ||
            (market
              ? "Arriving at Road 8 market…"
              : "Arriving at Kalos Grand…")}
          {error && back && <button onClick={back}>Back</button>}
        </div>
      )}
      {display && (
        <>
          {display.field && ["Busted","Blackout","Release"].includes(display.field) &&
            <div className={"westBust "+display.field} role="status">
              {display.field==="Busted" && <strong>BUSTED</strong>}
            </div>}
          {display.breakFree && !menu && <div className="escapePrompt">
            <div><strong>BREAK FREE</strong><span>{display.breakFree.seconds.toFixed(1)} s</span></div>
            <progress max="100" value={display.breakFree.progress} aria-label="Escape progress"/>
            <button type="button" onPointerDown={e=>{
              if(!effort.active || e.button!==0)return;
              e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
              effort.taps++;effort.held=true;
            }} onLostPointerCapture={()=>effort.held=false}
              onKeyDown={e=>{if((e.key===" "||e.key==="Enter")&&!e.repeat){effort.taps++;effort.held=true;}}}
              onKeyUp={()=>effort.held=false}>
              {effort.assist?"Hold":"Tap"} {controls.padLabel??(compact?"J":"here")} {effort.assist?"to escape":"repeatedly"}
            </button>
          </div>}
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
                {display.market ? "KALAGUN" : "WEST ISLAND"} · {display.time}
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
            {onFoot && <button aria-label="Switch camera" aria-pressed={!!controls.firstPerson}
              onClick={()=>{controls.firstPerson=!controls.firstPerson;}}>
              {controls.firstPerson ? "3rd person" : "1st person"}
            </button>}
          </header>
          {!menu && (
            <button
              className="streetRadar"
              onClick={toggle}
              aria-label="Map & pause"
            >
              <StreetMap
                controls={controls}
                display={display}
                destination={selected}
                trip={trip}
              />
              <span>Map &amp; pause</span>
            </button>
          )}
          {display.dialogue && !menu ? (
            <div className="westChat" role="dialog" aria-label="Conversation">
              <strong>
                {display.dialogue.name}　·　{display.dialogue.job}
              </strong>
              <p aria-live="polite">{display.dialogue.text}</p>
              <div>
                {display.dialogue.choices.map((label, i) => (
                  <button
                    key={label}
                    onClick={() => {
                      controls.choice = i;
                    }}
                  >
                    <b>{i + 1}</b>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <aside hidden={!!display.field && display.field!=="Foot pursuit"}>
              {display.mode} · {display.time}　<b>{display.speed}</b>
              {guide && <span className="westGuide">{guide}</span>}
              {display.device && <span>{display.device}</span>}
              {display.combat && <span>{display.combat}</span>}
              {display.hint && <span>{display.hint}</span>}
            </aside>
          )}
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
                      {!equipped && hold("KeyN", "Phone", "Hold phone to ear")}
                      {equipped
                        ? hold("KeyX", "Stow", "Holster device")
                        : hold("KeyH", "Grapple", "Grapple")}
                      {display?.chargeable
                        ? hold("KeyN", "Charge", "Recharge")
                        : hold("KeyI", "Push", "Push")}
                      {!ranged && hold("KeyU","Kick","Kick")}
                      {!equipped || ranged ? hold("KeyC","Low","Crouch") : null}
                      {ranged && hold("KeyI","Bash","Close strike")}
                      {ranged
                        ? hold("KeyZ", "Aim", "Aim")
                        : hold("KeyL", "Guard", "Tap to counter or hold to block")}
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
                    driving ? "Brake" : "Jump",
                    "Jump or brake",
                  )}
                  {hold(
                    "KeyS",
                    "↓",
                    driving ? "Reverse" : "Walk toward camera",
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
      {menu && (
        <section
          className="streetPause"
          role="dialog"
          aria-modal="true"
          aria-label={display?.market ? "Kalagun map" : "Island map"}
        >
          {display && (
            <StreetMap
              controls={controls}
              display={display}
              destination={selected}
              trip={trip}
              nearby={options}
              select={(place) =>
                select(
                  selected?.code === place.code &&
                    (place.code !== "custom" ||
                      range(place.door, selected.door) < 1)
                    ? undefined
                    : place,
                )
              }
            />
          )}
          <article>
            <small>KALOS　 /　 FREE ROAM　 ·　 {display?.time}</small>
            <h2>{inMarket ? "Kalagun · New Haven" : "West Island"}</h2>
            <div className="streetActions">
              <button className="getIn" onClick={toggle}>
                Resume
              </button>
              <button
                onClick={() => {
                  controls.destination = display?.market ? "west" : "kalagun";
                  setTarget(undefined);
                  toggle();
                }}
              >
                {display?.market
                  ? "Travel to West Island"
                  : "Travel to Kalagun"}
              </button>
            </div>
            <div className="westDirectory">
              <label className="westQuality">
                Places
                <select
                  value={group}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {[...new Set(book.map((p) => p.category))].map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
              <label className="westQuality">
                Pin
                <select
                  value={selected?.category === group ? selected.code : ""}
                  onChange={(e) => {
                    select(book.find((a) => a.code === e.target.value));
                  }}
                >
                  <option value="">Choose an entrance</option>
                  {options.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name}
                      {selected?.code === p.code && trip
                        ? " · " + meters(trip.meters)
                        : " · ~" + meters(range(position, p.door))}
                    </option>
                  ))}
                </select>
              </label>
              {selected?.category === "Bus stops" && <p role="note">₦100 per ride</p>}
              {selected && (
                <div className="gpsSummary" aria-live="polite">
                  <div>
                    <strong>{selected.name}</strong>
                    <span>
                      {trip
                        ? trip.arrived
                          ? "Arrived"
                          : meters(trip.meters) + " · " + trip.instruction
                        : "No road access"}
                    </span>
                  </div>
                  <button onClick={() => select()} aria-label="Clear route">
                    Clear
                  </button>
                </div>
              )}
              <small>
                {inMarket
                  ? "Road 8 · Market stalls"
                  : (canvas.current?.dataset.visited ?? 0) +
                    " discovered · " +
                    stations.length +
                    " emergency services"}
              </small>
            </div>
            {display && <CaseLog law={display.law} />}
            <details>
              <summary>Getting around</summary>
              <p>
                Move with the left stick and look with the right. Use A to interact, B to jump, X to run and Start to pause.
                Strike with J or RB, tap L or LB to counter, hold to guard and use Q or Y to dodge.
                When pinned, tap J, □ or X repeatedly. You can switch to holding the button in this menu. Drag the map to explore. Pinch, scroll or use + and − to zoom.
                Tap a building, marker or street for GPS. The solid line follows
                roads. Dots show the approach to the road or entrance. Tap the
                pin again to clear it.
              </p>
              <p>
                Travel on foot or in a stopped car. Press F by the green express
                sign at the Grand car park or Road 8 to cross districts. Tap Buy
                or press F at a market stall.
              </p>
              <p>
                Drag to look. Use the stick or WASD to move. Left and right
                arrow keys orbit or steer. Use F or Enter at the driver's door.
                Steal a parked car or hijack stopped traffic. Tap Greet near a
                neighbour.
              </p>
              <p>
                WASD · Move　 {actionKey.replace(/^Key/,"")} · Car, lift or greeting
                <br />
                Alt · Walk　 C · Crouch　 Shift · Run / slide　 Space · Jump, vault or climb / brake
                <br />B · Switch camera on foot　 1–0 · Equip　 V · Cycle　 X · Stow
                <br />Z · Aim　 J · Fire or punch　 N · Recharge　 I · Push or bash
                <br />K · Heavy　 L · Counter / hold to guard　 U · Kick　 H · Grapple
                <br />Double-click to capture the mouse. Right button aims or guards.
                Left button fires or strikes. Esc releases the mouse.
                <br />{lateralHelp} · Turn and move　 S · Walk toward camera
                <br />{actionHelp[0]} · Dodge　 {actionHelp[1]} · Pick up
                <br />N · Hold phone when unarmed<br />H · Horn　 P · Front seat　 O · Rear seat. Stop to pick up
                or drop off. Pull up beside a waiting passenger on the passenger
                side.
              </p>
              {!display?.market && (
                <p>
                  Take the hotel lift to floor 6. White squares mark bus stops.
                  Board for ₦100 and tap Stop on the way. Orange dots mark fruit
                  stands. The ₦1,000 wallet resets when you reset or leave free
                  roam.
                </p>
              )}
            </details>
            <label className="westQuality">
              Volume
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                defaultValue={Math.round((controls.volume ?? 0.72) * 100)}
                onChange={(e) => {
                  controls.volume = e.currentTarget.valueAsNumber / 100;
                }}
              />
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
                defaultValue={controls.weather ?? "auto"}
                onChange={(e) => {
                  controls.weather =
                    e.currentTarget.value as "day"|"auto"|"storm"|"rain";
                }}
              >
                <option value="auto">Dynamic</option>
                <option value="day">Clear</option>
                <option value="rain">Rain</option>
                <option value="storm">Storm</option>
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
            <label className="westQuality">Break free
              <select defaultValue={effort.assist?"hold":"tap"} onChange={e=>effort.assist=e.target.value==="hold"}>
                <option value="tap">Tap repeatedly</option><option value="hold">Hold to escape</option>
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
            {!inMarket && <>
            <h3>West Island checkpoint</h3>
            <p>Save position, personal car, time, weather, wallet, purchases and map on this device.
              Hotel reset clears the session. Your checkpoint, case history and Chapter One saves stay separate.</p>
            <button onClick={() => checkpoint(false)}>Save West Island</button>
            <button onClick={() => checkpoint(true)}>Restore West Island</button>
            <button onClick={() => checkpoint(false, "#mega-park")}>Save &amp; ride to Mega Park</button>
            <p role="status">{saveStatus}</p>
            </>}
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
            <button
              onClick={() => {
                location.hash = "";
              }}
            >
              Main menu
            </button>
          </article>
        </section>
      )}
    </main>
  );
}
