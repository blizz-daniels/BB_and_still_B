import type { XY } from '../roads';
import { streets as roads, pose, path, stops, bridges, deckPosition } from './route';
import { plots as roofs, trees } from './land';
const names: [string, number, number][] = [
  ['Civic Heights', 5620, 2450],
  ['Exchange', 6360, 3500],
  ['Silk Row', 5900, 3750],
  ['Bankers Way', 7100, 3180],
  ['Skyline', 6420, 3160],
  ['Mega Park', 7930, 3900],
  ['Eastern Ring', 7160, 4400],
];
export function chart(canvas: HTMLCanvasElement, s: number, mode: 'mini' | 'route' | 'map') {
  const c = canvas.getContext('2d')!,
    mini = mode === 'mini',
    local = mini || mode === 'map';
  const w = mini ? 156 : canvas.clientWidth,
    h = mini ? 156 : canvas.clientHeight;
  if (!w || !h) return;
  const ratio = mini ? 2 : Math.min(2, devicePixelRatio);
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
  }
  const p = pose(s);
  const cx = local ? p.x : 6790,
    cz = local ? p.z : 3410;
  const scale = mini ? 0.48 : local ? Math.min(w, h) / 240 : Math.min(w / 3500, h / 2600);
  const zoom = scale;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.fillStyle = mini ? '#254940' : '#70955d';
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

  for (let i = 0; i < trees.length; i += local ? 2 : 6) {
    const p = trees[i]!;
    if (Math.abs(p.x - cx) * zoom > w * 0.6 || Math.abs(p.z - cz) * scale > h * 0.6) continue;
    c.fillStyle = mini ? '#416751' : '#4d713b';
    c.fillRect(p.x, p.z, p.size, p.size);
  }
  for (const r of roads) line(r.v, '#493925', r.w + 1 / scale);
  for (const r of roads) line(r.v, '#a5a8a1', r.w);
  for (const r of roofs) {
    if (Math.abs(r.x - cx) * zoom > w * 0.85 + 65 || Math.abs(r.z - cz) * scale > h * 0.85 + 65) continue;
    c.save();
    c.translate(r.x, r.z);
    c.rotate(-r.yaw);
    c.fillStyle = mini ? '#457266' : '#36574c';
    c.fillRect(-r.w / 2 + 3, -r.d / 2 + 4, r.w, r.d);
    c.fillStyle = mini ? '#648278' : r.name ? '#d99163' : '#dfc59a';
    c.fillRect(-r.w / 2, -r.d / 2, r.w, r.d);
    c.restore();
  }
  for (const b of bridges) {
    const v = [deckPosition(b, 0), deckPosition(b, b.length)];
    line(v, '#27373e', 21);
    line(v, '#e4cb91', 18);
    line(v, '#515e66', 15);
  }
  line(path, '#312e25', 8 / scale);
  line(path, '#ff93b4', 4 / scale);
  function dot(x: number, z: number, r: number, col: string) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, z, r / scale, 0, Math.PI * 2);
    c.fill();
  }
  if (!mini) {
    for (const stop of stops) {
      const pos = pose(stop.s);
      dot(pos.x, pos.z, 5, '#fff5d6');
      dot(pos.x, pos.z, 3, '#b46127');
    }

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
  {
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
