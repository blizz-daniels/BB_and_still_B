import { blocksRoad, kerbs } from "../blocks";
import type { Point } from "./places";

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
type Step = Point & { cost: number; previous?: Step };

// Preserve doors and gates. Choose a continuous side for each street, charging
// for distance on asphalt so a turn cannot cut diagonally through a junction.
export function pavement(points: Point[]) {
  const first = points.findIndex((p) => blocksRoad(p.x, p.z, 0.4));
  if (first < 0) return points;
  const from = Math.max(0, first - 1);
  let end = points.length - 1;
  while (end > first && !blocksRoad(points[end]!.x, points[end]!.z, 0.4)) end--;
  end = Math.min(points.length - 1, end + 1);
  let prior: Step[] = [{ ...points[from]!, cost: 0 }];
  function extend(p: Point, options: Step[]): Step {
    let previous = options[0]!,
      cost = Infinity;
    for (const q of options) {
      const d = gap(p, q);
      let value = q.cost + d;
      if (value >= cost) continue;
      const count = Math.ceil(d);
      for (let j = 0; j < count; j++) {
        const f = (j + 0.5) / count;
        if (blocksRoad(q.x + (p.x - q.x) * f, q.z + (p.z - q.z) * f, 0.35))
          value += 5;
      }
      if (value < cost) {
        cost = value;
        previous = q;
      }
    }
    return { x: p.x, z: p.z, cost, previous };
  }
  for (let i = from + 1; i < end; i++) {
    const p = points[i]!;
    const choices = blocksRoad(p.x, p.z, 0.4)
      ? kerbs(p.x, p.z).filter((q) => !blocksRoad(q.x, q.z, 0.55))
      : [p];
    if (!choices.length) continue;
    const next = choices.map((q) => extend(q, prior));
    // A crossing can use the two opposite kerbs at one station.
    prior = next.map((q, j) => {
      const other = next[1 - j];
      if (!other || other.cost >= q.cost) return q;
      const across = extend(q, [other]);
      return across.cost < q.cost ? across : q;
    });
  }
  const line: Point[] = [];
  for (let q: Step | undefined = extend(points[end]!, prior); q; q = q.previous)
    if (!line.length || gap(q, line.at(-1)!) > 0.01)
      line.push({ x: q.x, z: q.z });
  return [
    ...points.slice(0, from),
    ...line.reverse(),
    ...points.slice(end + 1),
  ];
}
