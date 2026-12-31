import { drivingSurface } from "./navigation";
import { elevation } from "../roads";
import { onWest } from "./parcelPlan";
import { travelSeconds } from "./carTake";
import {
  applyImpact,
  freshCondition,
  impactZone,
  canDrive,
} from "../../vehicles/vehicle-condition";
import type { Place } from "./flow";
import type { Traffic } from "./routeSafety";
import type { Footprint } from "./bodySpace";

export const profiles = [
  {
    name: "Nnamdi Obi",
    story: "A former valet stole a guest sedan for a buyer at the yacht club.",
    goal: "Yacht Club Lane",
    x: 585,
    z: 4090,
    risk: 0.45,
    armed: false,
  },
  {
    name: "Bayo Johnson",
    story:
      "A courier left a failed stop with stolen phones for a fence at Palm Circus.",
    goal: "Palm Circus",
    x: 880,
    z: 3328,
    risk: 0.77,
    armed: false,
  },
  {
    name: "Kayode Garba",
    story:
      "A shop runner took the payroll bag and wants to meet his brother at South Quay.",
    goal: "South Quay",
    x: 947,
    z: 4738,
    risk: 0.91,
    armed: true,
  },
  {
    name: "Chike Okafor",
    story:
      "A former guard took a hotel lockbox and promised to deliver it at Seaview Road.",
    goal: "Seaview Road",
    x: 1324,
    z: 3784,
    risk: 0.64,
    armed: true,
  },
];
const dist = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
const bearing = (a: Place, b: Place) => Math.atan2(a.x - b.x, a.z - b.z);
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));
const angle = (r: number) => Math.atan2(Math.sin(r), Math.cos(r));
type Pose = Place & { yaw: number };
export function relative(p: Pose, forward: number, side = 0) {
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw),
    x = p.x - s * forward + c * side,
    z = p.z - c * forward - s * side;
  return { x, z, y: elevation(x, z), yaw: p.yaw };
}
function unit(p: Pose, i: number) {
  return {
    ...relative(p, 0),
    id: "ambient-car-" + i,
    vehicle: true,
    speed: 0,
    turn: 0,
    desired: p.yaw,
    targetSpeed: 0,
    think: 0,
    stuck: 0,
    anchor: { x: p.x, z: p.z },
    confined: 0,
    reverse: 0,
    damage: freshCondition(),
    hit: 0,
    sidewalk: false,
    spin: 0,
    role: "follow",
  };
}
function person(p: Pose, i: number) {
  return {
    ...relative(p, 0, 1.54),
    id: "ambient-person-" + i,
    exit: -1,
    aim: -1,
    flash: 0,
    reload: 0,
    blind: 0,
    crouch: false,
    role: "driving",
    target: 0,
  };
}
function initial(poses: Pose[], speed: number, seed: number) {
  const cars = poses.map(unit);
  for (const [i, c] of cars.entries()) c.speed = speed + (i ? 1 : 0);
  return {
    cars,
    people: cars.map(person),
    rng: Math.floor(seed * 4294967295),
    ammo: 5 + Math.floor(seed * 8),
    pressure: 0,
    lost: 0,
    surrender: -1,
    cuff: -1,
    ended: "",
    age: 0,
    shots: 0,
    impacts: 0,
  };
}
export type Chase = ReturnType<typeof initial> & { intent?: Intent };
export function startPursuit(
  poses: Pose[],
  speed: number,
  seed: number,
): Chase {
  return initial(poses, speed, seed);
}
type Car = Chase["cars"][number];
type Person = Chase["people"][number];
function roll(q: Chase) {
  q.rng = (Math.imul(1664525, q.rng) + 1013904223) >>> 0;
  return q.rng / 4294967296;
}
// A sighting is a snapshot, never a live reference to the target.
function sighting(car: Car) {
  return { ...relative(car, 0), speed: car.speed, missed: 0, scan: 0 };
}
function intentions(q: Chase) {
  return {
    reports: [sighting(q.cars[0]!), sighting(q.cars[0]!)],
    point: 1,
    runner: 2,
    side: -1,
    alternate: -1,
    decision: 0,
    footLead: 0,
    slide: q.cars.map(() => ({ x: 0, z: 0 })),
  };
}
type Intent = ReturnType<typeof intentions>;
const refuges = [
  { goal: "Marina Drive", x: 705, z: 4135 },
  { goal: "Lower Terrace", x: 1172, z: 4414 },
  { goal: "East Terrace", x: 893, z: 3540 },
  { goal: "Palm Walk", x: 610, z: 4385 },
];
export function objective(q: Chase, who: number) {
  return refuges[q.intent?.alternate ?? -1] ?? profiles[who]!;
}
function observe(q: Chase, who: number, dt: number, t?: Street) {
  const m = (q.intent ??= intentions(q)),
    lead = q.cars[0]!,
    driver = q.people[0]!;
  for (const [j, r] of m.reports.entries()) {
    const car = q.cars[j + 1]!,
      cop = q.people[j + 1]!;
    const from = cop.exit >= travelSeconds ? cop : car;
    const subject = driver.exit >= travelSeconds ? driver : lead;
    r.scan -= dt;
    if (r.scan > 0) {
      if (r.missed > 0) r.missed += dt;
      continue;
    }
    r.scan = 0.12 + j * 0.047;
    const gap = dist(from, subject);
    if (gap < 115 && (!t?.clear || t.clear(from, subject))) {
      Object.assign(r, relative(subject, 0), {
        speed: subject === lead ? lead.speed : 0,
        missed: 0,
      });
    } else r.missed += dt;
  }
  m.decision -= dt;
  if (m.decision > 0) return;
  m.decision = 0.38 + (q.rng % 31) * 0.01;
  const cost = (i: number) => {
    const c = q.cars[i]!,
      r = m.reports[i - 1]!;
    return (
      dist(c, r) +
      c.damage.parts.engine * 36 +
      c.stuck * 6 +
      Math.min(30, r.missed * 10) +
      (q.people[i]!.exit >= 0 ? 50 : 0)
    );
  };
  // Hysteresis keeps the officers from swapping assignments every frame.
  if (cost(m.runner) + 5 < cost(m.point)) {
    [m.point, m.runner] = [m.runner, m.point];
  }
  if (m.footLead === 0 && driver.exit >= travelSeconds) {
    const available = [1, 2].filter((i) => q.people[i]!.exit >= travelSeconds);
    available.sort(
      (a, b) => dist(q.people[a]!, driver) - dist(q.people[b]!, driver),
    );
    if (available.length) {
      m.footLead = available[0]!;
      const guard = q.people[m.footLead]!;
      m.side =
        (guard.x - lead.x) * Math.cos(lead.yaw) -
          (guard.z - lead.z) * Math.sin(lead.yaw) >
        0
          ? -1
          : 1;
    }
  }
  if (driver.exit >= 0 || m.alternate >= 0) return;
  const goal = profiles[who]!;
  const watched =
    dist(lead, goal) < 85 &&
    (q.cars.slice(1).some((c) => dist(c, goal) < 28) ||
      t?.items.some((o) => o.radius > 0.75 && dist(o, goal) < 6));
  if (!watched && !(lead.damage.parts.engine > 0.32 && lead.speed > 5)) return;
  // A compromised handoff or failing engine changes the destination itself.
  let best = Infinity;
  for (const [i, p] of refuges.entries()) {
    if (dist(p, lead) < 25 || t?.items.some((o) => dist(p, o) < 5)) continue;
    const heading = Math.abs(angle(bearing(lead, p) - lead.yaw));
    const risk = q.cars
      .slice(1)
      .reduce((n, c) => n + Math.max(0, dist(lead, p) - dist(c, p)), 0);
    const score = dist(lead, p) + heading * 110 + risk * 4;
    if (score < best) {
      best = score;
      m.alternate = i;
    }
  }
  if (m.alternate >= 0) lead.think = 0;
}

export function validChase(q: Chase) {
  const shape = (a: unknown, b: unknown): boolean => {
    if (typeof b === "number")
      return typeof a === "number" && Number.isFinite(a);
    if (b && typeof b === "object")
      return (
        !!a &&
        typeof a === "object" &&
        Array.isArray(a) === Array.isArray(b) &&
        (!Array.isArray(b) || (a as unknown[]).length === b.length) &&
        Object.entries(b).every(([k, v]) =>
          shape((a as Record<string, unknown>)[k], v),
        )
      );
    return typeof a === typeof b;
  };
  const p = { x: 0, z: 0, yaw: 0 };
  return (
    shape(q, startPursuit([p, p, p], 0, 0)) &&
    (q.intent === undefined ||
      (shape(q.intent, intentions(q)) &&
        [1, 2].includes(q.intent.point) &&
        q.intent.runner === 3 - q.intent.point &&
        [0, 1, 2].includes(q.intent.footLead) &&
        [-1, 0, 1, 2, 3].includes(q.intent.alternate))) &&
    q.people.every(
      (a, i) =>
        a.id === "ambient-person-" + i &&
        Number.isInteger(a.aim) &&
        a.aim >= -1 &&
        a.aim <= 2 &&
        Number.isInteger(a.target) &&
        a.target >= 0 &&
        a.target <= 2,
    ) &&
    q.cars.every(
      (a, i) => a.id === "ambient-car-" + i && Math.abs(a.speed) <= 40,
    )
  );
}
let surface: ReturnType<typeof drivingSurface> | undefined;
function inside(p: Place, c: Pose, r: number) {
  const x = p.x - c.x,
    z = p.z - c.z,
    s = Math.sin(c.yaw),
    co = Math.cos(c.yaw);
  return (
    Math.abs(x * co - z * s) < 1 + r && Math.abs(x * s + z * co) < 2.35 + r
  );
}
// Use the vehicle silhouette for a raised shot. A crouched target can
// remain screened by the bonnet even when the standing pose is visible.
export function blockedByCar(p: Place, height: number, c: Car) {
  if (!inside(p, c, 0.04)) return false;
  const along = (p.x - c.x) * Math.sin(c.yaw) + (p.z - c.z) * Math.cos(c.yaw);
  const top = along < -1.31 || along > 1.52 ? 1.08 : 1.56;
  return height <= c.y + top;
}
function line(q: Chase, a: Person, b: Person, t?: Traffic) {
  const n = Math.ceil(dist(a, b) / 0.16);
  for (let i = 1; i < n; i++) {
    const p = {
      x: a.x + ((b.x - a.x) * i) / n,
      z: a.z + ((b.z - a.z) * i) / n,
    };
    if (
      q.cars.some((c) =>
        blockedByCar(
          p,
          a.y + 1.32 + ((b.y + (b.crouch ? 0.79 : 1.18) - a.y - 1.32) * i) / n,
          c,
        ),
      ) ||
      q.people.some(
        (o) =>
          o.id !== a.id &&
          o.id !== b.id &&
          o.exit >= travelSeconds &&
          dist(o, p) < 0.36,
      ) ||
      t?.items.some(
        (o) => Math.abs(o.y - a.y) < 2 && dist(p, o) < o.radius + 0.1,
      )
    )
      return false;
  }
  return t?.clear?.(a, b) ?? true;
}
export type Street = Traffic & {
  impact?: (id: string, x: number, z: number, speed: number) => void;
};
function impact(q: Chase, c: Car, other: Place, speed: number) {
  if (c.hit > 0 || speed < 2) return;
  c.damage = applyImpact(c.damage, {
    zone: impactZone(other.x - c.x, other.z - c.z, c.yaw),
    speed,
  });
  c.hit = 0.65;
  c.spin = (roll(q) - 0.5) * Math.min(2.8, speed * 0.12);
  q.impacts++;
}
function steer(q: Chase, i: number, who: number, t?: Street) {
  const c = q.cars[i]!,
    m = q.intent!,
    report = m.reports[i - 1];
  // Extrapolate briefly, then fan out from the last known heading.
  const search = !!report && report.missed > 0.35;
  const lead = report ?? q.cars[0]!,
    gap = dist(c, lead),
    profile = profiles[who]!;
  const risk = i ? (i === m.point ? 0.54 : 0.72) : profile.risk;
  const range = Math.max(8, Math.abs(c.speed) * 1.16);
  const cutting = i === m.runner && gap > 14 && lead.speed > 4;
  const aim = search
    ? relative(
        lead,
        Math.min(24, report!.missed * lead.speed),
        i === m.point ? 2 : -5,
      )
    : relative(
        lead,
        cutting
          ? Math.min(25, lead.speed * 1.65)
          : Math.min(5, lead.speed * 0.33),
        cutting ? -2.8 : 0,
      );
  c.role = i
    ? search
      ? "search"
      : cutting
        ? "intercept"
        : gap < 10
          ? "contain"
          : i === m.point
            ? "pursue"
            : "support"
    : m.alternate >= 0
      ? "divert"
      : "escape";
  const goal = i ? undefined : objective(q, who);
  surface ??= drivingSurface();
  let best = Infinity,
    turn = 0,
    safe = 0;
  const items =
    t?.items.filter(
      (o) => Math.abs(o.y - c.y) < 1.8 && dist(c, o) < range + 18,
    ) ?? [];
  const baseline = surface(c, goal);
  for (const a of [
    0, -0.13, 0.13, -0.29, 0.29, -0.52, 0.52, -0.88, 0.88, -1.32, 1.32,
  ]) {
    const yaw = c.yaw + a;
    let score = Math.abs(a) * 3 + roll(q) * 0.75,
      clear = range;
    for (const fraction of [0.33, 0.66, 1]) {
      const d = fraction * range,
        p = relative({ ...c, yaw: c.yaw + a * (0.5 + 0.5 * fraction) }, d);
      const lane = surface(p, goal);
      if (!lane || lane.offset > lane.width / 2 + 2.45) {
        score += 150;
        clear = Math.min(clear, d);
        continue;
      }
      const curb = lane.offset - lane.width / 2;
      score +=
        Math.abs(lane.offset - 2.1) * 0.38 +
        Math.max(0, curb + 0.9) * (4 - risk * 3);
      if (fraction === 1) {
        score += i
          ? dist(p, aim) - dist(c, aim)
          : lane.cost - (baseline?.cost ?? lane.cost);
        if (!i)
          for (const cop of q.cars.slice(1))
            score -= Math.min(32, dist(p, cop)) * 0.34;
      }
      for (const o of items) {
        const time = d / Math.max(7, c.speed),
          sep = Math.hypot(
            p.x - o.x - (o.vx ?? 0) * time,
            p.z - o.z - (o.vz ?? 0) * time,
          );
        if (sep < o.radius + 2.5) {
          score += (o.radius < 0.65 ? 95 : 38) * (1.3 - fraction * 0.6);
          clear = Math.min(clear, d);
        }
      }
      for (const o of q.cars)
        if (
          o !== c &&
          !(report?.missed && o === q.cars[0]) &&
          dist(p, relative(o, (o.speed * d) / Math.max(7, c.speed))) < 5
        ) {
          score += 30;
          clear = Math.min(clear, d);
        }
    }
    if (t?.clear && !t.clear(c, relative({ ...c, yaw }, range))) {
      score += 90;
      clear = Math.min(clear, 4);
    }
    if (score < best) {
      best = score;
      turn = a;
      safe = clear;
    }
  }
  c.desired = c.yaw + turn;
  const top = search
    ? Math.min(14, dist(c, aim) * 1.25)
    : i
      ? Math.min(
          26,
          Math.max(0, lead.speed + (gap - (i === m.point ? 6 : 9)) * 0.68),
        )
      : 15 + risk * 9;
  c.targetSpeed = Math.max(
    0,
    Math.min(
      top * (1 - 0.48 * c.damage.parts.engine),
      26 / (1 + Math.abs(turn) * 2.7),
      safe < range ? Math.max(0, safe - 3) : 30,
    ),
  );
  c.think = 0.14 + roll(q) * 0.16;
}
function drive(q: Chase, i: number, who: number, dt: number, t?: Street) {
  const c = q.cars[i]!,
    a = q.people[i]!,
    lead = q.cars[0]!,
    gap = dist(c, lead);
  c.hit = Math.max(0, c.hit - dt);
  c.think -= dt;
  c.reverse -= dt;
  if (a.exit >= 0) {
    a.exit += dt;
    return;
  }
  if (dist(c, c.anchor) > 7) {
    c.anchor = { x: c.x, z: c.z };
    c.confined = 0;
  } else c.confined += dt;
  const trapped =
    (c.damage.parts.body > 0.36 && c.confined > 2.6 && Math.abs(c.speed) < 1) ||
    c.confined > 5.4 + profiles[who]!.risk * 2 ||
    !canDrive(c.damage, 1) ||
    c.damage.parts.body > 0.8 ||
    c.stuck > 3.6;
  const stop =
    trapped ||
    (i > 0 &&
      q.people[0]!.exit >= 0 &&
      q.intent!.reports[i - 1]!.missed < 0.5 &&
      gap < (i === q.intent!.point ? 13 : 19)) ||
    (!i && dist(c, objective(q, who)) < 10);
  if (!stop && c.think <= 0) steer(q, i, who, t);
  if (stop) c.targetSpeed = 0;
  if (Math.abs(c.speed) < 0.65 && stop) {
    c.speed = 0;
    const door = relative(c, 0, 1.54);
    if (
      !q.cars.some((o) => o !== c && inside(door, o, 0.35)) &&
      !t?.items.some(
        (o) => Math.abs(o.y - door.y) < 1.6 && dist(door, o) < o.radius + 0.36,
      ) &&
      (t?.clear?.(relative(c, 0, 1.1), door) ?? true)
    ) {
      Object.assign(a, door);
      a.exit = 0;
      c.role = "parked";
      return;
    }
    c.reverse = 0.75;
  }
  if (!stop && c.stuck > 1 && c.reverse < -1) {
    c.reverse = 0.75;
    c.desired = c.yaw + (roll(q) < 0.5 ? -1 : 1);
  }
  const target = c.reverse > 0 ? -3 : c.targetSpeed;
  c.speed += clamp(target - c.speed, dt * (target < c.speed ? 10 : 5.2));
  c.turn = clamp(angle(c.desired - c.yaw), 0.64);
  const yaw = c.yaw + dt * (clamp(c.turn * c.speed * 0.32, 1.52) + c.spin);
  c.spin *= Math.exp(-3 * dt);
  const slide = q.intent!.slide[i]!;
  const p = relative({ ...c, yaw }, c.speed * dt);
  p.x += slide.x * dt;
  p.z += slide.z * dt;
  p.y = elevation(p.x, p.z);
  slide.x *= Math.exp(-3 * dt);
  slide.z *= Math.exp(-3 * dt);
  const front = relative(p, c.speed < 0 ? -1.36 : 1.36);
  const obstacle = t?.items.find(
    (o) =>
      Math.abs(o.y - p.y) < 1.7 &&
      inside(o, p, o.radius) &&
      dist(o, p) < dist(o, c),
  );
  const other = q.cars.find(
    (o) =>
      o !== c &&
      dist(o, c) < 6 &&
      dist(o, p) < dist(o, c) &&
      [front, p].some((v) => inside(v, o, 0.99)),
  );
  const walker = q.people.some(
    (b) =>
      b.exit >= travelSeconds && inside(b, p, 0.35) && dist(b, p) < dist(b, c),
  );
  const lane = surface?.(p);
  const blocked =
    obstacle ||
    other ||
    walker ||
    !onWest(p) ||
    (lane && lane.offset > lane.width / 2 + 2.9) ||
    (t?.sweep && !t.sweep(c.id, c, p, true));
  if (blocked) {
    const hit = other ?? obstacle ?? front;
    const nx = (hit.x - c.x) / Math.max(0.1, dist(c, hit)),
      nz = (hit.z - c.z) / Math.max(0.1, dist(c, hit));
    const speed = Math.max(
      0,
      ((other ? other.speed * Math.sin(other.yaw) : -(obstacle?.vx ?? 0)) -
        c.speed * Math.sin(yaw)) *
        nx +
        ((other ? other.speed * Math.cos(other.yaw) : -(obstacle?.vz ?? 0)) -
          c.speed * Math.cos(yaw)) *
          nz,
    );
    if (
      !walker &&
      (!obstacle || obstacle.radius > 0.7) &&
      speed > 2 &&
      c.hit <= 0
    ) {
      arrival.set(c, { speed: c.speed, age: q.age });
      impact(q, c, hit, speed);
      if (other) {
        impact(q, other, c, speed * 0.88);
        if (q.people[q.cars.indexOf(other)]!.exit < 0)
          other.speed = clamp(
            other.speed -
              speed *
                0.32 *
                (nx * Math.sin(other.yaw) + nz * Math.cos(other.yaw)),
            30,
          );
      }
      if (obstacle) t?.impact?.(obstacle.id, nx, nz, speed);
      // Rebound along the contact normal. Sweeps still govern every step.
      const kick = Math.min(speed * 0.22, 5);
      slide.x = -nx * kick;
      slide.z = -nz * kick;
      if (other) {
        const drift = q.intent!.slide[q.cars.indexOf(other)]!;
        drift.x = nx * kick;
        drift.z = nz * kick;
      }
    }
    if (c.hit < 0.64) slide.x = slide.z = 0;
    c.speed = 0;
    c.think = 0;
    c.stuck += dt;
    return;
  }
  Object.assign(c, p);
  c.sidewalk = !!lane && lane.offset > lane.width / 2;
  if (c.sidewalk) {
    c.y += 0.12;
    c.role = i ? "cut across" : "walkway";
  }
  c.stuck = c.speed > 2 ? 0 : c.stuck + dt;
}

// Local visibility graph around the stopped vehicles. A direct walk toward
// the far side of a bonnet can otherwise oscillate against the same door.
function waypoint(q: Chase, a: Person, dest: Place) {
  const cars = q.cars.filter((c) => dist(a, c) < 28);
  const clear = (p: Place, b: Place) => {
    const length = dist(p, b),
      steps = Math.ceil(length / 0.27);
    for (let j = 1; j < steps; j++) {
      const u = j / steps,
        x = p.x + (b.x - p.x) * u,
        z = p.z + (b.z - p.z) * u;
      if (cars.some((c) => inside({ x, z }, c, 0.36))) return false;
    }
    return true;
  };
  if (clear(a, dest)) return dest;
  const nodes: Place[] = [a, dest];
  for (const c of cars)
    for (const f of [-2.96, 2.96])
      for (const s of [-1.6, 1.6]) {
        const p = relative(c, f, s);
        if (!cars.some((o) => inside(p, o, 0.37))) nodes.push(p);
      }
  const costs = nodes.map(() => Infinity),
    seen = new Set<number>(),
    via = [0];
  costs[0] = 0;
  while (seen.size < nodes.length) {
    let i = -1,
      min = Infinity;
    for (const [j, d] of costs.entries())
      if (!seen.has(j) && d < min) {
        min = d;
        i = j;
      }
    if (i < 0) break;
    if (i === 1) return nodes[via[1]!]!;
    seen.add(i);
    for (const [j, b] of nodes.entries()) {
      if (seen.has(j)) continue;
      const v = min + dist(nodes[i]!, b);
      if (v < costs[j]! && clear(nodes[i]!, b)) {
        costs[j] = v;
        via[j] = i === 0 ? j : via[i]!;
      }
    }
  }
  return dest;
}
function walk(
  q: Chase,
  a: Person,
  dest: Place,
  speed: number,
  dt: number,
  t?: Street,
) {
  const next = waypoint(q, a, dest);
  if (dist(next, a) > 0.12) dest = next;
  const d = dist(a, dest);
  if (d < 0.12) return;
  const yaw = bearing(a, dest);
  for (const r of [0, 0.65, -0.65, 1.3, -1.3, 1.78, -1.78]) {
    const p = relative({ ...a, yaw: yaw + r }, Math.min(d, speed * dt));
    if (
      q.cars.some((c) => inside(p, c, 0.34)) ||
      q.people.some(
        (b) => b !== a && b.exit >= travelSeconds && dist(p, b) < 0.7,
      ) ||
      t?.items.some(
        (o) => Math.abs(o.y - p.y) < 1.6 && dist(p, o) < o.radius + 0.33,
      ) ||
      (t?.sweep && !t.sweep(a.id, a, p, false))
    )
      continue;
    Object.assign(a, p);
    return;
  }
}
function onFoot(q: Chase, i: number, who: number, dt: number, t?: Street) {
  const a = q.people[i]!,
    c = q.cars[i]!,
    suspect = q.people[0]!,
    profile = profiles[who]!;
  a.flash = Math.max(0, a.flash - dt);
  a.reload -= dt;
  if (a.exit < travelSeconds) return;
  const previousAim = a.aim;
  a.aim = -1;
  a.crouch = false;
  const officers = q.people
    .slice(1)
    .filter((p) => p.exit >= travelSeconds)
    .sort((x, y) => dist(x, suspect) - dist(y, suspect));
  const near = officers[0],
    gap = near ? dist(near, suspect) : Infinity;
  const threat = i ? suspect : near;
  const armed = profile.armed && q.ammo > 0 && q.surrender < 0;
  if (!i) {
    const cornered =
      gap < 3.1 ||
      q.pressure > profile.risk * 12 ||
      (!armed && gap < 5 && profile.risk < 0.6);
    if (cornered && q.surrender < 0) q.surrender = q.age;
  }
  if (q.surrender >= 0) {
    a.role = i ? "guard" : "surrender";
    if (!i && near && q.cuff < 0) {
      const back = bearing(near, a);
      // Choose a reachable cuffing position outside the vehicle footprint.
      for (const offset of [
        0,
        0.55,
        -0.55,
        1.1,
        -1.1,
        1.65,
        -1.65,
        2.2,
        -2.2,
        Math.PI,
      ]) {
        const yaw = back + offset,
          p = relative({ ...a, yaw }, -0.91);
        if (
          q.cars.some((v) => inside(p, v, 0.39)) ||
          t?.items.some(
            (o) => Math.abs(o.y - p.y) < 1.6 && dist(p, o) < o.radius + 0.36,
          )
        )
          continue;
        a.yaw = yaw;
        break;
      }
    }
    if (i && near === a && q.cuff < 0) {
      const rear = relative(suspect, -0.88);
      walk(q, a, rear, 2.5, dt, t);
      a.yaw = bearing(a, suspect);
      if (dist(a, suspect) < 1.22 && q.age - q.surrender > 0.8 && q.cuff < 0)
        q.cuff = q.age;
    }
    if (q.cuff >= 0 && q.age - q.cuff > 1.25) {
      const car = q.cars[q.people.indexOf(near!)]!;
      if (!i || near === a) {
        a.role = "escort";
        walk(
          q,
          a,
          !i ? relative(car, -1.1, 1.65) : relative(suspect, -0.92),
          1.35,
          dt,
          t,
        );
      }
      if (dist(suspect, car) < 2.4 || q.age - q.cuff > 12) q.ended = "detained";
    }
    return;
  }
  if (
    !i &&
    (!armed ||
      (!near && dist(c, q.cars[1]!) > 22) ||
      (gap > 16 && q.shots > 0 && a.blind > 1.6))
  ) {
    a.role = "run";
    const to = near
      ? { x: a.x + (a.x - near.x) * 3, z: a.z + (a.z - near.z) * 3 }
      : profile;
    walk(q, a, to, 3.6 + profile.risk, dt, t);
    return;
  }
  if (i && (!armed || suspect.exit < travelSeconds)) {
    a.role = "close";
    walk(
      q,
      a,
      suspect.exit < travelSeconds ? relative(q.cars[0]!, 0, 2.2) : suspect,
      5.15,
      dt,
      t,
    );
    return;
  }
  // Choose the side of the car screened from the current threat. Move to
  // a corner to peek, then duck back during recovery. The second officer
  // can leave cover and approach from a different angle.
  const enemy = threat ?? q.cars[1]!;
  const side =
    (enemy.x - c.x) * Math.cos(c.yaw) - (enemy.z - c.z) * Math.sin(c.yaw);
  const along =
    -(enemy.x - c.x) * Math.sin(c.yaw) - (enemy.z - c.z) * Math.cos(c.yaw);
  const endOn = Math.abs(along) > Math.abs(side);
  const visible =
    !!threat && threat.exit >= travelSeconds && line(q, a, threat, t);
  a.blind = visible ? 0 : a.blind + dt;
  const peek = a.reload < 0.42 && a.exit - travelSeconds > 0.9;

  let cover = endOn
    ? relative(c, along > 0 ? -2.96 : 2.96, peek ? 1.62 : 0.58)
    : relative(c, peek ? 2.99 : 1.55, side > 0 ? -1.62 : 1.62);
  if (peek && threat && a.blind > 0.35) {
    // Search the protected end first. Never fire from a pose that still
    // has a car, a bystander or another officer between it and the target.
    const corners = [1.64, 2.32, -1.64, -2.32].map((s) =>
      relative(c, along > 0 ? -2.94 : 2.94, s),
    );
    corners.sort((x, y) => dist(x, a) - dist(y, a));
    cover = corners.find((p) => line(q, { ...a, ...p }, threat, t)) ?? cover;
  }
  if (peek && !endOn && threat) {
    const bonnet = relative(c, 1.86, side > 0 ? -1.55 : 1.55);
    if (line(q, { ...a, ...bonnet }, threat, t)) cover = bonnet;
  }
  const flank =
    i !== 0 &&
    q.intent!.footLead !== i &&
    (q.shots > 0 || a.blind > 1.5 || a.role === "flank");
  const dest = flank ? relative(q.cars[0]!, 1.8, 3.35 * q.intent!.side) : cover;
  a.role = flank
    ? "flank"
    : dist(a, cover) > 0.4
      ? "seek cover"
      : peek
        ? "peek"
        : "cover";
  walk(q, a, dest, flank ? 3.85 : 3.2, dt, t);
  a.crouch =
    !flank && dist(a, cover) < 0.65 && (!peek || (!visible && a.blind > 1));
  if (!threat || threat.exit < travelSeconds) return;
  a.target = q.people.indexOf(threat);
  if (dist(a, dest) < 0.7 || a.crouch) a.yaw = bearing(a, threat);
  if (!a.crouch && dist(a, dest) < 0.65 && line(q, a, threat, t)) {
    a.aim = a.target;
    // Present the weapon before the first shot. Recheck visibility on every step.
    if (previousAim !== a.target) a.reload = Math.max(a.reload, 0.22);
    if (a.reload <= 0 && (!i || q.shots > 0)) {
      a.flash = 0.105;
      a.reload = 0.94 + roll(q) * 1.85;
      q.shots++;
      if (!i) q.ammo--;
      else q.pressure += 1.1;
    }
  }
}
export function advance(q: Chase, who: number, dt: number, t?: Street) {
  if (q.ended === "detained") return;
  observe(q, who, dt, t);
  if (q.ended === "escaped") {
    // Do not freeze a moving car when the officers lose sight of it.
    q.age += dt;
    for (const [i, c] of q.cars.entries()) {
      if (q.people[i]!.exit >= 0) continue;
      if (i) {
        c.targetSpeed = 0;
        c.think = 1;
      }
      drive(q, i, who, dt, t);
    }
    return;
  }
  q.age += dt;
  for (let i = 0; i < 3; i++) drive(q, i, who, dt, t);
  const suspect = q.people[0]!,
    lead = q.cars[0]!;
  const gap = Math.min(
    ...q.cars
      .slice(1)
      .map((c, i) =>
        dist(
          q.people[i + 1]!.exit >= travelSeconds ? q.people[i + 1]! : c,
          suspect.exit >= travelSeconds ? suspect : lead,
        ),
      ),
  );
  if (suspect.exit >= travelSeconds && gap < 24)
    q.pressure += dt * (gap < 8 ? 1.2 : 0.53);
  else q.pressure = Math.max(0, q.pressure - dt * 0.75);
  for (let i = 0; i < 3; i++) onFoot(q, i, who, dt, t);
  q.lost =
    gap > 85 || (gap > 26 && suspect.exit >= travelSeconds) ? q.lost + dt : 0;
  if (
    q.surrender < 0 &&
    (q.lost > 7 ||
      (suspect.exit < 0 && q.intent!.reports.every((r) => r.missed > 6.5)) ||
      (dist(lead, objective(q, who)) < 12 && gap > 32))
  )
    q.ended = "escaped";
}
export function view(q: Chase) {
  const { cars, people } = q,
    a = people[0]!;
  const bodies: Footprint[] = [
    ...cars,
    ...people.filter((p) => p.exit >= travelSeconds),
  ];
  const stage =
    q.ended ||
    (q.cuff >= 0
      ? q.age - q.cuff > 2
        ? "escort"
        : "detained"
      : q.surrender >= 0
        ? "surrender"
        : a.exit < 0
          ? "pursuit"
          : a.exit < travelSeconds
            ? "exit"
            : a.role === "run"
              ? "foot chase"
              : people.some((p) => p.flash > 0)
                ? "exchange"
                : "cover");
  return { ...q, bodies, stage, complete: !!q.ended };
}

// Street fixtures run after the chase integrator. Preserve the incoming
// velocity for one contact pass if the world sweep has already stopped us.
const arrival = new WeakMap<Car, { speed: number; age: number }>();
export function streetCars(q: Chase): import("../../physics/impact").Chassis[] {
  return q.cars.map((c, i) => {
    const hit = arrival.get(c);
    const speed = hit && q.age - hit.age < 0.13 ? hit.speed : c.speed;
    arrival.delete(c);
    return {
      id: -1000000 - i,
      x: c.x,
      y: c.y,
      z: c.z,
      yaw: c.yaw,
      radius: 1.02,
      halfLength: 2.36,
      mass: 1380,
      vx: -Math.sin(c.yaw) * speed,
      vz: -Math.cos(c.yaw) * speed,
      onIncident(kind, _id, closing, point) {
        if (kind !== "damage" || c.hit > 0) return;
        impact(q, c, point, closing);
        c.speed *= Math.max(0.35, 1 - closing * 0.023);
        c.think = 0;
      },
    };
  });
}
