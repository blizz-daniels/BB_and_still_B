import { onward } from "./onward";
import { planTurn, onTurn, type Turn } from "./diversion";
import { mind, think } from "./minds";
import { networks, type XY } from "../roads.ts";
import { points } from "../trip.ts";

export type Place = { x: number; z: number };
export type Obstacle = Place & {
  radius: number;
  halfLength?: number;
  yaw?: number;
  vx?: number;
  vz?: number;
};
export type Density = "quiet" | "normal" | "busy";
const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
function street(name: string, start: XY, end: XY) {
  const v = networks.find((r) => r.name === name)!.v;
  const index = ([x, z]: XY) => v.findIndex((p) => p[0] === x && p[1] === z);
  const i = index(start),
    j = index(end);
  if (i < 0 || j < 0) throw Error("Missing West Island junction on " + name);
  const segment = i < j ? v.slice(i, j) : v.slice(j + 1, i + 1).reverse();
  return segment.map(([x, z]) => ({ x, z }));
}
// A continuous directed pair. Both visits to Court/Marina share one signal.
const loop = [
  ...points.slice(
    0,
    points.findIndex((p) => p.x === 1160 && p.z === 4048),
  ),
  ...street("Lagoon Gardens", [1160, 4048], [1087, 3742]),
  ...street("Seaview Road", [1087, 3742], [816, 3840]),
  ...street("Garden Boulevard", [816, 3840], [842, 4138]),
  ...street("Court Avenue", [842, 4138], [961, 4458]),
  ...street("Court Avenue", [961, 4458], [947, 4738]),
  ...street("South Quay", [947, 4738], [719, 4666]),
  ...street("Palm Walk", [719, 4666], [461, 4184]),
  ...street("Yacht Club Lane", [461, 4184], [585, 4090]),
  ...street("Marina Drive", [585, 4090], [928, 4144]),
];
function mix(a: Place, b: Place, t: number) {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
function route(name: string, loop: Place[], local = false) {
  const length = loop.reduce(
    (s, p, i) => s + distance(p, loop[(i + 1) % loop.length]!),
    0,
  );
  const circuit = Math.round(length);
  const wrap = (s: number) => ((s % circuit) + circuit) % circuit;
  const delta = (s: number) => wrap(s + circuit / 2) - circuit / 2;
  function survey() {
    let i = 0,
      base = 0;
    let v = Array.from({ length: circuit }, (_, s) => {
      const d = (s * length) / circuit;
      while (base + distance(loop[i]!, loop[(i + 1) % loop.length]!) < d) {
        base += distance(loop[i]!, loop[i + 1]!);
        i++;
      }
      const a = loop[i]!,
        b = loop[(i + 1) % loop.length]!;
      return mix(a, b, (d - base) / distance(a, b));
    });
    // Round turn-ins before offsetting lanes so opposing cars never cut across each other.
    for (const span of local ? [5, 4, 3, 2, 1, 5] : [4, 4, 4])
      v = v.map((p, i) =>
        mix(p, mix(v[wrap(i - span)]!, v[wrap(i + span)]!, 0.5), 0.5),
      );
    return v.map((p, i) => {
      const a = v[wrap(i - 1)]!,
        b = v[wrap(i + 1)]!,
        d = distance(a, b);
      return { ...p, dx: (b.x - a.x) / d, dz: (b.z - a.z) / d };
    });
  }
  const road = survey();
  // Offset the lane using the chord around the corner. A unit normal can
  // flip the inner wheel path backwards at a tight apex.
  const offsets = local
    ? road.map((_, i) => {
        const a = road[wrap(i - 9)]!,
          b = road[wrap(i + 9)]!;
        return { dx: (b.x - a.x) / 18, dz: (b.z - a.z) / 18 };
      })
    : road;
  function pose(s: number, dir = 1, side = 2.12) {
    const i = Math.floor(s),
      a = road[wrap(i)]!,
      b = road[wrap(i + 1)]!,
      t = s - i;
    const dx = dir * (a.dx + (b.dx - a.dx) * t),
      dz = dir * (a.dz + (b.dz - a.dz) * t);
    const u = offsets[wrap(i)]!,
      v = offsets[wrap(i + 1)]!;
    return {
      x: a.x + (b.x - a.x) * t - dir * (u.dz + (v.dz - u.dz) * t) * side,
      z: a.z + (b.z - a.z) * t + dir * (u.dx + (v.dx - u.dx) * t) * side,
      dx,
      dz,
      yaw: Math.atan2(dx, dz),
    };
  }
  // Sample curvature once per metre, shared by every driver.
  const bend = road.map((_, i) => {
    const a = road[wrap(i - 2)]!,
      b = road[wrap(i + 2)]!;
    return (
      Math.atan2(a.dz * b.dx - a.dx * b.dz, a.dx * b.dx + a.dz * b.dz) /
      Math.max(1, distance(a, b))
    );
  });
  function nearest(x: number, z: number) {
    let best = Infinity,
      at = 0;
    for (const [s, p] of road.entries()) {
      const d = distance(p, { x, z });
      if (d < best) {
        best = d;
        at = s;
      }
    }
    return at;
  }
  return { name, bend, road, circuit, wrap, delta, pose, nearest };
}
export const routes = [
  route("Grand", loop),
  route(
    "Shore",
    networks
      .find((r) => r.name === "Shore Drive")!
      .v.slice(0, -1)
      .map(([x, z]) => ({ x, z })),
  ),
  route("Palm", [
    ...street("Hotel Gardens", [614, 3326], [840, 3368]),
    ...street("Palm Circus", [840, 3368], [880, 3408]),
    ...street("Palm Circus", [880, 3408], [920, 3368]),
    ...street("Suites Crescent", [920, 3368], [1182, 3308]),
    ...street("Lagoon Gardens", [1182, 3308], [1131, 3520]),
    ...street("East Terrace", [1131, 3520], [513, 3510]),
    ...street("Harbour Promenade", [513, 3510], [614, 3326]),
  ]),
  route("Club", [
    ...street("East Terrace", [1131, 3520], [1300, 3574]),
    ...street("Club Road", [1300, 3574], [1324, 3784]),
    ...street("Seaview Road", [1324, 3784], [1087, 3742]),
    ...street("Lagoon Gardens", [1087, 3742], [1131, 3520]),
  ]),
];
// Preserve the district's existing population budget independently of trip length.
const localSlots = [
  10, 5, 11, 12, 15, 4, 6, 5, 6, 8, 15, 8, 13, 7, 4, 7, 7, 10, 6, 12, 15, 15, 9,
  9,
];
function localRun(name: string, from: XY, to: XY) {
  const seed = street(name, from, to).map(({ x, z }): XY => [x, z]);
  return route(name, onward([...seed, to]), true);
}
export const motorRoutes = [
  ...routes,
  localRun("Resort Gate", [875, 3050], [880, 3328]),
  localRun("Suites Crescent", [1182, 3308], [1346, 3290]),
  localRun("Garden Boulevard", [893, 3540], [816, 3840]),
  localRun("Marina Drive", [350, 3888], [585, 4090]),
  localRun("Yacht Club Lane", [585, 4090], [698, 3700]),
  localRun("Yacht Club Lane", [319, 4140], [461, 4184]),
  localRun("Hotel Gardens", [417, 3350], [614, 3326]),
  localRun("Harbour Promenade", [375, 3620], [513, 3510]),
  localRun("East Terrace", [1300, 3574], [1484, 3590]),
  localRun("Seaview Road", [1324, 3784], [1556, 3850]),
  localRun("Club Road", [1324, 3784], [1480, 4170]),
  localRun("Lower Terrace", [390, 4460], [610, 4385]),
  localRun("Lower Terrace", [610, 4385], [961, 4458]),
  localRun("Lower Terrace", [961, 4458], [1172, 4414]),
  localRun("Lower Terrace", [1172, 4414], [1305, 4450]),
  localRun("South Quay", [506, 4695], [719, 4666]),
  localRun("South Quay", [947, 4738], [1160, 4710]),
  localRun("Palm Walk", [719, 4666], [849, 4924]),
  localRun("Court Avenue", [947, 4738], [1070, 4880]),
  localRun("Bridge Approach", [1480, 4170], [1480, 4300]),
  localRun("Bayside Drive", [1172, 4414], [947, 4738]),
  localRun("Poolside Mews", [804, 4004], [1170, 3905]),
  localRun("Cove Lane", [585, 4090], [804, 4004]),
  localRun("South Bank", [772, 4440], [719, 4666]),
];
export const { pose, delta, circuit, road } = routes[0]!;
const junction = road.flatMap((p, i) =>
  distance(p, { x: 842, z: 4138 }) < 4 ? [i] : [],
);
export const signals = [
  junction[Math.floor(junction.length / 4)]!,
  junction[Math.floor((3 * junction.length) / 4)]!,
];
export const zebra = 64,
  stop = 37;
// Curves share a corner at these two T junctions. A minor-road car
// already committed to a turn keeps priority until its rear clears.
export const merges = [
  [0, 3, 1087, 3742],
  [2, 3, 1131, 3520],
].map(([major, minor, x, z]) =>
  [major!, minor!].map((index) => ({
    index,
    s: routes[index]!.nearest(x!, z!),
  })),
);
export function giveWay(lines: { cars: Driver[] }[]) {
  const holds = lines.map(() => [] as number[]);
  for (const pair of merges) {
    const a = pair[0]!,
      b = pair[1]!;
    const entered = lines[b.index]!.cars.some(
      (c) =>
        c.enabled && Math.abs(routes[b.index]!.delta(c.s - b.s)) < 10 + c.half,
    );
    const main = lines[a.index]!.cars.some((c) => {
      if (!c.enabled) return false;
      const d = routes[a.index]!.delta(a.s - c.s) * c.dir;
      return d > -10 - c.half && d < 13 + c.speed * 1.65;
    });
    if (entered) holds[a.index]!.push(a.s);
    else if (main) holds[b.index]!.push(b.s);
  }
  return holds;
}
const models = [2, 8, 4, 1, 5, 13, 9, 3, 2, 11, 1, 4];
const lengths: Record<number, number> = {
  1: 3.81,
  2: 4.55,
  3: 5.06,
  4: 4.63,
  5: 5.16,
  8: 4.82,
  9: 2.64,
  11: 5.01,
  13: 3.81,
};
export const stops = [
  { name: "Grand", s: stop, route: 0, curb: 7 },
  { name: "Marina", s: circuit - 155, route: 0, curb: 6.5 },
  { name: "Yacht Club", s: routes[0]!.nearest(518, 4155), route: 0, curb: 5 },
  { name: "South Quay", s: routes[0]!.nearest(852, 4720), route: 0, curb: 6 },
  { name: "Court", s: routes[0]!.nearest(856, 4332), route: 0, curb: 6 },
  { name: "Garden", s: routes[0]!.nearest(805, 3965), route: 0, curb: 8 },
  { name: "Seaview", s: routes[0]!.nearest(945, 3810), route: 0, curb: 5.5 },
  { name: "Lagoon", s: routes[0]!.nearest(1167, 3970), route: 0, curb: 6 },
  ...[
    [525, 3237, "Harbour"],
    [1010, 3072, "North Beach"],
    [1532, 3740, "East Beach"],
    [1430, 4342, "Bridge Road"],
    [952, 4920, "South Beach"],
    [323, 4010, "West Beach"],
  ].map(([x, z, name]) => ({
    name: String(name),
    s: routes[1]!.nearest(Number(x), Number(z)),
    route: 1,
    curb: 8,
  })),
  { name: "Palm Circus", s: routes[2]!.nearest(794, 3370), route: 2, curb: 7 },
  { name: "Suites", s: routes[2]!.nearest(1060, 3375), route: 2, curb: 7 },
  { name: "East Terrace", s: routes[2]!.nearest(782, 3630), route: 2, curb: 6 },
  { name: "Club", s: routes[3]!.nearest(1315, 3690), route: 3, curb: 5 },
  {
    name: "Lagoon North",
    s: routes[3]!.nearest(1114, 3600),
    route: 3,
    curb: 6,
  },
].map((b, id) => ({
  ...b,
  id,
  ...routes[b.route]!.pose(b.s, 1, -b.curb - 0.92),
}));
export const crosswalks = [64, 693 + 34, 493 + 34, 295 + 34];
export type Stop = (typeof stops)[number];
export function nextStop(index: number, s: number) {
  const r = routes[index]!;
  const list = stops.filter((b) => b.route === index);
  return list.reduce((a, b) =>
    r.wrap(s - b.s - 1) < r.wrap(s - a.s - 1) ? b : a,
  );
}
function lane(dir: number, index: number) {
  const { wrap, delta, pose, circuit } = motorRoutes[index]!;
  const local = index >= routes.length;
  const slots = localSlots[index - routes.length] ?? 0;
  const count = local
    ? dir === 1
      ? Math.ceil(slots / 2)
      : Math.floor(slots / 2)
    : index === 0
      ? 96
      : Math.round(circuit / 34);
  return Array.from({ length: count }, (_, i) => {
    const id =
        index * 1000 +
        i +
        (dir < 0 ? (local ? Math.ceil(slots / 2) : count) : 0),
      model = local
        ? [9, 1, 13, 2, 4][(i + index) % 5]!
        : models[(i + (dir < 0 ? 0 : 5)) % models.length]!;
    let s = wrap(
      ((i + 0.12 * Math.sin(i * 9)) * circuit) / count +
        (local ? (0.23 * circuit) / count : dir > 0 ? 11 : 18),
    );
    if (!index && Math.abs(delta(s - signals[0]!)) < 11)
      s = wrap(signals[0]! + Math.sign(delta(s - signals[0]!)) * 15);
    if (index === 3)
      for (const pair of merges) {
        const j = pair[1]!.s;
        if (Math.abs(delta(s - j)) < 14)
          s = wrap(j + (delta(s - j) < 0 ? -15 : 15));
      }
    return {
      id,
      brain: mind(
        100000 + id,
        model === 8 || id % 4 === 0 ? "citizen" : "ambient",
        true,
      ),
      evacuated: -1,
      destination: wrap(s + dir * (85 + (id % 119))),
      arrival: 0,
      route: index,
      stopId: -1,
      lastServed: -1,
      held: 0,
      passing: 0,
      dir,
      model,
      s,
      ...pose(s, dir),
      half: lengths[model]! / 2,
      cruise: local
        ? 5.4 + (id % 8) * 0.24
        : model === 9
          ? 7.6
          : 8.6 + ((id * 17) % 29) * 0.1,
      speed: 7,
      braking: false,
      commuter:false,householdDriver:"",
      enabled: true,
      claimed: false,
      shift: 0,
      steering: 0,
      changingRoad: false,
      plannedGoal: 0,
      trafficLimit: Infinity,
      lateralRate: 0,
      lineOffset: 0,
      dwell: 0,
      served: false,
      travel: 0,
    };
  });
}
export type Driver = ReturnType<typeof lane>[number];
function wanted(c: Driver, d: Density) {
  if (c.claimed) return false;
  if(c.commuter)return !!c.householdDriver && (d!=="quiet"||c.id%3===0);
  return (
    c.model === 8 ||
    d === "busy" ||
    (d === "normal"
      ? c.id % 9 !== 7
      : c.id % (c.route >= routes.length ? 6 : 4) === 0)
  );
}
export function traffic(density: Density = "normal", index = 0) {
  const { wrap, delta, pose, bend, road } = motorRoutes[index]!;
  const local = index >= routes.length;
  const zebra = crosswalks[index] ?? 0;
  const bays = stops.filter((b) => b.route === index);
  const junctions = index ? [] : signals;
  const lanes = [lane(1, index), lane(-1, index)],
    cars = lanes.flat();
  for (const c of cars) c.enabled = wanted(c, density);
  let turning: { car: Driver; turn: Turn } | undefined;
  let time = 0,
    green = 1,
    walking = false;
  function update(
    dt: number,
    obstacles: Obstacle[],
    focus: Place,
    density: Density,
    crossing: boolean,
    holds: number[] = [],
    wet = 0,
  ) {
    time += dt;
    const phase = time % 28,
      axis = phase < 12 ? 1 : phase >= 14 && phase < 26 ? 0 : -1;
    const request = !local && (time + 3) % 26 < 12.8;
    let clear = true;
    green = axis;
    for (const lane of lanes)
      for (const [i, c] of lane.entries()) {
        if (!c.enabled && !wanted(c, density)) continue;
        // Park vacant slots between their live neighbours, preserving lane order
        // through tailbacks and subsequent increases in population.
        if (!c.enabled) {
          if (!lane.some((other) => other.enabled)) {
            c.enabled = true;
            continue;
          }
          let left = 1,
            right = 1;
          while (!lane[(i - left + lane.length) % lane.length]!.enabled) left++;
          while (!lane[(i + right) % lane.length]!.enabled) right++;
          const a = lane[(i - left + lane.length) % lane.length]!,
            b = lane[(i + right) % lane.length]!;
          c.s = wrap(a.s + (wrap(b.s - a.s) * left) / (left + right));
          c.speed = Math.min(a.speed, b.speed);
          c.shift = c.lateralRate = c.lineOffset = c.steering = c.passing = 0;
          Object.assign(c, pose(c.s, c.dir));
        }
        if (
          distance(c, focus) > 190 &&
          (local || Math.abs(delta(c.s - zebra)) > 35) &&
          !merges.some((pair) =>
            pair.some(
              (a) => a.index === index && Math.abs(delta(c.s - a.s)) < 35,
            ),
          ) &&
          junctions.every((j) => Math.abs(delta(c.s - j)) > 35)
        ) {
          if (!wanted(c, density) && c.evacuated < 0) c.enabled = false;
          // Only restore in a free gap. Queues may extend beyond the draw radius.
          else if (
            !c.enabled &&
            !lanes[c.dir === 1 ? 0 : 1]!.some(
              (b) => b.enabled && Math.abs(delta(b.s - c.s)) < 18,
            )
          )
            c.enabled = true;
        }
        if (!c.enabled) continue;
        if (
          !index &&
          axis >= 0 &&
          Math.abs(delta(c.s - signals[1 - axis]!)) < 9.8 + c.half
        )
          green = -1;
        if (Math.abs(delta(c.s - zebra)) < c.half + 3.6) clear = false;
      }
    // At the two visits to the Court junction drivers can skip an obstructed
    // arm, then loop back to the original destination. Reserve the junction
    // for one turn, leaving buses on their advertised service.
    if (!index && !turning && green >= 0 && obstacles.length) {
      const entry = signals[green]!,
        other = signals[1 - green]!;
      for (const c of cars) {
        const d = delta(entry - c.s) * c.dir;
        if (!c.enabled || c.model === 8 || d < 7 || d > 8.5 || c.shift > 0.05)
          continue;
        const blocked = obstacles.some((o) => {
          const x = o.x - c.x,
            z = o.z - c.z,
            along = x * c.dx + z * c.dz;
          return (
            o.halfLength &&
            along > d + 11 &&
            along < 34 &&
            Math.abs(x * c.dz - z * c.dx) < o.radius + 1 &&
            Math.hypot(o.vx ?? 0, o.vz ?? 0) < 0.3
          );
        });
        if (!blocked) continue;
        const exit = wrap(other + c.dir * 9),
          to = pose(exit, c.dir);
        if (
          cars.some(
            (q) =>
              q !== c &&
              q.enabled &&
              (distance(q, to) < 13 ||
                Math.abs(delta(q.s - entry)) < 10 + q.half),
          )
        )
          continue;
        const turn = planTurn(c, to, exit, obstacles);
        if (turn) {
          turning = { car: c, turn };
          break;
        }
      }
    }
    if (turning) {
      green = -1;
      const { car: c, turn } = turning;
      const u = Math.min(1, turn.progress + dt / 3.6);
      const next = onTurn(turn, u);
      const unsafe = obstacles.some(
        (o) => distance(o, next) < (o.halfLength ?? o.radius) + c.half,
      );
      c.braking = unsafe;
      c.speed = unsafe ? 0 : distance(c, next) / Math.max(0.001, dt);
      if (!unsafe) {
        c.travel += c.speed * dt;
        const angle = next.yaw - c.yaw;
        c.steering = Math.atan(
          (2.6 * Math.atan2(Math.sin(angle), Math.cos(angle))) /
            Math.max(0.01, distance(c, next)),
        );
        Object.assign(c, next);
        turn.progress = u;
        if (u === 1) {
          c.s = turn.exit;
          lanes[c.dir === 1 ? 0 : 1]!.sort((a, b) => a.s - b.s);
          turning = undefined;
        }
      }
    }
    walking =
      request &&
      clear &&
      (time + 3) % 26 < 5 &&
      !obstacles.some((b) => distance(b, road[zebra]!) < 6 + b.radius);
    for (const lane of lanes)
      for (const [i, c] of lane.entries()) {
        const { dir, s, cruise } = c;
        if (!c.enabled) continue;
        if (turning?.car === c || c.changingRoad) continue;
        const b = c.brain;
        const previousShift = c.shift;
        think(b, dt, c.held > 0.65 || c.evacuated >= 0);
        const urgent = b.action === "escape";
        let target =
          cruise *
          (1 - 0.2 * wet) *
          (urgent ? 1.19 : b.action === "yield" ? 0.54 : 1);
        if (c.evacuated >= 0 || b.action === "evacuate") target = 0;
        // Service calls use a clear kerb on the wide Grand Court straight.
        // Other trips proceed through their waypoint without stopping in lane.
        const remaining = delta(c.destination - s) * dir;
        const delivery =
          !index &&
          c.model !== 8 &&
          b.tier === "citizen" &&
          c.destination > 100 &&
          c.destination < 185 &&
          Math.abs(remaining) < 23;
        if (remaining <= 0.2 && remaining > -10 && !c.arrival) {
          b.goal++;
          c.arrival =
            delivery && !urgent && c.shift > 2.4 ? 1.5 + 2 * b.patience : 0;
          c.destination = wrap(s + dir * (85 + ((c.id + 37 * b.goal) % 119)));
        }
        if (c.arrival > 0) {
          c.arrival = urgent ? 0 : Math.max(0, c.arrival - dt);
          target = 0;
        }
        // Preview braking distance and carry speed through broad curves.
        const station = Math.round(s);
        for (let d = 0; d <= 21; d += 3) {
          const k = Math.abs(bend[wrap(station + dir * d)]!);
          if (k < 0.016) continue;
          const limit = Math.sqrt(
            (1 - 0.26 * wet) *
              ((2.6 + 1.1 * (1 - b.patience)) / k + 5 * Math.max(0, d - 2)),
          );
          target = Math.min(target, Math.max(c.speed - 3.8 * dt, limit));
        }
        function brake(gap: number, speed = 0) {
          target = Math.min(
            target,
            Math.max(0, gap * 1.7),
            Math.sqrt(speed * speed + (8 - 2 * wet) * Math.max(0, gap)),
          );
        }
        for (let n = 1; n < lane.length; n++) {
          const next = lane[(i + dir * n + lane.length) % lane.length]!;
          if (!next.enabled) continue;
          const gap = wrap(dir * (next.s - s)) - next.half - c.half - 2;
          brake(gap, next.speed);
          target = Math.min(
            target,
            Math.max(
              0,
              next.speed + 0.65 * (gap - c.speed * (0.8 + 0.5 * wet)),
            ),
          );
          break;
        }
        for (const [axis, j] of junctions.entries()) {
          const d = delta(j - s) * dir;
          if (axis !== green && d >= 9.8 + c.half) brake(d - 10.2 - c.half);
        }
        for (const j of holds) {
          const d = delta(j - s) * dir;
          if (d >= 10 + c.half) brake(d - 10.6 - c.half);
        }
        const cross = local ? Infinity : delta(zebra - s) * dir;
        if ((request || crossing) && cross > 3.6 + c.half)
          brake(cross - 3.8 - c.half);
        if (Math.abs(cross) < 11) target = Math.min(target, 5);
        if (c.model === 8 && dir < 0) {
          const halt = bays.reduce((a, b) =>
            Math.abs(delta(s - a.s)) < Math.abs(delta(s - b.s)) ? a : b,
          );
          const bay = delta(s - halt.s);
          if (c.stopId !== halt.id) {
            c.served = false;
            c.stopId = halt.id;
            c.dwell = 0;
          }
          if (!c.served && bay >= -0.5 && bay < 28) {
            brake(bay);
            if (bay < 0.14 && (c.dwell += dt) > 4.5) {
              c.served = true;
              c.lastServed = halt.id;
              c.dwell = 0;
            }
          }
          const pull = Math.max(0, 1 - Math.abs(bay) / 17);
          c.shift = (halt.curb - 4.5) * pull * pull * (3 - 2 * pull);
        }
        // A yielding driver looks ahead along its own lane. Nearby traffic
        // handles the player's parked vehicles even when Charles walks away.
        // After a sustained obstruction, use the spare kerb lane only on
        // wide, straight stretches. Recheck the full passing corridor.
        const wide = index === 1 || (!index && s > 12 && s < 228);
        if (
          c.model !== 8 &&
          wide &&
          (delivery ||
            c.arrival > 0 ||
            c.held > (urgent ? 0.35 : 1.8 + 2 * b.patience) ||
            c.passing > 0 ||
            obstacles.length > 0)
        ) {
          let blocked = false,
            clear = Math.abs(cross) > 27;
          for (const o of obstacles) {
            const x = o.x - c.x,
              z = o.z - c.z;
            const forward = x * c.dx + z * c.dz,
              side = -x * c.dz + z * c.dx + c.shift;
            if (forward < -8 || forward > 25) continue;
            if (side > 1.53 && side < 5.8) clear = false;
            if (
              o.halfLength &&
              Math.abs(side) < 1.38 &&
              Math.hypot(o.vx ?? 0, o.vz ?? 0) < 0.2 &&
              forward < 19
            )
              blocked = true;
          }
          if ((delivery || c.arrival > 0) && !urgent && clear) {
            blocked = true;
            if (delivery && remaining > 0) brake(remaining);
          }
          if (blocked && clear) c.passing = 1;
          if (!blocked) c.passing = 0;
          if (!clear) c.passing = 0;
          if (c.passing || c.shift > 0.05)
            target = Math.min(target, Math.max(4, c.speed - 3 * dt));
        } else c.passing = 0;
        for (const o of obstacles) {
          const x = o.x - c.x,
            z = o.z - c.z;
          if (Math.abs(x) > 30 || Math.abs(z) > 30) continue;
          const along = x * c.dx + z * c.dz,
            side = x * c.dz - z * c.dx;
          if (along < 0 || along > 28) continue;
          const angle = (o.yaw ?? c.yaw) - c.yaw,
            hl = o.halfLength ?? o.radius;
          const width =
            o.radius * Math.abs(Math.cos(angle)) +
            hl * Math.abs(Math.sin(angle));
          const lateral = (o.vx ?? 0) * c.dz - (o.vz ?? 0) * c.dx;
          const predicted =
            side + lateral * Math.min(0.85, along / Math.max(3, c.speed));
          if (
            Math.min(Math.abs(side), Math.abs(predicted)) < width + 1.13 ||
            side * predicted < 0
          )
            brake(
              along - c.half - hl - 1.35,
              Math.max(0, (o.vx ?? 0) * c.dx + (o.vz ?? 0) * c.dz),
            );
        }
        // A stopped or empty vehicle cannot slide into the adjacent lane.
        if (c.evacuated >= 0) {
          c.shift = previousShift;
          c.speed = 0;
          c.braking = true;
          continue;
        }
        target = Math.min(target, c.trafficLimit);
        c.held = target < 0.22 ? c.held + dt : 0;
        c.braking = target < c.speed - 0.12 || target < 0.4;
        c.speed = Math.min(
          target,
          c.speed + dt * (1 - 0.22 * wet) * (urgent ? 3.6 : 2.35),
        );
        const step = c.speed * dt;
        if (!step) {
          c.shift = previousShift;
          c.steering *= Math.exp(-4 * dt);
          continue;
        }
        if (c.model !== 8) {
          // Critically damped steering in distance, so a stopped car never strafes.
          const goal = 3.08 * c.passing;
          const h = Math.min(1, step / 2.4),
            decay = Math.exp(-h),
            error = c.shift - goal;
          const change = (c.lateralRate + error) * h;
          c.shift = goal + (error + change) * decay;
          c.lateralRate = (c.lateralRate - change) * decay;
        }
        c.s = wrap(s + dir * step);
        // Vary the radius through a bend without weaving along straights.
        const curve = bend[wrap(station + dir * 3)]! * dir;
        const apex =
          c.model === 8 || c.passing
            ? 0
            : -Math.tanh(curve * 9) * (0.32 - 0.52 * b.patience);
        c.lineOffset += (apex - c.lineOffset) * (1 - Math.exp(-step / 2.6));
        const next = pose(c.s, dir, 2.12 + c.shift + c.lineOffset);
        const course = Math.atan2(next.x - c.x, next.z - c.z);
        const angle = course - c.yaw;
        const turn =
          Math.atan2(Math.sin(angle), Math.cos(angle)) *
          (1 - Math.exp(-step / 0.85));
        c.travel += distance(c, next);
        Object.assign(c, next, { yaw: c.yaw + turn });
        c.steering +=
          (Math.atan((2.6 * turn) / step) - c.steering) *
          (1 - Math.exp(-10 * dt));
      }
  }
  return {
    cars,
    remove(c: Driver) {
      const lane = lanes[c.dir === 1 ? 0 : 1]!;
      lane.splice(lane.indexOf(c), 1);
      cars.splice(cars.indexOf(c), 1);
    },
    join(c: Driver) {
      const lane = lanes[c.dir === 1 ? 0 : 1]!;
      lane.push(c);
      lane.sort((a, b) => a.s - b.s);
      cars.push(c);
    },
    update,
    get green() {
      return green;
    },
    get walking() {
      return walking;
    },
  };
}
