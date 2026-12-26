import { streets as owuRoads, path as owuDrive } from '../owu/route';
import { networks, links, westShore, type XY } from '../roads';
import { points } from '../trip';
import { lots } from '../blocks';
import { coast, path, pose, streets, stops } from './route';
import kerbs from './curbs.json';
import { plots, quay } from './land';
type View = 'mini' | 'map' | 'route' | 'city';
const roads = [...networks, ...links, ...streets, { w: 14, v: points.map((p) => [p.x, p.z] as XY) }];
const roofs = [...lots.map(({ x, z, w, l, r }) => ({ x, z, w, d: l, yaw: r })), ...plots];
const mapNames: [string, number, number][] = [
  ['Old Town', 3190, 4450],
  ['Port Road', 3150, 5000],
  ['Fish Market', 2040, 5340],
  ['Wharf', 1810, 5610],
  ['Container Quay', 1740, 6010],
  ['Lookout', 1660, 6420],
  ['Dockworkers', 2590, 6690],
  ['Customs', 2830, 6040],
  ['Freight Avenue', 3500, 5840],
  ['Southern ring', 3100, 7120],
];
const districts: [string, number, number][] = [
  ['University Hill', 3180, 1880],
  ['West Island', 870, 3640],
  ['Old Town', 3000, 3650],
  ['Portside', 2850, 5910],
  ['Owunara', 4490, 5790],
  ['South Causeway', 800, 5610],
];
export function chart(
  canvas: HTMLCanvasElement,
  s: number | null,
  mode: View,
  here?: { x: number; z: number; yaw: number } | null,
) {
  const c = canvas.getContext('2d')!,
    mini = mode === 'mini',
    local = mini || mode === 'map',
    city = mode === 'city';
  const w = mini ? 156 : canvas.clientWidth,
    h = mini ? 156 : canvas.clientHeight;
  if (!w || !h) return;
  const ratio = mini ? 2 : Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const p = here ?? pose(s ?? 0);
  const cx = local ? p.x : city ? 2540 : 2670,
    cz = local ? p.z : city ? 4000 : 5630;
  const scale = mini
    ? 0.48
    : local
      ? Math.min(w, h) / 240
      : city
        ? Math.min(w / 5400, h / 8400)
        : Math.min(w / 2910, h / 3660);
  const tilt = local ? 1 : w > h * 1.24 ? 0.82 : 1,
    zoom = scale / tilt;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.fillStyle = mini ? '#124749' : '#12545d';
  c.fillRect(0, 0, w, h);
  c.save();
  c.translate(w * 0.5, h * (mini ? 0.57 : local ? 0.56 : 0.5));
  c.scale(zoom, scale);
  if (mini) c.rotate(p.yaw - Math.PI);
  c.translate(-cx, -cz);
  function line(v: XY[], color: string, size: number, fill = '') {
    c.beginPath();
    for (const [x, z] of v) c.lineTo(x, z);
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke();
  }
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (const v of [westShore, [...coast.slice(1), [0, 8200], [12300, 8200], [12300, 0]] as XY[]]) {
    line(v, '#308488', 14 / scale);
    line(v, '#a8d2aa', 2 / scale, mini ? '#264f46' : '#617c58');
  }
  line(quay, '#e6d39a', 1 / scale, '#b7a484');
  for (const r of roofs) {
    if (Math.abs(r.x - cx) * zoom > w * 0.85 + 65 || Math.abs(r.z - cz) * scale > h * 0.85 + 65) continue;
    c.save();
    c.translate(r.x, r.z);
    c.rotate(-r.yaw);
    c.fillStyle = mini ? '#457266' : '#36574c';
    c.fillRect(-r.w / 2 + 3, -r.d / 2 + 4, r.w, r.d);
    c.fillStyle = mini ? '#648278' : r.z > 5200 && r.w >= 30 ? '#d99163' : '#dfc59a';
    c.fillRect(-r.w / 2, -r.d / 2, r.w, r.d);
    c.restore();
  }
  const visible = local
    ? roads.filter(({ v }) => v.some(([x, z]) => Math.abs(x - cx) < 380 && Math.abs(z - cz) < 380))
    : roads;
  const pavement = mini ? '#889784' : '#b2ae92';
  for (const { w, v } of visible) line(v, '#263937', w + 1.4 / scale);
  for (const { w, v } of visible) line(v, pavement, Math.max(w, 1 / scale));
  if (local)
    for (const v of kerbs.fills as XY[][]) {
      const [x, z] = v[0]!;
      if (Math.abs(x - cx) < 400 && Math.abs(z - cz) < 400) line(v, pavement, 0.15, pavement);
    }
  c.fillStyle = '#d85c44';
  c.fillRect(2124, 5958, 28, 173);
  c.fillStyle = '#fff1c8';
  c.fillRect(2124, 5960, 28, 23);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = '#f8b746';
    c.fillRect(2126, 5906 + i * 68, 94, 9);
  }
  if (city) {
    for (const r of owuRoads.slice(2))
      line(r.v, r.surface === 'tar' ? '#b8b4af' : '#d6ad73', Math.max(r.w, 1 / scale));
    line(owuDrive, '#342b33', 7 / scale);
    line(owuDrive, '#e9afff', 3.5 / scale);
  }
  line(path, '#312e25', 8 / scale);
  line(path, '#ffcf69', 4 / scale);
  function dot(x: number, z: number, r: number, col: string) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, z, r / scale, 0, Math.PI * 2);
    c.fill();
  }
  if (!mini) {
    for (const stop of stops) {
      const pos = pose(stop.s);
      dot(pos.x, pos.z, city ? 2 : 5, '#fff5d6');
      dot(pos.x, pos.z, city ? 1 : 3, '#b46127');
    }
    const names = city ? districts : mapNames;
    for (const [label, x, z] of names) {
      const xx = w / 2 + (x - cx) * zoom,
        yy = h * (local ? 0.56 : 0.5) + (z - cz) * scale;
      if (local && Math.hypot(xx - w / 2, yy - h * 0.56) < 66) continue;
      c.save();
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.font = 'bold ' + (w < 560 || h < 400 ? 11 : 15) + 'px system-ui';
      c.textAlign = 'center';
      c.lineWidth = 5;
      c.strokeStyle = '#103736';
      c.fillStyle = '#fff8df';
      c.strokeText(label, xx, yy);
      c.fillText(label, xx, yy);
      c.restore();
    }
  }
  if (s !== null || here) {
    c.translate(p.x, p.z);
    c.rotate(-p.yaw);
    c.scale(1 / scale, 1 / scale);
    if (mode === 'map') {
      c.fillStyle = '#172d27';
      c.fillRect(-5, -9, 10, 19);
      c.fillStyle = '#fcba48';
      c.fillRect(-4, -8, 8, 17);
      c.fillStyle = '#143a42';
      c.fillRect(-3, 2, 6, 3);
    } else
      line(
        [
          [0, 12],
          [8, -9],
          [0, -5],
          [-8, -9],
          [0, 12],
        ],
        '#143435',
        2.5,
        '#f3fff5',
      );
  }
  c.restore();
}
