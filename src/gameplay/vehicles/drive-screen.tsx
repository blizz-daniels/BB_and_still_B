import { useEffect, useRef, useState } from "react";
import type { createSettingsService } from "../../app/settings";
import { roads } from "../../world/kalagun";
import type { Actor } from "../../simulation/day";
import { driveButton } from "./drive-buttons";
import fleet from "./fleet.json";
import { cameras, drive, preload, type Readout } from "./drive-runtime";
import { motorSound } from "./feedback";
import { keys, limits } from "./garage";
import { stations } from "./course";
import "./drive.css";
type Game = ReturnType<typeof drive>;
function Panel({ game, r }: { game: Game; r: Readout }) {
  const { h } = r,
    deg = 180 / Math.PI;
  const [, change] = useState(0);
  const update = () => {
    game.motor.rebalance();
    change((v) => v + 1);
  };
  const { tune } = game.motor;
  return (
    <aside className="test-tools">
      <select aria-label="Test course" onChange={(e) => game.reset(+e.target.value)}>
        {stations.map(([name], i) => (
          <option key={i} value={i}>
            {name}
          </option>
        ))}
      </select>
      <p>
        {Math.round(r.speed)} km/h · {Math.round(h.rpm)} rpm · {h.gear < 0 ? "R" : h.gear} · {r.surface}
      </p>
      <table>
        <thead>
          <tr>
            {["Hub", "mm", "N", "Grip", "Slip°", "μ", "Road"].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {h.wheels.map((w, i) => (
            <tr key={i}>
              <td>
                {w.front ? "F" : "R"}
                {w.x === 0 ? "" : w.x > 0 ? "R" : "L"}
              </td>
              <td>{Math.round(w.compression * 1000)}</td>
              <td>{Math.round(w.load)}</td>
              <td>{Math.round(w.traction * 100)}%</td>
              <td>{(deg * w.angle).toFixed(1)}</td>
              <td>{w.ground ? w.friction.toFixed(2) : "–"}</td>
              <td>{w.ground ? w.surface : "air"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Roll {(h.roll * deg).toFixed(1)}° · Pitch {(h.pitch * deg).toFixed(1)}° · Steer{" "}
        {(h.steer * deg).toFixed(1)}°
        <br />
        COM{" "}
        {h.com
          .toArray()
          .map((n) => n.toFixed(2))
          .join(" / ")}{" "}
        m · {Math.round(h.mass)} kg
        <br />
        Input {h.raw.toFixed(2)} · Radius {h.radius ? h.radius.toFixed(1) + " m" : "–"}
        <br />
        Slip F/R {(deg * h.frontSlip).toFixed(1)}° / {(deg * h.rearSlip).toFixed(1)}° · Body{" "}
        {(deg * h.slip).toFixed(1)}°
        <br />
        Yaw {(h.yawRate * deg).toFixed(1)} / {(h.targetYaw * deg).toFixed(1)}°/s target
        <br />
        Lateral {h.lateralG.toFixed(2)} g · Grip μ {h.grip.toFixed(2)}
        <br />
        Pressure {Math.round(h.pressure * 100)}% · Front {Math.round(h.bias * 100)}%
        <br />
        ESC {Math.round(Math.abs(h.esc) * 100)}% · Torque cut {Math.round(h.torqueCut * 100)}% ·{" "}
        {h.tc ? "TC" : "–"} {h.abs ? "ABS" : "–"}
        <br />
        {h.recovering ? "Recovering" : "Last recovery"} {h.recovery.toFixed(2)} s · Rear brake{" "}
        {Math.round(h.hand * 100)}%
        <br />
        Brake {Math.round(h.braking)} N · Solver {h.ms.toFixed(2)} ms
      </p>
      <label>
        <input type="checkbox" onChange={(e) => game.wet(e.target.checked)} /> Wet
      </label>
      {(["tc", "abs"] as const).map((k) => (
        <label key={k}>
          <input
            type="checkbox"
            checked={tune[k]}
            onChange={(e) => {
              tune[k] = e.target.checked;
              update();
            }}
          />
          {k.toUpperCase()}
        </label>
      ))}
      <details>
        <summary>Adjust handling</summary>
        {keys.map((k) => (
          <label key={k}>
            {k} {tune[k].toFixed(2)}
            <input
              type="range"
              aria-label={k}
              min={game.base[k] * limits[k][0]}
              max={game.base[k] * limits[k][1]}
              value={tune[k]}
              step="any"
              onChange={(e) => {
                tune[k] = +e.target.value;
                update();
              }}
            />
          </label>
        ))}
      </details>
      <button
        onClick={() => {
          Object.assign(tune, game.base);
          update();
        }}
      >
        Defaults
      </button>{" "}
      <button onClick={game.saveTune}>Save profile</button>
    </aside>
  );
}
function Gauge({ r, yard, actor }: { r: Readout; yard: boolean; actor: Actor }) {
  const turn = (r.yaw * 180) / Math.PI;
  const road = r.z < 335 ? "Market Road" : r.x > 335 ? "East Link" : r.x < 213 ? "West Link" : "Road 8";
  return (
    <>
      <div className="drive-banner">
        <b>KINGS OF KALA</b>
        <span>{yard ? "Vehicle testing" : "Kalagun  /  Free Drive"}</span>
      </div>
      <div className="drive-locator">
        {!yard && (
          <svg viewBox="-58 -58 116 116" aria-label="Street map">
            <g transform={"rotate(" + turn + ") translate(" + -r.x + " " + -r.z + ")"} fill="none">
              {roads.map((rd, i) => (
                <polyline
                  stroke="#c5dec3"
                  opacity=".7"
                  strokeWidth={rd.width * 0.8 + 2}
                  key={i}
                  points={rd.points.join(" ")}
                />
              ))}
            </g>
            <path d="M0 -10 L7 7 L0 4 L-7 7Z" fill="#ffca53" stroke="#1c251d" strokeWidth="1.4" />
          </svg>
        )}
        <div>
          <strong>
            {actor} <i>/</i> {yard ? "Test track" : road}
          </strong>
          <small>{r.name}</small>
        </div>
      </div>
      <div className="drive-gauge">
        <div className="drive-speed">
          <strong>{String(Math.round(r.speed)).padStart(2, "0")}</strong>
          <div>
            KM/H
            <br />
            <b>{r.gear < 0 ? "R" : "D" + r.gear}</b>
          </div>
          <span>
            {Math.round(r.rpm / 10) * 10}
            <br />
            RPM
          </span>
        </div>
        <div className="drive-revs">
          <div style={{ width: Math.min(100, r.rpm / 70) + "%" }} />
        </div>
        <div className="drive-wear">
          <b>{r.h.abs ? "ABS" : r.h.tc ? "TCS" : r.h.braking > 500 ? "BRAKE" : r.surface}</b>
          <span>FUEL {Math.ceil(r.fuel)}</span>
          <span>CAR {r.health}%</span>
        </div>
      </div>
    </>
  );
}
export default function DriveScreen({
  settingsService,
  yard,
}: {
  settingsService: ReturnType<typeof createSettingsService>;
  yard: boolean;
}) {
  const [id, choose] = useState("fleet-06-coupe"),
    [actor, select] = useState<Actor>("reggie");
  const [playing, launch] = useState(false),
    [game, setGame] = useState<Game>(),
    [r, publish] = useState<Readout>(),
    [message, report] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null),
    audio = useRef<ReturnType<typeof motorSound> | undefined>(undefined);
  const [passengers, riders] = useState(0),
    [cargo, carry] = useState(0);
  const [error, fail] = useState("");
  const car = fleet.find((v) => v.id === id)!;
  function leave() {
    launch(false);
    setGame(undefined);
    publish(undefined);
    report("");
    fail("");
  }
  useEffect(() => {
    if (!playing) return;
    let ended = false,
      current: Game | undefined;
    const settings = settingsService.store.getState().settings;
    preload(id, yard)
      .then((assets) => {
        if (ended) return;
        current = drive(
          canvas.current!,
          {
            preset: settings.graphicsPreset,
            reducedMotion: settings.reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches,
          },
          assets,
          actor,
          audio.current,
          publish,
          report,
        );
        current.load(passengers, cargo);
        setGame(current);
      })
      .catch((e) => {
        if (!ended) {
          console.error(e);
          fail(String(e));
        }
      });
    const escape = (e: KeyboardEvent) => {
      if (e.code === "Escape") leave();
    };
    window.addEventListener("keydown", escape);
    return () => {
      ended = true;
      window.removeEventListener("keydown", escape);
      current?.dispose();
      audio.current?.dispose();
      audio.current = undefined;
    };
  }, [playing, actor, id, yard, settingsService, passengers, cargo]);
  useEffect(() => {
    if (message) {
      const timeout = setTimeout(() => report(""), 3000);
      return () => clearTimeout(timeout);
    }
  }, [message]);

  return (
    <main className="drive-page">
      {!playing ? (
        <section className="drive-garage">
          <a href={yard ? "#sandbox" : "#"}>← {yard ? "Sandbox" : "Main menu"}</a>
          <p>KINGS OF KALA &nbsp; / &nbsp; {yard ? "DEVELOPMENT" : "KALAGUN"}</p>
          <h1>{yard ? "Vehicle testing" : "Free Drive"}</h1>
          <p>
            {yard ? "Proving ground · Live tuning" : "Take the long way home. Story saves stay untouched."}
          </p>
          <label>
            Driver
            <select value={actor} onChange={(e) => select(e.target.value as Actor)}>
              <option value="reggie">Reggie</option>
              <option value="charles">Charles</option>
            </select>
          </label>
          <label>
            Vehicle
            <select
              value={id}
              onChange={(e) => {
                choose(e.target.value);
                riders(0);
                carry(0);
              }}
            >
              {fleet.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <div className="drive-payload">
            <label>
              Passengers
              <input
                type="number"
                min={0}
                max={car.capacity}
                value={passengers}
                onChange={(e) => riders(Math.max(0, Math.min(+e.target.max, Math.floor(+e.target.value))))}
              />
            </label>
            <label>
              Cargo · kg
              <input
                type="number"
                min={0}
                max={car.platform === "truck" ? 3000 : car.platform === "motorcycle" ? 20 : 500}
                value={cargo}
                onChange={(e) => carry(Math.max(0, Math.min(+e.target.max, +e.target.value)))}
              />
            </label>
          </div>
          <button
            onClick={() => {
              try {
                audio.current = motorSound();
                audio.current.start();
              } catch {
                report("Audio unavailable");
              }
              launch(true);
            }}
          >
            Take the wheel &nbsp; →
          </button>
          <footer>
            W / S &nbsp; Drive &amp; reverse · A / D &nbsp; Steer · Space &nbsp; Brake
            <br />X &nbsp; Handbrake · H &nbsp; Horn · C &nbsp; Camera · R &nbsp; Recover · Esc &nbsp; Garage
          </footer>
        </section>
      ) : (
        <>
          <canvas tabIndex={0} ref={canvas} aria-label="Driving gameplay" />
          {game && r ? (
            <>
              <div className="drive-touch" aria-label="Driving controls">
                {(
                  [
                    ["KeyA", "Left", "‹"],
                    ["KeyD", "Right", "›"],
                    ["KeyX", "Handbrake", "Slide"],
                    ["KeyS", "Reverse", "↓"],
                    ["Space", "Brake", "Brake"],
                    ["KeyW", "Forward", "↑"],
                  ] as const
                ).map(([code, label, text]) => (
                  <button key={code} aria-label={label} {...driveButton(game.controls, code)}>
                    {text}
                  </button>
                ))}
              </div>
              <Gauge r={r} actor={actor} yard={yard} />
              <div className="drive-actions">
                <button onClick={() => game.changeView()}>C · {cameras[r.camera]}</button>
                {(yard || r.health < 100 || r.fuel < 98) && r.speed < 2 && (
                  <button onClick={game.repair}>Repair &amp; refuel</button>
                )}
                <button onClick={leave}>Esc · Garage</button>
              </div>
              {yard && <Panel game={game} r={r} />}
            </>
          ) : (
            <button className="drive-message" onClick={leave}>
              {error || "Starting engine…"} · Return
            </button>
          )}
          {message && <div className="drive-message">{message}</div>}
        </>
      )}
    </main>
  );
}
