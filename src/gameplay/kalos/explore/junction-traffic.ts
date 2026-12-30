import {
  merges,
  routes,
  type Driver,
  type Obstacle,
  type traffic,
} from "./flow";

type Line = ReturnType<typeof traffic>;
function connector(c: Driver, index: number, exit: number, dir: number) {
  const from = { ...c },
    to = routes[index]!.pose(exit, dir);
  const reach =
    Math.hypot(to.x - c.x, to.z - c.z) * (0.36 + 0.08 * c.brain.patience);
  const ax = c.x + reach * c.dx,
    az = c.z + reach * c.dz,
    bx = to.x - reach * to.dx,
    bz = to.z - reach * to.dz;
  function sample(t: number) {
    const u = 1 - t;
    const x =
      u * u * u * from.x +
      3 * t * u * u * ax +
      3 * t * t * u * bx +
      t * t * t * to.x;
    const z =
      u * u * u * from.z +
      3 * t * u * u * az +
      3 * t * t * u * bz +
      t * t * t * to.z;
    const dx =
      3 * (u * u * (ax - from.x) + 2 * u * t * (bx - ax) + t * t * (to.x - bx));
    const dz =
      3 * (u * u * (az - from.z) + 2 * u * t * (bz - az) + t * t * (to.z - bz));
    const rate = Math.max(0.01, Math.hypot(dx, dz));
    return {
      x,
      z,
      dx: dx / rate,
      dz: dz / rate,
      yaw: Math.atan2(dx, dz),
      rate,
    };
  }
  return {
    c,
    index,
    exit,
    dir,
    sample,
    t: 0,
    limit: from.dx * to.dx + from.dz * to.dz > 0.8 ? 8 : 4.8,
  };
}

export function junctionTraffic() {
  const active = new Map<number, ReturnType<typeof connector>>();
  return (
    lines: Line[],
    holds: number[][],
    obstacles: Obstacle[],
    dt: number,
  ) => {
    for (const [id, pair] of merges.entries()) {
      let move = active.get(id);
      if (!move) {
        search: for (const a of pair) {
          if (holds[a.index]!.includes(a.s)) continue;
          const b = pair.find((q) => q !== a)!;
          const dest = routes[b.index]!;
          for (const c of lines[a.index]!.cars) {
            if (
              !c.enabled ||
              c.claimed ||
              c.changingRoad ||
              c.model === 8 ||
              c.evacuated >= 0 ||
              c.brain.action === "evacuate"
            )
              continue;
            const d = routes[a.index]!.delta(a.s - c.s) * c.dir;
            if (d < 11 || d > 14) continue;
            const choice = (c.id + c.brain.goal + id) % 4;
            if (choice < 2) continue;
            const dir = choice === 2 ? 1 : -1,
              exit = dest.wrap(b.s + dir * 11);
            if (
              pair.some((q) =>
                lines[q.index]!.cars.some(
                  (other) =>
                    other !== c &&
                    other.enabled &&
                    Math.abs(routes[q.index]!.delta(other.s - q.s)) <
                      10 + other.half,
                ),
              )
            )
              continue;
            if (
              lines[b.index]!.cars.some(
                (other) =>
                  other.enabled &&
                  other.dir === dir &&
                  Math.abs(dest.delta(other.s - exit)) < 12,
              )
            )
              continue;
            const candidate = connector(c, b.index, exit, dir);
            if (
              Array.from({ length: 17 }, (_, i) =>
                candidate.sample(i / 16),
              ).some((p) =>
                obstacles.some(
                  (o) =>
                    Math.hypot(o.x - p.x, o.z - p.z) <
                    (o.halfLength ?? o.radius) + c.half + 0.5,
                ),
              )
            )
              continue;
            move = candidate;
            active.set(id, move);
            c.changingRoad = true;
            break search;
          }
        }
      }
      if (!move) continue;
      const { c, index, exit, dir, sample, limit } = move;
      if (c.claimed || !c.enabled) {
        active.delete(id);
        c.changingRoad = false;
        continue;
      }
      for (const q of pair) holds[q.index]!.push(q.s);
      const speed = Math.max(
        c.speed - 3.5 * dt,
        Math.min(limit, c.speed + 2.2 * dt),
      );
      const t = Math.min(1, move.t + (dt * speed) / sample(move.t).rate);
      const next = sample(t);
      if (
        c.evacuated >= 0 ||
        obstacles.some(
          (o) =>
            Math.hypot(o.x - next.x, o.z - next.z) <
            (o.halfLength ?? o.radius) + c.half + 0.35,
        )
      ) {
        c.speed = 0;
        c.braking = true;
        continue;
      }
      const dist = Math.hypot(next.x - c.x, next.z - c.z),
        angle = next.yaw - c.yaw;
      c.steering = Math.atan(
        (2.6 * Math.atan2(Math.sin(angle), Math.cos(angle))) /
          Math.max(0.01, dist),
      );
      c.travel += dist;
      c.braking = speed < c.speed;
      c.speed = speed;
      Object.assign(c, next);
      move.t = t;
      if (t === 1) {
        lines[c.route]!.remove(c);
        c.route = index;
        c.s = exit;
        c.dir = dir;
        c.changingRoad = false;
        c.destination = routes[index]!.wrap(exit + dir * (85 + (c.id % 119)));
        lines[index]!.join(c);
        active.delete(id);
      }
    }
  };
}
