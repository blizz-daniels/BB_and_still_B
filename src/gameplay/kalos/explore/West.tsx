import { StreetSound } from "../../../engine/tyron/sound";
import { markets } from "./economy";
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
  const controls = useRef<Controls>({
    keys: new Set(),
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
  const driving = display?.action === "Exit";
  function honk() {
    controls.horn = true;
  }
  function toggle() {
    controls.keys.clear();
    controls.passenger = false;
    controls.rearPassenger = false;
    controls.action = false;
    controls.jump = false;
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
      const code =
        (
          {
            ArrowUp: "KeyW",
            ArrowDown: "KeyS",
            ArrowLeft: "KeyA",
            ArrowRight: "KeyD",
          } as Record<string, string>
        )[e.code] ?? e.code;
      if (e.type === "keyup") {
        controls.keys.delete(code);
        return;
      }
      if (code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
      if (e.repeat) return;
      if (code === "Escape" || code === "KeyM") toggle();
      else if (!controls.paused) {
        if (code === "KeyH" && canvas.current?.dataset.mode === "drive") honk();
        if (code === "KeyO") controls.rearPassenger = true;
        if (code === "KeyP") controls.passenger = true;
        if (code === "KeyF" || (code === "Enter" && !(e.target instanceof HTMLButtonElement))) controls.action = true;
        if (code === "KeyR") controls.reset = true;
        if (code === "Space") controls.jump = true;
        controls.keys.add(code);
      }
    };
    const blur = () => {
      controls.keys.clear();
      if (document.hidden && !controls.paused) toggle();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", blur);
    return () => {
      dead = true;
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
  }, [controls]);
  const hold = (code: string, label: string, title: string) => (
    <button
      aria-label={title}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        controls.keys.add(code);
        if (code === "Space") controls.jump = true;
      }}
      onLostPointerCapture={() => controls.keys.delete(code)}
    >
      {label}
    </button>
  );
  const drag = useRef([0, 0]);
  return (
    <main className="westPlay" onContextMenu={(e) => e.preventDefault()}>
      <canvas
        aria-label="West Island free roam"
        ref={canvas}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY];
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          controls.look -= (e.clientX - drag.current[0]!) * 0.008;
          controls.pitch = Math.max(
            -0.12,
            Math.min(
              0.72,
              controls.pitch + (e.clientY - drag.current[1]!) * 0.004,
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
          <header>
            <div>
              <small>WEST ISLAND{display.light ? " · LIGHT 3D" : ""}</small>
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
            <button onClick={toggle}>Map & pause</button>
          </header>
          <aside>
            {display.mode}　<b>{display.speed}</b>
            {display.hint && <span>{display.hint}</span>}
          </aside>
          <div className="wPad">
            {hold("KeyA", "‹", "Left")}
            {hold("KeyD", "›", "Right")}
          </div>
          <div className="wPad right">
            <button
              className="getIn"
              onClick={() => {
                if (
                  display.action === "Riding" ||
                  display.action === "Boarding"
                )
                  return;
                if (display.action === "Find car") toggle();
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
            {hold("Space", driving ? "Brake" : "Jump", "Jump or brake")}
            {hold("KeyS", "↓", "Reverse")}
          </div>
        </>
      )}
      {menu && (
        <section role="dialog" aria-label="Island map">
          <svg viewBox="130 2800 1650 2330" aria-label="West Island roads">
            <polygon points={shore} fill="#426456" />
            {[...grid.map((r) => path(r.v)), causeway].map((v, i) => (
              <polyline
                key={i}
                points={v}
                stroke="#ccd2b1"
                strokeWidth="15"
                fill="none"
              />
            ))}
            <g fill="white" fontSize="66" fontWeight="600">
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
                strokeWidth="10"
              />
            ))}
            {stops.map((b) => (
              <rect
                key={b.id}
                x={b.x - 19}
                y={b.z - 19}
                width="38"
                height="38"
                fill="#fff"
              />
            ))}
            {markets.map((m) => (
              <circle key={m.id} cx={m.x} cy={m.z} r="19" fill="#f46550" />
            ))}
            {display?.cars.map(([x, z], i) => (
              <circle key={i} cx={x} cy={z} r="34" fill="#ffbd47" />
            ))}
            <circle
              cx={canvas.current?.dataset.x}
              cy={canvas.current?.dataset.z}
              r="39"
              fill="#17eec9"
              stroke="white"
              strokeWidth="13"
            />
          </svg>
          <article>
            <small>KALOS CAPITAL　 /　 01</small>
            <h2>West Island</h2>
            <p>
              Green marks your location. Gold marks cars you can drive. Take the
              hotel lift to floor 6. The causeways and Lagoon Bridge are closed.
            </p>
            <p>
              Drag to look around. Hold the arrows to move and steer. Use Enter
              or Exit at the driver's door. Tap Greet near a neighbour.
            </p>
            <p>
              WASD · Move　 F · Car, lift or greeting
              <br />
              C · Walk　 Shift · Run / slide　 Space · Jump / brake
              <br />Q / E · Sidestep　 Shift + S · Jog backwards
              <br />H · Horn　 P · Front seat　 O · Rear seat. Stop to pick up
              or drop off. Pull up beside a waiting passenger on the passenger
              side.
            </p>
            <p>
              White squares mark bus stops. Board for ₦100 and tap Stop on the
              way. Red dots mark fruit stands. The ₦1,000 island wallet resets
              when you reset or leave West Island.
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
              Conditions
              <select
                defaultValue={controls.weather ?? "day"}
                onChange={(e) => {
                  const v = e.currentTarget.value;
                  if (v === "day" || v === "rain" || v === "evening")
                    controls.weather = v;
                }}
              >
                <option value="day">Afternoon</option>
                <option value="rain">Light rain</option>
                <option value="evening">Evening</option>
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
            {back && <>
              <button onClick={back}>Capital drives</button>
              <button onClick={() => { location.hash = "#new"; }}>Chapter One · Kalagun</button>
              <button onClick={() => { location.hash = ""; }}>Main menu</button>
            </>}
          </article>
        </section>
      )}
    </main>
  );
}
