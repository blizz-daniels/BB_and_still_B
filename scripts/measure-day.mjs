import { readFileSync as read } from "node:fs";
import { join } from "node:path";
for (const dir of process.argv.slice(2)) {
  const frames = JSON.parse(read(join(dir, "frames.json")));
  const marks = JSON.parse(read(join(dir, "marks.json")));
  const times = frames.map((f) => f[0]).sort((a, b) => a - b);
  const worst = frames.find((f) => f[0] === times.at(-1));
  const range = (vals) => [Math.min(...vals), Math.max(...vals)];
  const samples = (fn) => range(frames.map((f) => fn(f[2])));
  const r = (n) => +n.toFixed(2);
  const report = {
    dir,
    elapsedSec: marks.at(-1).ms / 1000,
    frames: times.length,
    averageFPS: r((times.length * 1000) / times.reduce((a, b) => a + b)),
    medianMs: r(times[Math.floor(times.length * 0.5)]),
    p95Ms: r(times[Math.floor(times.length * 0.95)]),
    worstMs: r(worst[0]),
    where: [r(worst[3].x), r(worst[3].z)],
    actor: worst[3].id,
    heapMiB: range(frames.map((f) => f[1] / 1048576)).map(r),
    lastHeapMiB: r(frames.at(-1)[1] / 1048576),
    calls: samples((s) => s.draws),
    triangles: samples((s) => s.triangles),
    actors: samples((s) => s.actors),
    bodies: samples((s) => s.bodies),
    tiles: samples((s) => s.chunks.length),
    textures: samples((s) => s.textures),
    geometries: samples((s) => s.geometries),
    nonzeroSaveMs: range([...new Set(frames.map((f) => f[2].lastSaveMs).filter(Boolean))]).map(r),
    last: marks.at(-1).name,
  };
  console.log(JSON.stringify(report));
}
