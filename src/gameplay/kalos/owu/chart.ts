import type { XY } from '../roads';
import { streets as roads, pose, path, stops } from './route';
import { plots as roofs, colour, trees } from './land';
const names: [string, number, number][] = [
  ['Portside', 3590, 5890],
  ['Owunara Gateway', 3850, 6140],
  ['Owu Junction', 4060, 5880],
  ['Market Row', 4260, 6050],
  ['Founders’ Square', 4630, 5872],
  ['Old Owu', 4850, 6140],
  ['Palm Grove', 4415, 6600],
  ['New Owu', 4090, 6320],
  ['School', 4428, 6170],
  ['Farmlands', 4660, 6440],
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
  const cx = local ? p.x : 4230,
    cz = local ? p.z : 6170;
  const scale = mini ? 0.48 : local ? Math.min(w, h) / 240 : Math.min(w / 1800, h / 1380);
  const tilt = local ? 1 : w > h * 1.24 ? 0.82 : 1,
    zoom = scale / tilt;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  c.fillStyle = mini ? '#254940' : '#78874b';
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
  for (const r of roads) line(r.v, r.surface === 'tar' ? '#9c9b94' : colour[r.surface], r.w);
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
