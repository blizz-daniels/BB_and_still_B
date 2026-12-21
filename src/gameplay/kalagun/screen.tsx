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
import { sites, roads, atFlat } from "../../world/kalagun";
import { conditionScore } from "../vehicles/vehicle-condition";
import { play, type View } from "./runtime";
import { route, targets, type Destination } from "./journey";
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
    <svg className="k-map" viewBox="208 337 131 117" role="img" aria-label="New Haven street map, north up">
      <rect width="131" height="117" x="208" y="337" fill="#152e29" />
      <path d="M212 344H334V448H212Z" fill="#254338" stroke="#789073" strokeDasharray="2 2" strokeWidth=".45" />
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
        d="M244 376V395L242 410L258 432 M229 413L228 396 M292 390L318 364V357L309 357"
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
      <rect x={bus.x - 2} y={bus.z - 1.6} width="4" height="3" fill="#ffb93d" />
      <circle cx={friend.x} cy={friend.z} r="2.6" fill="#77caff" stroke="#112b27" strokeWidth=".65" />
      <path
        d="M0 -5L3 3L0 1.6L-3 3Z"
        transform={`translate(${p.x} ${p.z}) rotate(${(-heading * 180) / Math.PI})`}
        fill="#d2ff6f"
        stroke="#102a24"
        strokeWidth=".7"
      />
      <text x="330" y="344" fill="#f3efd8" fontSize="5" fontWeight="bold">
        N
      </text>
    </svg>
  );
}
function PanelView({ game, view }: { game: Game; view: View }) {
  const { day: d, panel, line, notice, error } = view;
  const id = d.active,
    p = d.people[id];
  const [slots, setSlots] = useState<Awaited<ReturnType<typeof listSlots>>>([]);
  useEffect(() => {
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
              ground-floor flat in Kalagun. Upstairs, they’re still laying blocks.
            </p>
            <p>
              <strong>Charles · ₦800</strong>　Buy groceries from Mommy Twins. Her delivery job pays ₦1,200. Catch the
              Road 8 shuttle or walk.
            </p>
            <p>
              <strong>Reggie · ₦700</strong>　Collect K17 at Sodiq’s. Connect it outside, then bring both friends home
              for supper.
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
            {d.delivery === "available" ? (
              <>
                {act("offer", "Accept delivery · earn", prices.delivery)}
                {act("decline", "Decline for now")}
              </>
            ) : d.delivery === "accepted" && d.courier === id ? (
              act("pickup", "Pick up sealed order")
            ) : (
              <p>
                {names[d.courier!]} · {d.delivery === "done" ? "Paid in full" : "Bisi at dispatch must sign."}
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
            {d.delivery === "carrying" && <p>Wrong address for lunch. Bisi works at the motor park.</p>}
          </>
        ) : null}
        {panel === "dispatch" && (
          <>
            <h2>Bisi · Dispatch</h2>
            <p>
              {d.delivery === "done"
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
        {panel === "map" && (
          <>
            <h2>New Haven</h2>
            <MapView view={view} large />
            <p className="fine">
              Gold marks your route. Blue marks your friend. The dashed line is the playable block.
            </p>
            {Object.keys(destinations).map((key, i) => (
              <button key={key} onClick={() => game.navigate(key as Destination)}>
                {i + 1}　{key} <b>↗</b>
              </button>
            ))}
            <button onClick={() => game.navigate()}>Track current errand</button>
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
              Order · {d.delivery} {d.courier && " / " + names[d.courier]}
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
            <small>{d.finished ? "DAY ONE COMPLETE" : view.destination ? "WAYPOINT" : "ENJOYMENT DON FINISH"}</small>
            <strong>
              {r.hint}　{Math.round(r.metres)} m
            </strong>
            {!d.finished && (
              <span>
                {d.food ? "✓" : "○"} Food　{d.generator === "connected" ? "✓" : "○"} Power　
                {d.delivery === "done" ? "✓" : "○"} Job
              </span>
            )}
          </div>
          {!panel && (
            <div className="k-prompts">
              {error && <p role="alert">{error}</p>}
              {notice && <p role="status">{notice}</p>}
              {view.neighbour && !actions.some(t=>t.key==="T") && <button onClick={game.greet}><kbd>T</kbd> Greet {view.neighbour}</button>}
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
                ? "W/S Drive　 A/D Steer　 Space Brake"
                : "WASD Move　 Shift Run　 Space Jump　 Drag Look　 M Map"}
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
