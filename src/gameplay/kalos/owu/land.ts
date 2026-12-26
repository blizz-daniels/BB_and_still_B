import { streets, width, offset, total, sample, marks, type Surface } from './route.ts';
export function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const roll = random(954);
type Spot = { x: number; z: number; r: number };
const bins = new Map<number, Spot[]>();
const key = (x: number, z: number) => Math.floor(x / 52) * 1000 + Math.floor(z / 52);
function add(x: number, z: number, r: number) {
  const k = key(x, z);
  if (!bins.has(k)) bins.set(k, []);
  bins.get(k)!.push({ x, z, r });
}
export function clear(x: number, z: number, r: number) {
  let k = key(x, z);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      if (bins.get(k + i * 1000 + j)?.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2))
        return false;
  return true;
}
export const meetingPoints = streets.flatMap((r) => [r.v[0]!, r.v.at(-1)!]);
export const nearJunction = (x: number, z: number, pad = 0) =>
  meetingPoints.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < (10 + pad) ** 2);
for (const r of streets) for (const [x, z] of r.v) add(x, z, r.w / 2 + 1.3);
export type Kind =
  | 'home'
  | 'duplex'
  | 'works'
  | 'shop'
  | 'yard'
  | 'shed'
  | 'market'
  | 'school'
  | 'hall'
  | 'potter'
  | 'factory';
export type Lot = {
  x: number;
  z: number;
  w: number;
  d: number;
  yaw: number;
  k: number;
  kind: Kind;
  name: string;
  s: number;
};
export const plots: Lot[] = [];
function reserve(x: number, z: number, yaw: number, kind: Kind, w: number, d: number, name = '', s = -1) {
  plots.push({ x, z, yaw, kind, w, d, k: Math.floor(roll() * 9000), name, s });
  add(x, z, Math.hypot(w, d) * 0.55 + 1);
}
reserve(4660, 5922, 0, 'hall', 36, 17, 'OWUNARA COMMUNITY HALL');
reserve(4428, 6081, 0, 'school', 33, 14, 'OWUNARA COMMUNITY SCHOOL');
add(4660, 5990, 29);
add(3850, 6002, 16);
const names = [
  'OKE PROVISIONS',
  'MAMA BISI • RICE',
  'KOLA REPAIRS',
  'THREAD & CLOTH',
  'DAILY BREAD',
  'OWU BARBERS',
  'SUNRISE STORES',
  'ADU TAILORS',
  'FRESH LOAVES',
  'KAY HARDWARE',
  'FOLA FABRICS',
  'MAMA KEJI',
];
function along(s: number, side: number, kind: Kind, name = '') {
  const [w, d] = (
    {
      home: [13, 11],
      duplex: [16, 14],
      works: [14, 12],
      shop: [11, 8],
      yard: [14, 11],
      shed: [8, 6],
      market: [5, 4],
      potter: [14, 10],
      factory: [24, 20],
      school: [33, 14],
      hall: [36, 17],
    } satisfies Record<Kind, [number, number]>
  )[kind];
  const gap = kind === 'market' ? 3.1 : kind === 'shop' ? 4.4 : kind === 'shed' ? 8 : 5.5 + roll() * 3;
  const q = offset(s, side * (width(s) + gap + d / 2));
  if (!clear(q.x, q.z, Math.hypot(w, d) * 0.51) || nearJunction(q.x, q.z, 1)) return;
  reserve(
    q.x,
    q.z,
    q.yaw - (side * Math.PI) / 2 + (roll() - 0.5) * (kind === 'home' ? 0.21 : 0.055),
    kind,
    w,
    d,
    name,
    s,
  );
}
for (let s = 685; s < 815; s += 8) along(s, 1, 'market');
for (let s = 1120; s < 1210; s += 9) along(s, -1, 'market');
along(marks[7]! + 10, 1, 'potter', 'OWU CLAY WORKS');
along(508, 1, 'shop', 'OWUNARA MOTOR PARK');
along(1360, -1, 'shop', 'ADU TAILORS');
for (let side of [-1, 1]) {
  for (let s = 6; s < total - 48; ) {
    const pick = roll(),
      k: Kind =
        s < 211
          ? 'factory'
          : s < 480
            ? pick < 0.56
              ? 'duplex'
              : 'shop'
            : s < 890
              ? pick < 0.77
                ? 'shop'
                : 'duplex'
              : s < 1075
                ? pick < 0.33
                  ? 'yard'
                  : 'home'
                : s < 1250
                  ? 'market'
                  : s < 1630
                    ? pick < 0.42
                      ? 'yard'
                      : 'home'
                    : s < 2190
                      ? 'shed'
                      : s < 2560
                        ? pick < 0.52
                          ? 'works'
                          : 'duplex'
                        : pick < 0.38
                          ? 'yard'
                          : 'home';
    if ((s < 1090 || s > 1250) && !(s > 226 && s < 320) && !(s > 2620 && s < 2840 && side === 1))
      along(
        s,
        side,
        k,
        k === 'shop' ? names[Math.floor(roll() * names.length)]! : k === 'factory' ? 'KALOS FREIGHT' : '',
      );
    s +=
      k === 'shed'
        ? 100 + roll() * 76
        : k === 'shop'
          ? 15 + roll() * 4
          : k === 'factory'
            ? 32
            : 20 + roll() * 11;
  }
}
for (const st of streets.slice(10)) {
  if (st.surface === 'footpath') continue;
  for (let i = 7; i < st.v.length; i += 9 + Math.floor(roll() * 8)) {
    const [x, z] = st.v[i]!,
      [u, v] = st.v[i - 1]!;
    if (x > 5140 || z > 6670) continue;
    const a = Math.atan2(x - u, z - v),
      side = roll() < 0.5 ? 1 : -1;
    for (const gap of [17, 48, 88]) {
      let X = x + Math.cos(a) * gap * side,
        Z = z - Math.sin(a) * gap * side;
      if (clear(X, Z, 12) && roll() > 0.28)
        reserve(X, Z, a - (side * Math.PI) / 2 + roll() * 0.25, 'home', 13, 10);
    }
  }
}
export const trees: { x: number; z: number; size: number; palm: boolean }[] = [];
for (let i = 0; i < 17000; i++) {
  const x = 3280 + roll() * 2100,
    z = 5450 + roll() * 1510;
  if (!clear(x, z, 3) || (Math.sin(x * 0.049) + Math.cos(z * 0.032) < -0.2 && roll() < 0.85)) continue;
  if (x > 4150 && x < 4780 && z > 6380 && z < 6690 && roll() < 0.93) continue;
  trees.push({ x, z, size: 3.8 + roll() * 7.5, palm: roll() < 0.19 });
  add(x, z, 2.2);
}
for (let s = 22; s < total; s += 8) {
  const q = sample(s),
    side = roll() > 0.5 ? 1 : -1;
  const p = offset(s, side * (width(s) + 3.4));
  if (!nearJunction(q.x, q.z) && clear(p.x, p.z, 1.3)) {
    trees.push({ ...p, size: 6 + roll() * 4, palm: roll() < 0.27 });
    add(p.x, p.z, 1.6);
  }
}
export const colour: Record<Surface, string> = {
  tar: '#605c57',
  worn: '#847263',
  sand: '#dfb179',
  laterite: '#c77a49',
  footpath: '#d4a165',
};
