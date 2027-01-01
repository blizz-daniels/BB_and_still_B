import type { StreetSpace } from "./socialSpace";
import { routine } from "./routines";
import { atErrand, chooseErrand, nextAisle } from "./grandWalk";
import { mind, think } from "./minds";
import { publicSpaces, localLanes, worldPoint } from "./parcelPlan";
import { places, address } from "./places";
import { networks } from "../roads.ts";
import { blocksRoad } from "../blocks.ts";
import { markets } from "./economy.ts";
import {
  crosswalks,
  routes,
  stops,
  pose,
  stop,
  zebra,
  signals,
  type Place,
  type Obstacle,
  type Density,
} from "./flow.ts";

const people = [
  ["Teni", "Turn right out of the Grand for Marina Drive."],
  ["Dayo", "The yellow buses stop just past the hotel."],
  ["Bisi", "I’m meeting someone by the lift."],
  ["Kola", "Take the crossing by the bus stop."],
  ["Seyi", "I jog the quay before work."],
  ["Ada", "Good afternoon. Are you staying at the Grand?"],
  ["Femi", "Careful, the keke turns in quickly."],
  ["Imani", "We’re heading down to the water."],
  ["Aliyu", "This is the Marina queue."],
  ["Efe", "My bus should be here soon."],
  ["Nneka", "Give the drivers a moment to stop."],
  ["Tari", "I’m going across to the hotel."],
  ["Jide", "You can see the palms all along the shore."],
  ["Zainab", "I’m walking to the gardens."],
  ["Osas", "Mind the traffic lights at Court Avenue."],
  ["Niyi", "The lagoon breeze is better this side."],
  ["Sade", "Try the fruit stalls further up the road."],
  ["Emeka", "I’m taking the long way home."],
  ["Kofo", "It’s a good day for a walk."],
  ["Tunde", "I’ve got a delivery around the corner."],
  ["Ola", "I’m off to meet a friend at the Grand."],
  ["Tola", "You can get to the shore along Court Avenue."],
  ["Aisha", "I like this walk along the boulevard."],
  ["Tobi", "The gardens are up this way."],
  ["Bola", "I’m on my way to lunch."],
  ["Zik", "I’m heading for the bus stop."],
  ["Kemi", "I’m taking a break before my next shift."],
  ["Nana", "Watch the bend up there."],
  ["Oge", "Traffic builds up at Court Avenue."],
  ["Kalu", "I always walk this stretch."],
  ["Nora", "Try the grill house across from the stop."],
  ["Ayo", "There’s a zebra crossing just ahead."],
  ["Yemi", "My friend here knows the island better."],
  ["Dara", "Down to the quay today?"],
] as const;
const dist = (a: Place, b: Place) =>
  Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);
type Role =
  | "sell"
  | "shop"
  | "porter"
  | "walk"
  | "run"
  | "chat"
  | "wait"
  | "cross"
  | "door";
export function resident(
  id: number,
  role: Role,
  a: Place,
  b: Place,
  fraction = 0,
  tier = 0,
) {
  const [name, line] = people[id % people.length]!;
  const initial = String.fromCharCode(
    65 + (Math.floor(id / people.length) % 26),
  );
  return {
    id,
    brain: mind(
      id,
      role === "door" || role === "sell"
        ? "significant"
        : role === "shop" || role === "wait" || id % 3 === 0
          ? "citizen"
          : "ambient",
    ),
    role,
    a,
    b,
    tier,
    name: id < people.length ? name : name + " " + initial + ".",
    line: String(line),
    visits: 0,
    wary: 0,
    duty: routine(780, id, role),
    shift: -1,
    storefront: undefined as Place | undefined,
    errand: -1,
    retries: 0,
    shopping:false,
    behind: 0,
    route: 0,
    market: -1,
    stop: -1,
    aboard: -1,
    anger: 0,
    elapsed: 0,
    blocked: 0,
    street: "Grand Court",
    enabled: true,
    x: a.x + (b.x - a.x) * fraction,
    z: a.z + (b.z - a.z) * fraction,
    yaw: Math.atan2(a.x - b.x, a.z - b.z),
    back: false,
    walking: false,
    pause: 0,
    talk: 0,
    hello: 0,
    socialCooldown: 0,
    partner: -1,
    speaking: false,
    socialTarget: undefined as Place | undefined,
    regroup: undefined as Place | undefined,
    stalled: 0,
    alarm: 0,
    attention: 0,
    temperament: ((id * 71 + 29) % 101) / 101,
    notice: { x: a.x, z: a.z },
    pace: 0,
  };
}
export type Resident = ReturnType<typeof resident>;
export function population() {
  const all: Resident[] = [];
  const add = (role: Role, a: Place, b: Place, fraction = 0, tier = 0) =>
    all.push(resident(all.length, role, a, b, fraction, tier));
  const p = (x: number, z: number) => ({ x, z });
  add("door", p(924.5, 4104.5), p(928, 4108));
  add("chat", p(936, 4114), p(937.3, 4114.3));
  add("chat", p(937.3, 4114.3), p(936, 4114));
  add("walk", p(922, 4107), p(922, 4133), 0.6);
  add("run", p(897, 4133.9), p(955, 4133.9), 0.23, 1);
  add("walk", p(953, 4134.8), p(898, 4132.4), 0.42);
  add("walk", p(945.6, 4127.3), p(945.6, 4108), 0.14, 1);
  add("walk", pose(-26, 1, 8), pose(28, 1, 8.5), 0.65, 1);
  add("wait", pose(stop - 1, 1, -8), pose(stop + 4, 1, -3));
  add("wait", pose(stop + 1, 1, -8.3), pose(stop - 1, 1, -3), 0, 1);
  for (const d of [-1, 1])
    add(
      "cross",
      pose(zebra + d * 0.76, 1, d * 8.1),
      pose(zebra + d * 0.76, 1, -d * 8.1),
    );
  for (const [s, t, w] of [
    [39, 57, 8],
    [70, 91, 9.4],
    [-68, -36, 7.1],
    [-154, -105, 7.1],
    [signals[0]! + 23, signals[0]! + 80, 8.6],
    [signals[0]! - 77, signals[0]! - 26, 8.7],
    [130, 175, 8],
    [236, 249, 8],
  ] as const)
    for (const side of [1, -1])
      add(
        "walk",
        pose(s, 1, w * side),
        pose(t, 1, w * side),
        side === 1 ? 0.17 : 0.74,
        side === 1 ? 1 : 0,
      );
  for (const side of [-1, 1]) {
    add("walk", pose(-64, 1, 7.8 * side), pose(-36, 1, 7.8 * side), 0.55, 2);
    add("walk", pose(42, 1, 9.3 * side), pose(60, 1, 9.3 * side), 0.46, 2);
  }
  add("chat", p(910, 4127), p(911, 4127.8), 0, 2);
  add("chat", p(911, 4127.8), p(910, 4127), 0, 2);

  all[8]!.stop = 0;
  for (const b of stops.slice(1)) {
    const r = routes[b.route]!;
    add("wait", r.pose(b.s - 1, 1, -b.curb - 0.92), r.pose(b.s + 3, 1, -2));
    Object.assign(all.at(-1)!, {
      route: b.route,
      stop: b.id,
      line: "I’m waiting for the " + r.name + " bus.",
      street: b.name,
    });
    add(
      "walk",
      r.pose(b.s + 3, 1, -b.curb - 0.91),
      r.pose(b.s + 18, 1, -b.curb - 0.91),
      0.47,
      1,
    );
    Object.assign(all.at(-1)!, {
      street: b.name,
      line: "The yellow shelter is just along here.",
    });
  }
  for (const [route, r] of routes.entries()) {
    if (route === 0) continue;
    const s = crosswalks[route]!,
      w = [7, 8, 7, 5][route]!;
    for (const d of [-1, 1]) {
      add(
        "cross",
        r.pose(s + d * 0.78, 1, d * (w + 0.95)),
        r.pose(s + d * 0.78, 1, -d * (w + 0.95)),
      );
      all.at(-1)!.route = route;
    }
  }
  for (const m of markets) {
    add("sell", m, m.customer);
    Object.assign(all.at(-1)!, {
      name: m.name,
      market: m.id,
      line: "Fresh " + m.product.toLowerCase() + " today.",
    });
    const r = routes[m.route]!;
    add(
      "shop",
      r.pose(m.s + 8, 1, 2.1 - m.offset),
      r.pose(m.s + 0.82, 1, 1.85 - m.offset),
      0.35,
      1,
    );
    Object.assign(all.at(-1)!, {
      market: m.id,
      line: "I come here for the " + m.product.toLowerCase() + ".",
    });
  }
  // Keep each local walk on a surveyed verge. Reject corners, junctions
  // and stops before assigning a route, rather than walking across a lane.
  for (const { v, w, name, district, exit } of networks) {
    if (district !== "west" || exit || name.includes("Causeway")) continue;
    for (let i = 2; i + 5 < v.length; i += 5)
      for (const side of [-1, 1]) {
        const at = (k: number) => {
          const [x, z] = v[k]!,
            [u, t] = v[k - 1]!,
            [a, b] = v[k + 1]!;
          const factor = (side * (w / 2 + 1.04)) / Math.hypot(a - u, b - t);
          return { x: x - (b - t) * factor, z: z + (a - u) * factor };
        };
        const a = at(i),
          b = at(i + 4);
        if (dist(a, b) < 12 || dist(a, b) > 33) continue;
        const mid = at(i + 2);
        if (dist(mid, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }) > 0.43)
          continue;
        if (
          stops.some((s) => dist(s, mid) < 18) ||
          markets.some((m) => dist(m, mid) < 19)
        )
          continue;
        if (mid.x > 735 && mid.x < 1010 && mid.z > 4040 && mid.z < 4210)
          continue;
        if (
          Array.from({ length: 11 }, (_, j) =>
            blocksRoad(
              a.x + ((b.x - a.x) * j) / 10,
              a.z + ((b.z - a.z) * j) / 10,
              0.38,
            ),
          ).some(Boolean)
        )
          continue;
        const n = all.length,
          role = n % 9 === 0 ? "run" : n % 4 === 0 ? "porter" : "walk";
        add(
          role,
          a,
          b,
          ((n * 37) % 93) / 100,
          n % 5 === 0 ? 2 : side > 0 ? 1 : 0,
        );
        Object.assign(all.at(-1)!, {
          street: name,
          line:
            role === "run"
              ? "One more lap before work."
              : role === "porter"
                ? "I’ve got a delivery on " + name + "."
                : [
                    "My shift starts in ten minutes.",
                    "I’m meeting a friend on " + name + ".",
                    "I live just down the road.",
                    "The breeze is good today.",
                  ][n % 4],
        });
      }
  }
  // Leave the driveway and the two pickup positions at the Grand clear.
  for (const x of [914, 918, 941, 949]) {
    add("walk", p(x, 4103.8), p(x, 4130), ((x % 7) + 1) / 9, 1);
    all.at(-1)!.errand = chooseErrand(x, 0, 780, "day");
    all.at(-1)!.brain.tier = "citizen";
    all.at(-1)!.line = "I’m meeting a guest at the Grand.";
  }
  add("porter", p(920, 4131), p(920, 4105), 0.38);
  all.at(-1)!.line = "A delivery for the front desk.";
  add("chat", p(912, 4110), p(913, 4110.5), 0, 1);
  add("chat", p(913, 4110.5), p(912, 4110), 0, 1);

  // Visitors approach a window and stop to read the menu, collect a
  // delivery or make a call. Keep the door and the road clear.
  for (const v of places.filter(v=>!v.code.startsWith("WI-H-"))) {
    const side = v.seed % 2 ? 1 : -1;
    const front = (x: number, z: number) => address(v, side * x, v.l / 2 + z);
    const clear = (q: Place) => !blocksRoad(q.x, q.z, 0.55);
    const a = v.parcel?.fenced && v.parcel.front-v.l/2>8 ? address(v,0,v.parcel.front+.65) : front(v.w * 0.39, 3.6),
      b = front(2.25, 1.4);
    if (clear(a) && clear(b) && clear(front(v.w * 0.195 + 1.125, 2.5))) {
      const delivery = v.seed % 5 === 0;
      add(
        delivery ? "porter" : "walk",
        a,
        b,
        (v.seed % 19) / 19,
        v.seed % 3 ? 1 : 0,
      );
      Object.assign(all.at(-1)!, {
        street: v.name,
        storefront: front(2.25, 0),
        line: delivery
          ? "This parcel’s for " + v.name + "."
          : v.sale
            ? "I’m here for the " + v.sale[0].toLowerCase() + "."
            : "I’m checking the hours at " + v.name + ".",
      });
    }
    const c = front(-v.w * 0.34, 2.25),
      d = front(-v.w * 0.34 + 1.18, 2.75);
    if (!clear(c) || !clear(d)) continue;
    const tier = ["Food", "Retail", "Hospitality", "Leisure"].includes(
      v.category,
    )
      ? 1
      : 2;
    for (const [from, to, line] of [
      [c, d, "We’re meeting friends at " + v.name + "."],
      [
        d,
        c,
        v.sale
          ? "Try the " + v.sale[0].toLowerCase() + " here."
          : "Just catching up before my shift.",
      ],
    ] as const) {
      add("chat", from, to, 0, tier);
      Object.assign(all.at(-1)!, { street: v.name, line });
    }
  }
  add("wait", p(934.9, 4120.65), p(931, 4121));
  all.at(-1)!.name = "Nana R.";
  all.at(-1)!.line = "Heading down Marina Drive? I could use a lift.";
  add("wait", p(935.2, 4117.45), p(931, 4119.7));
  all.at(-1)!.name = "Oge R.";
  all.at(-1)!.line = "Are you going past the plantain stand?";
  // Keep existing resident IDs stable. This third friend makes a group
  // encounter reachable in ordinary play without involving the taxi queue.
  add("chat", p(936.48, 4115.48), p(936.65, 4114.15));
  all.at(-1)!.line = "We’re catching up before heading down to the water.";
  for(const l of localLanes) {
    for(const side of [-1,1]){
      const a = worldPoint({ ...l.anchor, r: l.r }, side * 3.73, 14),
        b = worldPoint({ ...l.anchor, r: l.r }, side * 3.73, l.length - 9);
      add("walk",a,b,(all.length%7)/8,1);
      Object.assign(all.at(-1)!,{street:l.name,line:"I live down this lane."});
    }
  }
  for(const s of publicSpaces) {
    const a=worldPoint(s.rect,0,s.rect.d/2-1.1),b=worldPoint(s.rect,0,s.rect.d/2-4.6);
    add("walk",a,b,(s.seed%7)/8,1);
    Object.assign(all.at(-1)!,{street:s.name,line:"It’s nice to take a break here."});
  }
  for(const v of places.filter(v=>v.code.startsWith("WI-H-"))) {
    const a=address(v,0,v.parcel!.front+.6),b=address(v,0,v.l/2+1.8);
    add("walk",a,b,(v.seed%7)/8,1);
    Object.assign(all.at(-1)!,{street:v.name,line:"I’m heading home."});
  }
  return all;
}
export function closest(
  all: Resident[],
  foot: Place,
  visible?: (a: Place, b: Place) => boolean,
) {
  let near: Resident | undefined,
    range = 2.35;
  for (const p of all) {
    if (!p.enabled || p.aboard >= 0 || p.role === "cross" || p.role === "sell")
      continue;
    const d = dist(foot, p);
    if (d < range && (!visible || visible(foot, p))) {
      near = p;
      range = d;
    }
  }
  return near;
}
export function greet(person: Resident) {
  person.partner = -1;
  person.hello = 0;
  person.talk = 2.5;
  if (person.wary > 0) {
    if (!person.brain.remaining) person.wary--;
    return person.name + " · I remember what happened. Please give me space.";
  }
  person.visits++;
  return (
    person.name +
    " · " +
    (person.anger
      ? "Easy! Watch where you’re going."
      : person.visits > 1
        ? "Charles! Back again?"
        : person.line)
  );
}
export function advancePeople(
  all: Resident[],
  dt: number,
  focus: Place,
  foot: Place | undefined,
  cars: Obstacle[],
  walk: boolean | boolean[],
  density: Density,
  first = false,
  minibus?: Place,
  weather: "day" | "rain" | "evening" = "day",
  held?: ReadonlySet<number>,
  minute = 780,
  space?: StreetSpace,
) {
  const tier = density === "busy" ? 2 : density === "normal" ? 1 : 0;
  const step = dt;
  const local = all.filter((p) => p.aboard < 0 && dist(p, focus) < 57);
  space?.prepare(local, dt, held, focus);
  for (const p of all) {
    const range = dist(p, focus);
    if (p.aboard >= 0 || held?.has(p.id)) continue;
    p.elapsed += step;
    if (!first && range > 95 && p.role !== "cross" && p.elapsed < 0.55)
      continue;
    dt = p.elapsed;
    // Stagger distant work so whole districts never tick on one frame.
    p.elapsed =
      first && range > 95 && p.role !== "cross" ? (p.id % 31) * 0.016 : 0;
    p.anger = Math.max(0, p.anger - dt);
    if (first || range > 82) p.enabled = p.tier <= tier;
    if (!p.enabled) continue;
    p.hello = Math.max(0, p.hello - dt);
    p.socialCooldown = Math.max(0, p.socialCooldown - dt);
    p.talk = Math.max(0, p.talk - dt);
    if (!p.talk) p.partner = -1;
    if (
      p.talk &&
      p.partner === -1 &&
      space &&
      (!foot || dist(foot, p) > 3.9 || !space.sight(p, foot, p.role === "sell"))
    )
      p.talk = 0;
    p.pause = Math.max(0, p.pause - dt);
    p.attention = Math.max(0, p.attention - dt);
    p.alarm = Math.max(0, p.alarm - dt);
    const b = p.brain;
    if (p.shift !== Math.floor(minute / 10)) {
      p.shift = Math.floor(minute / 10);
      p.duty = routine(minute, p.id, p.role);
    }
    think(b, dt);
    const threat = b.memories[0];
    const reacting =
      !!threat && b.action !== "routine" && b.action !== "recover";
    const flee = reacting && b.action === "escape" && p.role !== "cross";
    let dest = p.back ? p.a : p.b;
    if (flee) {
      dest = dist(threat, p.a) > dist(threat, p.b) ? p.a : p.b;
      p.pause = p.talk = p.alarm = 0;
    }
    // Only idle sidewalk walkers can accept an interruption. Keep the original
    // destination and yield immediately to alarms, the player and traffic.
    if (reacting || p.alarm || (foot && dist(foot, p) < 1.6)) {
      if (p.hello) {
        p.talk = 0;
        const other = local.find((o) => o.id === p.partner);
        if (other?.partner === p.id && other.hello)
          other.talk = other.hello = 0;
      }
      p.hello = 0;
    }
    if (
      !first &&
      range < 42 &&
      p.role === "walk" &&
      !p.socialCooldown &&
      !p.pause &&
      !p.talk &&
      !reacting &&
      !p.alarm &&
      (!foot || dist(foot, p) > 2)
    ) {
      const friend = local.find(
        (q) =>
          q.id > p.id &&
          q.enabled &&
          q.role === "walk" &&
          !held?.has(q.id) &&
          !q.alarm &&
          !q.brain.remaining &&
          !q.pause &&
          !q.talk &&
          !q.socialCooldown &&
          (p.id * 13 + q.id + Math.floor(minute / 15)) % 5 === 0 &&
          dist(q, p) > 1.04 &&
          dist(q, p) < 2 &&
          (!foot || dist(foot, q) > 2) &&
          (!space ||
            (space.canStop(p) &&
              space.canStop(q) &&
              space.sight(p, q) &&
              space.clear(p, q))) &&
          !cars.some(
            (c) => dist(c, p) < c.radius + 2.3 || dist(c, q) < c.radius + 2.3,
          ),
      );
      if (friend) {
        for (const who of [p, friend]) {
          who.socialCooldown = 85;
          who.talk = who.hello = 2.4;
        }
        p.partner = friend.id;
        friend.partner = p.id;
        p.notice = { x: friend.x, z: friend.z };
        friend.notice = { x: p.x, z: p.z };
      }
    }
    const crossing = p.role === "cross";
    if (
      crossing &&
      (typeof walk === "boolean" ? walk : walk[p.route]) &&
      !p.pause
    )
      p.walking = true;
    const moving = crossing
      ? p.walking
      : p.role === "run" ||
        p.role === "walk" ||
        p.role === "porter" ||
        p.role === "shop";
    const here = dist(p, dest);
    if (!flee && moving && here < 0.05 && !p.pause && !p.talk && !reacting) {
      if(p.role==="shop" && p.back)p.shopping=false;
      if (p.errand >= 0 && !p.pause && !reacting) {
        const reserved = local
          .filter((q) => q !== p && q.enabled && q.errand >= 0 && q.pace > 0)
          .map((q) => (q.back ? q.a : q.b));
        const next = nextAisle(dest, p.errand, cars, local, reserved);
        if (next) {
          p.retries = 0;
          p.a = dest;
          p.b = next;
          p.back = false;
          p.pause = 0.12;
        } else if (!atErrand(dest, p.errand) && p.retries++ < 3) {
          p.pause = 0.6 + b.patience;
        } else {
          p.retries = 0;
          p.errand = chooseErrand(p.id, ++b.goal, minute, weather);
          p.pause = p.duty.stay + 3 * b.patience;
        }
        p.pace = 0;
        continue;
      }
      if (p.errand >= 0) {
        p.pace = 0;
        continue;
      }
      b.goal++;
      if (p.role === "shop" && !p.back) {
        const seller = all.find(
          (o) => o.market === p.market && o.role === "sell",
        );
        if (
          seller &&
          !seller.talk &&
          seller.enabled &&
          range < 50 &&
          dist(seller, p) < 3.4 &&
          (!space || space.sight(p, seller, true))
        ) {
          p.shopping=true;
          seller.partner = p.id;
          p.partner = seller.id;
          seller.notice = { x: p.x, z: p.z };
          seller.talk = 2.4;
          p.talk = 2.4;
        }
      }
      p.back = !p.back;
      p.pause = crossing ? 5 : p.role === "shop" ? 5 : 1 + (p.id % 4);
      if (p.storefront && p.back)
        p.pause = weather === "rain" ? 12+p.id%9 : 5 + (p.id % 6);
      p.walking = false;
    }
    let speed =
      moving && !p.pause && !p.talk
        ? p.role === "run"
          ? 2.85
          : crossing
            ? 1.59
            : 1.06 + (p.id % 5) * 0.11
        : 0;
    if (!crossing && b.tier === "citizen") speed *= p.duty.pace;
    if (
      (p.role === "chat" || p.role === "wait") &&
      range < 54 &&
      !reacting &&
      !p.alarm &&
      !p.talk &&
      p.regroup
    ) {
      dest = p.regroup;
      speed = 0.83;
    }
    const navigating =
      space && range < 53 && speed > 0 && !crossing && !reacting;
    if (navigating) dest = space.steer(p, dest);
    const watchingPlayer =
      foot &&
      dist(foot, p) < 1.6 &&
      !crossing &&
      (!space || space.sight(p, foot));
    let face =
      foot && ((p.talk && p.partner === -1) || watchingPlayer) ? foot : dest;
    if (
      p.role === "chat" &&
      !p.talk &&
      space &&
      range < 54 &&
      !watchingPlayer
    ) {
      if (speed) face = dest;
      else if (p.socialTarget) face = p.socialTarget;
      else face = { x: p.x - Math.sin(p.yaw), z: p.z - Math.cos(p.yaw) };
    }
    if (p.talk && p.partner >= 0 && (p.role === "sell" || p.role === "shop")) {
      const other = local.find((o) => o.id === p.partner);
      if (
        other &&
        other.partner === p.id &&
        other.talk &&
        dist(p, other) < 3.5 &&
        (!space || space.sight(p, other, true))
      ) {
        face = other;
      } else p.talk = 0;
    }
    if (p.role === "chat" && p.speaking && watchingPlayer) p.speaking = false;
    if (p.storefront && p.back && p.pause && !p.talk) face = p.storefront;
    if (p.role === "shop" && !p.talk && p.pause && p.back)
      face = markets[p.market]!;
    if (
      p.role === "wait" &&
      !p.regroup &&
      minibus &&
      dist(p, minibus) < 10 &&
      !p.talk
    )
      face = minibus;
    if (weather === "rain" && moving && !crossing)
      speed *= 1.1 + 0.11 * p.temperament;
    if (weather === "evening" && p.role === "walk") speed *= 0.93;
    if (p.hello || (p.attention > 0 && !p.talk)) face = p.notice;
    if (reacting && !crossing) {
      speed = flee && here > 0.08 ? 3.3 + 1.6 * b.fear : 0;
      face = speed ? dest : threat;
    }
    // Queue on the last stretch of the existing approach. Never steer
    // onto the road to bypass a customer who is still being served.
    const waiting=p.role==="shop" && !p.back && !reacting && here<3.6 &&
      local.some(q=>q!==p && q.enabled && q.market===p.market && (
        (q.role==="sell" && q.talk>0 && q.partner!==p.id) ||
        (q.role==="shop" && !q.back && dist(q,p)<1.35 && (dist(q,q.b)<here || (dist(q,q.b)===here && q.id<p.id)))
      ));
    if(waiting)speed=0;
    if (range < 50) {
      for (const car of cars) {
        const d = dist(car, p),
          reach = (car.halfLength ?? car.radius) + 0.55;
        if (d > reach + 8) continue;
        const vx = car.vx ?? 0,
          vz = car.vz ?? 0;
        const danger =
          (p.x - car.x) * vx + (p.z - car.z) * vz > 2 &&
          Math.hypot(vx, vz) > 2 &&
          Math.abs((p.x - car.x) * vz - (p.z - car.z) * vx) <
            Math.hypot(vx, vz) * 2;
        if (
          danger ||
          (d < reach &&
            !(navigating && Math.hypot(vx, vz) < 0.25 && car.halfLength))
        ) {
          speed = 0;
          if (danger) {
            p.alarm = 0.68 + 0.38 * p.temperament;
            p.attention = 1.5;
            p.notice = { x: car.x, z: car.z };
            p.anger = 14;
            face = car;
          }
        }
      }
      if (foot && dist(p, foot) < 1.15) speed = 0;
      for (const other of local)
        if (
          other !== p &&
          other.enabled &&
          dist(p, other) < 0.85 &&
          dist(other, dest) < dist(p, dest)
        )
          speed = 0;
    }
    p.blocked =
      !waiting && !reacting && moving && !speed && !p.pause && !p.talk ? p.blocked + dt : 0;
    if (p.blocked > 2.6 && !crossing && !p.alarm) {
      p.back = !p.back;
      p.blocked = 0;
    }
    const angle = Math.atan2(p.x - face.x, p.z - face.z) - p.yaw;
    p.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 7);
    if (p.alarm > 0) speed = 0;
    p.pace = speed;
    if (speed > 0) {
      const t = Math.min(1, (speed * dt) / Math.max(0.0001, dist(p, dest)));
      p.x += (dest.x - p.x) * t;
      p.z += (dest.z - p.z) * t;
    }
  }
}
