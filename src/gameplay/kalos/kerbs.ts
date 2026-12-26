import * as T from 'three';
import { elevation, type XY } from './roads';

type Edge = XY;
type Survey = { fills: number[][][]; edges: number[][][]; spans: number[][][]; bars: number[][] };
const asphalt = '#686564',
  kerb = '#343638',
  paving = '#bba58a',
  ivory = '#f5ebc5',
  yellow = '#e6c36c';
const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lerp = (a: XY, b: XY, t: number): XY => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Baked planar kerb loops run around blocks, never through a junction.
// Split faces by world tile so the district can cull long roads by section.
export function paveNetwork(root: T.Object3D, data: Survey, civic = false) {
  // Densify only the graded part of the survey to keep painted edges on the ground.
  function resample(v: XY[]) {
    const out = [v[0]!];
    for (let i = 1; i < v.length; i++) {
      const a = v[i - 1]!,
        b = v[i]!,
        n = Math.ceil(dist(a, b) / (Math.min(a[0], b[0]) < 4650 ? 3 : 14));
      for (let j = 1; j <= n; j++) out.push(lerp(a, b, j / n));
    }
    return out;
  }
  const tiles = new Map<number, { xyz: number[]; rgb: number[] }>();
  const colours = new Map<string, number[]>();
  function face(a: XY, b: XY, c: XY, colour: string, y = 0, z = y) {
    const k = Math.floor(a[0] / 200) * 1000 + Math.floor(a[1] / 200);
    if (!tiles.has(k)) tiles.set(k, { xyz: [], rgb: [] });
    const { xyz, rgb } = tiles.get(k)!;
    if (!colours.has(colour)) colours.set(colour, new T.Color(colour).toArray());
    const col = colours.get(colour)!;
    for (const p of [a, b, c]) {
      xyz.push(p[0], elevation(...p) + (p === c ? z : y), p[1]);
      rgb.push(...col);
    }
  }
  function strip(a: XY, b: XY, c: XY, d: XY, col: string, h: number) {
    face(a, b, c, col, h);
    face(c, d, a, col, h);
  }
  for (const loop of data.fills as XY[][]) {
    const tris = T.ShapeUtils.triangulateShape(
      loop.map((p) => new T.Vector2(...p)),
      [],
    );
    for (const f of tris) face(loop[f[0]!]!, loop[f[1]!]!, loop[f[2]!]!, asphalt, -0.004);
  }
  for (const loop of data.edges as XY[][]) {
    const v = civic ? resample(loop) : loop;
    const n = v.length - 1,
      closed = dist(v[0]!, v[n]!) < 0.02;
    // Bisect the adjacent normals with a bounded mitre. Inward is asphalt.
    const rows = v.map((p, i) => {
      const prev = v[i - 1] ?? v[closed ? n - 1 : 0]!,
        next = v[i + 1] ?? v[closed ? 1 : n]!;
      const normal = (a: XY, b: XY): Edge => {
        const d = dist(a, b) || 1;
        return [(a[1] - b[1]) / d, (b[0] - a[0]) / d];
      };
      const l = normal(prev, p),
        r = normal(p, next);
      const k = 1 / Math.max(0.75, 1 + l[0] * r[0] + l[1] * r[1]);
      return (d: number): XY => [p[0] + (l[0] + r[0]) * k * d, p[1] + (l[1] + r[1]) * k * d];
    });
    let station = 0;
    for (let i = 1; i <= n; i++) {
      const a = rows[i - 1]!,
        b = rows[i]!,
        len = dist(v[i - 1]!, v[i]!);
      strip(a(civic ? -3.5 : -1.94), b(civic ? -3.5 : -1.94), b(-0.23), a(-0.23), paving, 0.106);
      strip(a(0.6), b(0.6), b(0.74), a(0.74), yellow, 0.017);
      let j = 0;
      while (j < len - 0.00001) {
        const index = Math.floor((station + j + 0.00001) / 3.6);
        const end = Math.min(len, (index + 1) * 3.6 - station);
        const p = lerp(a(0), b(0), j / len),
          q = lerp(a(0), b(0), end / len);
        const col = index % 2 ? kerb : ivory;
        strip(p, q, lerp(a(-0.25), b(-0.25), end / len), lerp(a(-0.25), b(-0.25), j / len), col, 0.15);
        // Two vertical faces meet the carriageway without a floating edge.
        face(p, q, [...q], col, 0.15, -0.075);
        face([...q], [...p], p, col, -0.075, 0.15);
        j = end;
      }
      station += len;
    }
  }
  // Break centre paint before a junction. Carry the dash phase through
  // each spline segment, keeping markings off pedestrian crossings.
  for (const points of data.spans as XY[][]) {
    const span = civic ? resample(points) : points;
    let station = 0;
    for (let i = 1; i < span.length; i++) {
      const a = span[i - 1]!,
        b = span[i]!,
        len = dist(a, b);
      const dx = ((a[1] - b[1]) * 0.085) / len,
        dz = ((b[0] - a[0]) * 0.085) / len;
      const edge = (p: XY, d: number): XY => [p[0] + dx * d, p[1] + dz * d];
      for (let at = Math.floor(station / 11) * 11; at < station + len; at += 11) {
        const start = Math.max(at, station),
          end = Math.min(at + 4.3, station + len);
        if (start >= end) continue;
        const p = lerp(a, b, (start - station) / len),
          q = lerp(a, b, (end - station) / len);
        strip(edge(p, -1), edge(q, -1), edge(q, 1), edge(p, 1), ivory, 0.021);
      }
      station += len;
    }
  }
  for (const [x, z, yaw, half] of data.bars as [number, number, number, number][]) {
    const at = (i: number, j: number): XY => [
      x + i * Math.cos(yaw) + j * Math.sin(yaw),
      z - i * Math.sin(yaw) + j * Math.cos(yaw),
    ];
    // Put pedestrian crossings on the built-up approaches, beyond the give-way line.
    if (half >= 5.5 && (civic || (x < 3240 && z < 6580 && z > 5050))) {
      const n = Math.floor((half - 0.96) / 0.84);
      for (let i = -n; i <= n; i++) {
        const k = i * 0.84;
        strip(at(k - 0.21, 1.4), at(k + 0.21, 1.4), at(k + 0.21, 4.5), at(k - 0.21, 4.5), ivory, 0.022);
      }
    }
    const from = -half + 0.87;
    strip(at(from, 0), at(-0.18, 0), at(-0.18, 0.32), at(from, 0.32), ivory, 0.025);
    const m = (from - 0.18) / 2;
    // Outlined give-way triangle on the approach side of the stop bar.
    const v = [at(m, -4.8), at(m - 1, -1.9), at(m + 1, -1.9)];
    const u = [at(m, -4.14), at(m - 0.71, -2.12), at(m + 0.71, -2.12)];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      strip(v[i]!, v[j]!, u[j]!, u[i]!, ivory, 0.025);
    }
  }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { xyz, rgb } of tiles.values()) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
