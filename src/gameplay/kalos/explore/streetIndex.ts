type Point = { x: number; z: number };
type Road = {
  district: string;
  name: string;
  v: readonly (readonly [number, number])[];
};
type Lane = { name: string; points: readonly Point[] };
type Location = Point & { name: string; order: number };

// Preserve registration order on ties. A district change selects a new index,
// without sampling roads on the other side of the capital at every HUD tick.
export function streetIndex(
  district: string,
  roads: readonly Road[],
  lanes: readonly Lane[],
) {
  const bins = new Map<number, Location[]>(),
    cell = 50;
  let order = 0;
  function add(x: number, z: number, name: string) {
    const id = Math.floor(x / cell) * 65536 + Math.floor(z / cell);
    let bin = bins.get(id);
    if (!bin) {
      bin = [];
      bins.set(id, bin);
    }
    bin.push({ x, z, name, order: order++ });
  }
  for (const road of roads)
    if (road.district === district)
      for (const [x, z] of road.v) add(x, z, road.name);
  for (const lane of lanes)
    for (const p of lane.points) add(p.x, p.z, lane.name);
  return (x: number, z: number) => {
    const id = Math.floor(x / cell) * 65536 + Math.floor(z / cell);
    let best: Location | undefined,
      limit = cell * cell;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const bin = bins.get(id + i * 65536 + j);
        if (!bin) continue;
        for (const p of bin) {
          const d = (p.x - x) ** 2 + (p.z - z) ** 2;
          if (d < limit || (d === limit && best && p.order < best.order)) {
            best = p;
            limit = d;
          }
        }
      }
    return best?.name;
  };
}
