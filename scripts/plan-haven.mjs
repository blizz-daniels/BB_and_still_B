// Meter-scale neighbourhood placement. Regenerate after replacing the connected catalogue.
import fs from "node:fs";
const read = (p) => JSON.parse(fs.readFileSync("src/world/" + p + ".json", "utf8"));
const plans = read("haven"),
  map = read("kalagun");
const avenues = [
  [
    [138, 291],
    [193, 291],
    [276, 290],
    [342, 291],
    [399, 291],
  ],
  [
    [140, 354],
    [199.6, 354],
  ],
  [
    [140, 426],
    [207, 426],
  ],
  [
    [145, 466],
    [199.3, 466],
    [278, 466],
    [360, 466],
    [400, 466],
  ],
  [
    [154, 267],
    [154, 510],
  ],
  [
    [177, 268],
    [177, 320],
  ],
  [
    [178, 398],
    [178, 510],
  ],
  [
    [215, 267],
    [215, 327],
  ],
  [
    [261, 268],
    [261, 321],
  ],
  [
    [306, 267],
    [306, 314],
  ],
  [
    [350, 273],
    [350, 329],
  ],
  [
    [387, 273],
    [387, 396],
  ],
  [
    [195, 494],
    [395, 494],
  ],
  [
    [207, 452],
    [281, 452],
    [332, 452],
    [332, 384],
    [367, 378],
  ],
  [
    [235, 452],
    [235, 506],
  ],
  [
    [310, 455],
    [310, 494],
  ],
  [
    [325, 335],
    [350, 335],
    [393, 335],
  ],
  [
    [212, 340],
    [319, 340],
  ],
  [
    [272, 340],
    [272, 323],
  ],
  [
    [288, 390],
    [330, 383],
    [369, 377],
  ],
  [
    [260, 395],
    [260, 423],
    [258, 452],
  ],
  [
    [294, 388],
    [294, 452],
  ],
  [
    [334, 418],
    [387, 418],
  ],
  [
    [319, 360],
    [347, 360],
    [347, 382],
  ],
  [
    [360, 466],
    [360, 418],
  ],
  [
    [365, 291],
    [365, 336],
  ],
];
let state = 8574;
const rand = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
const roads = avenues.map((points, i) => ({
  id: "haven-lane-" + i,
  y: 0,
  width: [0, 3, 13, 17, 21, 22].includes(i) ? 5.5 : 3.8,
  points,
}));
const segments = [...map.roads, ...roads].flatMap((r) =>
  r.points.slice(1).map(([x, z], i) => {
    const [a, b] = r.points[i],
      u = x - a,
      v = z - b;
    return (px, pz) => {
      const t = Math.min(1, Math.max(0, ((px - a) * u + (pz - b) * v) / (u * u + v * v)));
      return Math.hypot(px - a - u * t, pz - b - v * t) - r.width / 2;
    };
  }),
);
const rects = [
  [242, 369, 22, 20],
  [225, 414, 14, 13],
  [352, 481, 16, 18],
  [318, 356, 31, 23],
  [284, 411, 11, 12],
  [302, 422, 11, 11],
  [269, 363, 11, 11],
  [249, 383, 17, 9],
  [299, 373, 8, 19],
  [218, 403, 9, 9],
];
const conflict = (x, z, w, d, pad) =>
  rects.some(([a, b, u, v]) => Math.abs(x - a) < (w + u) / 2 + pad && Math.abs(z - b) < (d + v) / 2 + pad);
// Intersect each centreline with the footprint expanded by half the carriageway.
// Sampling corners can miss an entire lane between two samples.
const lanes = [...map.roads, ...roads].flatMap((r) =>
  r.points.slice(1).map(([x, z], i) => {
    const [a, b] = r.points[i];
    return { a, b, dx: x - a, dz: z - b, r: r.width * 0.5 };
  }),
);
const roadFree = (x, z, w, d, pad) =>
  !lanes.some(({ a, b, dx, dz, r }) => {
    const hx = w / 2 + r + pad,
      hz = d / 2 + r + pad;
    if (Math.abs(a + dx / 2 - x) > hx + Math.abs(dx) / 2 || Math.abs(b + dz / 2 - z) > hz + Math.abs(dz) / 2)
      return false;
    return Math.abs((x - a) * dz - (z - b) * dx) <= hx * Math.abs(dz) + hz * Math.abs(dx);
  });
const plots = [];
const names = [
  "Nneka Annex",
  "Favour Flats",
  "Kala Prints",
  "Haven Chemist",
  "Tunde & Sons",
  "Peace Annex",
  "Mama K Express",
  "Ada Braids",
  "K17 Supply",
  "Grace Hall",
  "Oscar Metals",
  "Sunny Tyres",
  "Park Bakery",
  "Palm Guesthouse",
];
function put(i, x, z, side, w, d, retro = false) {
  const p = plans[i];
  plots.push({
    id: "NH-" + String(plots.length + 1).padStart(3, "0"),
    name: retro ? names[i] : p.name,
    template: i,
    x,
    z,
    side,
    w,
    d,
    n: retro ? 1 : p.n,
    retro,
  });
  rects.push([x, z, w, d]);
}
[
  [222, 368, 1],
  [232, 352, 1],
  [252, 352, 1],
  [261, 366, 1],
  [277, 375, 1],
  [293, 356, 1],
  [219, 382, 1],
  [270, 410, -1],
  [276, 425, -1],
  [233, 434, -1],
  [249, 441, -1],
  [313, 405, -1],
  [325, 375, 1],
  [314, 425, -1],
].forEach(([x, z, s], i) => put(i, x, z, s, 9.1, 7.2, true));
// Select sites with road frontage. Commercial uses favour transport, housing favours the edge.
const candidates = [];
for (let z = 276; z <= 503; z += 2)
  for (let x = 148; x <= 392; x += 2) {
    if (x > 208 && x < 335 && z > 341 && z < 448) continue;
    for (const side of [-1, 1]) {
      const front = Math.min(...segments.map((f) => f(x, z + side * 7)));
      if (front > 5 || front < -0.8) continue;
      candidates.push({ x, z, side, front, roll: rand() });
    }
  }
const cache = new Map();
function candidatesFor(w, d) {
  const key = w + "x" + d;
  if (!cache.has(key))
    cache.set(
      key,
      candidates.filter((q) => roadFree(q.x, q.z, w, d, 0.85)),
    );
  return cache.get(key);
}
const loc = [
  [195, 370],
  [190, 430],
  [220, 340],
  [198, 402],
  [360, 440],
  [298, 340],
  [205, 419],
  [300, 410],
  [340, 470],
  [180, 360],
  [361, 455],
  [376, 415],
  [327, 363],
  [300, 320],
  [332, 390],
  [220, 307],
  [237, 335],
  [330, 350],
  [231, 466],
  [328, 314],
];
for (let j = 0; j < 255; j++) {
  const i = j < 20 ? j : [18, 1, 19, 18, 2, 4, 7, 6, 18, 0, 3, 1, 11, 13, 14, 12, 19, 8, 10, 18, 16, 17][j % 22];
  const { w, d } = plans[i];
  const [u, v] = j < 20 ? loc[i] : [148 + rand() * 232, 277 + rand() * 218];
  let best = Infinity,
    pt;
  for (const q of candidatesFor(w, d)) {
    const { x, z, side } = q,
      score = Math.hypot(x - u, z - v) + q.front * 1.9 + q.roll * 6;
    if (
      score > best ||
      x - w / 2 < 140 ||
      z - d / 2 < 269 ||
      x + w / 2 > 397 ||
      z + d / 2 > 507 ||
      conflict(x, z, w, d, 2.8)
    )
      continue;

    if (z > 339 && z < 449 && x > 201 && x < 341) continue;
    pt = q;
    best = score;
  }
  if (pt) put(i, pt.x, pt.z, pt.side, w, d);
}
// Secondary lanes also serve smaller residential infill on the return side of each block.
for (let i = 0; i < 8000; i++) {
  const x = 148 + Math.floor(rand() * 242),
    z = 277 + Math.floor(rand() * 224);
  if (x > 200 && x < 342 && z > 335 && z < 453) continue;
  if (conflict(x, z, 10, 10, 3) || !roadFree(x, z, 10, 10, 1.5)) continue;
  const side = Math.min(...segments.map((f) => f(x, z + 8))) < Math.min(...segments.map((f) => f(x, z - 8))) ? 1 : -1;
  const typ = [2, 4, 7, 18, 18, 18, 18, 18][i % 8];
  const p = plans[typ];
  if (!conflict(x, z, p.w, p.d, 3) && roadFree(x, z, p.w, p.d, 1.2)) put(typ, x, z, side, p.w, p.d);
}
// Add single-floor shop units and compact flats in narrow gaps with clear frontage.
// All units share the converted-shop geometry. Door setbacks stay unoccupied.
const curb = (x, z) => Math.min(...segments.map((f) => f(x, z)));
const uses = [1, 7, 0, 1, 1, 4, 1, 3, 6, 1, 8, 2, 1, 10, 11, 1, 1, 12, 1];
for (let i = 0; i < 20000 && plots.length < 118; i++) {
  const x = 145 + Math.floor(rand() * 247),
    z = 274 + Math.floor(rand() * 230);
  if (x > 199 && x < 342 && z > 334 && z < 452) continue;
  if (conflict(x, z, 9.1, 7.2, 2.08) || !roadFree(x, z, 9.1, 7.2, 0.71)) continue;
  const south = curb(x, z + 4.7),
    north = curb(x, z - 4.7);
  if (Math.min(south, north) > 6.2) continue;
  const typ = uses[plots.length % uses.length];
  put(typ, x, z, south < north ? 1 : -1, 9.1, 7.2, true);
  const q = plots.at(-1);
  q.infill = true;
  q.name = (typ === 1 ? "Palm Cottage" : plans[typ].name) + " " + q.id.slice(3);
}
const greens = [];
for (let i = 0; i < 4000; i++) {
  const x = +(142 + rand() * 255).toFixed(2),
    z = +(271 + rand() * 235).toFixed(2);
  if (x > 209 && x < 336 && z > 342 && z < 449) continue;
  if (
    conflict(x, z, 1, 1, 1.6) ||
    segments.some((f) => f(x, z) < 1.25) ||
    greens.some((p) => Math.hypot(p.x - x, p.z - z) < 4.6)
  )
    continue;
  if (plots.some((b) => Math.abs(x - b.x) < 1.65 && Math.abs(z - b.z) < b.d / 2 + 5)) continue;
  greens.push({
    x,
    z,
    kind: ["mango", "palm", "acacia", "shrub", "barrel", "bench", "bush", "bin"][i % 8],
    h: +(3.8 + rand() * 3.6).toFixed(2),
  });
}
console.log(plots.length, greens.length, new Set(plots.filter((q) => !q.retro).map((q) => q.template)).size);
fs.writeFileSync("src/world/haven-block.json", JSON.stringify({ roads, plots, greens }, null, 1));
