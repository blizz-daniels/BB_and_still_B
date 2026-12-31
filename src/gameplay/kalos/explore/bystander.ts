// A separate local dispatch. Never reference the player's wanted record,
// wallet, combat targets or arrest controller from this simulation.
import { routes, type Place } from "./flow";
import { onWest } from "./parcelPlan";
import { elevation, networks } from "../roads";
import {
  advance,
  profiles,
  startPursuit,
  validChase,
  view,
  type Chase,
  type Street,
} from "./pursuit";
export const cases = [
  "Stolen sedan",
  "Stolen phones",
  "Payroll theft",
  "Hotel lockbox theft",
];
export const suspects = profiles.map((p) => p.name);
// Only pre-upgrade saves reference the old circuit.
const road = routes[0]!;
const streets = networks.filter(
  (s) => s.district === "west" && !s.exit && s.v.length > 12,
);

export type Encounter = {
  chase?: Chase;
  who: number;
  kind: number;
  at: number;
  elapsed: number;
  drive: number;
  speed: number;
  pause: number;
  seed: number;
};
export type DispatchSave = {
  wait: number;
  last: number;
  total: number;
  active?: Encounter;
};
const validIndex = (n: number) => Number.isInteger(n) && n >= 0 && n < 4;
export function validDispatch(d: DispatchSave) {
  if (
    !d ||
    !Number.isFinite(d.wait) ||
    d.wait < 0 ||
    d.wait > 20000 ||
    !Number.isSafeInteger(d.total) ||
    d.total < 0 ||
    !(d.last === -1 || validIndex(d.last))
  )
    return false;
  const e = d.active;
  if (e === undefined) return true;
  return (
    !!e &&
    validIndex(e.who) &&
    validIndex(e.kind) &&
    [e.at, e.elapsed, e.drive, e.speed, e.pause, e.seed].every(
      (v) => Number.isFinite(v) && v >= 0,
    ) &&
    e.at < road.circuit &&
    e.drive <= 30 &&
    (!e.chase || validChase(e.chase)) &&
    e.speed <= 18 &&
    e.pause <= 10 &&
    e.seed <= 1
  );
}
const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
function pose(s: number, side: number) {
  const p = road.pose(s, 1, side);
  return { x: p.x, z: p.z, y: elevation(p.x, p.z), yaw: p.yaw + Math.PI };
}
export function delay(random: () => number) {
  // Real unpaused seconds, with a quiet interval and an exponential tail.
  return 240 + random() * 240 - 630 * Math.log(Math.max(1e-8, 1 - random()));
}
export function choose(
  random: () => number,
  eye: Place,
  last: number,
): Encounter | undefined {
  const who =
    last === -1
      ? Math.floor(random() * 4)
      : (last + 1 + Math.floor(random() * 3)) % 4;
  const speed = 12 + random() * 5,
    near = random() < 0.32;
  for (let n = 0; n < 85; n++) {
    const street = streets[Math.floor(random() * streets.length)]!,
      v = street.v;
    const dir = random() < 0.5 ? 1 : -1,
      index = 6 + Math.floor(random() * (v.length - 12));
    function lane(offset: number, side: number) {
      const j = index - dir * offset,
        [x, z] = v[j]!,
        [x1, z1] = v[j + dir]!;
      const yaw = Math.atan2(x - x1, z - z1);
      return { x: x + Math.cos(yaw) * side, z: z - Math.sin(yaw) * side, yaw };
    }
    // A responding unit may already be coming down the opposite lane.
    const incoming = random() < 0.28;
    const start = lane(0, 2.12),
      first = lane(random() < 0.5 ? 2 : 3, 2.12),
      second = lane(
        incoming ? -5 : 5,
        incoming || random() < 0.55 ? -1.95 : 2.12,
      );
    if (incoming) second.yaw += Math.PI;
    const poses =
      random() < 0.5 ? [start, first, second] : [start, second, first];
    const range = distance(start, eye);
    if (
      near
        ? range > 315 ||
          (eye.x - start.x) * Math.sin(start.yaw) +
            (eye.z - start.z) * Math.cos(start.yaw) >
            -50
        : range < 320
    )
      continue;
    if (
      poses.some((p) => distance(p, eye) < 165 || !onWest(p)) ||
      distance(start, poses[1]!) < 7 ||
      distance(start, poses[2]!) < 7 ||
      distance(poses[1]!, poses[2]!) < 7
    )
      continue;
    const seed = random(),
      chase = startPursuit(poses, speed, seed);
    for (const c of chase.cars.slice(1))
      c.speed =
        incoming && c.yaw === second.yaw
          ? 7 + random() * 5
          : speed - 2 + random() * 6;
    return {
      who,
      kind: who,
      at: 0,
      elapsed: 0,
      drive: 0,
      speed,
      pause: 0,
      seed,
      chase,
    };
  }
}
function state(e: Encounter) {
  // Migrate a pre-pursuit checkpoint at its last approximate road position.
  const at = e.at + Math.min(e.drive, e.elapsed) * e.speed;
  return (e.chase ??= startPursuit(
    [
      pose(at, 2.12),
      pose(at - 13 - 5 * e.seed, 2.12),
      pose(at - 29 - 6 * e.seed, -1.5),
    ],
    e.speed,
    e.seed,
  ));
}
export function sceneAt(e: Encounter) {
  return view(state(e));
}
export function dispatch(random = Math.random) {
  let d: DispatchSave = { wait: delay(random), total: 0, last: -1 };
  return {
    get state() {
      return d;
    },
    save(): DispatchSave {
      return structuredClone(d);
    },
    restore(data?: DispatchSave) {
      d =
        data && validDispatch(data)
          ? structuredClone(data)
          : { wait: delay(random), total: 0, last: -1 };
    },
    step(dt: number, eye: Place, busy: boolean, traffic?: Street) {
      if (dt <= 0 || !Number.isFinite(dt)) return;
      const e = d.active;
      if (!e) {
        if (busy || !onWest(eye)) return;
        d.wait = Math.max(0, d.wait - dt);
        if (d.wait > 0) return;
        const candidate = choose(random, eye, d.last);
        if (!candidate) {
          d.wait = 45 + random() * 135;
          return;
        }
        d.active = candidate;
        d.last = candidate.who;
        return;
      }
      const q = state(e);
      if (
        (q.ended || q.age > 170) &&
        q.cars.every((c) => distance(c, eye) > 165) &&
        q.people.every((a) => a.exit < 0 || distance(a, eye) > 165)
      ) {
        delete d.active;
        d.wait = delay(random);
        d.total++;
        return;
      }
      let remaining = Math.min(0.25, dt);
      while (remaining > 1e-8) {
        const delta = Math.min(0.04, remaining);
        advance(q, e.who, delta, traffic);
        remaining -= delta;
        e.elapsed += delta;
      }
    },
  };
}
