import { crossings } from './trip';
import * as T from 'three';
import { capitalTypes } from './capital-types';
import { sample, marks, total, inWater, inOld, market } from './trip';
import { surface } from './motor';
import { blocksRoad, lots, stalls, type Lot } from './blocks';
import { elevation } from './roads';
import { terrain } from './terrain';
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
  const set = (x: number, z: number, a: number, follow=false) => {
    const h=elevation(x,z);
    base=new T.Matrix4().makeRotationY(a).setPosition(x,h,z);
    if(follow){
      const c=Math.cos(a),s=Math.sin(a);
      const dx=(elevation(x+c,z-s)-elevation(x-c,z+s))/2;
      const dz=(elevation(x+s,z+c)-elevation(x-s,z-c))/2;
      base.multiply(new T.Matrix4().set(1,0,0,0, dx,1,dz,0, 0,0,1,0, 0,0,0,1));
    }
  };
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
  add(0, h / 2 - 1, 0, w, h + 2, d, paint);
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
// Three connected wings around a private court, with a low gated wall.
function compound(b:Batch,lot:Lot){
  const {w,l,h,paint,trim}=lot,{add}=b;
  const wing=(x:number,z:number,width:number,depth:number)=>{
    add(x,h/2-.8,z,width,h+1.6,depth,paint);
    add(x,h+.17,z,width+.32,.36,depth+.35,trim);
    for(let y=1.55;y<h;y+=3.3)add(x,y,z+depth/2,width*.53,1.45,.14,glass);
  };
  wing(0,-l*.32,w,l*.36);
  for(const side of [-1,1]){
    wing(side*w*.36,l*.15,w*.28,l*.58);
    add(side*w*.34,.5,l*.49,w*.32,2.5,.3,paint);
    add(side*w*.18,.73,l*.49,.34,2.86,.5,trim);
  }
  add(0,.6,l*.49,w*.33,2,.18,'#50706c');
}
function workshop(b:Batch,lot:Lot){
  const {w,l,h,id,paint,trim}=lot,{add,sign}=b;
  const d=l/2,shop=capitalTypes[id]!;
  add(0,h/2-.8,0,w,h+1.6,l,paint);
  // Steel shutters below the verandah and a patchwork of tin roofs.
  for(let j=-1;j<=1;j++){
    const x=j*w*.31;
    add(x,1.35,d+.08,w*.273,2.7,.18,j===0?dark:'#706d5d');
    for(let k=1;k<=8;k++)add(x,.30*k,d+.19,w*.27,.035,.07,'#938776');
    for(let y=4.8;y<h;y+=3.3){
      add(x,y,d+.1,1.6,1.8,.16,dark);
      for(let u=-1;u<=1;u++)add(x+u*.45,y,d+.21,.055,1.8,.07,ivory);
      add(x,y+1,d+.38,2.2,.12,.86,trim);
    }
    add(x,1.48,d+2.28,.11,3,.11,trim,pole);
  }
  add(0,h+.18,0,w+.89,.39,l+.84,trim);
  add(0,3,d+1.25,w+.19,.18,2.8,trim);
  for(let i=0;i<w*2;i++)add(i*.5-w/2,3.11,d+1.22,.078,.08,2.83,'#ad8d69');
  const trade=shop.family==='Industry';
  sign(trade?['PANEL BEATER','TYRE REPAIR','WELDING','AUTO ELECTRIC'][id%4]!:shop.use,0,3.39,d+2.68,w*.83,.78,trade?'#234949':trim);
  if(trade){
    for(let j=0;j<4;j++)add(w*.4,.18+j*.32,d+2.7,.95,.3,.95,'#363939',disc);
    for(let j=-1;j<=1;j++)add(-w*.34,.61,d+1.6+j*.81,.71,1.22,.71,j===0?trim:'#38615d',disc);
  }
}
function streetChunk(id: number) {
  const group = new T.Group(), b = batch(group), { add, set } = b, rand = randFor(id + 379);
  const start = id * 128, end = Math.min(total, start + 128);
  const place = (s: number, x = 0, rot = 0) => {
    const p = sample(s), a = p.part.yaw;
    set(p.x + Math.cos(a) * x, p.z - Math.sin(a) * x, a + rot, true);
  };
  for (let s = start + 2; s < end; s += 4) {
    const p = sample(s), w = p.part.width / 2, water = inWater(s);
    place(s);
    const zebra=crossings.some(v=>Math.abs(v-s)<3)||blocksRoad(p.x,p.z,2,true);
    if(!zebra)add(0,.047,0,.12,.014,2.26,'#ffca68');
    if(s<marks[2]!&&!zebra){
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
        add(x+side*2,-.36,0,1.2,1,4.35,'#797974');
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
        if ((!inOld(s)||s%36===2) && s % 12 === 2 && s > 22 && Math.abs(total - s) > 24)
          plant(b, x + side * 4.7, side * .79, .77 + rand() * .55, s < marks[2]! || rand() > .64);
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
      if(inOld(s)&&s%24===6){
        add(x+side*3.54,4,0,.22,8,.22,'#68503e',pole);
        add(x+side*3.54,7.7,0,2.24,.18,.19,'#735643');
      }
      if (s % 32 === 14) {
        add(x + side * 1.18, 4.1, 0, .145, 8.2, .15, dark, pole);
        add(x - side * .24, 8.1, 0, 3, .13, .15, dark);
        add(x - side * 1.64, 8, 0, .84, .17, .39, '#e4dfcc');
      }
    }
  }
  const gate=marks[4]!+43;
  if(start<=gate&&gate<end){
    place(gate);
    for(const side of [-1,1]){
      add(side*6.42,3.74,0,1.1,7.5,1.35,'#b56742');
      for(const y of [1,5.9,7.48])add(side*6.42,y,0,1.4,.36,1.55,'#f4d8a5');
    }
    add(0,6.6,0,12.7,1.38,.91,'#874027');
    add(0,7.35,0,14.4,.22,1.45,'#dfaa6c');
    place(gate,0,Math.PI);
    b.sign('OLD TOWN',0,6.61,.5,8.4,1.24,'#874027');
  }
  for(const delta of [-102,-35,35,101]){
    const at=marks[7]!+delta;
    if(at<start||at>=end)continue;
    place(at);
    for(const side of [-1,1])add(side*8.5,3.4,0,.14,6.8,.14,'#613f2c',pole);
    for(let i=-12;i<=12;i++){
      const y=5.75+.0066*i*i;
      add(i*.68,y,0,.7,.043,.038,dark,cube,0,.019*i);
      add(i*.68,y-.32,0,.47,.66,.055,['#dc8439','#e6d491','#35857c','#ac4932'][(i+12)%4]!);
    }
  }
  for(const at of crossings){
    if(at<start||at>=end)continue;
    place(at);
    const half=sample(at).part.width/2;
    for(let j=-12;j<=12;j++){
      const top=surface(at+j*.19);
      add(0,(top+.025)/2,j*.19,half*2-.3,top-.025,.2,'#5c5654');
      if(Math.abs(j)<9)for(let i=-Math.floor(half/.93);i<=Math.floor(half/.93);i++)add(i*.88,top+.007,j*.19,.48,.013,.20,'#efe7cd');
    }
    for(const side of [-1,1]){
      add(side*half/2,.046,side*3.5,half-.53,.02,.31,ivory);
      place(at+side*6,side*(half+.51),side>0?0:Math.PI);
      add(0,1.63,0,.086,3.26,.086,dark);
      add(0,2.85,0,1.1,1,.12,'#155c7a');
      b.sign('WALK',0,2.85,.067,1,.55,'#155c7a');
      place(at);
    }
  }
  for(const {s,side} of stalls){
      if(s<start||s>=end)continue;
      place(s,side*(sample(s).part.width/2+5),-side*Math.PI/2);
      const tint=side>0?'#c24323':'#0c706b';
      add(0,1.25,0,.09,2.5,.09,dark);
      add(0,2.5,0,3.5,.17,2.65,tint);
      for(let i=-3;i<=3;i++)add(i*.49,2.56,0,.23,.12,2.67,ivory);
      add(0,.52,.58,2.9,1,1.04,tint);
      for(let i=-4;i<=4;i++)for(let k=0;k<3;k++)add(i*.28,1.11,.23+k*.29,.29,.27,.28,k===1?'#eba326':'#7d9933',stone);
      b.sign(market(s)?(side>0?'PEPPER':'PLANTAIN'):side>0?'SUYA':'FRESH FRUIT',0,2.29,1.34,3.4,.47,tint);
  }
  for(const lot of lots){
    if(lot.at<start||lot.at>=end)continue;
    set(lot.x,lot.z,lot.r);
    if(inOld(lot.at)){
      if(capitalTypes[lot.id]!.family==='Housing')compound(b,lot);
      else workshop(b,lot);
    }
    else building(b,lot.id);
  }
  b.finish();
  return group;
}
export function createStreet(scene: T.Scene) {
  const base = new T.Group(), b = batch(base), { set, add } = b;
  scene.add(base);
  terrain(base);
  add(6000,-.7,4100,14000,.1,9800,'#318599');
  for(let s=marks[2]!;s<marks[4]!;s+=33){
    const {x,z,part}=sample(s),h=elevation(x,z);
    set(x,z,part.yaw);
    for(const side of [-1,1])add(side*6,-h/2-1,0,2,h+2,2,'#797974',pole);
    add(0,-.81,0,21,1.42,2.45,'#797974');
  }
  // Close the small wedge between Marina Drive and the hotel pickup tangent.
  set(928,4144,0,true);add(0,-.058,0,5,.144,13.8,asphalt);
  // Palm Circus, yacht berths and the working waterfront.
  set(880,3368,0);add(0,0,0,51,.55,51,'#648744',disc);
  for(let j=0;j<7;j++)plant(b,14*Math.cos(j*.9),14*Math.sin(j*.9),1.5,true);
  for(let i=0;i<6;i++){
    for(const old of [true,false]){
      set(old?2094-i*9:829+i*43,old?4025+i*42:5035,old?-Math.PI/2:0);
      add(0,.01,38,4,.88,119,'#946c4b');
      for(let j=0;j<4;j++){
        add(6,-.23,32+j*17,5,1.6,13,old?'#9e5032':ivory);
        add(6,1,33+j*17,3.45,1.4,6,old?'#50777a':glass);
        if(!old)add(6,5,29+j*17,.13,10,.13,ivory,pole);
      }
    }
  }
  // Keep the neighbourhoods batched by block. Do not submit thousands
  // of remote buildings to the depth and shadow passes behind the fog.
  const tiles=new Map<number,{cx:number;cz:number;group:T.Group;builder:Batch}>();
  for(const lot of lots){
    if(lot.at>=0)continue;
    const {x,z,w,l,h,r,paint,trim}=lot;
    const cx=Math.floor(x/256)*256+128,cz=Math.floor(z/256)*256+128;
    const key=cx*10000+cz;
    if(!tiles.has(key)){
      const group=new T.Group();
      base.add(group);tiles.set(key,{cx,cz,group,builder:batch(group)});
    }
    const builder=tiles.get(key)!.builder,{add}=builder;
    builder.set(x,z,r);
    if(x>1900&&capitalTypes[lot.id]!.family==='Housing'){
      compound(builder,lot);continue;
    }
    add(0,h/2-1,0,w,h+2,l,paint);
    add(0,h+.17,0,w+.61,.4,l+.6,trim);
    if(x>1900){
      add(0,2.98,l/2+.8,w,.27,2,trim);
      add(0,1.32,l/2,w*.68,2.64,.16,'#50514b');
    }else for(let y=3;y<h;y+=3.6)add(0,y,0,w+.3,1.6,l+.3,'#476375');
  }
  for(const t of tiles.values())t.builder.finish();
  const blocks=[...tiles.values()].map(({cx,cz,group})=>({cx,cz,group}));
  tiles.clear();
  const rnd=randFor(190);
  for (let s = 0; s < total; s += 38) {
    const p = sample(s);
    if (s < marks[10]!)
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
    if (cx>2000) add(0, -.11, 0, 134, .244, 14, asphalt);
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
      const {x,z}=sample(s);
      for(const t of blocks)t.group.visible=(t.cx-x)**2+(t.cz-z)**2<650**2;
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
