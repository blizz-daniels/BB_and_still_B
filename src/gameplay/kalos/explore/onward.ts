import { networks, type XY } from "../roads";
const graph = new Map<string, Map<string, XY>>();
const key = (p: XY) => p.join(",");
function link(a: XY, b: XY) {
  const edges = graph.get(key(a)) ?? new Map<string, XY>();
  edges.set(key(b), b);
  graph.set(key(a), edges);
}
for (const r of networks) {
  if (r.district !== "west" || r.exit) continue;
  for (let i = 1; i < r.v.length; i++) {
    const a = r.v[i - 1]!,
      b = r.v[i]!;
    link(a, b);
    link(b, a);
  }
}
function smooth(a: XY, b: XY, c: XY) {
  const x = b[0] - a[0],
    z = b[1] - a[1],
    u = c[0] - b[0],
    v = c[1] - b[1];
  return x * u + z * v > -0.72 * Math.hypot(x, z) * Math.hypot(u, v);
}
// Follow real road samples back through the neighbourhood. Never retrace the
// starting street, invent a connection across land or cross a closed causeway.
export function onward(seed: XY[]) {
  const start = seed[0]!,
    last = seed.at(-1)!;
  const seen = new Set(seed.slice(1).map(key));
  const queue = [last],
    parent = new Map<XY, XY>();
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]!;
    for (const next of graph.get(key(at))!.values()) {
      if (
        seen.has(key(next)) ||
        !smooth(parent.get(at) ?? seed.at(-2)!, at, next)
      )
        continue;
      if (key(next) === key(start)) {
        if (!smooth(at, start, seed[1]!)) continue;
        const tail: XY[] = [];
        for (let p = at; p !== last; p = parent.get(p)!) tail.push(p);
        return seed.concat(tail.reverse()).map(([x, z]) => ({ x, z }));
      }
      seen.add(key(next));
      parent.set(next, at);
      queue.push(next);
    }
  }
  throw Error("No onward road from " + last);
}
