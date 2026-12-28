import { networks } from "../roads";
import { points } from "../trip";
import type { Point } from "./places";
import { distance, facing } from "./patrol";

// Choose an approach, a side of the carriageway, and a point upstream of
// each junction. Derive the curb and heading from the same spline as traffic.
const sites: [string, number, number, number][] = [
  ["Grand Court", 964, 4146, 1],
  ["Marina Drive", 785, 4140, -1],
  ["Court Avenue", 830, 4232, 1],
  ["Garden Boulevard", 810, 3960, -1],
  ["Lagoon Gardens", 1157, 3985, 1],
  ["Seaview Road", 1012, 3784, -1],
  ["East Terrace", 1240, 3554, 1],
  ["Garden Boulevard", 884, 3587, 1],
  ["Hotel Gardens", 762, 3350, 1],
  ["Resort Gate", 865, 3265, -1],
  ["East Terrace", 642, 3630, -1],
  ["Marina Drive", 518, 3980, 1],
  ["South Quay", 785, 4680, 1],
  ["Court Avenue", 957, 4510, -1],
  ["Bridge Approach", 1480, 4240, 1],
];
export const lookoutSites = sites.map(([name, x, z, side]) => {
  const road = networks.find((r) => r.name === name && r.district === "west");
  const line =
    name === "Grand Court" ? points : road!.v.map(([x, z]) => ({ x, z }));
  const i = line.reduce(
    (best, p, j) =>
      distance(p, { x, z }) < distance(line[best]!, { x, z }) ? j : best,
    0,
  );
  const a = line[i - 1]!,
    b = line[i + 1]!,
    p = line[i]!;
  const yaw = facing(a, b) + (side > 0 ? 0 : Math.PI);
  const offset =
    name === "Grand Court" ? 5.12 : Math.min(5.6, road!.w / 2 - 1.09);
  return {
    name,
    x: p.x + offset * Math.cos(yaw),
    z: p.z - offset * Math.sin(yaw),
    yaw,
  };
});

export function observes(
  p: Point,
  yaw: number,
  target: Point,
  weather: string,
  dark: boolean,
) {
  const d = distance(p, target);
  const radius = (dark ? 72 : 93) * (weather === "rain" ? 0.77 : 1);
  return d < radius && (d < 23 || Math.cos(facing(p, target) - yaw) > -0.32);
}

export type Tactic = "Follow" | "Contact" | "Contain" | "Intercept";
type Drive = { aim: Point; tactic: Tactic; targetSpeed: number };
// Role zero closes from behind. Other drivers keep a separate line or
// meet the fleeing car ahead. All acceleration still goes through the tyres.
export function chasePlan(
  p: Point,
  at: Point,
  velocity: Point,
  level: number,
  slot: number,
  recovering: boolean,
): Drive {
  const speed = Math.hypot(velocity.x, velocity.z),
    d = distance(p, at);
  if (speed < 2) return { aim: at, tactic: "Follow", targetSpeed: 0 };
  const x = velocity.x / speed,
    z = velocity.z / speed;
  const lead = (p.x - at.x) * x + (p.z - at.z) * z;
  const side = (p.x - at.x) * z - (p.z - at.z) * x;
  const offset = (forward: number, right: number) => ({
    x: at.x + x * forward + z * right,
    z: at.z + z * forward - x * right,
  });
  const pace = speed + Math.min(11, Math.max(-6, 0.47 * (-lead - 8)));
  if (level >= 4 && lead > 6 && lead < 42 && Math.abs(side) < 10) {
    return {
      aim: offset(Math.max(6, lead - 10), 0),
      tactic: "Intercept",
      targetSpeed: Math.max(0, (lead - 11) * 0.38),
    };
  }
  if (
    level >= 3 &&
    slot === 0 &&
    !recovering &&
    speed > 5 &&
    lead < -1.8 &&
    Math.abs(side) < 4.6
  ) {
    const quarter = level >= 4 ? (side < 0 ? -1 : 1) * 0.8 : 0;
    return {
      aim: offset(Math.min(6, d * 0.12), quarter),
      tactic: "Contact",
      targetSpeed: speed + Math.min(10, 2.7 + level * 0.54 + d * 0.09),
    };
  }
  if (level >= 3 && slot > 0 && slot <= 2 && lead <= 6) {
    const lane = (slot === 1 ? 1 : -1) * 2.76;
    return {
      aim: offset(level >= 5 ? 8 : 3, lane),
      tactic: "Contain",
      targetSpeed: Math.max(
        0,
        speed + Math.min(10, (-lead + (level >= 5 ? 3 : 0)) * 0.65),
      ),
    };
  }
  return {
    aim: offset(0, slot % 2 ? 0.7 : -0.7),
    tactic: "Follow",
    targetSpeed: Math.max(0, pace - slot * 1.7 - (recovering ? 4 : 0)),
  };
}

export type Fleet = "Patrol" | "Jeep" | "SWAT" | "Tank";
export function reinforcement(level: number, slot: number): Fleet {
  if (level >= 4 && slot === 2) return "SWAT";
  if (level >= 3 && (slot % 3 === 1 || slot === 5)) return "Jeep";
  return "Patrol";
}

// Walk the actual carriageway ahead of the last confirmed heading. Never
// cut across a block, leave the island or barricade a blind bend.
export function checkpoint(
  at: Point,
  velocity: Point,
  level: number,
  open: (p: Point) => boolean,
) {
  const speed = Math.hypot(velocity.x, velocity.z);
  if (level < 4 || speed < 5) return;
  const dx = velocity.x / speed,
    dz = velocity.z / speed;
  let best = Infinity,
    start = 0,
    dir = 1,
    line: (typeof networks)[number]["v"] | undefined;
  for (const road of networks) {
    if (
      road.district !== "west" ||
      road.exit ||
      road.w < (level === 6 ? 14 : level >= 5 ? 12 : 9)
    )
      continue;
    const v = road.v;
    for (let i = 0; i < v.length; i++) {
      const [x, z] = v[i]!,
        d = Math.hypot(x - at.x, z - at.z);
      if (d > road.w / 2 + 1 || d >= best) continue;
      const [a, b] = v[Math.max(0, i - 1)]!,
        [c, e] = v[Math.min(v.length - 1, i + 1)]!;
      const dot = (c - a) * dx + (e - b) * dz;
      if (!dot || Math.abs(dot) < 0.79 * Math.hypot(c - a, e - b)) continue;
      best = d;
      start = i;
      dir = Math.sign(dot);
      line = v;
    }
  }
  if (!line) return;
  const lead = Math.min(130, Math.max(74, speed * 5));
  for (let i = start + dir; line[i + dir]; i += dir) {
    const p = line[i]!,
      q = line[i - dir]!,
      x = p[0]!,
      z = p[1]!,
      sx = x - q[0]!,
      sz = z - q[1]!,
      step = Math.hypot(sx, sz);
    if (step < 0.01) continue;
    if (sx * dx + sz * dz < step * 0.75) return;
    const ahead = (x - at.x) * dx + (z - at.z) * dz;
    if (ahead < lead) continue;
    if (ahead > lead + 30) return;
    const place = (kind: Fleet, side: number) => ({
      kind,
      x: x + (sz / step) * side,
      z: z - (sx / step) * side,
      yaw: Math.atan2(sz, -sx) + (side < 0 ? Math.PI : 0) + 0.13,
    });
    const row =
      level === 4
        ? [place("Jeep", (at.x - x) * dz - (at.z - z) * dx < 0 ? -1.7 : 1.7)]
        : level === 6
          ? [place("SWAT", -2.96), place("Tank", 3.48)]
          : [place("SWAT", -2.63), place("Jeep", 2.63)];
    if (row.every(open)) return { x, z, dx: sx / step, dz: sz / step, row };
  }
}
