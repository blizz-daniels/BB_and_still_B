import { currentOrder } from "../../simulation/day";
import { CapitalMap } from '../kalos/atlas/CapitalMap';
import { useEffect, useRef, useState } from "react";
import { useStore } from "zustand";
import type { createSettingsService } from "../../app/settings";
import { IndexedDbDocumentStore } from "../../engine/persistence/indexed-db-document-store";
import { initializePhysics } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { WardrobeStore } from "../characters/wardrobe-store";
import { defaultWardrobe } from "../characters/protagonist-definitions";
import { listSlots, Checkpoints } from "../../simulation/checkpoints";
import { clock, newDay, destiny, naira, names, other, prices, trading, type Action } from "../../simulation/day";
import { lines, supper } from "../../simulation/supper";
import { sites, roads, atFlat, plots, greens, places, works } from "../../world/kalagun";
import { conditionScore } from "../vehicles/vehicle-condition";
import { restrained } from "./quarter";
import { play, type View } from "./runtime";
import { Atlas } from "./Atlas";
import { route, targets } from "./journey";
import { loadPack } from "./geometry";
import lion from "../../assets/kala-state-lion.svg";
import "./screen.css";

type Game = ReturnType<typeof play>;
const destinations = {
  Home: sites.door,
  Groceries: sites.store,
  Workshop: sites.repair,
  Dispatch: sites.dispatch,
  Shuttle: sites.stop,
};
function MapView({ view, large = false }: { view: View; large?: boolean }) {
  const { day: d, heading, bus, destination } = view;
  const p = d.people[d.active],
    friend = d.people[other(d.active)],
    path = route(d, destination).path;
  return (
    <svg
      className="k-map"
      viewBox={large ? "132 261 274 255" : p.x - 64 + " " + (p.z - 57) + " 128 114"}
      role="img"
      aria-label="New Haven street map, north up"
    >
      <rect width="600" height="650" x="0" y="0" fill="#152e29" />
      <path d="M138 267H400V510H138Z" fill="#254338" stroke="#789073" strokeDasharray="2 2" strokeWidth=".45" />
      {large && greens.map((g, i) => <circle key={i} cx={g.x} cy={g.z} r="1.3" fill="#507752" />)}
      {(
        [
          [places.home, 12, 8.5],
          [places.shop, 10.75, 8],
          [works, 10, 8],
        ] as const
      ).map(([point, w, h]) => (
        <rect
          key={point.x}
          x={point.x - w / 2}
          y={point.z - h / 2}
          width={w}
          height={h}
          fill="#e1ac60"
          transform={`rotate(${(-point.yaw * 180) / Math.PI} ${point.x} ${point.z})`}
        />
      ))}
      {plots.map((b) => (
        <rect
          key={b.id}
          x={b.x - b.w / 2}
          y={b.z - b.d / 2}
          width={b.w}
          height={b.d}
          rx=".6"
          fill={b.n >= 3 ? "#ba9969" : b.retro ? "#9d6953" : "#809280"}
        />
      ))}
      {roads.map((r) => (
        <polyline
          key={r.id}
          points={r.points.map((p) => p.join(",")).join(" ")}
          fill="none"
          stroke="#728074"
          strokeWidth={r.width * 0.77}
        />
      ))}
      <path
        d="M244 376V395 M352 466V478 M229 413L228 396 M292 390L318 364V357L309 357"
        fill="none"
        stroke="#7f8d7e"
        strokeWidth="2"
      />
      <polyline
        points={[p, ...path].map((pt) => pt.x + "," + pt.z).join(" ")}
        stroke="#ffce5e"
        strokeWidth="1.45"
        strokeDasharray="2 1.2"
        fill="none"
      />
      {Object.entries(destinations).map(([key, s], i) => (
        <g key={key} transform={`translate(${s.x} ${s.z})`}>
          <rect x="-3.25" y="-3.25" width="6.5" height="6.5" rx="1" fill="#f3edd7" />
          <text textAnchor="middle" y="1.92" fill="#163530" fontWeight="900" fontSize="5">
            {i + 1}
          </text>
          {large && (
            <text y="-5" textAnchor="middle" fontSize="3.4" fill="white">
              {key}
            </text>
          )}
        </g>
      ))}
      {Array.isArray(destination) &&
        destination.map((pin, i) => (
          <g key={i} transform={`translate(${pin.x} ${pin.z})`}>
            <circle r="4.1" fill="#ffc858" stroke="#0f3533" strokeWidth=".7" />
            <text fontSize="5" y="1.8" textAnchor="middle" fill="#102c27" fontWeight="900">
              {i + 1}
            </text>
          </g>
        ))}
      <rect x={bus.x - 2} y={bus.z - 1.6} width="4" height="3" fill="#ffb93d" />
      <circle cx={friend.x} cy={friend.z} r="2.6" fill="#77caff" stroke="#112b27" strokeWidth=".65" />
      <path
        d="M0 -5L3 3L0 1.6L-3 3Z"
        transform={`translate(${p.x} ${p.z}) rotate(${(-heading * 180) / Math.PI})`}
        fill="#d2ff6f"
        stroke="#102a24"
        strokeWidth=".7"
      />
      <text x={large ? 398 : p.x + 58} y={large ? 270 : p.z - 50} fill="#f3efd8" fontSize="5" fontWeight="bold">
        N
      </text>
    </svg>
  );
}
function PanelView({ game, view }: { game: Game; view: View }) {
  const { day: d, panel, line, notice, error } = view;
  const id = d.active,
    p = d.people[id];
  const [capital,setCapital]=useState(false);
  const [slots, setSlots] = useState<Awaited<ReturnType<typeof listSlots>>>([]);
  useEffect(() => {
    if(panel!=="pause")setCapital(false);
    if (panel === "pause")
      void listSlots()
        .then(setSlots)
        .catch(() => {});
  }, [panel]);
  const act = (action: Action, label: string, cost?: number) => (
    <button onClick={() => game.change(action)}>
      {label}
      {cost !== undefined && <b>{naira(cost)}</b>}
    </button>
  );
  const close = () => game.open();
  const dinner = supper(d),
    cue = dinner[line],
    words = cue && lines[cue];
  if(panel==="pause"&&capital)return <div role="dialog" aria-label="Kalos Capital map" aria-modal="true" style={{position:"fixed",inset:0,zIndex:98,pointerEvents:"auto",background:"#0a3037"}}>
    <CapitalMap here={null} back={()=>setCapital(false)}/>
  </div>;
  if (panel === "map") return <Atlas view={view} game={game} />;
  if (panel === "supper" && words)
    return (
      <div className="k-supper" role="dialog" aria-label="Supper">
        <small>
          {words[0]}　•　{line + 1} / {dinner.length}
        </small>
        <h2>{words[d.simple ? 2 : 1]}</h2>
        <button onClick={game.nextLine}>{line + 1 === dinner.length ? "Finish supper" : "Next line"}</button>
        <button onClick={() => game.change("finish")}>Skip scene</button>
        <button onClick={close}>Later</button>
      </div>
    );
  const repeat = d.memories.some((m) => m.actor === id && m.source === (panel === "mommy" ? "Mommy Twins" : "Sodiq"));
  return (
    <div className={"k-overlay " + panel}>
      <section className="k-panel" role="dialog" aria-modal="true" aria-label={panel}>
        <small>
          {panel === "recap"
            ? "CHAPTER ONE    /    NEW HAVEN"
            : names[id] + "    /    " + naira(p.cash) + "    /    " + clock(d.minute)}
        </small>
        {panel === "recap" && (
          <>
            <h1>
              Enjoyment
              <br />
              Don Finish
            </h1>
            <p>
              One pitch in a Kalos car park cost us our savings and our vehicle security invention. IK found us a
              ground-floor flat in Kalagun. Upstairs, they’re still laying blocks. Walk up to a door to open it.
            </p>
            <p>
              <strong>Charles · ₦800</strong>　Buy groceries from Mommy Twins. Her delivery job pays ₦1,200. Catch the
              Road 8 shuttle or walk.
            </p>
            <p>
              <strong>Reggie · ₦700</strong>　Collect K17 at Sodiq’s, beyond the south market. Connect it outside, then
              bring both friends home for supper.
            </p>
            <button className="accent" onClick={game.begin}>
              Start the day <b>↗</b>
            </button>
            <p className="fine">Direct chapter start · Prologue recap · Temporary voices</p>
            <a href="#">Back to menu</a>
          </>
        )}
        {(panel === "mommy" || panel === "sodiq") && !trading(d.minute) ? (
          <>
            <h2>Back at 07:00</h2>
            <p>The counter is closed. Wait here or return during trading hours.</p>
            {act("wait", "Wait one hour")}
          </>
        ) : panel === "mommy" ? (
          <>
            <h2>Mommy Twins</h2>
            <p>
              {repeat
                ? "Back again, " + names[id] + "?"
                : d.simple
                  ? "I need someone to deliver lunch to Bisi at the motor park."
                  : "Una welcome. Bisi dey wait for lunch at the park. Who fit carry am?"}
            </p>
            {id === "charles" && !d.food && (
              <>
                {act("rice", "Rice & beans", prices.rice)}
                {act("stew", "Rice, tomatoes & eggs", prices.stew)}
              </>
            )}
            {d.food && <p>Shopping paid • {d.food}</p>}
            {currentOrder(d).delivery === "available" ? (
              <>
                {act("offer", d.finished ? "Second delivery · earn" : "Accept delivery · earn", prices.delivery)}
                {act("decline", "Decline for now")}
              </>
            ) : currentOrder(d).delivery === "accepted" && currentOrder(d).courier === id ? (
              act("pickup", "Pick up sealed order")
            ) : (
              <p>
                {names[currentOrder(d).courier!]} · {currentOrder(d).delivery === "done" ? "Paid in full" : "Bisi at dispatch must sign."}
              </p>
            )}
          </>
        ) : panel === "sodiq" ? (
          <>
            <h2>Sodiq</h2>
            <p>
              {repeat
                ? "K17. I remember that engine."
                : d.simple
                  ? "K17 is ready. Still working on my water-powered car."
                  : "Generator don ready. Na the flying car remain. Water never agree to be fuel."}
            </p>
            {id === "reggie" ? (
              <>
                {d.generator === "workshop" && (
                  <>
                    {act("repairBill", "Pay K17 repair bill", prices.repair)}
                    {act("credit", "Put on account", prices.repair)}
                  </>
                )}
                {d.generator === "paid" && act("collect", "Collect K17 on trolley")}
                {!p.items.includes("Petrol can") && !d.fuel && act("petrol", "Buy petrol • 40 min", prices.petrol)}
              </>
            ) : (
              <p>Reggie has the repair ticket.</p>
            )}
            {!!d.debt && act("settle", "Clear repair debt", d.debt)}
            {currentOrder(d).delivery === "carrying" && <p>Wrong address for lunch. Bisi works at the motor park.</p>}
          </>
        ) : null}
        {panel === "dispatch" && (
          <>
            <h2>Bisi · Dispatch</h2>
            <p>
              {currentOrder(d).delivery === "done"
                ? "Everybody has eaten. Your payment is in the journal."
                : "Lunch for the drivers? Let me check the seal."}
            </p>
            {act("deliver", "Hand over order")}
            <p>The yellow shuttle runs both ways. ₦100 a ride.</p>
          </>
        )}
        {panel === "power" && (
          <>
            <h2>Outdoor power</h2>
            <p>
              K17 · {d.generator}　/　Tank · {Math.ceil(d.fuel)} min
            </p>
            {d.generator !== "connected" ? (
              act("place", "Place & connect K17")
            ) : (
              <>
                {p.items.includes("Petrol can") && act("refuel", "Fill tank")}
                {act("start", d.running ? "Stop generator" : "Start generator")}
              </>
            )}
            {act("grid", d.grid ? "Disconnect grid" : "Restore grid")}
          </>
        )}
        {panel === "pause" && (
          <>
            <h2>New Haven</h2>
            <button className="accent" onClick={close}>
              Resume
            </button>
            <button onClick={() => void game.save()}>
              Save now <b>P</b>
            </button>
            <button onClick={() => void game.leave()}>Save &amp; exit to menu</button>
            <button onClick={()=>setCapital(true)}>Kalos Capital map</button>
            <button onClick={() => game.open("journal")}>Inventory &amp; journal</button>
            {act("wait", "Wait one hour")}
            {act("grid", d.grid ? "Disconnect grid" : "Restore grid")}
            <label>
              Simple subtitles
              <input type="checkbox" defaultChecked={d.simple} onChange={(e) => (d.simple = e.target.checked)} />
            </label>
            {(["volume", "fov", "sensitivity", "scale"] as const).map((k, i) => (
              <label key={k}>
                {["Volume", "Field of view", "Look speed", "HUD size"][i]}
                <input
                  aria-label={k}
                  type="range"
                  min={[0, 48, 0.3, 0.82][i]}
                  max={[1, 85, 2, 1.28][i]}
                  step={i === 1 ? 1 : 0.01}
                  defaultValue={d[k]}
                  onChange={(e) => (d[k] = +e.target.value)}
                />
              </label>
            ))}
            {slots
              .filter((s) => s.id !== location.hash.slice(5))
              .map((s) => (
                <a className="slot" href={"#day/" + s.id} key={s.id}>
                  Load {new Date(s.saved).toLocaleString()} • {names[s.current.active]}
                </a>
              ))}
            {error && <a href="#">Leave without saving</a>}
          </>
        )}
        {panel === "journal" && (
          <>
            <h2>Life journal</h2>
            <p>
              {names[id]} · {p.items.join(" / ") || "Empty pockets"}
              <br />
              Cash {naira(p.cash)} · Bank {naira(p.bank)}
            </p>
            <p>
              Kitchen · {d.food || "Needs groceries"}
              <br />
              K17 · {d.generator} · Owed {naira(d.debt)}
              <br />
              Order · {currentOrder(d).delivery} {currentOrder(d).courier && " / " + names[currentOrder(d).courier!]}
            </p>
            <p>
              Compact · {conditionScore(d.car.condition)}% condition · {Math.floor(d.car.fuel)}% fuel
            </p>
            {atFlat(p) && atFlat(d.people[other(id)]) && act("lend", "Give " + names[other(id)], 10000)}
            {d.entries
              .filter((e) => e.actor === id || (d.finished && e.shared))
              .slice()
              .reverse()
              .map((e) => (
                <p className="entry" key={e.id}>
                  {clock(e.minute)} • {names[e.actor]} · {e.reason}{" "}
                  <strong>
                    {e.amount > 0 ? "+" : ""}
                    {naira(e.amount)}
                  </strong>
                </p>
              ))}
          </>
        )}
        {notice && (
          <p role="status" className="reply">
            {notice}
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {panel !== "recap" && panel !== "pause" && (
          <button className="accent" onClick={close}>
            Back to street <b>Esc</b>
          </button>
        )}
      </section>
    </div>
  );
}
function Hud({ view, game }: { view: View; game: Game }) {
  const { day: d, notice, error, panel } = view,
    id = d.active,
    p = d.people[id];
  const r = route(d, view.destination),
    actions = targets(d);
  return (
    <>
      {panel !== "recap" && panel !== "supper" && (
        <div className="k-hud" style={{ fontSize: 14 * d.scale }}>
          <header>
            <img src={lion} alt="" />
            <div>
              <small>KALAGUN　 /　 DAY {1 + Math.floor(d.minute / 1440)}</small>
              <strong>
                {names[id]}　<span>{naira(p.cash)}</span>
              </strong>
            </div>
            <button aria-label="Pause" onClick={() => game.open("pause")}>
              Ⅱ
            </button>
          </header>
          <div className="k-bars">
            {Object.entries(destiny(d, id)).map(([name, n]) => (
              <div key={name}>
                {name}
                <i>
                  <b style={{ width: Math.min(n, 100) + "%" }} />
                </i>
              </div>
            ))}
          </div>
          <button className="k-mini" onClick={() => game.open("map")} aria-label="Open map">
            <MapView view={view} />
            <strong>
              {clock(d.minute)}　·　{d.grid ? "Grid on" : d.running ? "Backup" : "Outage"}
            </strong>
          </button>
          <div className="k-objective">
            <small>{view.destination ? "WAYPOINT" : d.finished ? d.extra ? "SECOND ORDER · " + d.extra.delivery : "OPTIONAL JOB · MOMMY TWINS" : "ENJOYMENT DON FINISH"}</small>
            <strong>
              {r.hint}　
              {Math.round(
                Array.isArray(view.destination) ? Math.hypot(p.x - r.path[0]!.x, p.z - r.path[0]!.z) : r.metres,
              )}{" "}
              m
            </strong>
            {!d.finished && (
              <span>
                {d.food ? "✓" : "○"} Food　{d.generator === "connected" ? "✓" : "○"} Power　
                {currentOrder(d).delivery === "done" ? "✓" : "○"} Job
              </span>
            )}
          </div>
          {!panel && (
            <div className="k-prompts">
              {error && <p role="alert">{error}</p>}
              {notice && <p role="status">{notice}</p>}
              {view.neighbour && !actions.some((t) => t.key === "T") && (
                <button onClick={game.greet}>
                  <kbd>T</kbd> Greet {view.neighbour}
                </button>
              )}
              {actions.map((t) => (
                <button key={t.label} onClick={() => game.choose(t)}>
                  <kbd>{t.key}</kbd> {t.label}
                </button>
              ))}
            </div>
          )}
          <footer>
            <button onClick={game.swap}>
              <kbd>Q</kbd> {names[other(id)]}
            </button>
            <button onClick={() => game.open("journal")}>
              <kbd>J</kbd> Journal
            </button>
            <button onClick={() => void game.save().then(() => game.resume())}>
              <kbd>P</kbd> Save
            </button>
            <span>
              {d.car.driver === id
                ? "W/S Drive　 A/D Steer　 Space Brake　 H Horn"
                : restrained(d.people[id])
                  ? "WASD Walk　 Hold Shift to jog　 Drag Look　 M Map"
                  : "WASD Jog　 Hold C Walk　 Shift Sprint　 Space Jump　 Drag Look　 M Map"}
            </span>
          </footer>
        </div>
      )}
      {panel && <PanelView game={game} view={view} />}
    </>
  );
}
export default function Screen({
  slotId,
  service,
}: {
  slotId: string;
  service: ReturnType<typeof createSettingsService>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    game = useRef<Game | undefined>(undefined);
  const settings = useStore(service.store, (s) => s.settings);
  const [view, setView] = useState<View>(),
    [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    async function start() {
      const saved = slotId ? (await listSlots()).find((s) => s.id === slotId) : undefined;
      if (slotId && !saved) throw Error("This checkpoint is unavailable. Return to the menu to select a valid game.");
      const looks = await new WardrobeStore(new IndexedDbDocumentStore("bb-and-still-b"))
        .load()
        .catch(() => defaultWardrobe);
      if (!active) return;
      await initializePhysics();
      const pack = await loadPack();
      if (!active) {
        for (const model of [pack.flat, pack.grocer, pack.bus, pack.car]) disposeMeshScene(model);
        return;
      }
      const id = slotId || crypto.randomUUID();
      const checkpoint = new Checkpoints(id, saved?.revision);

      game.current = play(
        canvas.current!,
        { preset: settings.graphicsPreset, reducedMotion: settings.reduceMotion },
        saved?.current ?? newDay(looks),
        pack,
        checkpoint,
        setView,
        () => setError("Graphics context lost."),
        saved?.recovered,
      );
      if (!slotId && (await game.current.save(true)) && active) history.replaceState(null, "", "#day/" + id);
    }
    void start().catch((e) => {
      if (active) {
        console.error(e);
        setError(String(e));
      }
    });
    return () => {
      active = false;
      game.current?.dispose();
      game.current = undefined;
    };
  }, [slotId, settings.graphicsPreset, settings.reduceMotion]);
  return (
    <main className="kalagun">
      <canvas ref={canvas} tabIndex={0} aria-label="Kalagun viewport" />
      {error ? (
        <section className="k-panel">
          <p role="alert">{error}</p>
          <button onClick={() => location.reload()}>Retry</button>
          <a href="#">Menu</a>
        </section>
      ) : view && game.current ? (
        <Hud game={game.current} view={view} />
      ) : (
        <p className="k-loading">Opening New Haven…</p>
      )}
    </main>
  );
}
