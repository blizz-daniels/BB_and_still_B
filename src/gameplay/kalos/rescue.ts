import { stationAt, type Station } from '../../world/emergency';
import { cube, disc, pole, stone, type Batch } from './street';
import { elevation } from './roads';

const bone = '#fff2db',
  steel = '#294151',
  navy = '#123e6f',
  gold = '#ffc454',
  red = '#be382f',
  green = '#077364',
  glass = '#295565',
  dark = '#202831',
  wood = '#81472c';

// Park within the plot, behind the pavement. Narrow firehouses keep the engine nose just outside the bay.
function vehicle({ add, sign }: Batch, x: number, z: number, kind: string, ladder = false) {
  const engine = kind === 'fire',
    ambulance = kind === 'hospital',
    w = engine ? 2.46 : 2.09,
    L = engine ? 7.4 : ambulance ? 5.33 : 4.58;
  const color = engine ? red : ambulance ? bone : navy;
  const y = 0.17,
    h = engine ? 2.96 : ambulance ? 2.45 : 1.76;
  const front = z + L / 2;
  add(x, y + 0.76, z, w, 0.89, L, color);
  add(x, y + 0.55, z, w + 0.05, 0.23, L + 0.08, steel);
  add(x, y + 1.24, z, w + 0.05, 0.21, L + 0.04, engine ? gold : ambulance ? green : bone);
  const cab = engine ? 2.37 : ambulance ? 1.85 : 3.03,
    cz = front - cab * 0.5 - (engine ? 0 : 0.73);
  add(x, y + h * 0.5 + 0.65, cz, w - 0.1, h - 1.18, cab, glass);
  add(x, y + h, cz, w, 0.16, cab + 0.05, color);
  if (engine || ambulance) {
    add(x, y + h * 0.5 + 0.61, z - cab * 0.5, w, h - 1.2, L - cab - 0.12, color);
    for (const side of [-1, 1]) {
      const edge = x + side * (w / 2 + 0.023);
      if (engine)
        for (let k = 0; k < 3; k++) {
          const dz = z - cab * 0.5 + 1.52 * (k - 1);
          add(edge, 2.16, dz, 0.07, 1.45, 1.34, '#98a4a8');
          for (let t = 0; t < 6; t++) add(edge + 0.05 * side, 1.59 + t * 0.215, dz, 0.06, 0.041, 1.31, steel);
        }
      else {
        add(edge, 2.09, z - 1.04, 0.1, 0.24, 0.92, green);
        add(edge, 2.09, z - 1.04, 0.11, 0.91, 0.24, green);
      }
    }
  }
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) {
      const ax = x + s * w * 0.48,
        az = z + t * L * 0.32;
      add(ax, y + 0.43, az, 0.89, 0.29, 0.89, dark, disc, 0, Math.PI / 2);
      add(ax + s * 0.157, y + 0.43, az, 0.48, 0.079, 0.48, '#b2bcc2', disc, 0, Math.PI / 2);
    }
    add(x + s * 0.73, 1.06, front + 0.065, 0.42, 0.26, 0.13, bone);
    add(x + s * 0.46, h + 0.43, cz, 0.78, 0.26, 0.38, s < 0 ? '#ef4738' : '#2096eb');
    add(x + s * (w / 2 + 0.06), 1.66, front - 0.67, 0.24, 0.26, 0.23, dark);
  }
  add(x, h + 0.3, cz, 1.83, 0.14, 0.49, steel);
  add(x, 0.94, front + 0.02, 0.95, 0.35, 0.15, dark);
  sign(
    engine ? 'FIRE' : ambulance ? 'MEDIC' : 'POLICE',
    x,
    1.31,
    front + 0.09,
    1.48,
    0.34,
    engine ? red : ambulance ? green : navy,
  );
  if (engine) {
    for (const s of [-1, 1]) add(x + s * 0.47, h + 0.39, z - 1, 0.12, ladder ? 0.64 : 0.22, L - 0.72, bone);
    for (let j = 0; j < 15; j++) add(x, h + 0.4, z - 4.06 + j * 0.44, 1, 0.09, 0.085, steel);
    if (ladder) add(x, h + 0.55, z + 2.01, 1.37, 0.69, 1.22, red);
  }
}
function mast(b: Batch, x: number, y: number, z: number) {
  b.add(x, y + 4, z, 0.21, 8, 0.21, steel, pole);
  for (const h of [4.5, 6.2]) {
    b.add(x, y + h, z, 2.2, 0.12, 0.11, bone);
    for (const side of [-1, 1]) b.add(x + side * 0.94, y + h + 0.31, z, 0.11, 1.2, 0.11, steel);
  }
  b.add(x, y + 8, z, 0.24, 0.32, 0.24, red, disc);
}
function watch(b: Batch, p: Station) {
  const { add, sign } = b,
    f = p.d * 0.5 - 1.8;
  add(0, 1.56, -1, p.w - 1, 3.24, p.d - 1.6, '#d2945e');
  add(0, 0.19, f + 1.4, p.w, 0.28, 3.42, '#b77c51');
  for (let s of [-1, 1]) {
    add(3.27 * s, 1.68, f + 0.05, 2.71, 1.4, 0.12, glass);
    for (let j = -3; j <= 3; j++) add(3.27 * s + j * 0.38, 1.68, f + 0.14, 0.065, 1.4, 0.12, bone);
    for (let i = 1; i <= 2; i++) add(s * i * 2.74, 1.68, f + 2.43, 0.23, 3.24, 0.21, wood);
  }
  add(0, 1.31, f + 0.15, 1.72, 2.5, 0.14, wood);
  for (let k = -3; k <= 3; k++) add(k * 0.221, 1.31, f + 0.26, 0.02, 2.41, 0.04, dark);
  for (let j = -13; j <= 13; j++) add(j * 0.52, 3.39, 0.7, 0.55, 0.24, 14.28, j % 3 ? '#87392b' : '#ac5337');
  add(0, 3.41, f + 2.95, 13.94, 0.43, 0.32, wood);
  sign('OWU  VIGILANTE  HQ', 0, 3.4, f + 3.14, 7.79, 1.24, '#563320');
  add(-3.79, 1.84, f + 1.85, 2.69, 1.72, 0.17, wood);
  sign('COMMUNITY NOTICE', -3.79, 2.41, f + 1.96, 2.44, 0.38, green);
  for (let i = 0; i < 4; i++)
    add(
      -4.6 + i * 0.56,
      1.69,
      f + 1.99,
      0.46,
      0.66 + (i % 2) * 0.24,
      0.034,
      i % 2 ? bone : gold,
      cube,
      0,
      0.1 * i,
    );
  add(3.1, 0.78, f + 1.1, 3.38, 0.18, 0.76, wood);
  for (const x of [1.91, 4.26]) add(x, 0.54, f + 1.1, 0.21, 0.47, 0.65, wood);
  mast(b, 4.78, 3.4, -3);
  for (let i = 0; i < 2; i++) {
    const x = 2.6 + i * 1.49,
      z = f + 4.57;
    for (const end of [-1, 1]) {
      add(x, 0.53, z + end * 0.77, 0.74, 0.19, 0.74, dark, disc, 0, 1.571);
      add(x, 0.53, z + end * 0.77, 0.47, 0.22, 0.47, '#8b9394', disc, 0, 1.571);
    }
    add(x, 0.84, z, 0.35, 0.41, 1.46, i ? navy : green);
    add(x, 1.08, z - 0.29, 0.45, 0.19, 0.92, dark);
    add(x, 1.1, z + 0.64, 0.09, 0.99, 0.12, steel);
    add(x, 1.47, z + 0.64, 0.99, 0.09, 0.1, steel);
    add(x, 1.29, z + 0.78, 0.31, 0.31, 0.23, bone);
  }
}
export function station(b: Batch, x: number, z: number) {
  const p = stationAt(x, z);
  if (!p || p.property) return false;
  const { add, sign } = b,
    { kind, w, d, gap, area } = p;
  const fire = kind === 'fire',
    police = kind === 'police',
    hospital = kind === 'hospital',
    village = area === 5;
  const accent = fire ? red : police ? navy : green;
  const wall = village ? '#f2c58a' : area === 2 ? '#e0bd94' : area === 4 ? '#ded6c3' : '#f0e7d5';
  const f = d * 0.5,
    limit = f + gap - 0.62,
    frontage = gap + 1;
  add(0, -0.49, 0, w, 1.24, d, '#928671');
  // The apron falls away to the original carriageway on the ridge.
  const y = elevation(x + Math.sin(p.yaw) * limit, z + Math.cos(p.yaw) * limit) - elevation(x, z);
  for (let i = 0; i < 12; i++) {
    const rise = y * Math.max(0, (i - 4) / 7);
    add(
      0,
      rise - 0.176,
      f - 1 + (frontage * (i + 0.5)) / 12,
      w,
      0.62,
      frontage / 12 + 0.016,
      village ? '#bb956b' : '#b3a994',
    );
  }
  if (kind === 'watch') {
    watch(b, p);
    return true;
  }
  const n = village ? 1 : fire ? 2 : police ? (area >= 6 ? 4 : 2) : [0, 4, 3, 6, 3, 1, 5, 7, 4][area]!;
  const h = n * 3.65 + 1,
    front = f - (village ? 1.95 : fire ? 1.2 : 1);
  const bays = fire ? (w >= 24 ? 3 : 2) : 0;
  add(0, h / 2 - 0.42, (front - f) / 2, w - 0.38, h + 0.93, front + f, wall);
  for (let j = 0; j < n; j++) {
    const base = j * 3.65 + (j ? 1 : 0);
    if (j || !fire) {
      const count = Math.max(4, Math.floor(w / 3.54));
      for (let i = 0; i < count; i++) {
        const a = w * ((i + 0.5) / count - 0.5);
        if (!j && Math.abs(a) < 2.25) continue;
        add(a, base + 1.82, front + 0.09, w / count - 0.71, 1.92, 0.16, glass);
        add(a, base + 1.82, front + 0.2, 0.13, 1.93, 0.12, wall);
        add(a, base + 2.91, front + 0.31, w / count - 0.42, 0.17, 0.74, accent);
      }
    }
    for (const side of [-1, 1]) {
      add(side * (w / 2 - 0.12), base + 1.86, -0.48, 0.19, 1.7, d * 0.76, glass);
      for (let k = -2; k <= 2; k++) add((side * w) / 2, base + 1.83, d * k * 0.18, 0.24, 1.95, 0.23, wall);
    }
    add(0, base + 3.59, (front - f) / 2, w + 0.48, 0.24, front + f + 0.48, accent);
  }
  add(0, h, (front - f) / 2, w + 0.65, 0.42, front + f + 0.8, accent);
  add(0, h + 0.21, (front - f) / 2, w - 0.55, 0.21, front + f - 0.27, '#877f75');
  if (village)
    for (let j = -1; j <= 1; j++)
      add(0, h + 0.52 - 0.18 * Math.abs(j), j * d * 0.33 - 0.77, w + 0.9, 0.28, d * 0.35, '#914834');
  else {
    add(-w * 0.25, h + 1.21, -d * 0.22, w * 0.27, 1.87, d * 0.28, wall);
    for (const k of [0, 1, 2]) add(-w * 0.25, h + 1.18, -d * 0.07 + k * 0.21, w * 0.21, 0.17, 0.22, steel);
  }
  const bar = fire ? 4.26 : 3.98;
  const size = Math.min(w - 0.72, Math.max(11.8, p.name.length * 0.91));
  add(0, bar, front + 0.54, w + 0.27, 1.29, 0.84, accent);
  sign(p.name, 0, bar, front + 0.98, size, 1.23, accent);
  add(0, bar + 0.71, front + 0.58, w + 0.34, 0.14, 1, police ? gold : bone);
  if (fire) {
    const step = Math.min(5.48, (w - 4.26) / bays);
    for (let j = 0; j < bays; j++) {
      const a = (j - (bays - 1) / 2) * step - 1.67;
      add(a, 1.94, front + 0.12, step - 0.38, 3.72, 0.19, dark);
      if (!j) vehicle(b, a, front + 3.85, kind, area === 7);
      else {
        for (let t = 0; t < 12; t++)
          add(
            a,
            0.38 + t * 0.271,
            front + 0.26,
            step - 0.48,
            0.239,
            0.15,
            t === 6 || t === 7 ? glass : '#a9b0af',
          );
      }
      for (const s of [-1, 1]) add(a + s * step * 0.48, 1.91, front + 0.27, 0.24, 3.5, 0.42, red);
      sign('BAY   0' + (j + 1), a, 3.29, front + 0.44, 2.35, 0.42, red);
    }
    const tower = w * 0.5 - 2;
    add(tower, h * 0.62, -0.9, 3.73, h * 1.26, d * 0.65, red);
    for (let j = 0; j < 4; j++) add(tower, 2.7 + j * 2.21, d * 0.325 - 0.83, 2.43, 1.03, 0.26, steel);
    add(tower, 1.26 * h, -0.9, 4.38, 0.35, d * 0.68, bone);
    add(w / 2 - 2, 1.54, front + 0.12, 1.77, 2.85, 0.18, glass);
    if (area === 4 || village) add(w * 0.21, h + 1.39, -d * 0.23, 3.34, 2.28, 3.34, '#637b82', disc);
    if (area === 4) vehicle(b, 4.96, front + 4.05, kind);
  } else {
    const door = police ? 3.43 : 4.2;
    add(0, 1.67, front + 0.21, door, 3.14, 0.32, glass);
    for (const k of [-1, 0, 1]) add(k * door * 0.48, 1.61, front + 0.43, 0.12, 3, 0.11, bone);
    const over = Math.min(gap - 1.5, hospital ? 5.6 : 3.35);
    add(0, 3.03, front + over * 0.5, door + 1.48, 0.29, over, accent);
    for (const s of [-1, 1]) add(s * (door * 0.5 + 0.48), 1.54, front + over - 0.21, 0.21, 2.95, 0.22, steel);
    sign(
      hospital ? 'EMERGENCY' : 'PUBLIC DESK',
      0,
      3.11,
      front + over + 0.05,
      door + 0.73,
      0.66,
      hospital ? '#ad4128' : navy,
    );
    if (hospital) {
      add(0, h + 0.99, front - 0.18, 3.38, 3.32, 0.36, green);
      add(0, h + 1, front + 0.06, 0.74, 2.55, 0.23, bone);
      add(0, h + 1, front + 0.07, 2.55, 0.74, 0.23, bone);
      if (!village) {
        add(
          w * 0.24,
          h + 0.4,
          -0.5,
          Math.min(w * 0.37, d * 0.64),
          0.2,
          Math.min(w * 0.37, d * 0.64),
          green,
          disc,
        );
        for (let a of [-1, 1]) add(w * 0.24 + a * 0.93, h + 0.53, -0.5, 0.38, 0.08, 2.93, bone);
        add(w * 0.24, h + 0.53, -0.5, 2.17, 0.08, 0.34, bone);
      }
    } else {
      mast(b, 0.33 * w, h, -d * 0.21);
      add(0, h + 0.8, front - 0.35, 2.4, 2.4, 0.34, navy, cube, 0, 0.785);
      add(0, h + 0.8, front - 0.14, 1.22, 1.22, 0.15, gold, cube, 0, 0.785);
      add(w * 0.41, 3.63, front + 2, 0.12, 7.3, 0.12, steel, pole);
      for (let i = 0; i < 3; i++)
        add(w * 0.41 - 0.41 - i * 0.7, 6.53, front + 2, 0.71, 1.27, 0.07, i === 1 ? bone : green);
    }
    vehicle(b, -w * 0.314, front + 3.29, kind);
    if (w >= 24 && gap >= 9) vehicle(b, -w * 0.314 + 3.41, front + 3.42, kind);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (w * 0.5 - 1.18 - j * 0.93);
      add(x, 0.61, limit - 0.64, 0.22, 0.95, 0.22, steel, disc);
      add(x, 0.83, limit - 0.64, 0.23, 0.25, 0.23, gold, disc);
    }
    if (gap > 10) {
      add(s * (w * 0.5 - 0.93), 0.41, f + 3.51, 1.6, 0.72, 6, bone);
      for (let k = 0; k < 4; k++)
        add(s * (w * 0.5 - 0.93), 0.98, f + 1.2 + k * 1.51, 1.62, 1.21, 1.9, '#518243', stone);
    }
  }
  return true;
}
