import {
  motorRoutes,
  routes,
  type Driver,
  type Place,
  type traffic,
} from "./flow";
type Line = ReturnType<typeof traffic>;

// At a new trip decision, consider other itineraries sharing this exact lane.
// Match the sub-metre position so changing plans never moves the vehicle.
function choose(c: Driver, lines: Line[]) {
  const n = lines.length - routes.length;
  const current = motorRoutes[c.route]!;
  const ahead = current.pose(c.s + c.dir * 160, c.dir);
  for (let k = 0; k < n; k++) {
    const index = routes.length + ((c.id + 7 * c.brain.goal + k) % n);
    if (index === c.route) continue;
    const dest = motorRoutes[index]!;
    const i = dest.nearest(c.x, c.z);
    const p = dest.road[i]!;
    const dir = p.dx * c.dx + p.dz * c.dz > 0 ? 1 : -1;
    const s = dest.wrap(i + (c.x - p.x) * p.dx + (c.z - p.z) * p.dz);
    const match = dest.pose(s, dir, 2.12 + c.lineOffset);
    if (
      Math.hypot(match.x - c.x, match.z - c.z) > 0.08 ||
      match.dx * c.dx + match.dz * c.dz < 0.995
    )
      continue;
    const next = dest.pose(s + dir * 160, dir);
    if (Math.hypot(next.x - ahead.x, next.z - ahead.z) < 12) continue;
    if (
      lines[index]!.cars.some(
        (q) => q.enabled && q.dir === dir && Math.abs(dest.delta(q.s - s)) < 16,
      )
    )
      continue;
    lines[c.route]!.remove(c);
    c.route = index;
    c.dir = dir;
    c.s = s;
    c.destination = dest.wrap(
      s + dir * (90 + ((c.id + 37 * c.brain.goal) % 110)),
    );
    lines[index]!.join(c);
    return;
  }
}

// Different itineraries can now occupy the same street. Index only nearby
// vehicles and yield to leaders and earlier arrivals on conflicting paths.
export function localTraffic(lines: Line[], fleet: Driver[], focus: Place) {
  const cells = new Map<number, Driver[]>();
  const key = (x: number, z: number) =>
    Math.floor(x / 24) * 1024 + Math.floor(z / 24);
  for (const c of fleet) {
    c.trafficLimit = Infinity;
    if (!c.enabled || c.claimed) continue;
    if (c.route >= routes.length && c.plannedGoal !== c.brain.goal) {
      c.plannedGoal = c.brain.goal;
      if ((c.id + c.brain.goal) % 3 !== 0) choose(c, lines);
    }
    if (Math.abs(c.x - focus.x) > 195 || Math.abs(c.z - focus.z) > 195)
      continue;
    const id = key(c.x, c.z);
    const group = cells.get(id);
    if (group) group.push(c);
    else cells.set(id, [c]);
  }
  for (const [id, group] of cells)
    for (const c of group) {
      for (const offset of [-1025, -1024, -1023, -1, 0, 1, 1023, 1024, 1025]) {
        const others = cells.get(id + offset);
        if (!others) continue;
        for (const q of others) {
          if (
            q.route === c.route ||
            (q.route < routes.length && c.route < routes.length)
          )
            continue;
          const x = q.x - c.x,
            z = q.z - c.z;
          const d = x * c.dx + z * c.dz;
          if (d <= 0 || d > 23) continue;
          const side = x * c.dz - z * c.dx;
          const dot = c.dx * q.dx + c.dz * q.dz;
          let gap = d - c.half - q.half - 1.4;
          let speed = q.speed;
          if (dot > 0.8) {
            if (Math.abs(side) > 2.05) continue;
          } else {
            const cross = q.dx * c.dz - q.dz * c.dx;
            if (Math.abs(cross) < 0.35) continue;
            const other = -side / cross,
              ours = d + other * dot;
            if (other < 0 || other > 20 || ours <= 0 || ours > 21) continue;
            if (ours < other || (ours === other && c.id < q.id)) continue;
            gap = ours - c.half - 3;
            speed = 0;
          }
          c.trafficLimit = Math.min(
            c.trafficLimit,
            Math.max(0, 1.6 * gap),
            Math.sqrt(speed * speed + 8 * Math.max(0, gap)),
          );
        }
      }
    }
}
