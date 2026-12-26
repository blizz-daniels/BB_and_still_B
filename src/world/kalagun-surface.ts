import streetPlan from "./kalagun-streets.json" with { type: "json" };

export const { roads, rings, spans } = streetPlan;
type Edge = { x: number; z: number; dx: number; dz: number; length2: number };
const bins = new Map<number, Edge[]>(),
  cells = new Map<number, Edge[]>();
const bucket = (n: number) => Math.floor(n / 16);
function add(index: Map<number, Edge[]>, key: number, e: Edge) {
  const list = index.get(key);
  if (list) list.push(e);
  else index.set(key, [e]);
}
// Ray crossings determine which side of a block the tyre is on. Only edges
// within twelve metres are needed for surface response and scenery clearance.
for (const ring of rings)
  for (let i = 1; i < ring.length; i++) {
    const [x, z] = ring[i - 1] as [number, number],
      [u, v] = ring[i] as [number, number];
    const dx = u - x,
      dz = v - z,
      length2 = dx * dx + dz * dz;
    if (!length2) continue;
    const edge = { x, z, dx, dz, length2 };
    for (let j = bucket(Math.min(z, v)); j <= bucket(Math.max(z, v)); j++) add(bins, j, edge);
    for (let j = bucket(Math.min(z, v) - 12); j <= bucket(Math.max(z, v) + 12); j++)
      for (let k = bucket(Math.min(x, u) - 12); k <= bucket(Math.max(x, u) + 12); k++)
        add(cells, j * 128 + k, edge);
  }
export function margin(x: number, z: number) {
  let inside = false,
    d = 144;
  const row = bucket(z);
  for (const e of bins.get(row) ?? []) {
    if (e.z > z !== e.z + e.dz > z && x < e.x + ((z - e.z) * e.dx) / e.dz) inside = !inside;
  }
  for (const e of cells.get(row * 128 + bucket(x)) ?? []) {
    const a = x - e.x,
      b = z - e.z,
      t = Math.max(0, Math.min(1, (a * e.dx + b * e.dz) / e.length2));
    d = Math.min(d, (a - t * e.dx) ** 2 + (b - t * e.dz) ** 2);
  }
  return (inside ? -1 : 1) * Math.sqrt(d);
}

let deck: Path2D | undefined, paint: Path2D | undefined;
function trace(lines: number[][][], close: boolean) {
  const path = new Path2D();
  for (const line of lines) {
    path.moveTo(line[0]![0]!, line[0]![1]!);
    for (let i = 1; i < line.length; i++) path.lineTo(line[i]![0]!, line[i]![1]!);
    if (close) path.closePath();
  }
  return path;
}
// Draw the entire road union before its markings. Canvas clipping is per tile.
export function paintStreets(ctx: CanvasRenderingContext2D) {
  deck ??= trace(rings, true);
  paint ??= trace(spans, false);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = 2.55;
  ctx.strokeStyle = "#c6ad87";
  ctx.stroke(deck);
  ctx.lineWidth = 0.62;
  ctx.strokeStyle = "#827563";
  ctx.stroke(deck);
  ctx.fillStyle = "#565958";
  ctx.fill(deck, "evenodd");
  ctx.lineWidth = 0.15;
  ctx.strokeStyle = "#e4cc9f";
  ctx.stroke(deck);
  ctx.setLineDash([2.1, 2.4]);
  ctx.strokeStyle = "#e8d7a8";
  ctx.lineWidth = 0.12;
  ctx.stroke(paint);
  ctx.restore();
}
