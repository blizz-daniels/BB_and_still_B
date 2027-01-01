import R from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { elevation } from "../roads";
import { places, address } from "./places";
import { blocksRoad } from "../blocks";
import type { Place } from "./flow";
import type { Resident } from "./publicLife";

type Point = Place & { y: number };
const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
// Keep the centre of entrances and gate approaches clear for through traffic.
const entrances = places.flatMap((p) => [
  p.door,
  address(p, 0, -p.l / 2),
  ...(p.parcel?.fenced ? [address(p, 0, p.parcel.front)] : []),
]);
const upright = { x: 0, y: 0, z: 0, w: 1 };
const solid =
  R.QueryFilterFlags.EXCLUDE_SENSORS | R.QueryFilterFlags.EXCLUDE_KINEMATIC;
const body = new R.Capsule(0.39, 0.31);
const ground = (p: Place) => ({ x: p.x, y: elevation(p.x, p.z), z: p.z });
const at = (p: Place) => ({ x: p.x, y: elevation(p.x, p.z) + 1.04, z: p.z });

// A service counter can sit between speakers. A compound fence, parked car
// or partition must break contact. Points are at floor level in world space.
export function canConverse(
  physics: PhysicsWorld,
  a: Point,
  b: Point,
  counter = false,
) {
  const x = b.x - a.x,
    z = b.z - a.z,
    y = b.y - a.y;
  if (Math.abs(y) > 0.65 || Math.hypot(x, z) < 0.25) return false;
  for (const h of counter ? [1.38] : [0.85, 1.42]) {
    if (
      physics.world.castRay(
        new R.Ray({ x: a.x, y: a.y + h, z: a.z }, { x, y, z }),
        1,
        true,
        solid,
      )
    )
      return false;
  }
  return true;
}

// Choose a short, swept bypass and retain it through the turn. Both legs
// must fit the walker. Never shorten a trip by cutting across a road.
export function bypass(
  a: Place,
  b: Place,
  clear: (a: Place, b: Place) => boolean,
  safe: (p: Place) => boolean,
  sign: number,
) {
  const d = distance(a, b);
  if (d < 0.2) return;
  const x = (b.x - a.x) / d,
    z = (b.z - a.z) / d;
  for (const offset of [0.78, 1.25, 1.95, 2.8])
    for (const side of [sign, -sign]) {
      const point = (t: number) => ({
        x: a.x + x * t - z * side * offset,
        z: a.z + z * t + x * side * offset,
      });
      const p = point(Math.min(0.48, d * 0.24)),
        q = point(d * 0.8);
      if (safe(p) && safe(q) && clear(a, p) && clear(p, q) && clear(q, b))
        return [p, q];
    }
}

export function streetSpace(physics: PhysicsWorld) {
  const sight = (a: Place, b: Place, counter = false) =>
    canConverse(physics, ground(a), ground(b), counter);
  const clear = (a: Place, b: Place) => {
    const start = at(a),
      end = at(b);
    return !physics.world.castShape(
      start,
      upright,
      { x: b.x - a.x, y: end.y - start.y, z: b.z - a.z },
      body,
      0,
      1,
      false,
      solid,
    );
  };
  const paths = new WeakMap<
    Resident,
    { goal: Place; via: Place[]; next: number }
  >();
  let time = 0;
  let nearby: Resident[] = [];
  let doors: Place[] = [];
  let anchor: Place | undefined;
  const canStop = (q: Place) =>
    !doors.some((p) => distance(p, q) < 1.5) && !blocksRoad(q.x, q.z, 0.32);
  const free = (p: Resident, q: Place) =>
    !nearby.some((o) => o !== p && distance(o, q) < 0.78);
  function steer(p: Resident, goal: Place) {
    let route = paths.get(p);
    if (!route || route.goal !== goal) {
      route = { goal, via: [], next: 0 };
      paths.set(p, route);
    }
    while (route.via[0] && distance(p, route.via[0]) < 0.09) route.via.shift();
    if (route.next > time) return route.via[0] ?? goal;
    route.next = time + 0.24;
    if (route.via[0] && clear(p, route.via[0]) && free(p, route.via[0]))
      return route.via[0];
    route.via = [];
    const d = distance(p, goal);
    if (d < 0.25) return goal;
    const along = (s: number) => ({
      x: p.x + ((goal.x - p.x) * s) / d,
      z: p.z + ((goal.z - p.z) * s) / d,
    });
    const ahead = along(Math.min(d, 2.6));
    // Predict encroachment on a stationary group or a head-on pedestrian.
    const occupied = nearby.filter(
      (o) =>
        o !== p &&
        distance(o, p) < 6 &&
        (o.pace < 0.05 ||
          (o.id < p.id && distance(o, along(Math.min(d, 1.05))) < 0.88)),
    );
    const pass = (a: Place, b: Place) =>
      clear(a, b) &&
      occupied.every((o) => {
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const u = Math.max(
          0,
          Math.min(
            1,
            ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz || 1),
          ),
        );
        return (
          Math.hypot(a.x + u * dx - o.x, a.z + u * dz - o.z) >=
          Math.min(0.91, distance(a, o))
        );
      });
    if (pass(p, ahead)) return goal;
    const safe = (q: Place) => !blocksRoad(q.x, q.z, 0.29) && free(p, q);
    for (const len of [2.6, 4.5, 7.5]) {
      const end = along(Math.min(d, len));
      const via = bypass(p, end, pass, safe, p.id % 2 ? 1 : -1);
      if (via) {
        route.via = via;
        return via[0]!;
      }
      if (d <= len) break;
    }
    route.next = time + 0.7;
    return goal;
  }
  function prepare(
    local: Resident[],
    dt: number,
    held?: ReadonlySet<number>,
    focus?: Place,
  ) {
    if (focus && (!anchor || distance(focus, anchor) > 10)) {
      anchor = { x: focus.x, z: focus.z };
      doors = entrances.filter((p) => distance(focus, p) < 74);
    }
    time += dt;
    nearby = local.filter((p) => p.enabled && p.aboard < 0);
    for (const p of nearby) {
      p.speaking = false;
      p.socialTarget = undefined;
      p.regroup = undefined;
      if (p.hello) {
        const q = nearby.find((o) => o.id === p.partner);
        if (
          !q ||
          !q.hello ||
          q.partner !== p.id ||
          q.alarm ||
          q.brain.remaining ||
          held?.has(q.id) ||
          distance(p, q) > 2.35 ||
          !sight(p, q)
        ) {
          p.talk = p.hello = 0;
          if (q?.partner === p.id && q.hello) q.talk = q.hello = 0;
        } else p.notice = { x: q.x, z: q.z };
      }
    }
    for (const p of nearby) {
      if (
        p.role !== "wait" ||
        p.talk ||
        p.alarm ||
        held?.has(p.id) ||
        p.brain.remaining
      )
        continue;
      // A displaced passenger rejoins their own place rather than walking
      // to the bus or pushing another passenger off the kerb.
      const d = distance(p, p.a);
      if (d > 0.18 && d < 4 && free(p, p.a) && clear(p, p.a)) p.regroup = p.a;
    }
    const chat = nearby.filter(
      (p) =>
        p.role === "chat" &&
        !held?.has(p.id) &&
        !p.alarm &&
        !p.brain.remaining &&
        !p.talk &&
        !p.attention,
    );
    for (const p of chat) {
      // Match by the original meeting, then use live positions for gaze.
      const group = chat.filter(
        (q) =>
          q === p || distance(p.a, q.b) < 0.86 || distance(p.b, q.a) < 0.86,
      );
      const peers = group.filter(
        (q) => q !== p && distance(p, q) < 2.65 && sight(p, q) && clear(p, q),
      );
      if (!peers.length) {
        if (
          distance(p, p.a) > 0.12 &&
          distance(p, p.a) < 6 &&
          canStop(p.a) &&
          clear(p, p.a) &&
          free(p, p.a)
        )
          p.regroup = p.a;
        continue;
      }
      const members = [p, ...peers].sort((a, b) => a.id - b.id);
      const turn = Math.floor(time / 2.6);
      const speaker = members[turn % members.length]!;
      const listener = members[(turn + 1) % members.length]!;
      const target = speaker === p ? listener : speaker;
      p.socialTarget = { x: target.x, z: target.z };
      const centre = members.reduce(
        (c, q) => ({
          x: c.x + q.x / members.length,
          z: c.z + q.z / members.length,
        }),
        { x: 0, z: 0 },
      );
      const crowded = peers.some((q) => distance(p, q) < 0.97);
      if (crowded || distance(p, centre) > 1.07 || !canStop(p)) {
        const angle = Math.atan2(p.z - centre.z, p.x - centre.x);
        for (const turn of [0, 0.64, -0.64, 1.2, -1.2]) {
          const radius = members.length > 2 ? 0.85 : 0.69;
          const q = {
            x: centre.x + radius * Math.cos(angle + turn),
            z: centre.z + radius * Math.sin(angle + turn),
          };
          if (
            free(p, q) &&
            canStop(q) &&
            clear(p, q) &&
            peers.every((o) => sight(q, o))
          ) {
            p.regroup = q;
            break;
          }
        }
      }
      p.speaking = speaker === p && !p.regroup && !crowded;
    }
  }
  return { prepare, steer, sight, clear, canStop };
}
export type StreetSpace = ReturnType<typeof streetSpace>;
