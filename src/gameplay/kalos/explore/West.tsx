import {names} from "./storeys";
import { controller } from "./controller";
import {
  bindings,
  actionHelp,
  lateralHelp,
  movementCode,
  releaseInput,
} from "./bindings";
import { StreetSound } from "../../../engine/tyron/sound";
import { WantedHUD, CaseLog } from "./WantedHUD";
import { range, stations } from "./places";
import { HeldKeys } from "../../../engine/input/held-keys";
import { Pad } from "./Pad";
import { Options } from "./Options";
import { read, slot, type Preferences } from "./preferences";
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
import "./console.css";

export default function West({
  back,
  lead = "charles",
  market = false,
}: {
  back?: () => void;
  lead?: "charles" | "reggie";
  market?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new HeldKeys()).current;
  const controls = useRef<Controls>({
    lead,
    keys,
    struggle: {
      taps: 0,
      held: false,
      active: false,
      assist: false,
      visible: false,
    },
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
  const effort = controls.struggle!;
  const [display, setDisplay] = useState<Display>(),
    [error, setError] = useState(""),
    [menu, setMenu] = useState(false);
  const promptVisible = !!display?.breakFree && !menu;
  useLayoutEffect(() => {
    effort.visible = promptVisible;
  }, [effort, promptVisible]);
  const [saveStatus, setSaveStatus] = useState("");
  function checkpoint(restore: boolean, route?: string) {
    try {
      if (!controls.checkpoint) throw Error("Wait for the island to load");
      setSaveStatus(controls.checkpoint(restore));
      if (route) location.hash = route;
      if (restore) {
        const place = addresses[0]!.find((p) => p.code === controls.pin);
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
  controls.pin =
    !inMarket && selected && book.some((p) => p.code === selected.code)
      ? selected.code
      : undefined;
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
  const [p, update] = useState(read);
  const [tab, page] = useState("Map"),
    [search, find] = useState(""),
    [editing, edit] = useState<boolean>(),
    [hidden, hide] = useState(false);
  const [touch, setTouch] = useState(navigator.maxTouchPoints > 0);
  const compact = p.layout === "keyboard" || (p.layout === "auto" && !touch);
  const actionKey = p.bindings.KeyF ?? "KeyF";
  controls.prefs = p;
  controls.volume = p.volume / 100;
  effort.assist = p.assist;
  controls.highGraphics = p.high;
  function patch(next: Partial<Preferences>) {
    update((old) => ({ ...old, ...next }));
  }
  useEffect(() => {
    try {
      localStorage.setItem(slot, JSON.stringify(p));
    } catch {
      setSaveStatus("Preferences only available this session");
    }
  }, [p]);
  function view() {
    if (canvas.current?.dataset.mode === "drive")
      update((old) => ({ ...old, view: (old.view + 1) % 5 }));
    else controls.firstPerson = !controls.firstPerson;
  }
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
      : (display?.guide ?? "No road access · " + selected.name)
    : undefined;
  const driving = display?.action === "Exit";
  const busy = ["Exiting", "Boarding", "Dropping off", "Riding"].includes(
    display?.action ?? "",
  );
  const onFoot = !driving && !busy && !display?.ride;
  const ranged = display?.ranged;
  const state = busy
    ? "busy"
    : driving
      ? "drive"
      : display?.ride
        ? "bus"
        : "foot";
  useLayoutEffect(() => {
    releaseInput(controls);
  }, [state, controls]);
  function act() {
    if (["Map", "Find car"].includes(display?.action ?? "")) toggle();
    else controls.action = true;
  }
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
  function toggleHud() {
    if (controls.prefs?.preset === "Cinematic") {
      patch({
        preset: "Standard",
        radar: true,
        gps: true,
        location: true,
        speed: true,
        condition: true,
        weapon: true,
        energy: true,
        alerts: true,
        wanted: true,
        reticle: true,
        hints: true,
      });
      hide(false);
    } else hide((v) => !v);
  }
  function honk() {
    controls.horn = true;
  }
  function toggle() {
    if (document.pointerLockElement === canvas.current)
      document.exitPointerLock?.();
    releaseInput(controls);
    setSaveStatus("");
    controls.choice = undefined;
    controls.paused = !controls.paused;
    controls.audio?.pause(controls.paused);
    setMenu(controls.paused);
    page("Map");
    edit(undefined);
    find("");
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
      if (
        e.type === "keydown" &&
        !controls.paused &&
        !e.repeat &&
        ["KeyA", "KeyS", "KeyD", "KeyW"].includes(e.code)
      )
        setTouch(false);
      if (
        controls.paused &&
        e.target instanceof HTMLInputElement &&
        e.code !== "Escape"
      )
        return;
      if(e.type==="keydown" && !e.repeat && !controls.paused && /^(Digit|Numpad)[0-9]$/.test(e.code) && canvas.current?.parentElement?.querySelector(".grandStops")){
        const button=canvas.current?.parentElement?.querySelectorAll<HTMLButtonElement>(".grandStops button")[Number(e.code.slice(-1))];
        if(button&&!button.disabled)button.click();
        return;
      }
      const map = controls.prefs!.bindings;
      const remap = Object.keys(map).find((k) => map[k] === e.code);
      const code = remap ?? (map[e.code] ? "" : movementCode(e.code));
      if (code === "KeyG" && canvas.current?.dataset.mode === "drive") {
        controls.rearView = e.type === "keydown";
        return;
      }
      if (code === "KeyM" || code === "Escape") e.preventDefault();
      if (code === "KeyJ" && effort.active) {
        e.preventDefault();
        if (e.type === "keyup") {
          effort.held = false;
          keys.release(e.code, true);
        } else if (!controls.paused && !e.repeat) {
          controls.padLabel = undefined;
          effort.taps++;
          effort.held = true;
        }
        return;
      }
      if (controls.paused && code !== "Escape" && code !== "KeyM") return;
      if (e.type === "keyup") {
        keys.release(e.code);
        return;
      }
      if (code === bindings.jumpBrake || e.code.startsWith("Arrow"))
        e.preventDefault();
      if (e.repeat) return;
      if (code === "Escape" || code === "KeyM") toggle();
      else if (!controls.paused) {
        if (effort.active && !["KeyW", "KeyA", "KeyS", "KeyD"].includes(code))
          return;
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
        if (
          code === "KeyF" ||
          (code === "Enter" && !(e.target instanceof HTMLButtonElement))
        )
          controls.action = true;
        if (code === "KeyB") view();

        if (code === "F2") {
          toggleHud();
          return;
        }
        if (code === "KeyY") controls.surrender = true;
        if (code === "KeyR") controls.reset = true;
        if (code === bindings.jumpBrake) controls.jump = true;
        keys.press(e.code, code);
      }
    };
    const blur = () => {
      fingers.current.clear();
      pinch.current = 0;
      releaseInput(controls);
      if ((document.hidden || effort.active) && !controls.paused) toggle();
    };
    const unlockMouse = () => {
      if (document.pointerLockElement !== canvas.current) {
        keys.release("mouse-fire", true);
        keys.release("mouse-aim", true);
      }
    };
    document.addEventListener("pointerlockchange", unlockMouse);
    const sample = controller(keys);
    let frame = 0,
      lastSquare = false;
    function pollPad() {
      frame = requestAnimationFrame(pollPad);
      const pad =
        document.hasFocus() &&
        navigator.getGamepads?.().find((p) => p?.mapping === "standard");
      const state = sample(pad || undefined, controls.paused, effort.active);
      if (pad && (pad.buttons.some((b) => b.pressed) || !controls.padLabel)) {
        controls.padLabel = /sony|playstation|dualshock|dualsense|054c/i.test(
          pad.id,
        )
          ? "□"
          : "X";
      } else if (!pad) controls.padLabel = undefined;
      if (effort.active && !controls.paused && pad) {
        if (state.square) {
          effort.taps++;
          effort.held = true;
        }
        if (!pad.buttons[2]?.pressed && lastSquare) effort.held = false;
      }
      lastSquare = !!pad && !!pad.buttons[2]?.pressed;
      if (state.toggle) return toggle();
      if (!controls.paused) {
        if (effort.active) return;
        if (state.confirm) controls.action = true;
        if (state.jump) controls.jump = true;
        return;
      }
      const elements = Array.from(
        document.querySelectorAll<HTMLElement>(
          ".westPlay article :is(button,select,input):enabled",
        ),
      );
      const focused = document.activeElement as HTMLElement;
      if (state.focus && elements.length) {
        const i = elements.indexOf(focused);
        elements[
          (i < 0 ? 0 : i + state.focus + elements.length) % elements.length
        ]?.focus();
      }
      if (!elements.includes(focused)) return;
      if (state.confirm && focused instanceof HTMLButtonElement)
        focused.click();
      if (state.adjust && focused instanceof HTMLSelectElement) {
        focused.selectedIndex = Math.min(
          focused.options.length - 1,
          Math.max(0, focused.selectedIndex + state.adjust),
        );
        focused.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
    if (typeof navigator.getGamepads === "function")
      frame = requestAnimationFrame(pollPad);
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
      document.removeEventListener("pointerlockchange", unlockMouse);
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
  const drag = useRef([0, 0]);
  const fingers = useRef(new Map<number, [number, number]>());
  const lastTap = useRef(0);
  const pinch = useRef(0);
  function endPointer(e: React.PointerEvent) {
    fingers.current.delete(e.pointerId);
    pinch.current = 0;
    const remaining = fingers.current.values().next().value;
    if (remaining) drag.current = remaining;
  }
  useEffect(() => {
    if (!p.gyro || menu || compact) return;
    let last = 0;
    function motion(e: DeviceMotionEvent) {
      const r = e.rotationRate,
        now = performance.now();
      if (!r || controls.paused) return;
      const gain =
        (((Math.min(0.05, (now - last) / 1000) * p.gyro) / 100) * Math.PI) /
        180;
      last = now;
      if (Math.abs(r.beta ?? 0) > 1) controls.look -= (r.beta ?? 0) * gain;
      if (Math.abs(r.gamma ?? 0) > 1)
        controls.pitch = Math.max(
          -1.36,
          Math.min(
            1.65,
            controls.pitch + (r.gamma ?? 0) * gain * (p.invert ? -1 : 1),
          ),
        );
    }
    window.addEventListener("devicemotion", motion);
    return () => window.removeEventListener("devicemotion", motion);
  }, [menu, compact, p.gyro, p.invert, controls]);

  const visible = !hidden && p.preset !== "Cinematic";
  const showRadar = visible && p.radar;
  return (
    <main
      style={
        {
          "--ui": p.scale / 100,
          "--alpha": p.opacity / 100,
          "--text": p.text / 100,
          "--rs": p.mapSize / 100,
        } as React.CSSProperties
      }
      className={
        "westPlay " +
        (compact ? "keyboard" : "touch") +
        (p.contrast ? " contrast" : "")
      }
      onPointerDownCapture={(e) => {
        if (e.pointerType === "touch") setTouch(true);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {!controls.paused && display?.liftAt!==undefined && <div className="grandStops" aria-label={(display.liftName??"Kalos Grand")+" lift"}>
        <strong>{display.liftName??"KALOS GRAND"}　 /　 {display.liftAt||"G"}</strong>
        {(display.stops??names).map((n,i)=><button key={i} disabled={i===display.liftAt} onClick={()=>{controls.liftStop=i; controls.action=true}}>{i}　{n}</button>)}
      </div>}
      <canvas
        aria-label={
          display?.market ? "Kalagun free roam" : "West Island free roam"
        }
        ref={canvas}
        onWheel={(e) => {
          if (!controls.paused)
            patch(
              driving
                ? {
                    view: Math.min(
                      4,
                      Math.max(0, p.view + Math.sign(e.deltaY)),
                    ),
                  }
                : {
                    distance: Math.max(
                      60,
                      Math.min(155, p.distance + Math.sign(e.deltaY) * 5),
                    ),
                  },
            );
        }}
        onDoubleClick={(e) => {
          if (
            onFoot &&
            !controls.paused &&
            matchMedia("(pointer:fine)").matches
          )
            e.currentTarget.requestPointerLock?.()?.catch(() => {});
        }}
        onMouseDown={(e) => {
          if (!onFoot || controls.paused) return;
          if (e.button === 2) keys.press("mouse-aim", ranged ? "KeyZ" : "KeyL");
          if (
            e.button === 0 &&
            (document.pointerLockElement === canvas.current || e.buttons & 2)
          )
            keys.press("mouse-fire", "KeyJ");
        }}
        onMouseUp={(e) =>
          keys.release(e.button === 2 ? "mouse-aim" : "mouse-fire")
        }
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
        onPointerDown={(e) => {
          if (e.pointerType === "touch") {
            fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
            if (
              fingers.current.size === 1 &&
              performance.now() - lastTap.current < 275
            ) {
              controls.pitch = 0.084;
              controls.lastLook = -Infinity;
            }
            lastTap.current = performance.now();
          }
          if (document.pointerLockElement !== canvas.current)
            e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          const locked = document.pointerLockElement === canvas.current;
          if (
            controls.paused ||
            (!locked && !e.currentTarget.hasPointerCapture(e.pointerId))
          )
            return;
          if (fingers.current.has(e.pointerId)) {
            fingers.current.set(e.pointerId, [e.clientX, e.clientY]);
            const [a, b] = [...fingers.current.values()];
            if (a && b) {
              const span = Math.hypot(a[0] - b[0], a[1] - b[1]);
              if (pinch.current && !driving)
                patch({
                  distance: Math.min(
                    155,
                    Math.max(60, p.distance + (pinch.current - span) * 0.35),
                  ),
                });
              pinch.current = span;
              return;
            }
          }
          const dx = locked ? e.movementX : e.clientX - drag.current[0]!;
          const dy = locked ? e.movementY : e.clientY - drag.current[1]!;
          const gain =
            (driving ? p.vehicle / 100 : 1) *
            (locked ? 0.0028 : 0.006) *
            ((display?.aim ?? 0) > 0.9 ? p.aiming / 100 : 1);
          controls.lastLook = performance.now();
          controls.look -= (dx * gain * p.horizontal) / 100;
          controls.pitch = Math.max(
            -1.36,
            Math.min(
              1.65,
              controls.pitch +
                ((dy * gain * p.vertical) / 100) * (p.invert ? -1 : 1),
            ),
          );
          drag.current = [e.clientX, e.clientY];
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
          {display.field &&
            ["Busted", "Blackout", "Release"].includes(display.field) && (
              <div className={"westBust " + display.field} role="status">
                {display.field === "Busted" && <strong>BUSTED</strong>}
              </div>
            )}
          {display.breakFree && !menu && (
            <div className="escapePrompt">
              <div>
                <strong>BREAK FREE</strong>
                <span>{display.breakFree.seconds.toFixed(1)} s</span>
              </div>
              <progress
                max="100"
                value={display.breakFree.progress}
                aria-label="Escape progress"
              />
              <button
                type="button"
                onPointerDown={(e) => {
                  if (!effort.active || e.button !== 0) return;
                  e.preventDefault();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  effort.taps++;
                  effort.held = true;
                }}
                onLostPointerCapture={() => (effort.held = false)}
                onKeyDown={(e) => {
                  if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                    effort.taps++;
                    effort.held = true;
                  }
                }}
                onKeyUp={() => (effort.held = false)}
              >
                {effort.assist ? "Hold" : "Tap"}{" "}
                {controls.padLabel ?? (compact ? "J" : "here")}{" "}
                {effort.assist ? "to escape" : "repeatedly"}
              </button>
            </div>
          )}
          {visible && p.wanted && (
            <WantedHUD
              law={display.law}
              field={display.field}
              yieldNear={display.yieldNear}
              onYield={() => {
                controls.surrender = true;
              }}
            />
          )}
          <header hidden={menu || (!visible && compact)}>
            <div hidden={!visible || !p.location}>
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
            {visible && onFoot && (
              <button
                aria-label="Switch camera"
                aria-pressed={!!controls.firstPerson}
                onClick={() => {
                  controls.firstPerson = !controls.firstPerson;
                }}
              >
                {controls.firstPerson ? "3rd person" : "1st person"}
              </button>
            )}
          </header>
          {!menu && !showRadar && (
            <button
              className="koRestore"
              onClick={toggle}
              aria-label="Map & pause"
            >
              Ⅱ
            </button>
          )}
          {!menu && showRadar && (
            <button
              className="streetRadar"
              onClick={toggle}
              aria-label="Map & pause"
            >
              <StreetMap
                controls={controls}
                display={display}
                destination={p.gps ? selected : undefined}
                trip={p.gps ? trip : undefined}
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
            <aside
              hidden={
                menu ||
                !visible ||
                (!!display.field && display.field !== "Foot pursuit")
              }
            >
              {p.condition && display.status && <span>{display.status}</span>}
              {driving && p.speed && (
                <strong>
                  {display.direction}　{display.speed}
                </strong>
              )}
              {driving && p.condition && (
                <span>
                  {display.mode} · Body {display.panelHealth}%{display.fuel!==undefined && " · Fuel "+display.fuel+"%"}
                </span>
              )}
              {guide && p.gps && <span className="westGuide">{guide}</span>}
              {display.device && p.weapon && (
                <span>
                  {p.energy ? display.device : display.device.split(" · ")[0]}
                </span>
              )}
              {p.alerts && display.combat && <span>{display.combat}</span>}
              {p.alerts && display.hint && <span>{display.hint}</span>}
            </aside>
          )}
          {!menu &&
            !busy &&
            (!display.field || display.field === "Foot pursuit") && (
              <>
                {visible && p.reticle && !!display.aim && (
                  <div
                    className="westSight"
                    style={{
                      width: 2 * (display.spread ?? 8),
                      opacity: display.aim,
                    }}
                  />
                )}
                {compact || display.ride
                  ? (!compact || (visible && p.hints)) && (
                      <button className="koPrompt" onClick={act}>
                        <b>{compact ? actionKey.replace("Key", "") : ""}</b>{" "}
                        {display.action}
                      </button>
                    )
                  : !display.dialogue && (
                      <Pad
                        key={state}
                        drive={driving}
                        c={controls}
                        p={p}
                        d={display}
                        act={act}
                        view={view}
                      />
                    )}
              </>
            )}
        </>
      )}
      {editing !== undefined && display && (
        <Pad
          key={"editor" + editing}
          drive={editing}
          c={controls}
          p={p}
          d={{ ...display, action: editing ? "Exit" : "Use", ranged: false }}
          act={act}
          view={view}
          close={() => edit(undefined)}
        />
      )}
      {menu && editing === undefined && (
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
            <nav className="koNav">
              {[
                "Map",
                "HUD",
                "Controls",
                "Camera",
                "Game",
                "Graphics",
                "Audio",
                "Access",
              ].map((name) => (
                <button
                  key={name}
                  aria-pressed={tab === name}
                  onClick={(e) => {
                    page(name);
                    e.currentTarget.closest("article")?.scrollTo(0, 0);
                  }}
                >
                  {name}
                </button>
              ))}
            </nav>
            <button className="koResume" onClick={toggle}>
              Resume　›
            </button>
            {tab === "HUD" && (
              <button onClick={toggleHud}>
                {!visible ? "Show HUD" : "Hide HUD"} · F2
              </button>
            )}
            <Options
              tab={tab}
              p={p}
              patch={(v) => {
                if (v.preset || tab === "HUD") hide(false);
                if (tab === "HUD" && !v.preset && p.preset === "Cinematic")
                  v.preset = "Immersive";
                patch(v);
              }}
              edit={edit}
            />
            {tab === "Map" && (
              <>
                <input
                  className="koSearch"
                  type="search"
                  placeholder="Search places…"
                  aria-label="Search places"
                  value={search}
                  onChange={(e) => find(e.target.value)}
                />
                {search &&
                  book
                    .filter((v) =>
                      v.name.toLowerCase().includes(search.toLowerCase()),
                    )
                    .slice(0, 6)
                    .map((v) => (
                      <button
                        key={v.code}
                        onClick={() => {
                          select(v);
                          find("");
                        }}
                      >
                        {v.name}
                      </button>
                    ))}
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
                  {selected?.category === "Bus stops" && (
                    <p role="note">₦100 per ride</p>
                  )}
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
              </>
            )}
            {tab === "Game" && (
              <>
                {display?.daily && (
                  <>
                    <h3>Daily life</h3>
                    <p>Health {display.daily.health}% · Energy {display.daily.energy}% · Stamina {display.daily.stamina}%</p>
                    <p>Cash ₦{display.daily.cash} · West Island car fuel {display.daily.fuel}%</p>
                    {display.daily.job && (
                      <p>Deliver the envelope to {addresses[0]!.find(place=>place.code===display.daily?.job?.to)?.name} for ₦{display.daily.job.pay}.</p>
                    )}
                    {!inMarket && display.daily.job && (
                      <button onClick={()=>{
                        select(addresses[0]!.find(place=>place.code===display.daily?.job?.to));
                        page("Map");
                      }}>Pin delivery</button>
                    )}
                    <details>
                      <summary>Work, rest and repairs</summary>
                      <p>Ask at a co-working hub or accountants’ office for a delivery.
                        Take the envelope to the marked desk to collect your pay.
                        Keep room in your wallet for the reward.</p>
                      <p>Finish a meal at a table for energy. Ask at a clinic for treatment or at a neighbourhood hotel to rest for six hours.</p>
                      <p>Visit a repair shop to have your personal car serviced and refuelled where you left it.</p>
                    </details>
                  </>
                )}
                {display && <CaseLog law={display.law} />}
                <details>
                  <summary>Getting around</summary>
                  <p>
                    Move with the left stick and look with the right. Use A to
                    interact, B to jump, X to run and Start to pause. Strike
                    with J or RB, tap L or LB to counter, hold to guard and use
                    Q or Y to dodge. When pinned, tap J, □ or X repeatedly. You
                    can switch to holding the button in this menu. Drag the map
                    to explore. Pinch, scroll or use + and − to zoom. Tap a
                    building, marker or street for GPS. The solid line follows
                    roads. Dots show the approach to the road or entrance. Tap
                    the pin again to clear it.
                  </p>
                  <p>
                    Travel on foot or in a stopped car. Press F by the green
                    express sign at the Grand car park or Road 8 to cross
                    districts. Tap Buy or press F at a market stall.
                  </p>
                  <p>
                    Drag to look. Use the stick or WASD to move. Left and right
                    arrow keys orbit or steer. Use F or Enter at the driver's
                    door. Steal a parked car or hijack stopped traffic. Tap
                    Greet near a neighbour.
                  </p>
                  <p>
                    WASD · Move　 {actionKey.replace(/^Key/, "")} · Car, lift or
                    greeting
                    <br />
                    Alt · Walk　 C · Crouch　 Shift · Run / slide　 Space ·
                    Jump, vault or climb / brake
                    <br />B · Switch camera on foot　 1–0 · Equip　 V · Cycle　
                    X · Stow
                    <br />Z · Aim　 J · Fire or punch　 N · Recharge　 I · Push
                    or bash
                    <br />K · Heavy　 L · Counter / hold to guard　 U · Kick　 H
                    · Grapple
                    <br />
                    Double-click to capture the mouse. Right button aims or
                    guards. Left button fires or strikes. Esc releases the
                    mouse.
                    <br />
                    {lateralHelp} · Turn and move　 S · Walk toward camera
                    <br />
                    {actionHelp[0]} · Dodge　 {actionHelp[1]} · Pick up
                    <br />N · Hold phone when unarmed
                    <br />H · Horn　 P · Front seat　 O · Rear seat. Stop to
                    pick up or drop off. Pull up beside a waiting passenger on
                    the passenger side.
                  </p>
                  {!display?.market && (
                    <p>
                      Take the hotel lift to floor 6. White squares mark bus
                      stops. Board for ₦100 and tap Stop on the way. Orange dots
                      mark fruit stands. The ₦1,000 wallet resets when you reset
                      or leave free roam.
                    </p>
                  )}
                </details>
              </>
            )}
            {tab === "Graphics" && (
              <>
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
                      controls.weather = e.currentTarget.value as
                        "day" | "auto" | "storm" | "rain";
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
              </>
            )}
            {tab === "Game" && (
              <>
                {!inMarket && (
                  <>
                    <h3>West Island checkpoint</h3>
                    <p>
                      Save position, health, energy, personal car, time, weather, wallet, delivery,
                      purchases and map on this device. Hotel reset clears the
                      session. Your checkpoint, case history and Chapter One
                      saves stay separate.
                    </p>
                    <button onClick={() => checkpoint(false)}>
                      Save West Island
                    </button>
                    <button onClick={() => checkpoint(true)}>
                      Restore West Island
                    </button>
                    <p role="status">{saveStatus}</p>
                  </>
                )}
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
                <button
                  onClick={() => {
                    location.hash = "";
                  }}
                >
                  Main menu
                </button>
              </>
            )}
          </article>
        </section>
      )}
    </main>
  );
}
