import { type Batch, cube, disc, plant, stone } from '../street';
import { sedan } from './bridges';
import { streets } from './route';
import { clear } from './land';
type Tile = (x: number, z: number, a?: number) => Batch;
const slate = '#284353',
  ivory = '#efe0c7',
  aqua = '#4db3b8',
  gold = '#efac36';
export function finish(g: CanvasRenderingContext2D) {
  // The asphalt texture covers private drives at the three lowered kerbs.
  g.fillStyle = '#1a243474';
  g.fillRect(6090, 3298, 580, 19);
  g.fillRect(7463, 3690, 19, 610);
  g.fillStyle = '#b7a98e';
  g.fillRect(6388, 3500, 32, 94);
  g.fillRect(7874, 3970, 92, 18);
  g.fillStyle = '#636367';
  g.fillRect(7910, 3974, 20, 22);
  g.beginPath();
  g.moveTo(6378, 3519.5);
  g.lineTo(6390, 3519.5);
  g.arcTo(6396, 3519.5, 6396, 3530, 6);
  g.lineTo(6396, 3572);
  g.arcTo(6396, 3579.5, 6386, 3579.5, 7.5);
  g.lineTo(6382, 3579.5);
  g.lineWidth = 9;
  g.strokeStyle = '#676667';
  g.stroke();
  g.fillRect(6397, 3522, 5, 43);
  g.fillStyle = '#c9b699';
  g.fillRect(6402, 3524, 13, 48);
  g.strokeStyle = '#e9d9b6';
  g.lineWidth = 0.31;
  for (let z = 3501; z < 3593; z += 3) {
    g.beginPath();
    g.moveTo(6402, z);
    g.lineTo(6414, z);
    g.stroke();
  }
}
export function forecourt(tile: Tile) {
  const b = tile(6400, 3525);
  for (let j = 0; j < 7; j++) {
    if (j !== 3 && j !== 5) sedan(b, 0, 0.04, j * 6, j % 2 ? 1 : 0);
    b.add(0, 0.036, 2.94 + j * 6, 3.42, 0.023, 0.1, ivory);
  }
  for (const [x, z] of [
    [6389, 3549],
    [6409, 3513],
    [6409, 3582],
  ] as const) {
    const b = tile(x, z);
    const isMall = x === 6389;
    b.add(0, 0.21, 0, 6.6, 0.44, 21, ivory);
    b.add(0, 0.47, 0, 5.9, 0.18, 20.3, isMall ? aqua : '#47904b');
    if (isMall) {
      for (let i = -2; i <= 2; i++) {
        b.add(0, 1.7 + i * 0.45, i * 1.5, 1.54, 3 + i * 0.94, 0.98, gold, cube, 0, 0.17);
        b.add(0, 3.2 + i * 0.92, i * 1.5, 1.65, 0.15, 1.05, ivory);
      }
    } else for (const s of [-1, 1]) plant(b, 0, 6 * s, 1.47, true);
    for (const side of [-1, 1]) {
      b.add(0, 0.63, 9.5 * side, 6.4, 0.77, 2.01, '#287147');
      for (let i = -2; i < 3; i++)
        b.add(i, 0.99, 9.5 * side, 1.24, 0.42, 1.14, i % 2 ? '#f6bc3e' : '#bf4846', stone);
    }
  }
  const sign = tile(6403, 3520, Math.PI);
  sign.add(0, 1.65, 0, 0.14, 3.4, 0.14, slate);
  sign.sign('KSE   •   TAXI', 0, 3.14, 0.11, 4.8, 0.89, slate);
  for (let i = 0; i < 11; i++) {
    const x = 6404 + (i % 3) * 2.09,
      z = 3524 + i * 3.8;
    const b = tile(x, z, i * 2.64);
    const coat = [slate, '#684940', '#704565', ivory][i % 4]!;
    for (const s of [-1, 1]) {
      b.add(s * 0.113, 0.41, 0, 0.153, 0.8, 0.22, slate);
      b.add(s * 0.26, 1.08, 0, 0.13, 0.62, 0.2, coat);
    }
    b.add(0, 1.13, 0, 0.44, 0.69, 0.32, coat);
    b.add(0, 1.62, 0, 0.32, 0.39, 0.34, '#78452c', disc);
    b.add(0, 1.79, 0, 0.35, 0.16, 0.38, '#2f211b', disc);
    b.add(0.34, 0.62, 0, 0.17, 0.36, 0.52, '#604632');
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 4; j++) {
      const b = tile(7920 + s * (14 + j * 8), 3982);
      sedan(b, 0, 0.01, 0, j + 1);
      for (const k of [-1, 1]) b.add(k * 2.29, 0.03, 0, 0.15, 0.05, 6, ivory);
    }
}
export function landscape(tile: Tile) {
  for (const r of streets) {
    const entry = ['East Entry', 'West Entry', 'East Exit', 'West Exit'].includes(r.name);
    if (!entry && r.name !== 'Park Lane' && r.name !== 'Eastern Ring' && r.name !== 'Exchange Road') continue;
    for (let i = 6; i < r.v.length - 6; i += 5) {
      const [x, z] = r.v[i]!,
        [a, c] = r.v[i + 1]!;
      const yaw = Math.atan2(a - x, c - z);
      for (const side of [-1, 1]) {
        const d = (r.w / 2 + 6.8) * side,
          X = x + Math.cos(yaw) * d,
          Z = z - Math.sin(yaw) * d;
        if (!clear(X, Z, 2.3)) continue;
        const b = tile(X, Z, yaw);
        if (entry) {
          b.add(0, 0.52, 0, 2.6, 1.08, 13, '#47763f');
          for (const side of [-1, 1])
            b.add(0, 1.14, side * 3.5, 1.58, 0.77, 6.1, i % 2 ? '#b5b548' : '#c56642', stone);
          if (i % 2) {
            b.add(-side * 1.86, 4, 0, 0.24, 8, 0.24, slate);
            b.add(-side * 3.57, 8, 0, 3.79, 0.22, 0.31, slate);
            b.add(-side * 5, 8, 0, 1.4, 0.27, 0.63, ivory);
          }
        }
        plant(b, 0, 0, i % 2 ? 1.34 : 1.67, i % 3 !== 0);
      }
    }
  }
}
