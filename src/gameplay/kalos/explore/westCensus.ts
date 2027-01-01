import { coreZ, hallZ, lobbyPath, unitDepth, hallDepth } from "./floorPlan";
import {
  households,
  outing,
  type Arrangement,
  type Contact,
} from "./households";
import { plan, rearOffset } from "./storeys";
import { places, address } from "./places";
import { onWest } from "./parcelPlan";
import { fixture, type Position } from "./weekPlan";
import type { Neighbourhood } from "./neighbourPlan";
import { hashCoordinates } from "../../../engine/tyron/random";
import { stops } from "./flow";
import { grandX, grandY, grandZ } from "./grand";
import { elevation } from "../roads";
import {
  neutral,
  steer,
  checkedStep,
  type Traffic,
  type Motion,
} from "./routeSafety";

const first =
  "Kemi Chuka Chidi Ogechi Bode Musa Amara Ada Kene Tunde Funke Amaka Taiwo Bola Oluchi Yakubu Hadiza Grace John Remi Ayo Ebuka Uju Halima Jude Ruth".split(
    " ",
  );
const last =
  "Adeyemi Obi Eze Garba Aliu Yusuf Oshodi Bello Ibe Badmus Nwosu Okoro Ahmed Bassey Okafor Akande Chukwu Dada Umeh Oni Shola Danjuma".split(
    " ",
  );
const jobs = [
  "Neighbour",
  "Student",
  "Retiree",
  "Job seeker",
  "Caregiver",
  "Apprentice",
];
function record(
  id: string,
  home: string,
  points: Position[],
  visitor = false,
  index = 0,
) {
  const seed = [...id].reduce(
    (s, c) => (Math.imul(31, s) + c.charCodeAt(0)) >>> 0,
    17,
  );
  const random = (i: number) => hashCoordinates(317, seed, i) >>> 0;
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    lengths.push(lengths[i - 1]! + Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z));
  }
  const minutes = (lengths.at(-1)! * 1.35) / (1.18 + (random(1) % 30) / 100);
  const departure = visitor ? 365 + index * 37 : 340 + (random(2) % 750);
  const stay = visitor ? 45 + (random(3) % 90) : 15 + (random(3) % 50);
  const start = visitor
    ? departure
    : Math.min(departure, Math.max(250, 1215 - stay - 2 * minutes));
  return {
    rooms: undefined as Rooms | undefined,
    slot: 0,
    household: "solo" as Arrangement,
    contacts: [] as Contact[],
    off: 0,
    mode: "walk" as "walk" | "transit" | "remote" | "school" | "drive",
    id,
    home,
    seed,
    visitor,
    points,
    lengths,
    minutes,
    start,
    stay,
    name: first[random(4) % first.length] + " " + last[random(5) % last.length],
    role: visitor ? "Hotel visitor" : jobs[random(6) % jobs.length]!,
    origin: visitor
      ? index % 2
        ? "Old Town"
        : "Regional service"
      : "West Island",
    age: 18 + (random(7) % 58),
    interest: ["Football", "Reading", "Basketball", "Music", "Gardening"][
      random(8) % 5
    ]!,
    patience: (random(9) % 60) + 15,
  };
}
type Stop = { at: number; state: string; path: Position[]; yaw: number };
type Rooms = {
  screen: Position;
  deep: boolean;
  gap: number;
  bed: Position;
  counter: Position;
  seat: Position;
  approach: Position;
  hub: Position;
  aisle: Position;
  talk: Position;
  angle: number;
  own?: Position;
  bunk?: Position;
  partner?: string;
  days: Stop[][];
};
export type Citizen = ReturnType<typeof record>;
export function census(n: Neighbourhood) {
  const assigned = new Set([
    ...n.residents.map((p) => p.home),
    fixture.home + "/F1/U1",
  ]);
  const people: Citizen[] = [];
  let excluded = 0;
  for (const p of places) {
    if (!onWest(p)) continue;
    const floors = plan(p),
      f = p.l / 2,
      dx = rearOffset(p);
    const at = (x: number, z: number, h = 0) => ({
      ...address(p, x, z),
      y: p.floor + h,
    });
    for (const [level, floor] of floors.entries())
      for (const u of floor.units) {
        if (u.use !== "Flat" || assigned.has(u.id)) continue;
        if (u.locked || u.owner || !u.points.bed) {
          excluded++;
          continue;
        }
        const x = (u.side * p.w) / 4,
          left = x - p.w / 4,
          front = hallDepth(p)+.15+coreZ(p);
        const inside = (a: number, b: number) => at(a, b, level * 3.3);
        const hub = inside(x, Math.max(front+1.6,f - 4.15)),
          aisle = inside(x, front + 0.72);
        const pts = [
          hub,
          aisle,
          u.door,
          at((u.side * p.w) / 4, hallZ(p), level * 3.3),
          floor.hallway,
          floor.rear,
        ];
        for (let l = level; l > 0; l--) {
          const h = 3.3 * l;
          for (const [x, z, y] of [
            [0, -2.625, h],
            [1.3, -2.625, h],
            [4.45, -2.625, h - 1.65],
            [5.4, -2.625, h - 1.65],
            [5.4, -0.875, h - 1.65],
            [4.45, -0.875, h - 1.65],
            [1.3, -0.875, h - 3.3],
            [0, -0.875, h - 3.3],
          ] as const)
            pts.push(at(dx + x, z + coreZ(p), y));
        }
        pts.push(
          at(dx, coreZ(p)),
          ...lobbyPath(p, at),
          { ...p.door, y: p.floor },
          at(0, f + 1.1),
          at(u.side * (p.w * 0.33), f + 1.1),
        );
        const person = record("WI-HOME-" + u.id, u.id, pts);
        person.rooms = {
          screen: inside(
            x + p.w / 4 - (unitDepth(p) > 10 ? 0.28 : 0.21),
            front + (unitDepth(p) > 10 ? 3.4 : 2.69),
          ),
          deep: unitDepth(p) > 10,
          gap: unitDepth(p) > 10 ? 0.78 : 0.61,
          hub,
          aisle,
          bed: u.points.bed,
          counter: u.points.sink!,
          approach: inside(left + (unitDepth(p) > 10 ? 1.88 : 1.61), front + 0.56),
          seat: inside(
            left + (unitDepth(p) > 10 ? 1.88 : 1.61),
            front + (unitDepth(p) > 10 ? 2.14 : unitDepth(p)<6.4?.6:1.17),
          ),
          angle: p.r + Math.PI / 2,
          talk: inside(u.side * 0.87, hallZ(p)),
          days: [],
        };
        people.push(person);
      }
  }
  const directory = households(n, people, record);
  const byHome = new Map(people.filter((p) => !p.slot).map((p) => [p.home, p]));
  for (const p of people) {
    const r = p.rooms!,
      mate = byHome.get(
        p.home.slice(0, -1) + (p.home.endsWith("1") ? "2" : "1"),
      );
    if (!p.slot) r.partner = mate?.id;
  }
  const local = people.length + assigned.size;
  const hub = stops.find((s) => s.name === "Grand")!;
  for (let i = 0; i < 22; i++) {
    const x = grandX - 6 + (i % 5) * 3;
    people.push(
      record(
        "VIS-GRAND-" + i,
        "Grand bus stop",
        [
          { x: hub.x, y: elevation(hub.x, hub.z), z: hub.z },
          { x: grandX, z: grandZ + 17, y: grandY },
          { x: grandX, z: grandZ + 12, y: grandY },
          { x, y: grandY, z: grandZ + 8 },
        ],
        true,
        i,
      ),
    );
  }
  return {
    ...directory,
    people,
    local,
    excluded,
    visitors: people.length + assigned.size - local,
  };
}
// Each activity reserves travel time on both sides. Paths begin and end at
// the middle aisle so changing tasks never moves a resident through a wall.
function homeDay(p: Citizen, day: number) {
  const r = p.rooms!,
    offset = (p.seed + 17 * day) % 38;
  const stops: Stop[] = [];
  const add = (at: number, state: string, path: Position[], yaw = r.angle) =>
    stops.push({ at, state, path: [r.hub, ...path], yaw });
  if (p.slot) {
    const seat = p.slot === 1;
    const activity = (t: number, label: string) => {
      const path = seat ? [r.aisle, r.approach, r.own!] : [r.own!];
      add(
        t,
        label,
        path,
        seat ? r.angle : r.angle + (p.slot === 2 ? 0 : Math.PI),
      );
    };
    const school = p.mode === "school";
    const night = school ? 1290 : 1340;
    add(0, "Sleeping", []);
    activity((school ? 325 : 267) + offset, seat ? "Eating" : "Getting ready");
    activity(
      386 + offset,
      seat ? "Reading" : school ? "Studying" : "Housework",
    );
    activity(
      526 + offset,
      p.mode === "remote"
        ? "Working from home"
        : seat
          ? "Watching a film"
          : "Reading",
    );
    activity(700 + offset, seat ? "Eating" : "Lunch break");
    activity(
      775 + offset,
      p.mode === "remote"
        ? "Working from home"
        : school
          ? "Homework"
          : "Housework",
    );
    activity(
      986 + offset,
      seat ? "Lounging" : school ? "Homework" : "Phone call",
    );
    activity(1125, seat ? "Eating" : "Dinner");
    activity(1170 + p.slot * 5, "Household chat");
    activity(
      1230,
      seat ? "Watching a film" : school ? "Reading" : "Phone call",
    );
    add(night + offset, "Sleeping", []);
    return stops;
  }
  const rest = (at: number) =>
    add(at, "Resting by bed", [r.bed], r.angle - Math.PI);
  const meal = (at: number) => {
    add(at, "Preparing food", [r.counter]);
    add(at + 27, "Eating", [r.aisle, r.approach, r.seat]);
  };
  const relax = (at: number) =>
    add(at, (day + p.seed + at) % 3 ? "Watching a film" : "Lounging", [
      r.aisle,
      r.approach,
      r.seat,
    ]);
  rest(0);
  meal(315 + offset);
  relax(393 + offset);
  rest(581 + offset);
  meal(704 + offset);
  relax(770 + offset);
  rest(920 + offset);
  meal(1045 + offset);
  relax(1110 + offset);
  if (p.household !== "solo")
    add(1180, "Household chat", [r.aisle, r.approach, r.seat]);
  if (r.partner && p.start + 2 * p.minutes + p.stay < 1240) {
    const hall = p.points[3]!;
    add(
      1240,
      "Hall conversation",
      [r.aisle, p.points[2]!, hall, r.talk],
      r.angle + (p.home.endsWith("2") ? Math.PI : 0),
    );
  }
  relax(1310);
  rest(1350 + offset);
  return stops;
}
function indoors(p: Citizen, t: number) {
  const r = p.rooms!,
    day = Math.floor(t / 1440),
    m = t - day * 1440;
  const weekday = ((day % 7) + 7) % 7;
  const stops = r.days[weekday] ?? (r.days[weekday] = homeDay(p, weekday));
  let i = 0;
  while (i + 1 < stops.length && stops[i + 1]!.at <= m) i++;
  const { start, stay } = outing(p, day);
  const tripEnd = start + 2 * p.minutes + stay;
  const task = stops[i]!;
  if (task.state === "Sleeping" && r.bunk) {
    return {
      id: p.id,
      state: task.state,
      ...r.bunk,
      y: r.bunk.y + (p.slot > 1 ? 2.02 : 0.96),
      yaw: r.angle - Math.PI / 2,
    };
  }
  // Consecutive tasks can share a chair or standing spot. Keep the
  // resident there until an actual departure or change of station.
  const path = task.path;
  let left = i, right = i;
  while (left > 0 && stops[left - 1]!.path.at(-1) === path.at(-1)) left--;
  while (right + 1 < stops.length && stops[right + 1]!.path.at(-1) === path.at(-1)) right++;
  const arrival = Math.max(stops[left]!.at, m >= tripEnd ? tripEnd : 0);
  const departure = Math.min(stops[right + 1]?.at ?? 1440, m < start ? start : 1440);
  let d = Math.max(0, Math.min(m - arrival, departure - m)) * 0.96;
  const reverse = departure - m < m - arrival;
  for (let k = 1; k < path.length; k++) {
    const from = path[k - 1]!,
      to = path[k]!,
      x = to.x - from.x,
      z = to.z - from.z,
      len = Math.hypot(x, z);
    if (d < len)
      return {
        id: p.id,
        state: "Moving indoors",
        x: from.x + (x * d) / len,
        y: from.y,
        z: from.z + (z * d) / len,
        yaw: Math.atan2(x, z) + (reverse ? Math.PI : 0),
      };
    d -= len;
  }
  return {
    id: p.id,
    state: task.state,
    ...path.at(-1)!,
    yaw: task.yaw,
    settle: Math.min(1, d / 0.85),
  };
}
export function itinerary(p: Citizen, t: number) {
  const { start, stay } = outing(p, Math.floor(t / 1440));
  const m = (t % 1440) - start,
    back = m >= p.minutes + stay;
  const inactive = m < 0 || m >= p.minutes * 2 + stay;
  if (inactive && p.rooms) return indoors(p, t);
  const state = inactive
    ? p.visitor
      ? "away"
      : "home"
    : m < p.minutes
      ? "out"
      : back
        ? "back"
        : p.visitor
          ? "hotel"
          : p.slot
            ? "away"
            : "leisure";
  const d = inactive
    ? 0
    : Math.max(
        0,
        Math.min(1, (back ? p.minutes * 2 + stay - m : m) / p.minutes),
      ) * p.lengths.at(-1)!;
  let i = 1;
  while (i < p.points.length - 1 && p.lengths[i]! < d) i++;
  const a = p.points[i - 1]!,
    b = p.points[i]!,
    f = (d - p.lengths[i - 1]!) / (p.lengths[i]! - p.lengths[i - 1]! || 1);
  return {
    id: p.id,
    state,
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    yaw: Math.atan2(b.x - a.x, b.z - a.z) + (back ? Math.PI : 0),
  };
}
export type Meeting = { other: string; until: number; cooldown: number };
export type StreetJournal = {
  motions: Record<string, Motion>;
  meetings: Record<string, Meeting>;
};
export function emptyStreet(): StreetJournal {
  return { motions: {}, meetings: {} };
}
export function meet(j: StreetJournal, a: string, b: string, t: number) {
  if (
    a === b ||
    (j.meetings[a]?.cooldown ?? 0) > t ||
    (j.meetings[b]?.cooldown ?? 0) > t
  )
    return false;
  for (const id of [a, b])
    j.meetings[id] = {
      other: id === a ? b : a,
      until: t + 3.6,
      cooldown: t + 120,
    };
  return true;
}
export function localStep(
  people: Citizen[],
  j: StreetJournal,
  t: number,
  delta: number,
  centre: Position,
  traffic: Traffic,
  inVehicle?:ReadonlySet<string>,
) {
  const items = traffic.items.slice();
  const result: {
    p: Citizen;
    q: ReturnType<typeof itinerary> & { radius: number };
    base: ReturnType<typeof itinerary>;
    prev: Motion;
  }[] = [];
  const near = (p: Position) => Math.hypot(p.x - centre.x, p.z - centre.z) < 78;
  for (const [id, m] of Object.entries(j.meetings))
    if (m.cooldown <= t) delete j.meetings[id];
  for (const p of people) {
    if(inVehicle?.has(p.id))continue;
    if (
      p.rooms &&
      Math.hypot(p.rooms.hub.x - centre.x, p.rooms.hub.z - centre.z) > 115
    )
      continue;
    const prev = j.motions[p.id] ?? neutral();
    const base = itinerary(p, t - prev.lag);
    if (p.rooms && Math.abs(base.y - centre.y) > 5.5) continue;
    if (
      p.rooms &&
      !["out", "back", "leisure"].includes(base.state) &&
      Math.hypot(base.x - centre.x, base.z - centre.z) > 32
    )
      continue;
    if (base.state === "away" || base.state === "home") {
      delete j.motions[p.id];
      continue;
    }
    if (!near(base)) continue;
    const q = {
      ...base,
      x: base.x + prev.dx,
      z: base.z + prev.dz,
      radius: 0.36,
    };
    if (base.state !== "Sleeping") items.push(q);
    result.push({ p, q, base, prev });
  }
  for (const { p, q, base, prev } of result) {
    if (!["out", "back", "Moving indoors"].includes(q.state)) {
      // Absorb a short delay while stationary, never while following a path.
      const ahead = itinerary(
        p,
        t + delta - prev.lag + Math.min(delta, prev.lag),
      );
      if (prev.lag || prev.reason || prev.dx || prev.dz) {
        const lag =
          ahead.state === q.state ? Math.max(0, prev.lag - delta) : prev.lag;
        if (lag) j.motions[p.id] = { ...neutral(), lag };
        else delete j.motions[p.id];
      }
      continue;
    }
    const friend =
      q.state === "Moving indoors"
        ? undefined
        : result.find(
            (r) =>
              ["out", "back"].includes(r.q.state) &&
              r.p !== p &&
              Math.abs(r.q.y - q.y) < 0.45 &&
              Math.hypot(r.q.x - q.x, r.q.z - q.z) < 2.3 &&
              Math.hypot(r.q.x - q.x, r.q.z - q.z) > 1.1 &&
              !r.p.visitor &&
              !p.visitor &&
              (p.contacts.some((c) => c.id === r.p.id) ||
                Math.abs(r.p.seed - p.seed) % 3 === 0) &&
              (!traffic.clear || traffic.clear(q, r.q)) &&
              (!traffic.visible || traffic.visible(q, r.q)),
          );
    if (friend) meet(j, p.id, friend.p.id, t);
    const meeting = j.meetings[p.id];
    const peer =
      meeting && meeting.until > t
        ? result.find((r) => r.p.id === meeting.other)?.q
        : undefined;
    const greeting =
      peer &&
      ["out", "back"].includes(peer.state) &&
      Math.abs(peer.y - q.y) < 0.45 &&
      Math.hypot(peer.x - q.x, peer.z - q.z) < 2.6 &&
      (!traffic.visible || traffic.visible(q, peer)) &&
      (!traffic.clear || traffic.clear(q, peer));
    if (meeting && meeting.until > t && !greeting) {
      meeting.until = t;
      const other = j.meetings[meeting.other];
      if (other?.other === p.id) other.until = t;
    }
    let m = greeting
      ? { ...prev, lag: prev.lag + delta, rate: 0, reason: "Greeting" }
      : q.state === "Moving indoors"
        ? { ...neutral(), lag: prev.lag }
        : steer(p.id, base, 1.48, delta, { ...traffic, items }, prev);
    const next = itinerary(p, t + delta - m.lag);
    m = checkedStep(
      p.id,
      q,
      { x: next.x + m.dx, y: next.y, z: next.z + m.dz },
      false,
      traffic,
      prev,
      m,
      delta,
    );
    if (m.lag || m.dx || m.dz) j.motions[p.id] = m;
  }
  return result.map(({ p, q }) => ({
    p,
    q,
    m: j.motions[p.id] ?? neutral(),
    friend: result.find((r) => r.p.id === j.meetings[p.id]?.other)?.q,
  }));
}
