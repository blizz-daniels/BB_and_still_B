import * as T from 'three';
import { elevation, type XY } from '../roads';
import { paveNetwork } from '../kerbs';
import { plots, edges, rng, type Plot } from './land';
import data from './curbs.json';
import { batch, disc, stone } from '../street';

type Plan = {
  plots: Plot[];
  edges: XY[][];
  compact?: boolean;
  left: number;
  top: number;
  finish?: (g: CanvasRenderingContext2D) => void;
  data: { spans: unknown; bars: number[][]; outlines?: number[][][] };
};
function surface(scene: T.Scene, { plots, edges, left, top, data, finish, compact }: Plan) {
  const c = document.createElement('canvas');
  c.width = compact ? 2048 : 4096;
  c.height = compact ? 1536 : 3072;
  const g = c.getContext('2d')!,
    rand = rng(701);
  g.scale(c.width / 3584, c.height / 2688);
  g.translate(-left, -top);
  g.fillStyle = data.outlines ? '#879061' : '#879e59';
  g.fillRect(left, top, 3584, 2688);
  for (let i = 0; i < (compact ? 15500 : 62000); i++) {
    const x = rand() * 3584 + left,
      z = rand() * 2688 + top;
    g.fillStyle = rand() < 0.5 ? '#27583323' : '#f6dd771c';
    g.beginPath();
    g.arc(x, z, rand() ** 3 * 33 + 1, 0, Math.PI * 2);
    g.fill();
  }
  for (const p of plots) {
    g.save();
    g.translate(p.x, p.z);
    g.rotate(-p.yaw);
    const pad = p.name ? 9 : 3;
    g.fillStyle = p.kind === 'villa' ? '#a5ac70' : '#baa888';
    g.fillRect(-p.w / 2 - pad, -p.d / 2 - pad, p.w + 2 * pad, p.d + 2 * pad);
    g.fillStyle = '#cdbda3';
    g.fillRect(-3, 0, 6, p.d / 2 + 19);
    g.restore();
  }
  if (!data.outlines)
    for (const x of [4952, 5032]) {
      g.fillStyle = '#b5a684';
      g.fillRect(x - 22, 2006, 44, 321);
      for (let z = 2010; z < 2330; z += 24) {
        g.fillStyle = '#548444';
        g.fillRect(x - 18, z, 36, 20);
      }
    }
  // The same complete polygon defines the asphalt and both sides of each kerb.
  g.beginPath();
  for (const loop of edges) {
    g.moveTo(...loop[0]!);
    for (const pt of loop) g.lineTo(...pt);
    g.closePath();
  }
  g.fillStyle = '#545659';
  g.fill('evenodd');
  g.strokeStyle = '#545659';
  g.lineWidth = 1.6;
  g.stroke();
  finish?.(g);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = compact ? 2 : 4;
  const mat = new T.MeshLambertMaterial({ map });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 ground;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nground=position.xz;');
    shader.fragmentShader =
      'varying vec2 ground;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
 vec2 xy=floor(ground*18.);
 vec3 t=fract(xy.xyx*vec3(.1031,.11369,.13787));t+=dot(t,t.yzx+19.19);
 diffuseColor.rgb*=1.+(fract((t.x+t.y)*t.z)-.5)*.18*(1.-smoothstep(.015,.13,length(fwidth(ground))));`,
      );
  };
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 12; j++) {
      const x = left + 224 * i,
        z = top + 224 * j,
        steps = x < 4660 ? 64 : 1;
      const geo = new T.PlaneGeometry(224, 224, steps, steps);
      geo.rotateX(-Math.PI / 2);
      geo.translate(x + 112, 0, z + 112);
      const pos = geo.attributes.position!,
        uv = geo.attributes.uv!;
      for (let k = 0; k < pos.count; k++) {
        const X = pos.getX(k),
          Z = pos.getZ(k);
        pos.setY(k, elevation(X, Z) - 0.003);
        uv.setXY(k, (X - left) / 3584, 1 - (Z - top) / 2688);
      }
      geo.computeVertexNormals();
      const deck = new T.Mesh(geo, mat);
      deck.receiveShadow = true;
      scene.add(deck);
    }
}
export function ground(scene: T.Scene, plan: Plan = { plots, edges, data, left: 2944, top: 960 }) {
  surface(scene, plan);
  const { data: network } = plan;
  const spans: XY[][] = [];
  const groups = new Map<number, ReturnType<typeof batch>>();
  for (const [w, points] of network.spans as [number, XY[]][]) {
    if (w < 8) {
      spans.push(points);
      continue;
    }
    // Maintain a clear median break at every intersection, including T approaches.
    const left: XY[] = [],
      right: XY[] = [];
    let distance = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!,
        b = points[i]!,
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        len = Math.hypot(dx, dz),
        n = Math.ceil(len / 3.4);
      for (const sign of [1, -1]) {
        const edge = sign > 0 ? left : right;
        const d = (w - 0.45) * 0.51 * sign;
        if (i === 1) edge.push([a[0] + (dz / len) * d, a[1] - (dx / len) * d]);
        edge.push([b[0] + (dz / len) * d, b[1] - (dx / len) * d]);
      }
      for (let j = 0; j < n; j++) {
        const f = (j + 0.5) / n,
          x = a[0] + dx * f,
          z = a[1] + dz * f,
          l = len / n;
        const key = Math.floor(x / 130) * 100 + Math.floor(z / 130);
        if (!groups.has(key)) {
          const group = new T.Group();
          scene.add(group);
          groups.set(key, batch(group));
        }
        const q = groups.get(key)!;
        q.set(x, z, Math.atan2(dx, dz), true);
        // Rounded median noses and reflective bollards distinguish each entry at a distance.
        const start = i === 1 && j === 0,
          end = i === points.length - 1 && j === n - 1;
        if (start || end) {
          const nose = (start ? -1 : 1) * l * 0.5;
          q.add(0, 0.12, nose, 1.15, 0.25, 1.15, '#f1c05c', disc);
          q.add(0, 0.69, nose, 0.36, 1.04, 0.36, '#efa936', disc);
          q.add(0, 1.02, nose, 0.38, 0.17, 0.38, '#fff4d2', disc);
        }
        const stripe = Math.floor(distance / 3.8) % 2;
        q.add(0, 0.1, 0, 1.15, 0.25, l + 0.035, stripe ? '#fff2cd' : '#343633');
        q.add(0, 0.246, 0, 0.87, 0.05, l + 0.03, '#546e34');
        if (!start && !end && Math.floor(distance / 5) !== Math.floor((distance + l) / 5)) {
          q.add(0, 0.45, 0, 0.9, 0.65, 1.9, '#4e7d35', stone);
          q.add(0, 0.74, 0, 0.55, 0.32, 0.88, stripe ? '#e98938' : '#d84b5b', disc);
        }
        distance += l;
      }
    }
    spans.push(left, right);
  }
  for (const b of groups.values()) b.finish();
  paveNetwork(scene, { fills: [], edges: network.outlines ?? plan.edges, spans, bars: network.bars }, true);
}
