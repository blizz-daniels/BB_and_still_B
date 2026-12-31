import { motorRoutes, routes, type Driver, type traffic } from "./flow";
import { mind } from "./minds";
import type { Citizen } from "./westCensus";
import type { Bay } from "./parcelPlan";
import { outing } from "./households";

// Pool vehicles by corridor. Never reassign a live car as a different model,
// move it into the camera, or override a stolen vehicle or a service duty.
export function commuterSlots(line: ReturnType<typeof traffic>, index: number) {
  const route = motorRoutes[index]!;
  for (const dir of [1, -1]) {
    const base = line.cars.filter((c) => c.dir === dir);
    const count = Math.min(
      base.length,
      index < routes.length
        ? Math.ceil(base.length * 0.17)
        : Math.ceil(base.length * 0.6),
    );
    for (let i = 0; i < count; i++) {
      const at = Math.floor((i * base.length) / count);
      const source = base[at]!,
        next = base[(at + 1) % base.length]!;
      const id = index * 1000 + 500 + 2 * i + Number(dir < 0);
      const s = route.wrap(source.s + route.wrap(next.s - source.s) / 2);
      const template =
        base.find((c) => c.model === 2 || c.model === 1 || c.model === 4) ??
        source;
      if (template.model === 8 || template.model === 9 || template.model === 13)
        continue;
      line.join({
        ...template,
        id,
        s,
        ...route.pose(s, dir),
        enabled: false,
        brain: mind(100000 + id, "citizen", true),
        destination: route.wrap(s + dir * (105 + (id % 110))),
        commuter: true,
      });
    }
  }
  return line;
}

export function journey(p: Citizen, time: number) {
  const { start, stay } = outing(p, Math.floor(time / 1440));
  const elapsed = (time % 1440) - start - p.minutes;
  if (elapsed < 0 || elapsed >= stay) return "home";
  const duration = Math.min(stay / 2, 32 + ((p.seed >>> 11) % 39));
  return elapsed < duration
    ? "out"
    : elapsed >= stay - duration
      ? "return"
      : "destination";
}
function corridor(p: Citizen) {
  const at = p.points.at(-1)!;
  let best = Infinity,
    choice = 0;
  for (const [i, r] of motorRoutes.entries()) {
    for (let k = 0; k < r.road.length; k += 70) {
      const a = r.road[k]!,
        d = (a.x - at.x) ** 2 + (a.z - at.z) ** 2;
      if (d < best) {
        choice = i;
        best = d;
      }
    }
  }
  return choice;
}
export function demand(people: Citizen[]) {
  const drivers = people
    .filter((p) => p.mode === "drive")
    .map((p) => ({ p, route: corridor(p) }));
  let previous = -1,
    last: Driver[] | undefined;
  return (time: number, fleet: Driver[], pinned: ReadonlySet<string>) => {
    const minute = Math.floor(time);
    if (last === fleet && previous === minute) return;
    previous = minute;
    last = fleet;
    const trips = new Map<string, number>();
    for (const { p, route } of drivers) {
      if (pinned.has(p.id)) continue;
      const state = journey(p, time);
      if (state === "out" || state === "return") trips.set(p.id, route);
    }
    const slots = fleet.filter((c) => c.commuter);
    for (const c of slots) {
      if (c.claimed || c.evacuated >= 0 || !trips.delete(c.householdDriver))
        c.householdDriver = "";
    }
    for (const [id, index] of trips) {
      const available = (c: Driver) =>
        !c.householdDriver && !c.claimed && c.evacuated < 0;
      const car =
        slots.find((c) => available(c) && c.route === index) ??
        slots.find((c) => available(c) && c.route < routes.length);
      if (car) car.householdDriver = id;
    }
  };
}

// Preserve the assigned pilot and service bays as well as guest parking.
export function householdParking(
  bays: Bay[],
  people: Citizen[],
  reserved: Set<string>,
) {
  const candidates = people.filter((p) => !p.visitor && p.age >= 18);
  const used = new Set<string>();
  const result = new Map<string, Citizen>();
  for (const b of bays) {
    if (
      b.occupied ||
      b.kind === "hotel" ||
      reserved.has(b.id) ||
      b.width < 2.6 ||
      b.length < 5
    )
      continue;
    const seed = [...b.id].reduce(
      (n, c) => (Math.imul(31, n) + c.charCodeAt(0)) >>> 0,
      7,
    );
    if (seed % 10 >= (b.kind === "roadside" ? 4 : 6)) continue;
    const commuter = (seed >>> 5) % 3 === 0;
    let best = 85 ** 2,
      owner: Citizen | undefined;
    for (const p of candidates) {
      if (used.has(p.id) || (p.mode === "drive") !== commuter) continue;
      const a = p.points.at(-1)!,
        d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
      if (d < best) {
        best = d;
        owner = p;
      }
    }
    if (owner) {
      result.set(b.id, owner);
      used.add(owner.id);
    }
  }
  return result;
}
