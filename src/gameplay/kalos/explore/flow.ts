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
  ...street("Lower Terrace", [961, 4458], [390, 4460]),
  ...street("Shore Drive", [390, 4460], [350, 3888]),
  ...street("Marina Drive", [350, 3888], [928, 4144]),
];
function mix(a: Place, b: Place, t: number) {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}
const length = loop.reduce(
  (s, p, i) => s + distance(p, loop[(i + 1) % loop.length]!),
  0,
);
export const circuit = Math.round(length);
const wrap = (s: number) => ((s % circuit) + circuit) % circuit;
export const delta = (s: number) => wrap(s + circuit / 2) - circuit / 2;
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
  for (let pass = 0; pass < 3; pass++)
    v = v.map((p, i) =>
      mix(p, mix(v[wrap(i - 4)]!, v[wrap(i + 4)]!, 0.5), 0.5),
    );
  return v.map((p, i) => {
    const a = v[wrap(i - 1)]!,
      b = v[wrap(i + 1)]!,
      d = distance(a, b);
    return { ...p, dx: (b.x - a.x) / d, dz: (b.z - a.z) / d };
  });
}
const road = survey();
export function pose(s: number, dir = 1, side = 2.12) {
  const i = Math.floor(s),
    a = road[wrap(i)]!,
    b = road[wrap(i + 1)]!,
    t = s - i;
  const dx = dir * (a.dx + (b.dx - a.dx) * t),
    dz = dir * (a.dz + (b.dz - a.dz) * t);
  return {
    x: a.x + (b.x - a.x) * t - dz * side,
    z: a.z + (b.z - a.z) * t + dx * side,
    dx,
    dz,
    yaw: Math.atan2(dx, dz),
  };
}
const junction = road.flatMap((p, i) =>
  distance(p, { x: 842, z: 4138 }) < 4 ? [i] : [],
);
export const signals = [
  junction[Math.floor(junction.length / 4)]!,
  junction[Math.floor((3 * junction.length) / 4)]!,
];
export const zebra = 64,
  stop = 37;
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
function lane(dir: number) {
  const count = 96;
  return Array.from({ length: count }, (_, i) => {
    const id = i + (dir < 0 ? count : 0),
      model = models[(i + (dir < 0 ? 0 : 5)) % models.length]!;
    let s = wrap(
      ((i + 0.12 * Math.sin(i * 9)) * circuit) / count + (dir > 0 ? 11 : 18),
    );
    if (Math.abs(delta(s - signals[0]!)) < 11)
      s = wrap(signals[0]! + Math.sign(delta(s - signals[0]!)) * 15);
    return {
      id,
      dir,
      model,
      s,
      ...pose(s, dir),
      half: lengths[model]! / 2,
      cruise: model === 9 ? 7.6 : 8.6 + ((id * 17) % 29) * 0.1,
      speed: 7,
      braking: false,
      enabled: true,
      shift: 0,
      dwell: 0,
      served: false,
      travel: 0,
    };
  });
}
export type Driver = ReturnType<typeof lane>[number];
function wanted(c: Driver, d: Density) {
  return (
    c.model === 8 ||
    d === "busy" ||
    (d === "normal" ? c.id % 4 !== 3 : c.id % 3 === 0)
  );
}
export function traffic(density: Density = "normal") {
  const lanes = [lane(1), lane(-1)],
    cars = lanes.flat();
  for (const c of cars) c.enabled = wanted(c, density);
  let time = 0,
    green = 1,
    walking = false;
  function update(
    dt: number,
    obstacles: Obstacle[],
    focus: Place,
    density: Density,
    crossing: boolean,
  ) {
    time += dt;
    const phase = time % 28,
      axis = phase < 12 ? 1 : phase >= 14 && phase < 26 ? 0 : -1;
    const request = (time + 3) % 26 < 12.8;
    let clear = true;
    green = axis;
    for (const lane of lanes)
      for (const [i, c] of lane.entries()) {
        if (!c.enabled && !wanted(c, density)) continue;
        // Park vacant slots between their live neighbours, preserving lane order
        // through tailbacks and subsequent increases in population.
        if (!c.enabled) {
          let left = 1,
            right = 1;
          while (!lane[(i - left + lane.length) % lane.length]!.enabled) left++;
          while (!lane[(i + right) % lane.length]!.enabled) right++;
          const a = lane[(i - left + lane.length) % lane.length]!,
            b = lane[(i + right) % lane.length]!;
          c.s = wrap(a.s + (wrap(b.s - a.s) * left) / (left + right));
          c.speed = Math.min(a.speed, b.speed);
          Object.assign(c, pose(c.s, c.dir));
        }
        if (
          distance(c, focus) > 190 &&
          Math.abs(delta(c.s - zebra)) > 35 &&
          signals.every((j) => Math.abs(delta(c.s - j)) > 35)
        ) {
          if (!wanted(c, density)) c.enabled = false;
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
          axis >= 0 &&
          Math.abs(delta(c.s - signals[1 - axis]!)) < 9.8 + c.half
        )
          green = -1;
        if (Math.abs(delta(c.s - zebra)) < c.half + 3.6) clear = false;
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
        let target = cruise;
        const ahead = road[wrap(Math.round(s) + dir * 12)]!;
        if ((ahead.dx * c.dx + ahead.dz * c.dz) * dir < 0.94) target = 4.6;
        function brake(gap: number, speed = 0) {
          target = Math.min(
            target,
            Math.max(0, gap * 1.7),
            Math.sqrt(speed * speed + 8 * Math.max(0, gap)),
          );
        }
        for (let n = 1; n < lane.length; n++) {
          const next = lane[(i + dir * n + lane.length) % lane.length]!;
          if (!next.enabled) continue;
          const gap = wrap(dir * (next.s - s)) - next.half - c.half - 2;
          brake(gap, next.speed);
          target = Math.min(
            target,
            Math.max(0, next.speed + 0.65 * (gap - c.speed * 0.8)),
          );
          break;
        }
        for (const [axis, j] of signals.entries()) {
          const d = delta(j - s) * dir;
          if (axis !== green && d > 9.6 + c.half) brake(d - 10.2 - c.half);
        }
        const cross = delta(zebra - s) * dir;
        if ((request || crossing) && cross > 3.6 + c.half)
          brake(cross - 3.8 - c.half);
        if (Math.abs(cross) < 11) target = Math.min(target, 5);
        const bay = delta(s - stop);
        if (c.model === 8 && dir < 0) {
          if (bay > 30) c.served = false;
          if (!c.served && bay >= -0.5 && bay < 24) {
            brake(bay);
            if (bay < 0.14 && (c.dwell += dt) > 4.5) {
              c.served = true;
              c.dwell = 0;
            }
          }
          c.shift = Math.max(0, 1 - Math.abs(bay) / 16) * 2.5;
        }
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
        c.braking = target < c.speed - 0.12 || target < 0.4;
        c.speed = Math.min(target, c.speed + dt * 2.35);
        c.travel += c.speed * dt;
        c.s = wrap(s + dir * c.speed * dt);
        Object.assign(c, pose(c.s, dir, 2.12 + c.shift));
      }
  }
  return {
    cars,
    update,
    get green() {
      return green;
    },
    get walking() {
      return walking;
    },
  };
}
