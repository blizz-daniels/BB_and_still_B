import {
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
const dist = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
type Role = "walk" | "run" | "chat" | "wait" | "cross" | "door";
function resident(
  id: number,
  role: Role,
  a: Place,
  b: Place,
  fraction = 0,
  tier = 0,
) {
  const [name, line] = people[id]!;
  return {
    id,
    role,
    a,
    b,
    tier,
    name,
    line,
    enabled: true,
    x: a.x + (b.x - a.x) * fraction,
    z: a.z + (b.z - a.z) * fraction,
    yaw: Math.atan2(a.x - b.x, a.z - b.z),
    back: false,
    walking: false,
    pause: 0,
    talk: 0,
    alarm: 0,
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
  add("walk", p(953, 4135.4), p(898, 4135.4), 0.42);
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
    [70, 91, 8],
    [-68, -36, 7.1],
    [-154, -105, 7.1],
    [signals[0]! + 23, signals[0]! + 80, 6.6],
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
  return all;
}
export function closest(all: Resident[], foot: Place) {
  let near: Resident | undefined,
    range = 2.35;
  for (const p of all) {
    if (!p.enabled || p.role === "cross") continue;
    const d = dist(foot, p);
    if (d < range) {
      near = p;
      range = d;
    }
  }
  return near;
}
export function greet(person: Resident) {
  person.talk = 2.5;
  return person.name + " · " + person.line;
}
export function advancePeople(
  all: Resident[],
  dt: number,
  focus: Place,
  foot: Place | undefined,
  cars: Obstacle[],
  walk: boolean,
  density: Density,
  first = false,
  minibus?: Place,
) {
  const tier = density === "busy" ? 2 : density === "normal" ? 1 : 0;
  for (const p of all) {
    const range = dist(p, focus);
    if (first || range > 82) p.enabled = p.tier <= tier;
    if (!p.enabled) continue;
    p.talk = Math.max(0, p.talk - dt);
    p.pause = Math.max(0, p.pause - dt);
    p.alarm = Math.max(0, p.alarm - dt);
    const dest = p.back ? p.a : p.b;
    const crossing = p.role === "cross";
    if (crossing && walk && !p.pause) p.walking = true;
    const moving = crossing ? p.walking : p.role === "run" || p.role === "walk";
    const here = dist(p, dest);
    if (moving && here < 0.05) {
      p.back = !p.back;
      p.pause = crossing ? 5 : 1 + (p.id % 4);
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
    let face =
      foot && (p.talk || (dist(foot, p) < 1.6 && !crossing)) ? foot : dest;
    if (p.role === "wait" && minibus && !p.talk) face = minibus;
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
        if (d < reach || danger) {
          speed = 0;
          if (danger) {
            p.alarm = 0.68;
            face = car;
          }
        }
      }
      if (foot && dist(p, foot) < 1.15) speed = 0;
      for (const other of all)
        if (
          other !== p &&
          other.enabled &&
          dist(p, other) < 0.85 &&
          dist(other, dest) < here
        )
          speed = 0;
    }
    const angle = Math.atan2(p.x - face.x, p.z - face.z) - p.yaw;
    p.yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 7);
    p.pace = speed;
    if (speed > 0) {
      p.x += ((dest.x - p.x) * speed * dt) / here;
      p.z += ((dest.z - p.z) * speed * dt) / here;
    }
  }
}
