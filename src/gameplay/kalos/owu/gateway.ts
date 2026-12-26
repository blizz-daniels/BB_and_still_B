import * as T from 'three';
import { cube, crown, type Batch } from '../street';
import { gatewayStation, villageName, villageTitle } from './identity.ts';
import { sample } from './route.ts';

// Paint both faces as a single piece of signwork to preserve the type hierarchy.
function signboard() {
  const panel = document.createElement('canvas');
  panel.width = 2048;
  panel.height = 448;
  const c = panel.getContext('2d')!;
  const gold = '#ffcc62',
    ivory = '#fff3cb';
  const patina = c.createLinearGradient(0, 0, 0, 448);
  patina.addColorStop(0, '#105348');
  patina.addColorStop(1, '#052e30');
  c.fillStyle = patina;
  c.fillRect(0, 0, 2048, 448);
  c.strokeStyle = gold;
  c.lineWidth = 7;
  c.strokeRect(12, 12, 2024, 424);
  c.lineWidth = 2;
  c.strokeRect(26, 26, 1996, 396);
  for (const x of [151, 1897]) {
    c.save();
    c.translate(x, 224);
    c.rotate(Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.fillStyle = i % 2 ? gold : ivory;
      c.beginPath();
      c.moveTo(7, 7);
      c.lineTo(78, 13);
      c.lineTo(95, 95);
      c.lineTo(13, 78);
      c.fill();
      c.fillStyle = '#af492b';
      c.fillRect(35, 35, 32, 32);
    }
    c.restore();
  }
  c.textAlign = 'center';
  c.fillStyle = gold;
  c.font = 'bold 58px sans-serif';
  c.letterSpacing = '13px';
  c.fillText('WELCOME TO', 1030, 94);
  c.fillRect(435, 70, 235, 5);
  c.fillRect(1378, 70, 235, 5);
  c.font = 'bold 217px Georgia, serif';
  c.letterSpacing = '10px';
  c.fillStyle = ivory;
  c.fillText(villageName.toUpperCase(), 1029, 289, 1450);
  c.font = 'bold 77px sans-serif';
  c.letterSpacing = '7px';
  c.fillStyle = gold;
  c.fillText(villageTitle.toUpperCase(), 1027, 390, 1500);
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshBasicMaterial({ map });
}
export function gateway(scene: T.Scene, arch: Batch) {
  const clay = '#a44729',
    gold = '#e5a747',
    lime = '#ffe4a8',
    teal = '#11453d';
  for (const side of [-1, 1]) {
    const x = side * 7;
    arch.add(x, 3.9, 0, 1.28, 7.8, 1.46, clay);
    arch.add(x, 0.53, 0, 1.78, 1.06, 1.93, teal);
    arch.add(x, 1.12, 0, 1.55, 0.16, 1.67, gold);
    for (let i = 0; i < 4; i++)
      for (const face of [-1, 1]) {
        arch.add(x, 1.82 + i * 0.95, 0.74 * face, 0.68, 0.68, 0.08, lime, cube, 0, Math.PI / 4);
        arch.add(x, 1.82 + i * 0.95, 0.8 * face, 0.35, 0.35, 0.08, teal, cube, 0, Math.PI / 4);
      }
    arch.add(x, 5.1, 0, 1.61, 0.27, 1.76, gold);
    arch.add(x, 8.24, 0, 1.78, 0.32, 1.86, lime);
    arch.add(x, 8.86, 0, 1.05, 1.11, 1.05, teal, crown);
  }
  arch.add(0, 6.67, 0, 13.52, 2.94, 1.52, teal);
  arch.add(0, 8.26, 0, 14.2, 0.19, 1.96, clay);
  const p = sample(gatewayStation),
    mat = signboard(),
    geometry = new T.PlaneGeometry(13.45, 2.94);
  for (const side of [-1, 1]) {
    const face = new T.Mesh(geometry, mat);
    face.rotation.y = p.yaw + (side === 1 ? 0 : Math.PI);
    face.position.set(p.x + side * Math.sin(p.yaw) * 0.78, 6.67, p.z + side * Math.cos(p.yaw) * 0.78);
    scene.add(face);
  }
}
