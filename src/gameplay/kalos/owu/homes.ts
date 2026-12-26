import {exterior} from '../models/facades';
import * as T from 'three';
import { cube, stone, crown, disc, pole, type Batch } from '../street';
import type { Lot } from './land';
const walls = [
  '#e5b076',
  '#f6d8a1',
  '#cd8658',
  '#80ac98',
  '#eedcb5',
  '#ccb08b',
  '#b6c4b0',
  '#eaad69',
  '#e6c4ac',
];
const trims = ['#157468', '#97462b', '#275966', '#a75130', '#627a5f', '#335c7e'];
const metal = ['#89543e', '#93523a', '#738284', '#9d6546', '#788984', '#884437', '#9b9381', '#528285'];
const chalk = '#ffedc9',
  wood = '#70432e',
  shade = '#362f2a',
  iron = '#373b38',
  blue = '#20545a';
const gable = new T.CylinderGeometry(0.5, 0.5, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI);
function zinc(b: Batch, y: number, w: number, d: number, k: number, newer = false) {
  const { add } = b,
    angle = 0.24,
    col = newer ? trims[k % 6]! : metal[k % 7]!;
  const rise = Math.tan(angle) * w * 0.5;
  add(0, y + rise * 0.29, 0, w * 1.13, rise * 1.32, d * 0.978, wood, gable);
  for (const s of [-1, 1]) {
    add(s * w * 0.25, y + rise * 0.5, 0, w * 0.525, 0.18, d, col, cube, 0, -s * angle);
    for (let i = 0; i < d; i += 0.59) {
      let c = i > 0 && (k + Math.floor(i * 7)) % 9 === 0 && !newer ? '#a55b39' : col;
      add(s * w * 0.25, y + rise * 0.5 + 0.1, i - d / 2, w * 0.525, 0.055, 0.11, c, cube, 0, -s * angle);
    }
    add(s * w * 0.25, y + rise * 0.5, d / 2, w * 0.53, 0.22, 0.14, chalk, cube, 0, -s * angle);
  }
  add(0, y + rise + 0.04, 0, 0.24, 0.16, d + 0.16, col);
}
function shutter(b: Batch, x: number, y: number, z: number, c: string) {
  const { add } = b;
  add(x, y, z, 1.45, 1.41, 0.14, shade);
  add(x, y - 0.75, z, 1.72, 0.14, 0.3, chalk);
  for (let s of [-1, 1]) add(x + s * 0.98, y, z + 0.09, 0.68, 1.5, 0.125, c, cube, -s * 0.42);
  for (let i = -2; i <= 2; i++) add(x + i * 0.26, y, z + 0.11, 0.045, 1.4, 0.05, iron);
  add(x, y + 0.73, z + 0.06, 1.7, 0.12, 0.29, c);
}
function veranda(b: Batch, w: number, z: number, h: number, c: string, k: number) {
  const { add } = b;
  add(0, 0.17, z + 1, w, 0.34, 2.45, '#b59f82');
  add(0, 0.09, z + 2.38, 2.4, 0.18, 0.6, '#cabc9f');
  add(0, h, z + 0.94, w + 0.55, 0.2, 2.95, c);
  const n = Math.ceil((w - 0.6) / 3.7);
  for (let i = 0; i <= n; i++) {
    let x = (i / n - 0.5) * (w - 0.62);
    add(x, h / 2, z + 1.93, 0.22, h, 0.22, k % 2 ? chalk : c);
    add(x, 0.53, z + 1.93, 0.44, 0.97, 0.44, c);
    add(x, h - 0.3, z + 1.93, 0.7, 0.13, 0.15, chalk, cube, 0, (i === 0 ? 1 : -1) * 0.58);
  }
  for (let i = 0; i < w - 0.55; i += 0.65)
    add(i - w / 2 + 0.45, h - 0.14, z + 2.4, 0.5, 0.31, 0.08, i % 2 < 1 ? c : chalk, cube, 0, Math.PI / 4);
}
function buildingSite(b: Batch, w: number, d: number, k: number) {
  const { add } = b;
  // Paired trestles and timber staging along the incomplete wall.
  for(const dx of [-1,1]){
    for(const dz of [-1,1])add(dx*1.38,1.17,-d*.5+1+dz*.38,.096,2.26,.11,wood);
    add(dx*1.38,2.28,-d*.5+1,.13,.14,1.14,wood);
  }
  for(const n of [-1,0,1])add(0,2.4,-d*.5+1+n*.29,3.77,.09,.27,n?wood:'#bc8653');
  add(0, 0.21, 0, w, 0.42, d, '#96785b');
  for (let s of [-1, 1])
    for (let t of [-1, 0, 1]) {
      add(t * (w / 2 - 0.14), 2.36, s * (d / 2 - 0.12), 0.28, 4.7, 0.28, '#af9d81');
      for (let m of [-1, 1])
        add(t * (w / 2 - 0.14) + m * 0.074, 5.04, s * (d / 2 - 0.12), 0.035, 1.65, 0.035, wood, pole);
    }
  add(0, 1.72, -d / 2, w, 3, 0.22, '#a49a88');
  add(-w / 2, 1.44, 0, 0.2, 2.5, d, '#beb399');
  add(w / 2, 0.72, 0, 0.2, 1.08, d, '#b8ad96');
  for (let i = 0; i < 9; i++) {
    add(-w / 2, 0.46 + i * 0.28, 0, 0.24, 0.026, d, '#837760');
    add(0, 0.46 + i * 0.28, -d / 2, w, 0.027, 0.24, '#837760');
    add(-w / 2 + 1.09, 0.46 + i * 0.28, d / 2, 2.3, 0.26, 0.25, i % 3 ? '#968e7c' : '#afa791');
  }
  if (k % 2) add(0, 3.45, 0, w + 0.2, 0.3, d + 0.2, '#9e9078');
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 5; j++)
      add(
        -4 + i * 0.51 + (j % 2) * 0.09,
        0.17 + j * 0.26,
        d / 2 + 2,
        0.48,
        0.245,
        0.65,
        j % 2 ? '#a6a193' : '#b8ab94',
      );
  add(3, 0.1, d / 2 + 2, 4.3, 2, 3.6, '#ce8d49', stone);
  for (let i = -1; i <= 1; i++) add(i * 0.36, 0.18, d / 2 + 3, 0.21, 0.26, 4.3, wood, cube, 1.49);
}
export function market(b: Batch, k: number) {
  const { add } = b,
    c = trims[k % 6]!;
  for (let i of [-1, 1]) for (let j of [-1, 1]) add(i * 1.89, 1.32, j * 1.22, 0.095, 2.65, 0.095, wood);
  for (let i = 0; i < 9; i++) {
    add((i - 4) * 0.5, 2.67, 0, 0.5, 0.1, 3.7, i % 2 ? chalk : c);
    add((i - 4) * 0.5, 2.47, 1.79, 0.5, 0.39, 0.11, i % 2 ? chalk : c);
  }
  add(0,1.89,-1.23,3.78,.089,.11,wood);
  for(let j=-2;j<=2;j++){
    add(j*.67,1.49,-1.19,.023,.78,.024,wood);
    for(let n=0;n<3;n++)add(j*.67,1.32-n*.16,-1.15,.19,.26,.15,j%2?'#d19937':'#bf4e24',crown);
  }
  add(0, 0.79, 0.9, 3.9, 0.17, 1.45, wood);
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.72;
    add(x, 0.45, 1, 0.15, 0.84, 0.23, wood);
    add(x, 0.98, 0.94, 0.68, 0.23, 0.68, '#a57343', disc);
    for (let j = 0; j < 8; j++)
      add(
        x + Math.sin(j * 2.4) * 0.21,
        1.11 + 0.028 * j,
        0.94 + Math.cos(j * 2.4) * 0.22,
        0.25,
        0.21,
        0.24,
        ['#ce3521', '#f7b431', '#749534', '#a64820'][(k + i + 6) % 4]!,
        stone,
      );
  }
  for (let j = 0; j < 3; j++) add(-1.64, 0.32 + j * 0.45, -0.9, 0.86, 0.66, 0.69, '#d2af75', crown);
}
export function house(b: Batch, p: Lot) {
  const { kind, k, w, d, name } = p,
    { add, sign } = b;
  if (kind === 'market') return market(b, k);
  if (kind === 'works') return buildingSite(b, w, d, k);
  const col = walls[k % 9]!,
    trim = trims[k % 6]!,
    large = kind === 'school' || kind === 'hall',
    shop = kind === 'shop',
    two = kind === 'duplex',
    yard = kind === 'yard';
  const h = large ? 4.9 : kind === 'factory' ? 7.8 : two ? 6.7 : 3.4,
    z = d / 2;
  exterior(b,w,d,h,k,kind==='factory'?'port':'owu');
  add(0, h / 2, 0, w, h, d, col);
  add(0, 0.42, 0, w + 0.09, 0.85, d + 0.09, trim);
  if (kind === 'factory') {
    add(0, h, 0, w + 1, 0.45, d + 1, blue);
    for (let x of [-7, 0, 7]) add(x, 2.8, z, 5, 5.5, 0.1, '#627275');
    sign(name, 0, h - 1, z + 0.12, 11, 1.35, blue);
    return;
  }
  if (kind === 'shed') {
    zinc(b, h, w + 1, d + 1, k);
    add(0, 1.18, z, 2.3, 2.36, 0.1, wood);
    for (let i = 0; i < 6; i++) add(i - 3, 0.47, z + 1, 0.99, 0.88, 0.93, '#dda76a', crown);
    return;
  }
  if (two) {
    add(0, h, 0, w + 0.26, 0.6, d + 0.27, chalk);
    add(0, h + 0.39, 0, w, 0.28, d, trim);
    add(0, 3.42, z + 0.64, w + 0.45, 0.33, 2.35, chalk);
    add(0, 4.26, z + 1.79, w, 0.1, 0.08, iron);
    for (let i = -7; i <= 7; i++) add(i, 3.93, z + 1.79, 0.075, 0.68, 0.08, iron);
    for (let t of [-1, 1]) {
      add(t * 6.4, 3.33, z + 1.43, 0.49, 6.65, 0.49, trim);
      add(t * 4.7, 5.02, z, 2.45, 1.96, 0.15, '#365368');
      add(t * 4.7, 5.02, z + 0.11, 0.08, 1.97, 0.06, chalk);
    }
    add(0, 4.8, z, 1.8, 2.45, 0.16, wood);
    add(-4, 7.68, -3, 2.1, 1.96, 2.1, '#272c2c', disc);
  } else zinc(b, h, w + 1, d + 1.34, k, large);
  const prof = large ? '#216864' : trim;
  veranda(b, w, z, large ? 3.7 : 2.86, prof, k);
  if (shop) {
    for (let i = -1; i <= 1; i++) {
      add(i * 3.32, 1.44, z, 2.98, 2.58, 0.13, i === 0 ? shade : trim);
      for (let j = 0; j < 6; j++)
        add(i * 3.32, 0.55 + j * 0.36, z + 0.1, 2.94, 0.045, 0.09, i === 0 ? wood : iron);
    }
    sign(name, 0, 3.23, z + 2.45, w * 0.88, 1.11, prof);
    for (let j = 0; j < 4; j++)
      add(3, 0.46 + j * 0.3, z + 0.8, 1.24, 0.27, 0.8, j % 2 ? '#f1b428' : '#ba5437');
  } else {
    add(0, 1.35, z, large ? 3 : 1.42, 2.68, 0.15, wood);
    add(0.39, 1.21, z + 0.11, 0.1, 0.28, 0.1, '#de9d45');
    for (let s of [-1, 1]) {
      for (let i = 0; i < (large ? 4 : 1); i++) shutter(b, s * (3.7 + i * 3.28), 1.77, z + 0.04, prof);
      for (let i of [-0.26, 0.23]) {
        add(s * w * 0.5, 1.77, d * i, 0.13, 1.3, 1.6, shade);
        add(s * (w * 0.5 + 0.12), 2.49, d * i, 0.45, 0.12, 1.96, trim);
      }
    }
    if (large) {
      sign(name, 0, 4.36, z + 2.46, 17, 1.53, prof);
      for (let i = -9; i <= 9; i++) add(i * 1.47, 3.24, z + 0.16, 0.54, 0.54, 0.11, prof, cube, 0, 0.785);
      for (let i of [-1, 1]) {
        add(i * 8, 0.72, z + 1.1, 4, 0.12, 0.45, wood);
        for (let t of [-1, 1]) add(i * 8 + t * 1.6, 0.36, z + 1.1, 0.14, 0.72, 0.4, wood);
      }
    }
  }
  if (kind === 'potter') {
    sign(name, 0, 3.09, z + 2.48, 7, 0.87, wood);
    for (let i = 0; i < 8; i++) {
      let x = i * 1.27 - 4;
      add(x, 0.47, z + 3, 0.92, 1.12, 0.92, '#ae512d', crown);
      add(x, 0.96, z + 3, 0.53, 0.25, 0.53, '#d5854c', disc);
      add(x, 1.09, z + 3, 0.41, 0.02, 0.41, shade, disc);
    }
  }
  if (large || shop || kind === 'potter') return;
  // Rain marks at the skirting, a meter box, and an address tile by the entrance.
  if (!two) {
    for (let j = 0; j < 8; j++) {
      const a = ((k * 17 + j * 29) % 117) / 10 - 5.85;
      add(
        a,
        0.83,
        z + 0.058,
        0.21 + (j % 4) * 0.12,
        0.05 + ((j * k) % 7) * 0.054,
        0.026,
        trim,
        stone,
        0,
        0.18,
      );
    }
    add(1.44, 1.83, z + 0.16, 0.42, 0.53, 0.22, '#898676');
    add(1.44, 1.86, z + 0.29, 0.23, 0.14, 0.04, shade);
    add(1.44, 2.36, z + 0.18, 0.04, 0.61, 0.05, iron);
    add(-1.24, 2.08, z + 0.07, 0.44, 0.27, 0.07, blue);
  }
  if (yard || two || k % 4 === 1) {
    for (let s of [-1, 1]) {
      add(s * w * 0.32, 0.64, z + 3.8, w * 0.37, 1.23, 0.23, trim);
      add(s * w * 0.5, 0.63, 2, 0.28, 1.22, d + 4, trim);
      add(s * w * 0.14, 0.98, z + 3.8, 0.41, 1.92, 0.41, col);
      add(s * w * 0.14, 2, z + 3.8, 0.5, 0.16, 0.5, chalk);
    }
    if (two) for (let j = -6; j <= 6; j++) add(j * 0.31, 0.84, z + 3.8, 0.26, 1.63, 0.14, iron);
  }
  if (!two && k % 3) {
    for (let j of [-1, 1]) add(j * 2.3, 1.17, z + 2.72, 0.079, 2.34, 0.08, wood);
    add(0, 2.12, z + 2.72, 4.72, 0.035, 0.03, iron);
    for (let j = -2; j <= 2; j++)
      add(
        j * 0.82,
        1.69,
        z + 2.72,
        0.73,
        0.87 + (j % 2) * 0.18,
        0.048,
        ['#fff4cf', '#266789', '#f8bf40', '#ac3c35', '#88a893'][(j + k + 5) % 5]!,
        cube,
        j * 0.04,
        j * 0.036,
      );
  } else {
    add(-w * 0.34, 0.53, z + 1.1, 0.88, 1.04, 0.88, '#29768a', disc);
    add(-w * 0.34, 1.07, z + 1.1, 0.9, 0.08, 0.9, iron, disc);
  }
}
