import { currentOrder } from "../../simulation/day";
// Actor-specific stage and target selection adapted from Tyron MissingShipment (14a5022).
import { atFlat, distance, home, inYard, inside, local, shop, sites, works, type XZ } from "../../world/kalagun";
import { ready, trading, type Day } from "../../simulation/day";
export type Panel =
  "recap" | "mommy" | "sodiq" | "dispatch" | "power" | "pause" | "journal" | "map" | "supper" | "friend";
export type Pin = XZ & { label: string };
export const MAX_STOPS = 6;
export function validPins(value: unknown): value is Pin[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_STOPS &&
    value.every(
      (q) =>
        q &&
        Number.isFinite(q.x) &&
        q.x >= 138 &&
        q.x <= 400 &&
        Number.isFinite(q.z) &&
        q.z >= 267 &&
        q.z <= 510 &&
        typeof q.label === "string" &&
        q.label.length > 0 &&
        q.label.length <= 64,
    )
  );
}
export function remaining(route: Pin[], position: XZ) {
  let i = 0;
  while (i < route.length && distance(position, route[i]!) < 2.1) i++;
  return i ? route.slice(i) : route;
}
export type Destination = Pin[] | "Home" | "Groceries" | "Workshop" | "Dispatch" | "Shuttle";
export const inGarage = (p: XZ) => Math.abs(p.x - works.x) < 5 && Math.abs(p.z - works.z) < 4;
export const inStore = (p: XZ) => inside(shop, p, 10.75, 8);
export const workRoute = [
  { x: 244, z: 399.6 },
  { x: 294, z: 394.5 },
  { x: 294, z: 452 },
  { x: 294, z: 466 },
  { x: 352, z: 466 },
];
// Project onto the nearest leg. Keep the next bend until the player reaches it.
function repairTurns(p: XZ, reverse = false) {
  const pts = [sites.gate, ...workRoute, sites.repair];
  if (reverse) pts.reverse();
  let best = Infinity,
    leg = 0;
  for (let j = 0; j < pts.length - 1; j++) {
    const a = pts[j]!,
      b = pts[j + 1]!,
      u = b.x - a.x,
      v = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * u + (p.z - a.z) * v) / (u * u + v * v)));
    const d = Math.hypot(p.x - a.x - u * t, p.z - a.z - v * t);
    if (d < best) {
      leg = j;
      best = d;
    }
  }
  return pts.slice(leg + 1, -1).filter((v) => distance(p, v) > 2.3);
}
export function route(d: Day, override?: Destination) {
  const { active: id } = d,
    p = d.people[id];
  if (Array.isArray(override) && override.length) {
    const path = override;
    const metres = path.reduce((m, q, i) => m + distance(q, path[i - 1] ?? p), 0);
    return { path, metres, hint: path[0]!.label, next: "Waypoint" };
  }
  const next: Destination =
    (typeof override === "string" ? override : undefined) ??
    (currentOrder(d).courier === id && currentOrder(d).delivery === "carrying"
      ? "Dispatch"
      : currentOrder(d).courier === id && currentOrder(d).delivery === "accepted"
        ? "Groceries"
        : id === "reggie" && ["workshop", "paid"].includes(d.generator)
          ? "Workshop"
          : id === "reggie" && d.generator === "trolley"
            ? "Home"
            : id === "charles" && (!d.food || currentOrder(d).delivery === "available")
              ? "Groceries"
              : "Home");
  const path: XZ[] = [];
  let hint: string = next;
  const inHouse = atFlat(p);
  if (p.y > 2.2 && inYard(p)) path.push(sites.stairs);
  if (next !== "Home" && inYard(p)) {
    if (inHouse || p.y > 2.2) path.push(sites.door);
    path.push(sites.gate);
  }
  if (next !== "Groceries" && inStore(p)) path.push(sites.store);
  if (next !== "Workshop" && inGarage(p)) path.push(sites.repair);
  switch (next) {
    case "Home":
      if (!inYard(p) && id === "reggie" && d.generator === "trolley") path.push(...repairTurns(p, true));
      if (!inYard(p)) path.push(sites.gate);
      if (d.generator === "trolley" && id === "reggie") {
        if (inHouse) path.push(sites.door);
        path.push(sites.pad);
        hint = "Connect K17 outside";
      } else {
        if (!inHouse) path.push(sites.door);
        path.push(sites.room);
        hint = ready(d)
          ? "Compare notes"
          : d.finished
            ? "Free roam"
            : inHouse
              ? "Switch friends · Q"
              : "Back to the flat";
      }
      break;
    case "Dispatch":
      if (p.x < 287 && p.z > 376) path.push({ x: 290, z: 393 });
      path.push(sites.dispatch);
      hint = "Bisi • Motor park";
      break;
    case "Shuttle":
      path.push(p.x < 278 ? sites.stop : sites.park);
      hint = "Road 8 shuttle";
      break;
    case "Groceries":
      if (!inStore(p)) path.push(sites.store);
      path.push(sites.mommy);
      hint = d.food ? "Mommy Twins • Work" : "Mommy Twins";
      break;
    case "Workshop":
      if (!inGarage(p)) path.push(...repairTurns(p), sites.repair);
      path.push(sites.sodiq);
      hint = "Sodiq • K17";
      break;
  }
  if (d.bus.passenger === id) {
    hint = d.bus.requested ? "Alight at the stop" : "F • Request stop";
    path.splice(0, path.length, d.bus.returning ? sites.stop : sites.park);
  }
  const metres = path.reduce((total, v, i) => total + distance(v, path[i - 1] ?? p), 0);
  return { path, metres, hint, next };
}
export type Target = { key: "E" | "T" | "F"; label: string; panel?: Panel; fixture?: "chair" | "lamp" };
export function targets(d: Day): Target[] {
  const id = d.active,
    p = d.people[id],
    q = local(home, p);
  const options: Target[] = [];
  if (d.car.driver === id) return [{ key: "F", label: "Park & exit" }];
  if (d.bus.passenger === id) return [{ key: "F", label: d.bus.wait ? "Alight" : "Request stop" }];
  if (p.y > 2.2) return [];
  function near(place: XZ, within: number) {
    return distance(p, place) < within;
  }
  if (inStore(p) && near(sites.mommy, 2.65))
    options.push({ key: "T", label: trading(d.minute) ? "Mommy Twins" : "Closed • 07–20", panel: "mommy" });
  if (inGarage(p) && near(sites.sodiq, 3.15)) options.push({ key: "T", label: "Sodiq • Repair desk", panel: "sodiq" });
  if (near(sites.dispatch, 3)) options.push({ key: "T", label: "Bisi • Dispatch", panel: "dispatch" });
  if (ready(d)) options.push({ key: "T", label: "Compare notes", panel: "supper" });
  if (near(sites.pad, 2) && q.z > 8.55 && q.z < 12.48)
    options.push({ key: "E", label: "K17 • Generator bay", panel: "power" });
  if (atFlat(p) && near(sites.chair, 1.55)) options.push({ key: "E", label: "Move armchair", fixture: "chair" });
  if (atFlat(p) && near(sites.lamp, 1.5)) options.push({ key: "E", label: "Toggle lamp", fixture: "lamp" });
  if (near(sites.stop, 5) || near(sites.park, 5)) options.push({ key: "F", label: "Board shuttle • ₦100" });
  if (near(d.car, 3.25)) options.push({ key: "F", label: "Enter compact" });
  return options;
}
