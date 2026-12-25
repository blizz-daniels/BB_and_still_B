import { crossings } from './trip';
import * as T from 'three';
import { capitalTypes } from './capital-types';
import { sample, segments, marks, total, inWater } from './trip';
import { surface } from './motor';
import city from './city.json';
type Piece = {
  matrix: T.Matrix4;
  color: T.Color;
};
const cube = new T.BoxGeometry(), stone = new T.IcosahedronGeometry(0.5, 0), crown = new T.DodecahedronGeometry(.5, 0), pole = new T.CylinderGeometry(.4, .52, 1, 7), disc = new T.CylinderGeometry(.5, .5, 1, 13);
const palmGeometry = new T.BufferGeometry();
const leaves: number[] = [];
for (let j = 0; j < 12; j++) {
  const a = j * 2.4, c = Math.cos(a), s = Math.sin(a), r = .5 - j % 3 * .05;
  const pt = (f: number, w: number) => [c * r * f - s * w, .19 * Math.sin(Math.PI * f) - .16 * f * f + .14 * (j % 3) * f, s * r * f + c * w];
  for (let k = 0; k < 7; k++) {
    const t = k / 7, u = (k + 1) / 7;
    for (let side of [-1, 1])
      leaves.push(...pt(t, 0), ...pt(u, 0), ...pt(u + .06, .061 * Math.sin(u * Math.PI) * side));
  }
}
palmGeometry.setAttribute('position', new T.Float32BufferAttribute(leaves, 3));
palmGeometry.computeVertexNormals();
const mat = new T.MeshLambertMaterial({ side: T.DoubleSide });
const dark = '#293434', glass = '#305565', ivory = '#ffedc8', asphalt = '#515054';
function batch(root: T.Group) {
  const data = new Map<T.BufferGeometry, Piece[]>();
  let base = new T.Matrix4();
  const set = (x: number, z: number, a: number) => { base = new T.Matrix4().makeRotationY(a).setPosition(x, 0, z); };
  function add(x: number, y: number, z: number, w: number, h: number, d: number, color: string, g: T.BufferGeometry = cube, a = 0, tilt = 0) {
    let m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0, a, tilt)).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    if (!data.has(g))
      data.set(g, []);
    data.get(g)!.push({ matrix: m.premultiply(base), color: new T.Color(color) });
  }
  function sign(text: string, x: number, y: number, z: number, width: number, height: number, bg = dark) {
    const can = document.createElement('canvas');
    can.width = 512;
    can.height = 96;
    const ctx = can.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#ffedbe';
    ctx.textAlign = 'center';
    ctx.font = 'bold 55px sans-serif';
    ctx.fillText(text.toUpperCase(), 256, 68, 481);
    const map = new T.CanvasTexture(can);
    map.colorSpace = T.SRGBColorSpace;
    const board = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map }));
    board.position.set(x, y, z);
    board.applyMatrix4(base);
    root.add(board);
  }
  function finish() {
    for (const [g, items] of data) {
      const mesh = new T.InstancedMesh(g, mat, items.length);
      items.forEach((item, i) => { mesh.setMatrixAt(i, item.matrix); mesh.setColorAt(i, item.color); });
      mesh.castShadow = g !== disc;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  return { add, set, finish, sign };
}
function randFor(n: number) { return () => ((n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296); }
type Batch = ReturnType<typeof batch>;
function building(b: Batch, index: number, label = '', dims?: number[]) {
  const k = capitalTypes[index]!, w = dims?.[0] ?? k.width, d = dims?.[1] ?? k.depth, f = dims?.[2] ?? k.floors;
  const { add, sign } = b, hotel = label === 'Kalos Grand', park = label === 'Mega Park', trim = hotel ? '#96502a' : park ? '#bc6337' : k.trim;
  const paint = hotel ? '#eec28d' : park ? '#b3a48c' : k.paint, r = label ? 3.15 : k.rise, h = r * f, front = d / 2;
  add(0, h / 2, 0, w, h, d, paint);
  for (let i = 0; i < f; i++) {
    let y = r * i;
    const bays = label ? Math.floor(w / 3.6) : k.bays;
    for (let j = 0; j < bays; j++) {
      let x = w * ((j + .5) / bays - .5);
      if (!i && Math.abs(x) < 2.5)
        continue;
      add(x, y + r * .54, front + .05, w / bays * (park ? .96 : k.core === 3 ? .89 : .63), park ? 2.2 : 1.72, .13, park ? '#302f2e' : glass);
      if (!park)
        add(x, y + r * .54, front + .13, .1, 1.74, .12, ivory);
      if (hotel || k.form === 1)
        add(x - w / bays * .45, y + r / 2, front + .27, .29, r, .52, hotel ? ivory : trim);
    }
    for (let side of [-1, 1]) {
      add(side * w / 2, y + r * .55, 0, .12, 1.52, d * .87, glass);
      for (let j = -1; j <= 1; j++)
        add(side * (w / 2 + .08), y + r * .55, j * d * .22, .12, 1.65, .55, paint);
    }
    add(0, y + r - .15, front + .21, w + .4, .31, hotel || k.core === 0 ? 1.6 : .64, trim);
    if (k.form === 3)
      for (let j = 0; j < 5; j++)
        add(w / 2 - .25 - j * .46, y + r / 2, front + .39, .24, r, .71, trim);
    if (k.core === 0 && i > 0)
      for (let side of [-1, 1]) {
        add(side * w * .29, y + .44, front + .94, w * .31, .84, .14, '#586f70');
        add(side * w * .29, y + .92, front + .94, w * .31, .09, .18, ivory);
      }
  }
  add(0, h + .21, 0, w + .7, .45, d + .8, trim);
  if (k.form === 4)
    for (let j = 0; j < 3; j++)
      add(0, h + .38 + j * .47, front, w * (1 - .21 * j), .54, .5, trim);
  add(w * .2, h + 1, 0, 4, 2, 3, paint);
  add(-w * .28, h + 1.26, 1, 2.2, 2.3, 2.2, dark, pole);
  add(0, 1.32, front + .15, park ? 7 : 3.3, 2.64, .28, park ? '#191e20' : glass);
  if (!park)
    add(0, 1.3, front + .32, .12, 2.6, .1, ivory);
  let span = label ? 14 : k.form === 2 ? w : 7, reach = label ? 6 : 2.4;
  add(0, 3.15, front + reach / 2, span, .41, reach, trim);
  if (k.form === 0 || hotel)
    for (let side of [-1, 1])
      add(side * (span / 2 - .35), 1.55, front + reach - .32, .42, 3.1, .42, ivory, pole);
  sign(label || k.use, 0, label ? 4.25 : 3.15, front + reach + .03, label ? 13 : 6.6, label ? 2.05 : .98, trim);
  if (label)
    add(0, .033, front + 10, Math.min(w, 26), .055, 20, '#c1ae94');
}
function plant(b: Batch, x: number, z: number, scale: number, palm: boolean) {
  const { add } = b, h = scale * (palm ? 7 : 3.5);
  add(x, h / 2, z, .34, h, .34, '#765239', pole);
  if (palm) {
    add(x, h, z, h * .92, h * .84, h * .92, '#417644', palmGeometry);
    add(x, h - .15, z, h * .71, h * .8, h * .71, '#709438', palmGeometry, .76);
  }
  else
    for (let i = 0; i < 4; i++)
      add(x + Math.sin(i * 2) * 1.45, h + i * .52, z + Math.cos(i * 2) * 1.4, 4.7, 4.3, 4.2, ['#386740', '#588441', '#6c923d', '#8caa54'][i]!, crown, i);
}
// Keep buildings and landscaping out of adjacent legs at junctions.
function blocksRoad(x: number, z: number, r: number) {
  return segments.some(g => {
    const u = x - g.a.x, v = z - g.a.z, a = Math.sin(g.yaw), c = Math.cos(g.yaw);
    const t = Math.max(0, Math.min(g.length, u * a + v * c));
    return Math.hypot(u - t * a, v - t * c) < g.width / 2 + r;
  });
}
function streetChunk(id: number) {
  const group = new T.Group(), b = batch(group), { add, set } = b, rand = randFor(id + 379);
  const start = id * 128, end = Math.min(total, start + 128);
  const place = (s: number, x = 0, rot = 0) => {
    const p = sample(s), a = p.part.yaw;
    set(p.x + Math.cos(a) * x, p.z - Math.sin(a) * x, a + rot);
  };
  for (let s = start + 2; s < end; s += 4) {
    const p = sample(s), w = p.part.width / 2, water = inWater(s);
    place(s);
    const zebra=crossings.some(v=>Math.abs(v-s)<3);
    if(!zebra)add(0,.047,0,.12,.014,2.26,'#ffca68');
    if(s<745&&!zebra){
      for(const side of [-1,1]){
        add(side*3.62,.044,0,.12,.014,1.89,ivory);
        add(side*2.67,.033,0,.39,.003,4,'#48474d');
        add(side*.94,.033,0,.39,.003,4,'#48474d');
        if(s%8===2)add(side*.18,.061,0,.092,.042,.17,'#ffbc35');
      }
    }
    for (const side of [-1, 1]) {
      const x = side * w;
      if (s < 35 || total - s < 36 || blocksRoad(p.x + Math.cos(p.part.yaw) * (x + side * 4), p.z - Math.sin(p.part.yaw) * (x + side * 4), 3))
        continue;
      add(x - side * .54, .045, 0, .13, .015, 4.12, ivory);
      if (w >= 9)
        add(side * 3.65, .045, 0, .1, .016, 2, ivory);
      add(x, .085, 0, .29, .18, 4.04, (s % 8 === 2) ? '#eee4c8' : '#292d29');
      add(x + side * 1.7, .06, 0, 3.2, .12, 4.16, '#b5a592');
      if (water) {
        add(x + side * 2, .67, 0, .29, 1.28, .27, '#b4c4bc');
        for (let h of [.48, 1.17])
          add(x + side * 2, h, 0, .19, .15, 4.13, '#879c98');
      }
      else {
        add(x + side * 5, .005, 0, 3.7, .04, 4.14, s % 12 === 2 ? '#8b9c52' : '#859548');
        for (let j = 0; j < 8; j++) {
          let dx = x + side * (3.5 + rand() * 2.9), dz = rand() * 4 - 2;
          add(dx, .16, dz, .17, .29 + rand() * .34, .21, j % 2 ? '#80982f' : '#526a25', stone, rand(), rand() - .5);
          if (j === 1)
            add(dx, .085, dz, .34, .22, .51, '#998673', stone, rand());
        }
        for (let j = 0; j < 3; j++)
          add(x - side * (.21 + rand() * .61), .061, rand() * 4 - 2, .09, .011, .18, j === 1 ? '#bb8041' : '#dacaaa', cube, rand() * 4);
        if (s % 12 === 2 && s > 22 && Math.abs(total - s) > 24)
          plant(b, x + side * 4.7, side * .79, .77 + rand() * .55, s < 780 || rand() > .64);
        if (rand() < .10 && !zebra) {
          add(x - side * 1.23, .061, 0, 1.49, .019, 3.14, '#7e9caa', disc, .1);
          add(x - side * 1.14, .078, -.4, .49, .009, .13, '#c6dcd4', disc);
        }
        if (rand() < .065 && !zebra) {
          const a = x - side * (1.6 + rand() * 2);
          add(a, .062, 1, 1.24, .026, .81, '#343339', stone, rand());
          add(a, .076, 1, .9, .021, .55, '#262524', disc);
        }
      }
      if (s % 32 === 14) {
        add(x + side * 1.18, 4.1, 0, .145, 8.2, .15, dark, pole);
        add(x - side * .24, 8.1, 0, 3, .13, .15, dark);
        add(x - side * 1.64, 8, 0, .84, .17, .39, '#e4dfcc');
      }
    }
  }
  for(const at of crossings){
    if(at<start||at>=end)continue;
    place(at);
    for(let j=-12;j<=12;j++){
      const top=surface(at+j*.19);
      add(0,(top+.025)/2,j*.19,13.7,top-.025,.2,'#5c5654');
      if(Math.abs(j)<9)for(let i=-7;i<=7;i++)add(i*.88,top+.007,j*.19,.48,.013,.20,'#efe7cd');
    }
    for(const side of [-1,1]){
      add(side*3.5,.046,side*3.5,6.47,.02,.31,ivory);
      place(at+side*6,side*7.51,side>0?0:Math.PI);
      add(0,1.63,0,.086,3.26,.086,dark);
      add(0,2.85,0,1.1,1,.12,'#155c7a');
      b.sign('WALK',0,2.85,.067,1,.55,'#155c7a');
      place(at);
    }
  }
  for(let at=start+40;at<end&&at<731;at+=64){
    for(const side of [-1,1]){
      place(at+side*8,side*12,-side*Math.PI/2);
      const tint=side>0?'#c24323':'#0c706b';
      add(0,1.25,0,.09,2.5,.09,dark);
      add(0,2.5,0,3.5,.17,2.65,tint);
      for(let i=-3;i<=3;i++)add(i*.49,2.56,0,.23,.12,2.67,ivory);
      add(0,.52,.58,2.9,1,1.04,tint);
      for(let i=-4;i<=4;i++)for(let k=0;k<3;k++)add(i*.28,1.11,.23+k*.29,.29,.27,.28,k===1?'#eba326':'#7d9933',stone);
      b.sign(side>0?'SUYA':'FRESH FRUIT',0,2.29,1.34,3.4,.47,tint);
    }
  }
  // Storefronts face the local tangent of the prescribed route.
  for (let side of [-1, 1])
    for (let s = start + 16; s < end; s += 32) {
      if (inWater(s) || s < 34 || s > total - 47 || Math.abs(s - marks[2]!) < 19 || Math.abs(s - marks[4]!) < 19)
        continue;
      const families = s < 750 ? [0, 1, 3, 4, 5, 11, 6, 10] : s < 4800 ? [0, 5, 11, 4, 9, 7] : s < 6800 ? [8, 7, 1, 6] : [1, 2, 2, 3, 10];
      const idx = families[Math.floor(rand() * families.length)]! * 25 + Math.floor(rand() * 25);
      const k = capitalTypes[idx]!, x = sample(s).part.width / 2 + 9 + k.depth / 2;
      const here = sample(s);
      if (blocksRoad(here.x + side * x * Math.cos(here.part.yaw), here.z - side * x * Math.sin(here.part.yaw), k.depth / 2 + 8))
        continue;
      place(s, side * x, -side * Math.PI / 2);
      building(b, idx);
      if (s < 750) {
        add(0, .021, 0, 30, .04, k.depth + 14, '#b89d7a');
        for (let j = 0; j < 3; j++)
          plant(b, 12.9, j * 5 - 7, 1.2, false);
      }
    }
  b.finish();
  return group;
}
export function createStreet(scene: T.Scene) {
  const base = new T.Group(), b = batch(base), { set, add } = b;
  scene.add(base);
  function land(points: number[][], y: number, color: string) {
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x!, -z!)));
    const m = new T.Mesh(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
    m.position.y = y;
    m.receiveShadow = true;
    base.add(m);
  }
  land(city.island, -.045, '#879758');
  land([...city.coast, [0, 8192], [12288, 8192], [12288, 0]], -.05, '#899764');
  add(6000, -.7, 4100, 14000, .1, 9800, '#318599');
  for (let j = 0; j < segments.length; j++) {
    const g = segments[j]!;
    set((g.a.x + g.b.x) / 2, (g.a.z + g.b.z) / 2, g.yaw);
    add(0, -.15, 0, g.width, .36, g.length + 2, asphalt);
    add(0, -.33, 0, g.width + 6.3, .4, g.length + .3, '#878678');
    if (j === 2 || j === 3)
      for (let u = 0; u < g.length; u += 36)
        add(0, -1, u - g.length / 2, g.width, .98, 2, '#797974');
  }
  for (let road of city.roads)
    for (let i = 1; i < road.v.length; i++) {
      const [x, z] = road.v[i - 1]! as [
        number,
        number
      ], [u, v] = road.v[i]! as [
        number,
        number
      ];
      set((x + u) / 2, (z + v) / 2, Math.atan2(u - x, v - z));
      add(0, -.065, 0, road.w, .14, Math.hypot(u - x, v - z) + 1, '#686564');
    }
  const rnd = randFor(190);
  for (let [x, z, w, d] of city.lots as [
    number,
    number,
    number,
    number,
    number
  ][]) {
    if (Math.abs(z - 4110) < 108)
      continue;
    let h = 7 + rnd() * 35;
    set(x, z, 0);
    add(0, h / 2, 0, w, h, d, '#c9b394');
    for (let y = 3; y < h; y += 3.6)
      add(0, y, 0, w + .3, 1.6, d + .3, '#476375');
  }
  for (let s = 0; s < total; s += 38) {
    const p = sample(s);
    if (s < 750 || inWater(s))
      continue;
    for (const side of [-1, 1]) {
      const x = side * (80 + rnd() * 110), h = 10 + rnd() * (s > 6700 ? 112 : 26);
      if (blocksRoad(p.x + Math.cos(p.part.yaw) * x, p.z - Math.sin(p.part.yaw) * x, 26))
        continue;
      set(p.x + Math.cos(p.part.yaw) * x, p.z - Math.sin(p.part.yaw) * x, p.part.yaw);
      add(0, h / 2, 0, 33, h, 28, '#aca991');
      for (let y = 3; y < h; y += 4.3)
        add(0, y, 0, 33.4, 2.6, 28.4, '#51727c');
    }
  }
  for (let [cx, cz] of [[928, 4144], [7920, 4000]] as [
    number,
    number
  ][]) {
    set(cx, cz, 0);
    add(0, -.11, 0, 134, .244, 14, asphalt);
    for (let side of [-1, 1]) {
      for (let n = 0; n < 6; n++)
        plant(b, side * (26 + n * 6), -22 - rnd() * 15, 1.6, n % 2 === 0);
      for (let n = 0; n < 5; n++)
        plant(b, side * (34 + n * 5), -55, 2, false);
      add(side * 30, .04, -13, 20, .18, 9, '#91a253');
    }
  }
  set(928, 4088, 0);
  building(b, 75, 'Kalos Grand', [42, 26, 9]);
  add(0, .008, 31, 61, .045, 35, '#bea88b');
  for (let x of [-23, -14, 14, 23]) {
    plant(b, x, 24, 1.4, true);
    add(x, .27, 24, 4, .53, 4, ivory, disc);
  }
  set(7920, 3944, 0);
  building(b, 36, 'Mega Park', [52, 44, 6]);
  add(0, .01, 39, 60, .04, 24, '#8b8882');
  set(7744, 3944, 0);
  building(b, 51, 'Kala House', [32, 28, 12]);
  b.finish();
  const live = new Map<number, T.Group>();
  function remove(g: T.Group) {
    scene.remove(g);
    g.traverse(o => {
      if (o instanceof T.InstancedMesh)
        o.dispose();
      else if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
  }
  return { update(s: number) {
      const n = Math.floor(s / 128);
      for (const [i, g] of live)
        if (Math.abs(n - i) > 2) {
          remove(g);
          live.delete(i);
        }
      for (let i = Math.max(0, n - 2); i <= n + 2 && i * 128 < total; i++)
        if (!live.has(i)) {
          const g = streetChunk(i);
          scene.add(g);
          live.set(i, g);
        }
    }, dispose() { live.forEach(remove); remove(base); for (let g of [cube, stone, crown, pole, disc, palmGeometry])
      g.dispose(); mat.dispose(); } };
}
