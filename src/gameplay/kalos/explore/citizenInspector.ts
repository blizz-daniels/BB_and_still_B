import type { DistrictSave } from "./neighbour";
export function inspector(
  canvas: HTMLCanvasElement,
  skip: (delta: number) => void,
) {
  const root = document.createElement("details");
  root.style.cssText =
    "position:fixed;left:8px;top:74px;z-index:9999;background:#0f2028eb;color:#f5f2e3;max-height:60vh;overflow:auto;border-radius:8px;padding:9px;max-width:min(320px,88vw);font:13px system-ui";
  const summary = document.createElement("summary");
  summary.textContent = "West Island · inspect";
  root.append(summary);
  const select = document.createElement("select");
  select.style.cssText = "max-width:100%;margin:8px 0;display:block";
  select.add(new Option("Player camera", ""));
  root.append(select);
  select.onchange = () =>
    canvas.dispatchEvent(
      new CustomEvent("follow-resident", { detail: select.value }),
    );
  for (const mins of [5, 60, 1440]) {
    const b = document.createElement("button");
    b.textContent = "+" + (mins === 1440 ? "1 day" : mins + " min");
    b.style.cssText = "margin-right:5px;padding:6px";
    b.onclick = () => skip(mins);
    root.append(b);
  }
  const pre = document.createElement("pre");
  pre.style.cssText =
    "font:12px/1.45 monospace;white-space:pre-wrap;overflow-wrap:anywhere";
  root.append(pre);
  document.body.append(root);
  let last = 0;
  const frames: number[] = [],
    costs: number[] = [];
  const quantile = (a: number[], q: number) =>
    a
      .slice()
      .sort((a, b) => a - b)
      [Math.floor(a.length * q)]?.toFixed(2) ?? "–";
  return {
    sample(
      now: number,
      dt: number,
      cost: number,
      draws: number,
      s: DistrictSave,
    ) {
      if (dt > 0) {
        frames.push(dt);
        costs.push(cost);
      }
      if (frames.length > 240) {
        frames.shift();
        costs.shift();
      }
      if (now - last < 500 || !canvas.dataset.neighbourhood) return;
      last = now;
      const data = JSON.parse(canvas.dataset.neighbourhood) as {
        active: number;
        focus: string;
        people: {
          id: string;
          name: string;
          role: string;
          home: string;
          station: string;
          task: string;
          next: number;
          reason: string;
          transport: string;
          history: string[];
        }[];
      };
      if (select.length === 1)
        for (const p of data.people)
          select.add(new Option(p.name + " · " + p.role, p.id));
      select.value = data.focus;
      const p = data.people.find((p) => p.id === data.focus);
      const metrics = {
        samples: frames.length,
        frameMs: [0.5, 0.95, 0.99].map((q) => quantile(frames, q)),
        simulationMs: [0.5, 0.95, 0.99].map((q) => quantile(costs, q)),
        draws,
        active: data.active,
      };
      canvas.dataset.citizenMetrics = JSON.stringify(metrics);
      if (!root.open) return;
      const clock = (t: number) =>
        (Math.floor(t / 60) % 24) +
        ":" +
        String(Math.floor(t % 60)).padStart(2, "0");
      pre.textContent = [
        "Day " +
          (s.day + 1) +
          "  " +
          clock(s.time) +
          "   Active " +
          data.active,
        ...(p
          ? [
              p.id + " · " + p.task,
              p.home + " → " + p.station,
              p.transport + "   Next " + clock(p.next),
              p.reason,
              ...p.history,
            ]
          : []),
        "Bay claims  " +
          (s.claims.map((c) => c.bay + " · " + c.driver).join(", ") || "none"),
        "Lunch  " + s.tickets.map((o) => o.id + " " + o.stage).join(", "),
        "Office  " + s.tray.map((f) => f.id + " " + f.stage).join(", "),
        "Room 405  " + s.room + "   Gallery  " + s.panels + "/6",
        "Taxi fares  " + s.duties.fares + "    Jobs  " + s.duties.jobs,
        "Frame p50/95/99  " + metrics.frameMs.join("/") + " ms",
        "Population p50/95/99  " + metrics.simulationMs.join("/") + " ms",
        "Last render calls  " + draws,
      ]
        .filter(Boolean)
        .join("\n");
    },
    dispose() {
      root.remove();
      delete canvas.dataset.citizenMetrics;
    },
  };
}
