import { roads, elevation as E, countryside } from '../../../src/world/kalagun.ts';
import { rings, spans } from '../../../src/world/kalagun-surface.ts';
window.renderTown = (buildings, greens) => {
  const el = document.createElement('canvas'),
    k = 2.5,
    w = 1800,
    h = 1160;
  el.width = w * k;
  el.height = h * k;
  const c = el.getContext('2d');
  c.scale(k, k);
  c.lineJoin = c.lineCap = 'round';
  let seed = 21875;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const gold = '#ffd074',
    white = '#fff6db',
    night = '#082c31',
    sea = '#add8cc',
    rad = Math.PI / 180;
  const at = (x, z, y = 0) => [748 + 0.931 * (x - z), 118 + 0.5375 * (x + z) - 2.15 * E(x, z) - 1.08 * y];
  const move = ([x, z], i, j) => [x + i, z + j];
  const path = (points) => {
    c.beginPath();
    points.forEach((pt, i) => c[i ? 'lineTo' : 'moveTo'](...pt));
  };
  function line(points, col, d = 1, dash = []) {
    path(points);
    c.strokeStyle = col;
    c.lineWidth = d;
    c.setLineDash(dash);
    c.stroke();
    c.setLineDash([]);
  }
  function poly(points, col) {
    path(points);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
  function oval([x, y], r, t, col) {
    c.beginPath();
    c.ellipse(x, y, r, t, 0, 0, 7);
    c.fillStyle = col;
    c.fill();
  }
  function text(t, x, y, n, col = white, font = 'Atlas', align = 'left', tracking = 0) {
    c.font = '700 ' + n + 'px ' + font;
    c.letterSpacing = tracking + 'px';
    c.textAlign = align;
    c.fillStyle = col;
    c.fillText(t, x, y);
  }
  function pin(t, p, x, y, colour = gold, n = 19) {
    c.font = '700 ' + n + 'px Atlas';
    c.letterSpacing = '0px';
    let wid = c.measureText(t).width + 27;
    let q = [Math.max(x - wid / 2 + 12, Math.min(x + wid / 2 - 12, p[0])), y + (p[1] > y ? 18 : -18)];
    line([q, p], night, 4);
    line([q, p], colour, 1.7);
    oval(p, 6, 6, night);
    oval(p, 3.5, 3.5, colour);
    c.beginPath();
    c.roundRect(x - wid / 2, y - 18, wid, 36, 7);
    c.fillStyle = night;
    c.fill();
    c.strokeStyle = colour;
    c.lineWidth = 1.4;
    c.stroke();
    text(t, x, y + 6, n, white, 'Atlas', 'center');
  }
  let bg = c.createRadialGradient(820, 488, 60, 755, 410, 1080);
  bg.addColorStop(0, '#28766e');
  bg.addColorStop(1, '#082830');
  c.fillStyle = bg;
  c.fillRect(0, 0, w, h);
  for (let i = -18; i <= 38; i++)
    for (let j of [-1, 1])
      line(
        [
          [i * 78, 0],
          [i * 78 + j * 2010, 1160],
        ],
        '#9cdab310',
        0.8,
      );
  const frame = [
    [0, 0],
    [1000, 0],
    [1000, 660],
    [0, 660],
    [0, 0],
  ];
  function densify(v, step = 4) {
    let out = [v[0]];
    for (let i = 1; i < v.length; i++) {
      let [x, z] = v[i - 1],
        [a, b] = v[i],
        l = Math.ceil(Math.hypot(x - a, z - b) / step);
      for (let j = 1; j <= l; j++) out.push([x + ((a - x) * j) / l, z + ((b - z) * j) / l]);
    }
    return out;
  }
  const pp = (p) => at(...p);
  const rim = densify(frame);
  const base = ([x, z]) => [748 + 0.931 * (x - z), 140 + 0.5375 * (x + z)];
  c.save();
  c.shadowColor = '#051a20';
  c.shadowBlur = 44;
  c.shadowOffsetY = 19;
  poly(frame.map(base), '#08262b');
  c.restore();
  for (let i = 1; i < rim.length; i++) {
    let a = rim[i - 1],
      b = rim[i],
      p = pp(a),
      q = pp(b);
    if (q[0] >= p[0]) continue;
    for (let [f, col] of [
      [1, a[0] === 1000 ? '#785436' : '#593e30'],
      [0.78, '#996042'],
      [0.65, '#bd8751'],
      [0.5, '#ae7545'],
      [0.22, '#d4a964'],
      [0.11, '#698047'],
    ]) {
      let v = [p, q, move(q, 0, (base(b)[1] - q[1]) * f), move(p, 0, (base(a)[1] - p[1]) * f)];
      poly(v, col);
      line(v, col, 0.5);
    }
  }
  const border = rim.map(pp);
  poly(border, '#9cac65');
  c.save();
  c.clip();
  for (let x = 0; x < 1000; x += 5)
    for (let z = 0; z < 660; z += 5) {
      let pts = [
        [x, z],
        [x + 5, z],
        [x + 5, z + 5],
        [x, z + 5],
      ];
      let hs = pts.map(([a, b]) => E(a, b));
      const slope = hs[0] - hs[1] + hs[3] - hs[2],
        hum = Math.sin(x / 34 + z / 17) * 3.8 + Math.sin(x / 28 - z / 61) * 4.4;
      let hue = 75 + hs[0] * 0.8 + hum,
        light = 53 - 0.39 * hs[0] + slope * 15 + hum * 0.44;
      let col = 'hsl(' + hue + ' 33% ' + light + '%)';
      const proj = pts.map(pp);
      poly(proj, col);
      line(proj, col, 0.5);
      for (let v = 2 * Math.ceil(Math.min(...hs) / 2); v <= Math.max(...hs); v += 2) {
        let hits = [];
        for (let i = 0; i < 4; i++) {
          let j = (i + 1) % 4;
          if (hs[i] < v !== hs[j] < v)
            hits.push(proj[i].map((a, l) => a + ((proj[j][l] - a) * (v - hs[i])) / (hs[j] - hs[i])));
        }
        if (hits.length === 2) line(hits, v % 10 ? '#38583961' : '#234e3696', v % 10 ? 0.65 : 1.1);
      }
    }
  for (let i = 0; i < 23000; i++) {
    let pt = at(rand() * 1000, rand() * 660);
    oval(pt, rand() * 5, rand() * 2.8, i % 3 ? '#fffbc414' : '#183d291e');
  }
  const hood = densify([
    [138, 267],
    [400, 267],
    [400, 510],
    [138, 510],
    [138, 267],
  ]).map(pp);
  poly(hood, '#d8c086b5');
  const outlines = rings.map((r) => densify(r).map(pp));
  c.beginPath();
  for (let loop of outlines) {
    c.moveTo(...loop[0]);
    for (const p of loop) c.lineTo(...p);
    c.closePath();
  }
  c.lineWidth = 4;
  c.strokeStyle = '#9a744e';
  c.stroke();
  c.lineWidth = 2.7;
  c.strokeStyle = '#ffe1a5';
  c.stroke();
  c.fillStyle = '#4a5250';
  c.fill('evenodd');
  for (let s of spans) line(densify(s).map(pp), '#ffd590', 0.62, [2.3, 2]);
  const avenue = densify(roads[0].points, 1);
  line(avenue.map(pp), gold, 2.3);
  const trees = countryside().concat(
    greens
      .filter((g) => g.kind === 'palm' || g.kind === 'mango' || g.kind === 'acacia')
      .map((g) => ({ ...g, h: g.h * 0.65, species: 1 })),
  );
  const objects = [...trees, ...buildings].sort((a, b) => a.x + a.z - b.x - b.z);
  for (const o of objects) {
    const { x, z } = o,
      p = at(x, z);
    if (!o.w) {
      let sz = o.h * 0.4,
        t = move(p, 0, -o.h * 0.82);
      oval(move(p, 1, 0.1), sz * 1.24, sz * 0.62, '#15321c62');
      line([p, t], '#714c30', sz * 0.21);
      oval(t, sz, sz, '#234f39');
      oval(
        move(t, -0.17 * sz, -0.18 * sz),
        sz * 0.89,
        sz * 0.82,
        ['#528443', '#347441', '#658f34', '#488541', '#336d46', '#6e9a41'][o.species],
      );
      oval(move(t, -0.39 * sz, -0.48 * sz), sz * 0.52, sz * 0.41, '#dfed7d73');
    } else {
      let a = o.rot * rad,
        bot = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([u, v]) =>
          at(
            x + (u * o.w * Math.cos(a) - v * o.l * Math.sin(a)) * 0.5,
            z + (u * o.w * Math.sin(a) + v * o.l * Math.cos(a)) * 0.5,
          ),
        );
      const top = bot.map((pt) => move(pt, 0, -3.5 * o.n));
      for (let i = 0; i < 4; i++) {
        let j = (i + 1) % 4;
        if (bot[i][0] > bot[j][0]) {
          poly([bot[i], bot[j], top[j], top[i]], o.paint);
          poly([bot[i], bot[j], top[j], top[i]], i % 2 ? '#422b2260' : '#ffffff30');
        }
      }
      poly(top, o.trim);
      line([...top, top[0]], '#fff0ca', 0.58);
    }
  }
  line(hood, night, 2.5, [7, 5]);
  line(hood, white, 1.35, [7, 5]);
  c.restore();
  line(border, '#fef4bd', 1.5);
  const crown = [
    [0, 0],
    [9, 7],
    [18, -4],
    [27, 7],
    [36, 0],
    [31, 16],
    [5, 16],
    [0, 0],
  ].map((q) => move(q, 63, 56));
  line(crown, gold, 2.2);
  line(
    [
      [69, 76],
      [93, 76],
    ],
    gold,
    2,
  );
  text('KINGS OF KALA', 119, 72, 17, gold, 'Atlas', 'left', 5);
  text('Kalagun', 56, 175, 109, white, 'Display', 'left', -3);
  text('KALA STATE    /    ROAD NETWORK', 64, 215, 16, sea, 'Atlas', 'left', 3.2);
  const north = [1675, 105];
  for (let i = 0; i < 48; i++) {
    const p = (r) => move(north, r * Math.cos((i * Math.PI) / 24), r * Math.sin((i * Math.PI) / 24));
    line([p(38), p(i % 6 ? 42 : 49)], i % 6 ? sea : gold, 1.25);
  }
  c.save();
  c.translate(...north);
  c.rotate(-Math.PI / 6);
  poly(
    [
      [-36, 0],
      [0, -8],
      [40, 0],
      [0, 8],
    ],
    white,
  );
  poly(
    [
      [0, -8],
      [40, 0],
      [0, 8],
    ],
    gold,
  );
  oval([0, 0], 3, 3, night);
  c.restore();
  text('N', 1721, 79, 19, gold);
  pin('Kalos Expressway', at(0, 314), 291, 312);
  pin('Northern bypass', at(464, 61), 1180, 209, white);
  pin('Eastern link', at(815, 255), 1565, 521, white);
  pin('Southern bypass', at(442, 612), 497, 805, white);
  pin('Road 8', at(244, 395), 457, 579, gold);
  pin('New Haven', at(273, 297), 787, 307, gold, 22);
  pin('First Avenue', at(595, 340), 1113, 475, gold);
  const profile = avenue.map(([x, z]) => E(x, z));
  const run = [0];
  for (let i = 1; i < avenue.length; i++)
    run.push(run.at(-1) + Math.hypot(...avenue[i].map((a, j) => a - avenue[i - 1][j])));
  const len = run.at(-1),
    peak = Math.max(...profile),
    idx = profile.indexOf(peak);
  const trace = profile.map((y, i) => [64 + (594 * run[i]) / len, 1043 - y * 5.2]);
  text('FIRST AVENUE', 64, 886, 17, gold, 'Atlas', 'left', 3.6);
  text('Elevation along the road', 64, 918, 22, white);
  poly([[64, 1043], ...trace, [658, 1043]], '#93bb8144');
  for (let n = 0; n <= 20; n += 10)
    line(
      [
        [64, 1043 - n * 5.2],
        [658, 1043 - n * 5.2],
      ],
      '#acd3b85c',
      1,
      [4, 5],
    );
  line(trace, gold, 3.2);
  for (let i of [0, idx, trace.length - 1]) {
    let p = trace[i];
    oval(p, 6, 6, gold);
    oval(p, 3, 3, night);
    text(
      profile[i].toFixed(1) + ' m',
      p[0] + (i === idx ? -8 : 0),
      p[1] - (i === 0 ? 36 : 14),
      16,
      white,
      'Atlas',
      i === 0 ? 'left' : i === idx ? 'right' : 'center',
    );
  }
  text('Western entrance', 64, 1077, 17, sea);
  text((len / 1000).toFixed(2) + ' km', 658, 1077, 17, sea, 'Atlas', 'right');
  text('Contours every 2 m   ·   Terrain height shown at 2×', 64, 1122, 16, sea);
  const x = 1490;
  text('100 m', x, 1052, 17, white);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = i % 2 ? '#80a392' : white;
    c.fillRect(x + i * 26.875, 1067, 26.875, 5);
  }
  line(
    [
      [x, 1115],
      [x + 60, 1115],
    ],
    white,
    2,
    [8, 5],
  );
  text('New Haven boundary', x + 77, 1121, 16, white);
  return el.toDataURL('image/jpeg', 0.957);
};
