import { motorRoutes, nextStop, stops, routes, type Driver } from "./flow";
type Run = {
  id: number;
  kind: "taxi" | "service";
  stage: "pickup" | "dropoff" | "loaded" | "unload";
  passenger: string;
  goal: number;
};
type Bus = { id: number; last: number; count: number; shift: number };
export const board = () => ({
  runs: [] as Run[],
  buses: [] as Bus[],
  bookings: 0,
  fares: 0,
  jobs: 0,
  cancelled: 0,
  handovers: 0,
});
type Board = ReturnType<typeof board>;
export function validBoard(s: Board) {
  const natural = (v: number) => Number.isSafeInteger(v) && v >= 0;
  return (
    !!s &&
    [s.bookings, s.fares, s.jobs, s.cancelled, s.handovers].every(natural) &&
    Array.isArray(s.runs) &&
    s.runs.length <= 2 &&
    s.runs.every(Boolean) &&
    s.bookings === s.fares + s.jobs + s.cancelled + s.runs.length &&
    new Set(s.runs.map((r) => r.id)).size === s.runs.length &&
    s.runs.every(
      (r) =>
        natural(r.id) &&
        ["taxi", "service"].includes(r.kind) &&
        ["pickup", "dropoff", "loaded", "unload"].includes(r.stage) &&
        typeof r.passenger === "string" &&
        r.passenger.length < 48 &&
        natural(r.goal),
    ) &&
    Array.isArray(s.buses) &&
    s.buses.length <= 24 &&
    s.buses.every(
      (b) =>
        !!b &&
        natural(b.id) &&
        natural(b.last) &&
        natural(b.count) &&
        natural(b.shift),
    )
  );
}
// Only accept calls along the existing wide, signal-controlled kerb.
// A missed stop closes the request instead of turning across the street.
export function dispatch(s: Board, drivers: Driver[]) {
  for (const r of [...s.runs]) {
    const c = drivers.find((d) => d.id === r.id);
    const release = () => s.runs.splice(s.runs.indexOf(r), 1);
    if (
      !c ||
      !c.enabled || c.commuter ||
      c.route !== 0 ||
      c.claimed ||
      c.evacuated >= 0 ||
      c.changingRoad ||
      c.brain.action === "escape"
    ) {
      release();
      s.cancelled++;
      continue;
    }
    const first = r.stage === "pickup" || r.stage === "loaded";
    const bay = (first ? 112 : 161) + (r.kind === "taxi" ? 0 : 18);
    if (c.brain.goal !== r.goal || c.s > bay + 1 || c.s < 50) {
      if (c.arrival <= 0 || Math.abs(c.s - bay) > 2 || c.shift < 2.3) {
        release();
        s.cancelled++;
        continue;
      }
      if (first) {
        r.stage = r.kind === "taxi" ? "dropoff" : "unload";
        r.goal = c.brain.goal;
        c.destination = bay + 49;
      } else {
        if (r.kind === "taxi") s.fares++;
        else s.jobs++;
        release();
      }
    } else c.destination = bay;
  }
  for (const c of drivers) {
    if (
      !c.enabled || c.commuter ||
      c.claimed ||
      c.evacuated >= 0 ||
      c.changingRoad ||
      c.route !== 0
    )
      continue;
    if (c.model === 8 && c.dir < 0 && c.lastServed >= 0) {
      let bus = s.buses.find((b) => b.id === c.id);
      if (!bus && s.buses.length < 24) {
        bus = { id: c.id, count: 0, last: -1, shift: 0 };
        s.buses.push(bus);
      }
      if (bus && bus.last !== c.lastServed) {
        bus.last = c.lastServed;
        bus.count++;
        if (bus.count >= 8 && bus.last === 0) {
          bus.shift++;
          bus.count = 0;
          s.handovers++;
        }
      }
      continue;
    }
    if (
      c.dir !== 1 ||
      c.model === 8 ||
      c.brain.tier !== "citizen" ||
      c.s < 72 ||
      c.s > 81 ||
      c.arrival ||
      c.brain.action === "escape"
    )
      continue;
    const kind = c.model === 11 || c.model === 4 ? "service" : "taxi";
    if (s.runs.some((r) => r.kind === kind || r.id === c.id)) continue;
    c.destination = kind === "taxi" ? 112 : 130;
    s.runs.push({
      id: c.id,
      kind,
      stage: kind === "taxi" ? "pickup" : "loaded",
      passenger: (kind === "taxi" ? "fare-" : "order-") + ++s.bookings,
      goal: c.brain.goal,
    });
  }
}
export function traceDriver(c: Driver, s: Board) {
  const run = s.runs.find((r) => r.id === c.id);
  const bus = c.model === 8 && c.dir < 0 && c.route < routes.length;
  const stop = bus
    ? c.dwell
      ? stops[c.stopId]
      : nextStop(c.route, c.s)
    : undefined;
  const route = motorRoutes[c.route]!;
  return {
    id: c.id,
    driver:
      "street-" + c.id + "-" + (s.buses.find((b) => b.id === c.id)?.shift ?? 0),
    purpose:
      run?.stage ??
      (bus ? "bus service" : c.arrival ? "kerb service" : "legacy waypoint"),
    booking: run?.passenger,
    route: route.name,
    destination: stop?.name ?? route.pose(c.destination, c.dir),
    state: c.dwell || c.arrival ? "stopped" : "en route",
  };
}
