import { useEffect, useRef, useState } from "react";
import type { play, View } from "./runtime";
import { route, validPins, MAX_STOPS } from "./journey";
import controls from "./atlas-controls.js?raw";
export function Atlas({ view, game }: { view: View; game: ReturnType<typeof play> }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState("");
  const [broken, fail] = useState(false);
  const [state] = useState(() => {
    const { day, heading, bus, destination } = view;
    const active = day.active,
      other = active === "charles" ? "reggie" : "charles";
    const itinerary = Array.isArray(destination) ? destination : [];
    return JSON.stringify({
      max: MAX_STOPS,
      player: day.people[active],
      other: day.people[other],
      active,
      heading,
      bus,
      itinerary,
      errand: route(day).path,
      task: route(day).hint,
      done: day.finished,
    }).replaceAll("<", "\\u003c");
  });
  useEffect(() => {
    let alive = true;
    const message = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow || e.data?.type !== "kalagun-route") return;
      if (e.data.cancel) game.open();
      else if (validPins(e.data.points)) game.navigate(e.data.points.length ? e.data.points : undefined);
    };
    window.addEventListener("message", message);
    import("../../../docs/Kalagun.html?raw")
      .then((mod) => {
        if (alive)
          setPage(
            mod.default.replace(
              "</body>",
              () => "<script>const session=" + state + ";\n" + controls + "</script></body>",
            ),
          );
      })
      .catch(() => {
        if (alive) fail(true);
      });
    return () => {
      alive = false;
      window.removeEventListener("message", message);
    };
  }, [game, state]);
  return (
    <div
      role="dialog"
      aria-label="Kalagun map"
      aria-modal="true"
      style={{ position: "fixed", inset: 0, zIndex: 90, background: "#102f2e", pointerEvents: "auto" }}
    >
      {page ? (
        <iframe
          sandbox="allow-scripts"
          title="Kalagun atlas"
          ref={frame}
          style={{ border: 0, width: "100%", height: "100%", display: "block" }}
          srcDoc={page}
        />
      ) : (
        <button style={{ margin: 32, padding: 16 }} onClick={() => game.open()}>
          {broken ? "Map unavailable · Return to game" : "Opening map · Cancel"}
        </button>
      )}
    </div>
  );
}
