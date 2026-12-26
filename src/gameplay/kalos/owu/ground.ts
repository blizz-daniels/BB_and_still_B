import * as T from 'three';
import { plots, trees, random, colour, nearJunction } from './land';
import { streets, offset, width } from './route';
import type { XY } from '../roads';

export const farms = Array.from({ length: 13 }, (_, i) => {
  let s = 1730 + i * 31;
  return { s, ...offset(s, (i % 3 === 1 ? -1 : 1) * 32) };
});
export function ground(scene: T.Scene) {
  const r = random(475),
    el = document.createElement('canvas');
  el.width = 4096;
  el.height = 3072;
  const c = el.getContext('2d', { willReadFrequently: true })!;
  c.scale(2, 2);
  c.translate(-3200, -5400);
  c.fillStyle = '#858344';
  c.fillRect(3200, 5400, 2048, 1536);
  function spot(x: number, z: number, w: number, d: number, ink: string, angle = 0) {
    c.fillStyle = ink;
    c.beginPath();
    c.ellipse(x, z, w, d, angle, 0, Math.PI * 2);
    c.fill();
  }
  function line(v: XY[], ink: string, w: number) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.beginPath();
    for (const [x, z] of v) c.lineTo(x, z);
    c.stroke();
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (let i = 0; i < 49000; i++) {
    const x = 3200 + r() * 2048,
      z = 5400 + r() * 1536,
      k = r() ** 4 * 50;
    spot(
      x,
      z,
      1 + k,
      2 + k * 0.76,
      r() < 0.47 ? '#345c292c' : r() < 0.43 ? '#b458283c' : '#ded66538',
      r() * 3,
    );
  }
  for (const p of farms) {
    c.save();
    c.translate(p.x, p.z);
    c.rotate(-p.yaw);
    c.fillStyle = '#8e522e';
    c.fillRect(-19, -12, 38, 24);
    for (let i = -11; i < 12; i += 2) {
      c.fillStyle = '#b57144';
      c.fillRect(-19, i, 38, 1.2);
    }
    c.restore();
  }
  for (const p of plots) {
    c.save();
    c.translate(p.x, p.z);
    c.rotate(-p.yaw);
    spot(0, 3, p.w * 0.88, p.d * 0.97, '#c3945e');
    c.fillStyle = '#c49a6d';
    c.fillRect(-p.w / 2 - 1, -p.d / 2 - 1, p.w + 2, p.d + 8);
    c.fillStyle = '#382f2575';
    c.fillRect(-p.w / 2, -p.d / 2 - 2, p.w + 3, p.d + 3);
    c.restore();
  }
  for (const p of trees) spot(p.x + 1.8, p.z - 1, p.size * 0.47, p.size * 0.34, '#27371d69');
  spot(4660, 5990, 75, 37, '#ce945d');
  // Paint the shared earth first. Tarmac and traffic wear are separate passes,
  // keeping every crossing open, including the unpaved fork at the hall.
  for (const { v, w } of streets) line(v, '#b47d47', w + 3.6);
  for (const { v, w, surface } of [...streets].reverse()) {
    const paved = surface === 'tar' || surface === 'worn';
    line(v, paved ? '#c7905e' : colour[surface], w + 1);
    for (let j = 1; j < v.length; j++) {
      const [x, z] = v[j]!,
        [a, b] = v[j - 1]!,
        ang = Math.atan2(x - a, z - b);
      for (let sign of [-1, 1]) {
        const d = sign * (w * 0.5 + r() * 1.4);
        spot(
          x + Math.cos(ang) * d,
          z - Math.sin(ang) * d,
          0.5 + r(),
          1 + r() * 2,
          r() < 0.5 ? '#c59055a6' : '#ad73337a',
          -ang,
        );
      }
    }
  }
  for (const { v, w, surface } of streets)
    if (surface === 'tar' || surface === 'worn') {
      line(v, '#655d53', w + 0.45);
      line(v, colour[surface], w);
      if (surface === 'worn')
        for (let i = 0; i < v.length; i++) {
          const [x, z] = v[i]!,
            a = r() * 6.28,
            d = (r() * w) / 2;
          if (i < v.length - 17 && r() < 0.68)
            spot(x + d * Math.cos(a), z + d * Math.sin(a), 1 + r() * 3, 2 + r() * 2, '#605c56b4', a);
          if (i > v.length - 20) spot(x, z, (i - v.length + 20) * 0.27, 3, '#be7e4aaf');
          if (r() < 0.22) {
            spot(x + 2, z, 0.97, 0.62, '#533d2d');
            spot(x + 2.1, z, 0.78, 0.54, '#b18152');
          }
        }
    }
  for (const { v, w, surface } of streets) {
    if (surface === 'footpath') continue;
    for (let j = 1; j < v.length; j++) {
      const [x, z] = v[j]!,
        [a, b] = v[j - 1]!,
        angle = Math.atan2(x - a, z - b),
        c0 = Math.cos(angle),
        s0 = Math.sin(angle);
      if (nearJunction(x, z, 0)) continue;
      if (surface === 'tar') {
        if (j % 6 < 2)
          line(
            [
              [a, b],
              [x, z],
            ],
            '#f6e5b2',
            0.24,
          );
        for (const sign of [-1, 1]) {
          let u = sign * (w / 2 - 0.38);
          line(
            [
              [a + c0 * u, b - s0 * u],
              [x + c0 * u, z - s0 * u],
            ],
            '#e3c57f',
            0.26,
          );
        }
      }
      for (let d of [-1, 1]) {
        const lane = d * (0.85 + Math.max(0, w - 6) * 0.18) + Math.sin(j * 0.19) * 0.19;
        for (const k of [-0.76, 0.76]) {
          let u = lane + k + r() * 0.12;
          line(
            [
              [a + c0 * u, b - s0 * u],
              [x + c0 * u, z - s0 * u],
            ],
            surface === 'tar' ? '#2d28271b' : '#6937222f',
            0.35 + r() * 0.3,
          );
        }
        let edge = d * (w / 2 + r() * 1.8 - 0.34);
        spot(
          x + c0 * edge,
          z - s0 * edge,
          0.21 + r() * 0.53,
          0.8 + r(),
          surface === 'tar' ? '#c8955645' : r() < 0.55 ? '#8a522976' : '#fff0b742',
          -angle,
        );
      }
    }
  }
  for (const s of [505, 521]) {
    for (let d = -4.1; d <= 4.1; d += 0.8) {
      const p = offset(s, d),
        q = offset(s + 2.4, d);
      line(
        [
          [p.x, p.z],
          [q.x, q.z],
        ],
        '#eadcb5',
        0.38,
      );
    }
  }
  for (let i = 0; i < 22000; i++) {
    const s = r() * 3020,
      d = (r() - 0.5) * (width(s) * 2 + 9),
      p = offset(s, d);
    if (s < 560 && Math.abs(d) < 5) continue;
    spot(p.x, p.z, 0.07 + r() * 0.18, 0.08 + r() * 0.27, r() < 0.5 ? '#522e1d60' : '#ffdfa348');
  }
  // Soft contact shading keeps the settlement grounded past the shadow frustum.
  for (const p of plots) {
    c.save();
    c.translate(p.x, p.z);
    c.rotate(-p.yaw);
    for (let j = 1; j <= 4; j++) {
      c.fillStyle = '#49251220';
      c.fillRect(-p.w / 2 - j * 0.25, -p.d / 2 - j * 0.25, p.w + j * 0.5, p.d + j * 0.62);
    }
    c.restore();
  }
  const map = new T.CanvasTexture(el);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const material = new T.MeshLambertMaterial({ map });
  // Stable metre-space grain avoids a repeating painted tyre texture.
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 earth;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nearth=position.xy;');
    shader.fragmentShader =
      `varying vec2 earth;
 float hashSoil(vec2 p){
 vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float grit(vec2 p){vec2 u=fract(p);u=u*u*(3.-2.*u);p=floor(p);
 return mix(mix(hashSoil(p),hashSoil(p+vec2(1.,0.)),u.x),mix(hashSoil(p+vec2(0.,1.)),hashSoil(p+1.),u.x),u.y)-.5;}
 ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 float farG=1.-smoothstep(.025,.27,length(fwidth(earth)));
 float grain=.25*grit(earth*.61)+.26*grit(earth*2.8)+farG*(.36*grit(earth*11.)+.32*grit(earth*31.));
 diffuseColor.rgb*=1.+grain;`,
      );
  };
  const floor = new T.Mesh(new T.PlaneGeometry(2048, 1536, 96, 72), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(4224, 0.031, 6168);
  floor.receiveShadow = true;
  scene.add(floor);
}
