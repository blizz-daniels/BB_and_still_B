import {wallPlant} from "./explore/districtRules";
import { beachLand } from "./explore/beachPlan";
import { inLandscape } from "./explore/parcelPlan";
import { streetBox, type StreetBox } from "./collision";
import {exterior} from './models/facades';
import {buildBoat,vessels} from './models/marine';
import {station} from './rescue';
import {inApron} from '../../world/emergency';
import * as campus from './campus';
import * as main from './trip';
import * as T from 'three';
import { capitalTypes } from './capital-types';
import { sample, marks, total } from './trip';
import { surface } from './motor';
import { blocksRoad, lots, stalls, hillStalls, studentArea, type Lot } from './blocks';
import { networks,elevation,westShore } from './roads';
import { terrain } from './terrain';
type Piece = {
  collision?: StreetBox | false;
  matrix: T.Matrix4;
  color: T.Color;
};
export const cube = new T.BoxGeometry(), stone = new T.IcosahedronGeometry(0.5, 0), crown = new T.DodecahedronGeometry(.5, 0), pole = new T.CylinderGeometry(.4, .52, 1, 7), disc = new T.CylinderGeometry(.5, .5, 1, 13);
// Shared blade patch. Vertex colour shades the roots without alpha cards.
const grass = new T.BufferGeometry();
{
  const rng=randFor(783), positions:number[]=[], colours:number[]=[];
  for(let i=0;i<480;i++){
    const a=rng()*Math.PI*2,r=2.48*Math.sqrt(rng()),x=r*Math.cos(a),z=r*Math.sin(a);
    const yaw=rng()*6.28,u=.043*Math.cos(yaw),v=.043*Math.sin(yaw);
    positions.push(x-u,0,z-v,x+u,0,z+v,x+3*v,.45+.55*rng(),z-3*u);
    colours.push(.29,.4,.25,.29,.4,.25,1,1,.76);
  }
  grass.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  grass.setAttribute("color",new T.Float32BufferAttribute(colours,3));
  grass.computeVertexNormals();
}
const blades=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
// Kalagun uses low-poly, overlapping crowns and wind-weighted branch tips.
const canopy = new T.IcosahedronGeometry(.5, 0);
const foliage = new T.MeshLambertMaterial({side:T.DoubleSide});
foliage.name = "Kalos canopy";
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
// Fine masonry grain in metres, stable while the camera moves. Mipmaps
// smooth out the finish in the distance without per-building textures.
const grit=Uint8Array.from({length:128*128},(_,i)=>Math.floor(198+57*(.5+.5*Math.sin(i*774.13+Math.sin(i*5.82)*521))));
const grain=new T.DataTexture(grit,128,128,T.RedFormat);
grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.magFilter=T.LinearFilter;
grain.generateMipmaps=true;grain.minFilter=T.LinearMipmapLinearFilter;grain.needsUpdate=true;
mat.onBeforeCompile=shader=>{
 shader.uniforms.grain={value:grain};
 shader.vertexShader='varying vec3 masonry;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 #include <project_vertex>
 #ifdef USE_INSTANCING
 masonry=(instanceMatrix*vec4(transformed,1.)).xyz;
 #else
 masonry=transformed;
 #endif`);
 shader.fragmentShader='uniform sampler2D grain;varying vec3 masonry;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 uvStone=vec2(masonry.x+.71*masonry.z,masonry.y+.67*masonry.z);
 diffuseColor.rgb*=.58+.47*texture2D(grain,uvStone*.43).r+.13*(texture2D(grain,uvStone*.019).r-.88);`);
};
const dark = '#293434', glass = '#305565', ivory = '#ffedc8', asphalt = '#515054';
export function batch(root: T.Group) {
  const data = new Map<T.BufferGeometry, Piece[]>();
  let base = new T.Matrix4();
  const set = (x: number, z: number, a: number, follow=false, grade?:number) => {
    const h=grade??elevation(x,z);
    base=new T.Matrix4().makeRotationY(a).setPosition(x,h,z);
    if(follow){
      const c=Math.cos(a),s=Math.sin(a);
      const dx=(elevation(x+c,z-s)-elevation(x-c,z+s))/2;
      const dz=(elevation(x+s,z+c)-elevation(x-s,z-c))/2;
      base.multiply(new T.Matrix4().set(1,0,0,0, dx,1,dz,0, 0,0,1,0, 0,0,0,1));
    }
  };
  function add(x: number, y: number, z: number, w: number, h: number, d: number, color: string, g: T.BufferGeometry = cube, a = 0, tilt = 0, collision?: StreetBox | false) {
    let m = new T.Matrix4().makeRotationFromEuler(new T.Euler(0, a, tilt)).scale(new T.Vector3(w, h, d)).setPosition(x, y, z);
    if (!data.has(g))
      data.set(g, []);
    data.get(g)!.push({ collision, matrix: m.premultiply(base), color: new T.Color(color) });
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
      const mesh = new T.InstancedMesh(g, g===grass ? blades : g===palmGeometry||g===canopy ? foliage : mat, items.length);
      items.forEach((item, i) => { mesh.setMatrixAt(i, item.matrix); mesh.setColorAt(i, item.color); });
      if (items.some(p => p.collision !== undefined))
        mesh.userData.streetBoxes = items.map(p => p.collision);
      mesh.castShadow = g !== grass && g !== disc;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  function attach(obj:T.Object3D,x=0,y=0,z=0,yaw=0){
    obj.position.set(x,y,z);obj.rotation.y=yaw;
    obj.applyMatrix4(base);root.add(obj);return obj;
  }
  return { add, set, finish, sign, attach };
}
function randFor(n: number) { return () => ((n = Math.imul(n, 1664525) + 1013904223 >>> 0) / 4294967296); }
export type Batch = ReturnType<typeof batch>;
export function building(b: Batch, index: number, label = '', dims?: number[],apron=true) {
  const k = capitalTypes[index]!, w = dims?.[0] ?? k.width, d = dims?.[1] ?? k.depth, f = dims?.[2] ?? k.floors;
  const { add, sign } = b, hotel = label === 'Kalos Grand', park = label === 'Mega Park', trim = hotel ? '#96502a' : park ? '#bc6337' : k.trim;
  const paint = hotel ? '#eec28d' : park ? '#b3a48c' : k.paint, r = label ? 3.15 : k.rise, h = r * f, front = d / 2;
  exterior(b,w,d,h,index,hotel?'civic':'capital');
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
  if (label && apron)
    add(0, .033, front + 10, Math.min(w, 26), .055, 20, '#c1ae94');
}
export function plant(b: Batch, x: number, z: number, scale: number, palm: boolean) {
  const { add } = b, h = scale * (palm ? 7 : 3.5);
  add(x, h / 2, z, .34, h, .34, '#765239', pole, 0, 0, streetBox('wood', .34, h, .34));
  if (palm) {
    add(x, h, z, h * .92, h * .84, h * .92, '#417644', palmGeometry);
    add(x, h - .15, z, h * .71, h * .8, h * .71, '#709438', palmGeometry, .76);
  }
  else
    for (let i = 0; i < 7; i++) {
      const a = 2.4*i + scale, dx = Math.sin(a), dz = Math.cos(a);
      const y = h + .65 + .56*Math.sin(i*4.4);
      const color = ['#376638','#829b34','#4b7f33','#225c3d','#719536','#95a746'][i%6]!;
      add(x+dx*1.44,y,z+dz*1.44,3.9,2.74,3.8,color,canopy,a,.22);
      add(x+dx*1.96,y+.69,z+dz*1.96,2.16,1.6,2.1,color,canopy,a,-.35);
    }
}
// Three connected wings around a private court, with a low gated wall.
function compound(b:Batch,lot:Lot){
  const {w,l,h,paint,trim}=lot,{add}=b;
  const wing=(x:number,z:number,width:number,depth:number)=>{
    exterior(b,width,depth,h,lot.id,'haven',x,z);
    add(x,h/2-.8,z,width,h+1.6,depth,paint);
    add(x,h+.17,z,width+.32,.36,depth+.35,trim);
    for(let y=1.55;y<h;y+=3.3)add(x,y,z+depth/2,width*.53,1.45,.14,glass);
  };
  wing(0,-l*.32,w,l*.36);
  for(const side of [-1,1]){
    wing(side*w*.36,l*.15,w*.28,l*.58);
    add(side*w*.34,.5,l*.49,w*.32,2.5,.3,paint,cube,0,0,streetBox('masonry',w*.32,2.5,.3));
    add(side*w*.18,.73,l*.49,.34,2.86,.5,trim,cube,0,0,streetBox('masonry',.34,2.86,.5));
  }
  add(0,.6,l*.49,w*.33,2,.18,'#50706c',cube,0,0,streetBox('metal',w*.33,2,.18));
}
function workshop(b:Batch,lot:Lot){
  const {w,l,h,id,paint,trim}=lot,{add,sign}=b;
  const d=l/2,shop=capitalTypes[id]!;
  exterior(b,w,l,h,id,'port');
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
    add(x,1.48,d+2.28,.11,3,.11,trim,pole,0,0,streetBox('metal',.11,3,.11));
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
function anchor(b:Batch,x:number,side:number,height:number,label?:string,tint?:string){
 const node=b.attach(new T.Group(),x);
 node.userData.fixture={side,height,label,tint};
}
function streetChunk(id: number,upper:boolean,interactive=false) {
  const {sample,total,inWater,inOld,market,marks,crossings}=upper?campus:main;
  const {gate,stadium}=campus;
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
    if((upper?w>=7:s<marks[2]!)&&!zebra){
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
      const driveX = p.x+Math.cos(p.part.yaw)*(x+side*3);
      const driveZ = p.z-Math.sin(p.part.yaw)*(x+side*3);
      if(beachLand({x:driveX,z:driveZ},2)||inApron(driveX,driveZ,1.8))continue;
      add(x, .085, 0, .29, .18, 4.04, (s % 8 === 2) ? '#eee4c8' : '#292d29');
      add(x + side * 1.7, .06, 0, 3.2, .12, 4.16, '#b5a592');
      if(!water&&!zebra&&s%(inOld(s)?28:40)===6){
        // Flush storm grates between the kerb and the outside edge line.
        add(x-side*.34,.052,0,.34,.022,.91,'#253537');
        for(let j=-2;j<=2;j++)add(x-side*.34,.066,j*.16,.32,.014,.042,inOld(s)?'#896b53':'#778384');
      }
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
        if(!upper && (!inOld(s)||s%36===2) && s % 12 === 2 && s > 22 && Math.abs(total - s) > 24)
          {const scale=.77+rand()*.55,palm=s<marks[2]!||rand()>.64;const dx=x+side*4.7,dz=side*.79,a=p.part.yaw;if(!interactive||!inLandscape({x:p.x+Math.cos(a)*dx+Math.sin(a)*dz,z:p.z-Math.sin(a)*dx+Math.cos(a)*dz},1.1))plant(b,dx,dz,scale,palm);}
        if(upper&&s%24===2&&s>22&&s<total-79&&Math.abs(s-gate)>36&&Math.abs(s-stadium)>170){
          if(!inOld(s)) floweringTree(b,x+side*4.85,side*.6,.84+rand()*.38,Math.floor(s/48)%3);
          else plant(b,x+side*4.7,side*.79,.8+rand()*.45,rand()>.64);
        }
        if (rand() < (inOld(s)?.09:.024) && !zebra) {
          add(x - side * 1.23, .061, 0, 1.49, .019, 3.14, '#7e9caa', disc, .1);
          add(x - side * 1.14, .078, -.4, .49, .009, .13, '#c6dcd4', disc);
        }
        if (rand() < (inOld(s)?.065:.011) && !zebra) {
          const a = x - side * (1.6 + rand() * 2);
          add(a, .062, 1, 1.24, .026, .81, '#343339', stone, rand());
          add(a, .076, 1, .9, .021, .55, '#262524', disc);
        }
      }
      if(inOld(s)&&s%24===6){
        add(x+side*3.54,4,0,.22,8,.22,'#68503e',pole);
        add(x+side*3.54,7.7,0,2.24,.18,.19,'#735643');
      }
      if(upper&&s%64===14&&s>marks[10]!&&Math.abs(s-gate)>24){
        const tint=(s%128===14)?'#0a544e':'#b35430';
        add(x+side*1.18,5.15,0,.94,2.85,.09,tint);
        add(x+side*1.18,3.79,0,.94,.2,.11,'#eeb960');
        add(x+side*1.18,5.55,-.07,.46,.46,.05,'#f0c471',cube,0,Math.PI/4);
        add(x+side*1.18,4.85,-.07,.43,.07,.05,ivory);
        add(x+side*1.18,4.64,-.07,.29,.07,.05,ivory);
      }
      if (interactive && s % 32 === 14) anchor(b,x+side*1.18,side,8.2);
      else if (s % 32 === 14) {
        add(x + side * 1.18, 4.1, 0, .145, 8.2, .15, dark, pole);
        add(x - side * .24, 8.1, 0, 3, .13, .15, dark);
        add(x - side * 1.64, 8, 0, .84, .17, .39, '#e4dfcc');
      }
    }
  }
  if(upper){
  if(start<=gate&&gate<end){
    place(gate,0,Math.PI);
    entrance(b);
  }
  for(const at of [marks[13]!+44,marks[17]!+54,marks[25]!+46]){
    if(at>=start&&at<end){place(at,-13,Math.PI/2);shelter(b)}
  }
  }else{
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
  }
  for(const at of crossings){
    if(at<start||at>=end)continue;
    place(at);
    const half=sample(at).part.width/2;
    for(let j=-12;j<=12;j++){
      const top=surface(at+j*.19,crossings);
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
  for(const {s,side,x,z} of upper?hillStalls:stalls){
      if(inApron(x,z,2)||(interactive&&inLandscape({x,z},2)))continue;
      if(s<start||s>=end)continue;
      place(s,side*(sample(s).part.width/2+5),-side*Math.PI/2);
      const tint=side>0?'#c24323':'#0c706b';
      if(interactive){
        anchor(b,0,side,0,market(s)?(side>0?'PEPPER':'PLANTAIN'):side>0?'SUYA':'FRESH FRUIT',tint);
        continue;
      }
      add(0,1.25,0,.09,2.5,.09,dark);
      add(0,2.5,0,3.5,.17,2.65,tint);
      for(let i=-3;i<=3;i++)add(i*.49,2.56,0,.23,.12,2.67,ivory);
      add(0,.52,.58,2.9,1,1.04,tint);
      for(let i=-4;i<=4;i++)for(let k=0;k<3;k++)add(i*.28,1.11,.23+k*.29,.29,.27,.28,k===1?'#eba326':'#7d9933',stone);
      b.sign(market(s)?(upper?(side>0?'PRINT & BIND':'BOLE & FISH'):(side>0?'PEPPER':'PLANTAIN')):side>0?'SUYA':'FRESH FRUIT',0,2.29,1.34,3.4,.47,tint);
  }
  for(const lot of lots){
    if(lot.upper!==upper||lot.at<start||lot.at>=end)continue;
    set(lot.x,lot.z,lot.r);
    if(interactive&&lot.x<1710)continue;
    if(station(b,lot.x,lot.z))continue;
    if(inOld(lot.at)){
      if(capitalTypes[lot.id]!.family==='Housing')compound(b,lot);
      else {workshop(b,lot);wallPlant(b,'old',Math.round(lot.x*27+lot.z*43),lot.w/2,lot.l/2+.2,capitalTypes[lot.id]!.family);}
    }
    else if(upper)college(b,lot);
    else building(b,lot.id);
  }
  b.finish();
  return group;
}
export function createStreet(scene: T.Scene,island=false) {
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
  // Keep trees and the Grand gardens off the surrounding public floors and ramps.
  const clear=(x:number,z:number)=>!island||(!inLandscape({x,z},1.2)&&!lots.some(p=>{
    const a=x-p.x,b=z-p.z;
    if(Math.abs(a)>32||Math.abs(b)>32)return false;
    const u=Math.abs(a*Math.cos(p.r)-b*Math.sin(p.r)),v=a*Math.sin(p.r)+b*Math.cos(p.r);
    return (u<p.w/2+1.5&&Math.abs(v)<p.l/2+1.5)||(u<2.8&&v>0&&v<p.l/2+6);
  }));
  // Palm Circus, yacht berths and the working waterfront.
  set(880,3368,0);add(0,0,0,51,.55,51,'#648744',disc);
  for(let j=0;j<7;j++)plant(b,14*Math.cos(j*.9),14*Math.sin(j*.9),1.5,true);
  for(let i=0;i<6;i++){
    for(const old of [true,false]){
      const x=old?2014-i*4:829+i*43,z=old?4310+i*40:5044;
      set(x,z,old?-Math.PI/2:0,false,0);
      // Keep the offshore end fixed and start the decking at the curved seawall.
      let start=-21.5;
      if(!old)for(let j=1;j<westShore.length;j++){
        const [a,b]=westShore[j-1]!,[u,v]=westShore[j]!;
        if((a>x)!==(u>x))start=Math.max(start,b+(x-a)*(v-b)/(u-a)-z);
      }
      add(0,.01,(start+97.5)/2,4,.88,97.5-start,'#946c4b');
      for(let j=0;j<4;j++){
        b.attach(buildBoat(vessels[old?2:4]!),6,-.56,32+j*17);
      }
    }
  }
  const arena=new T.Group(),hall=new T.Group();
  base.add(arena,hall);
  if(!island){makeStadium(arena);makeHall(hall);}
  // Keep the neighbourhoods batched by block. Do not submit thousands
  // of remote buildings to the depth and shadow passes behind the fog.
  const tiles=new Map<number,{cx:number;cz:number;group:T.Group;builder:Batch}>();
  for(const lot of lots){
    if(lot.at>=0||island)continue;
    const {x,z,w,l,h,r,paint,trim}=lot;
    const size=x<1710?104:192;
    const cx=Math.floor(x/size)*size+size/2,cz=Math.floor(z/size)*size+size/2;
    const key=cx*10000+cz;
    if(!tiles.has(key)){
      const group=new T.Group();
      base.add(group);tiles.set(key,{cx,cz,group,builder:batch(group)});
    }
    const builder=tiles.get(key)!.builder,{add}=builder;
    builder.set(x,z,r);
    if(x<1710){
      // Walks and planted boundaries run between the entrance and the public footway.
      builder.set(x,z,r,true);
      const n=lot.id%3;
      const gap=Math.max(1,21-l/2);
      add(0,-.097,l/2+gap/2,2.75,.16,gap,'#c9b297');
      for(const side of [-1,1]){
        add(side*w*.31,.21,l/2+1.7,w*.32,.67,.78,'#4b6b35');
        add(side*w*.31,.08,l/2+1.7,w*.33,.45,1.04,'#b2a68c');
        if(w>10)plant(builder,side*(w/2-1.9),l/2+3,1+n*.14,n===1);
      }
      builder.set(x,z,r);
    }
    if(!lot.campus&&x>1900&&capitalTypes[lot.id]!.family==='Housing'){
      compound(builder,lot);continue;
    }
    exterior(builder,w,l,h,lot.id+x,lot.campus?'civic':'capital',0,0,true);
    add(0,h/2-1,0,w,h+2,l,paint);
    add(0,h+.17,0,w+.61,.4,l+.6,trim);
    if(lot.campus){
      for(let y=2;y<h;y+=3.45){
        add(0,y,0,w+.17,1.65,l+.17,'#3b5658');
        add(0,y+1.24,0,w+.86,.4,l+.86,'#f5e5c2');
      }
      for(let sign of [-1,1])add(sign*w*.35,h/2,0,1,h,l+1.4,trim);
    }else if(x>1900){
      add(0,2.98,l/2+.8,w,.27,2,trim);
      add(0,1.32,l/2,w*.68,2.64,.16,'#50514b');
    }else for(let y=3;y<h;y+=3.6)add(0,y,0,w+.3,1.6,l+.3,'#476375');
  }
  // Secondary streets and the original tour use the same world survey.
  for(const road of networks){
    if(road.district!=='west')continue;
    for(let j=1;j<road.v.length;j++){
      const [x,z]=road.v[j]!,[u,v]=road.v[j-1]!;
      if(z<2950||z>5010||Math.hypot(x-928,z-4144)<14)continue;
      const a=Math.atan2(x-u,z-v);
      const cx=Math.floor(x/104)*104+52,cz=Math.floor(z/104)*104+52,key=cx*10000+cz;
      if(!tiles.has(key)){
       const group=new T.Group();base.add(group);tiles.set(key,{cx,cz,group,builder:batch(group)});
      }
      const q=tiles.get(key)!.builder;
      q.set((u+x)/2,(v+z)/2,a,true);
      if(j%2===0)q.add(0,.021,0,.13,.025,3.9,'#f3e5c6');
      for(const sign of [-1,1]){
       const off=(road.w*.5+2.55)*sign;
       if(blocksRoad(x+Math.cos(a)*off,z-Math.sin(a)*off,1.6))continue;
       q.add((road.w*.5-.21)*sign,.017,0,.095,.03,Math.hypot(x-u,z-v)+.03,'#dfd1ac');
       if(j%5===0){const x0=(u+x)/2+Math.cos(a)*off,z0=(v+z)/2-Math.sin(a)*off;if(!island||!inLandscape({x:x0,z:z0},1.1))plant(q,off,0,1.28,j%3===0);}
       else if(j%8===2){
        if(island){if(!inLandscape({x:(u+x)/2+Math.cos(a)*off,z:(v+z)/2-Math.sin(a)*off},.5))anchor(q,off,sign,6.55);continue;}
        q.add(off,3.15,0,.13,6.55,.13,'#333f40',pole,0,0,streetBox('metal',.13,6.55,.13));
        q.add(off-sign*.71,6.24,0,1.55,.12,.17,'#344246');
        q.add(off-sign*1.25,6.15,0,.79,.11,.32,ivory);
       }
      }
    }
  }
  if(island){
    const rng=randFor(507);
    for(let z=3000;z<4990;z+=15){
      const bounds:number[]=[];
      for(let i=1;i<westShore.length;i++){
        const [x0,z0]=westShore[i-1]!, [x1,z1]=westShore[i]!;
        if((z0>z)!==(z1>z))bounds.push(x0+(x1-x0)*(z-z0)/(z1-z0));
      }
      if(bounds.length!==2)continue;
      for(let x=Math.min(...bounds)+21;x<Math.max(...bounds)-21;x+=15){
        const X=x+rng()*6,Z=z+rng()*6;
        if(blocksRoad(X,Z,6)||inApron(X,Z,7)||!clear(X,Z)||
          (Math.abs(X-928)<48&&Z>4060&&Z<4160)||
          [0,1,2,3].some(i=>!clear(X+5*Math.cos(i*1.57),Z+5*Math.sin(i*1.57))))continue;
        // Sample before culling so inland vegetation keeps its original seed.
        const angle=rng()*6.28,tufts=Array.from({length:4},()=>[.29+rng()*.27,rng()<.5?'#9db94b':'#749934',rng()*6] as const);
        const tree=rng()<.13 ? {size:1+rng()*.55,palm:rng()<.28} : undefined;
        const flowers=rng()<.19;
        if(beachLand({x:X,z:Z},4))continue;
        const cx=Math.floor(X/104)*104+52,cz=Math.floor(Z/104)*104+52,key=cx*10000+cz;
        if(!tiles.has(key)){
          const group=new T.Group();base.add(group);
          tiles.set(key,{cx,cz,group,builder:batch(group)});
        }
        const q=tiles.get(key)!.builder;
        q.set(X,Z,angle,true);
        tufts.forEach(([h,color,r],k)=>q.add(k%2?2:-2,-.21,k<2?2:-2,1,h,1,color,grass,r,0,false));
        if(tree)plant(q,0,0,tree.size,tree.palm);
        if(flowers)for(let k=-2;k<=2;k++){
          const dz=.26*k*k;
          q.add(k,.17,dz,1.55,.89,1.44,k%2?'#487832':'#689537',crown);
          q.add(k,.57,dz,.39,.24,.44,k%2?'#ffc751':'#ed7964',stone);
        }
      }
    }
  }
  for(const t of tiles.values())t.builder.finish();
  const blocks=[...tiles.values()].map(({cx,cz,group})=>({cx,cz,group}));
  tiles.clear();
  const rnd=randFor(190);
  // The mainland skyline and Mega Park are kilometres outside free-roam fog.
  if(!island)for (let s = 0; s < total; s += 38) {
    const p = sample(s);
    if (s < marks[10]!)
      continue;
    for (const side of [-1, 1]) {
      const x = side * (80 + rnd() * 110), h = 10 + rnd() * (s > 6700 ? 112 : 26);
      if (blocksRoad(p.x + Math.cos(p.part.yaw) * x, p.z - Math.sin(p.part.yaw) * x, 26))
        continue;
      set(p.x + Math.cos(p.part.yaw) * x, p.z - Math.sin(p.part.yaw) * x, p.part.yaw);
      exterior(b,33,28,h,s,'glass',0,0,true);
      add(0, h / 2, 0, 33, h, 28, '#aca991');
      for (let y = 3; y < h; y += 4.3)
        add(0, y, 0, 33.4, 2.6, 28.4, '#51727c');
    }
  }
  for (let [cx, cz] of [[928, 4144], [7920, 4000]] as [
    number,
    number
  ][]) {
    if(island && cx>2000) continue;
    set(cx, cz, 0);
    if (cx>2000) add(0, -.11, 0, 134, .244, 14, asphalt);
    for (let side of [-1, 1]) {
      for (let n = 0; n < 6; n++)
        {const dx=side*(26+n*6),dz=-22-rnd()*15;if(clear(cx+dx,cz+dz))plant(b,dx,dz,1.6,n%2===0)}
      for (let n = 0; n < 5; n++)
        if(clear(cx+side*(34+n*5),cz-55))plant(b, side * (34 + n * 5), -55, 2, false);
      if(clear(cx+side*30,cz-13))add(side * 30, .04, -13, 20, .18, 9, '#91a253');
    }
  }
  // Grand Court drop-off garden. Leave the centre clear for turning.
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      const x=928+side*(10+j*6.1),z=4158+Math.sin(j)*1.5;
      if(blocksRoad(x,z,2.7)||!clear(x,z))continue;
      set(x,z,0,true);plant(b,0,0,1.46,j%3!==0);
      add(0,.2,0,4.95,.57,1.32,'#486332');
      add(0,.01,0,5.1,.36,1.54,ivory);
    }
  }
  set(928, 4088, 0);
  if(!island)building(b, 75, 'Kalos Grand', [42, 26, 9]);
  add(0, .008, 31, 61, .045, 35, '#bea88b');
  for(let i=-6;i<=6;i++){
    add(1+i*3.35,.046,33,.09,.018,6.1,'#f5e6c6');
    if(i<6)add(2.65+i*3.35,.046,30,3.36,.018,.11,'#f5e6c6');
  }
  if(!island)for (let x of [-23, -14, 14, 23]) {
    if(!clear(928+x,4112))continue;
    plant(b, x, 24, 1.4, true);
    add(x, .27, 24, 4, .53, 4, ivory, disc);
  }
  if(!island){
  set(7920, 3944, 0);
  building(b, 36, 'Mega Park', [52, 44, 6]);
  add(0, .01, 39, 60, .04, 24, '#8b8882');
  set(7744, 3944, 0);
  building(b, 51, 'Kala House', [32, 28, 12]);
  }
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
  return { update(s: number, upper=false, eye?:{x:number,z:number}) {
      const {x,z}=eye??(upper?campus.sample:sample)(s);
      arena.visible=Math.hypot(x-2850,z-1510)<570;
      hall.visible=Math.hypot(x-3755,z-1840)<560;
      for(const t of blocks)t.group.visible=(t.cx-x)**2+(t.cz-z)**2<(island?328:490)**2;
      if(island)for(const t of blocks)if(t.group.visible)
        for(const child of t.group.children)if(child instanceof T.InstancedMesh && child.geometry===grass)
          child.visible=(t.cx-x)**2+(t.cz-z)**2<138**2;
      const wanted=new Set<number>();
      function neighbourhood(m:number,branch:boolean){
        const n=Math.floor(m/128),limit=branch?campus.total:total;
        for(let i=Math.max(0,n-(island?0:2));i<=n+(island?0:2)&&i*128<limit;i++){
          const key=branch?-1-i:i;
          wanted.add(key);
          if(live.has(key))continue;
          const g=streetChunk(i,branch,island);scene.add(g);live.set(key,g);
        }
      }
      if(island){
        for(let m=0;m<=marks[2]!;m+=128){
          neighbourhood(m,false);
          const here=sample(m+64);
          live.get(m/128)!.visible=Math.hypot(x-here.x,z-here.z)<375;
        }
      }else neighbourhood(s,upper);
      // Stream both sides before the turn. Keep one WebGL context throughout.
      if(Math.hypot(x-3544,z-3136)<265)neighbourhood(upper?marks[9]!:0,!upper);
      for(const [i,g] of live)if(!wanted.has(i)){remove(g);live.delete(i)}
    }, dispose() { live.forEach(remove); remove(base); for (let g of [cube, stone, crown, pole, disc, palmGeometry, canopy])
      g.dispose(); grain.dispose(); mat.dispose(); foliage.dispose(); } };
}
const green='#10534e',red='#a64d30',brass='#e5ae47',tile='#fff1ce',shade='#234145';
function floweringTree(b:Batch,x:number,z:number,k:number,variant:number){
 const {add}=b;
 add(x,2.8*k,z,.42*k,6*k,.4*k,'#705044',pole,0,0,streetBox('wood',.42*k,6*k,.4*k));
 const colours=variant===0?['#bc4b2d','#d75b2a','#df6c35','#c94820']:variant===1?['#43804c','#629140','#4f743c','#347456']:['#88689b','#9578ac','#806594','#aa8ab1'];
 for(let j=0;j<5;j++){
   const angle=2.4*j;
   add(x+Math.sin(angle)*1.42*k,(5.55+j*.4)*k,z+Math.cos(angle)*1.35*k,4.3*k,2.65*k,4.3*k,j===0?'#406335':colours[j-1]!,crown,j);
 }
}
function entrance(b:Batch){
 const {add,sign}=b;
 for(const side of [-1,1]){
   const x=8.9*side;
   add(x,4.3,0,2.65,10,3.35,red);
   add(x,4.5,1.73,1.8,8.5,.28,green);
   for(const y of [.4,7.15,9.5])add(x,y,0,3.2,.58,3.95,tile);
   add(x,9.95,0,2.85,.48,3.28,green);
   add(x,5.16,1.95,1.17,1.17,.19,brass,cube,0,.785);
   add(x,5.16,2.03,.82,.82,.16,green,cube,0,.785);
   add(16*side,2,0,12,4.45,1.2,red);
   add(16*side,4.24,0,12,.37,1.65,tile);
   for(let j=0;j<4;j++)add((12+j*3)*side,2.4,0,.48,5,1.53,red);
   sign(side>0?'KNOWLEDGE':'SERVICE',side*16,2.59,.84,8.8,1.74,green);
   add(side*21.5,6,0,.2,12,.22,'#c9d2c3',pole);
   for(let j=0;j<3;j++)add(side*(22.1+j*1.2),10.83,0,1.23,2.08,.12,j===1?tile:green);
   plant(b,side*15,5,1.44,true);plant(b,side*20,8,1.2,true);
 }
 add(0,7.3,0,17,2.42,2.66,green);
 add(0,8.6,0,18.58,.28,2.99,brass);
 add(0,6.02,0,17,.22,2.86,tile);
 sign('UNIVERSITY OF KALOS',0,7.35,1.36,14.9,2.12,green);
}
function shelter(b:Batch){
 const {add,sign}=b;
 for(const side of [-1,1])add(side*4.5,1.5,0,.15,3.1,.15,green,pole);
 add(0,3.17,0,10,.38,3.75,green);add(0,.51,.2,8,.22,1.15,brass);
 add(0,1.7,-.46,9,2.78,.2,'#294b4b');
 sign('CAMPUS SHUTTLE',0,3.18,1.91,7,.85,green);
 for(let j=0;j<3;j++)sign(['HALLS','SPORTS','LIBRARY'][j]!,j*2.7-2.7,1.8,-.31,2.48,.62,red);
}
// Student residences have shaded open galleries, external rails, drying lines
// and water tanks. Faculty blocks use sun screens and a colonnade.
function college(b:Batch,lot:Lot){
 const {add,sign}=b,{id,w,l,h,paint,trim,at}=lot;
 const hostel=studentArea(at),floors=Math.round(h/3.45),d=l/2;
 const names=['RIVER HALL','PALM HALL','UNITY HALL','HILL HOUSE','CORAL HALL','HORIZON HALL'];
 const uses=['FINE ARTS','SOCIAL SCIENCES','COMPUTING','ENGINEERING','SCIENCES','DESIGN STUDIO','LAW','ARCHITECTURE'];
 const order=lots.filter(l=>l.upper&&l.at>=0&&l.at<at&&studentArea(l.at)===hostel&&l.campus).length;
 const index=order+(lot.r>campus.sample(at).part.yaw?1:0);
 const label=hostel?names[index%names.length]!:uses[index%uses.length]!;
 exterior(b,w,l,h,index,'civic');
 add(0,h/2-1.4,0,w,h+2.8,l,paint);
 add(0,-.65,d+2,w+1,1.52,5.4,'#bda885');
 for(let i=0;i<floors;i++){
   const y=3.45*i;
   for(let j=0;j<7;j++){
     const x=(j-3)*w/7.3;
     add(x,y+1.58,d+.06,w/9,1.83,.14,glass);
     if(hostel)add(x-1.24,y+1.2,d+.18,.83,2.42,.2,trim);
     if(i&&hostel&&(i+j+id)%3===0){
       for(let n=0;n<3;n++)add(x-.9+n*.78,y+1.27,d+1.95,.62,.98+n*.16,.1,['#ecbd53',tile,'#49658d','#c4593b'][(i+j+n)%4]!);
     }
   }
   for(const side of [-1,1]){
     add(side*w/2,y+1.6,0,.1,1.7,l*.82,glass);
     for(let j=-2;j<=2;j++)add(side*(w/2+.16),y+1.65,j*l*.17,.4,2.1,.36,tile);
   }
   add(0,y+3.25,d+.9,w+.7,.35,2.45,hostel?tile:trim);
   if(i&&hostel){
     add(0,y+.58,d+1.9,w,.61,.1,green);
     add(0,y+1.08,d+1.9,w,.09,.095,tile);
   }
 }
 for(let j=-4;j<=4;j++)add(j*w/8,h/2,d+1.78,hostel?.22:.53,h+.4,hostel?.24:1.6,hostel?trim:tile);
 add(0,h+.18,0,w+1,.57,l+1,trim);
 add(w*.2,h+.83,0,5,1.7,4,paint);
 for(const side of [-1,1])add(-w*.22+side*1.28,h+1.42,0,2.25,2.6,2.25,shade,pole);
 add(0,3.62,d+3,12,.46,4.2,green);
 sign(label,0,3.68,d+5.18,10,1.21,green);
 for(let j=0;j<3;j++)add(0,.07+.09*j,d+5.2-j*.65,8,.2,.75,tile);
 if(!hostel&&id%2===0){
   add(-w*.38,h*.54,d+2,2.25,h+.56,.52,red);
   for(let j=0;j<4;j++)add(-w*.38,h*.75-j*.57,d+2.29,1.47,.29,.12,brass);
 }
}
function makeHall(root:T.Group){
 const b=batch(root),{add,sign}=b;
 b.set(3755,1840,-Math.PI/2);
 add(0,-1.78,0,132,3.45,64,'#c6b38e');
 exterior(b,107,29,17,31,'civic');
 add(0,8,0,107,19,29,red);
 add(0,17,0,112,.6,32,tile);add(0,17.84,0,110,1.2,30,green);
 for(let j=-11;j<=11;j++){
   const x=j*4.55;
   for(let y of [3.55,9.31,14])add(x,y,14.6,3.5,3.18,.29,glass);
   add(x,8,16.6,.76,17,1,tile);
   if(Math.abs(j)<3)add(x,5.28,21.3,1.38,11.2,1.38,tile,pole);
 }
 for(let side of [-1,1]){
   add(side*48,9.2,8,15,21,32,'#bc633c');
   add(side*48,20,8,16,.8,34,tile);
   add(side*48,9.8,24.1,12,15,.33,green);
   for(let j=-2;j<=2;j++)add(side*48+2.4*j,10,24.48,.28,16,.53,brass);
   for(let j=0;j<5;j++)plant(b,side*(19+j*7),35,1.35,true);
 }
 for(let j=0;j<9;j++)add(0,.10*j,29-j*.74,26-j*.72,.4,.85,tile);
 add(0,12,20,27,2.5,6.7,green);
 sign('SENATE HOUSE',0,12.1,23.39,23,2.42,green);
 add(0,13.55,20,28,.54,7.8,tile);
 // Bell tower and four clock faces on the skyline.
 add(0,23.3,0,14,45,14,red);
 for(let j of [-1,1])for(let k of [-1,1])add(j*6.84,25,k*6.84,1.11,42,1.11,tile);
 for(let y of [21,32,44.8,46])add(0,y,0,16.7,.77,16.7,tile);
 for(let i=0;i<4;i++)add(0,46.85+i*.86,0,16-i*3,.9,16-i*3,green);
 add(0,52,0,.36,6,.36,brass,pole);
 add(0,54.8,0,1.18,1.18,1.18,brass,crown);
 for(let j=-2;j<=2;j++)add(j*2.07,26.74,7.12,1.13,8.74,.24,shade);
 const face=document.createElement('canvas');face.width=face.height=384;
 const ctx=face.getContext('2d')!;ctx.translate(192,192);
 ctx.fillStyle='#fff1bb';ctx.strokeStyle='#123f40';ctx.lineWidth=19;
 ctx.beginPath();ctx.arc(0,0,180,0,2*Math.PI);ctx.fill();ctx.stroke();
 for(let i=0;i<60;i++){ctx.lineWidth=i%5===0?9:3;ctx.beginPath();ctx.moveTo(0,-159);ctx.lineTo(0,i%5===0?-130:-148);ctx.stroke();ctx.rotate(Math.PI/30)}
 ctx.lineCap='round';ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(-76,-46);ctx.lineTo(0,0);ctx.lineTo(108,-65);ctx.stroke();
 const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;
 const material=new T.MeshBasicMaterial({map,transparent:true});
 for(let i=0;i<4;i++){
   const a=i*Math.PI/2,m=new T.Mesh(new T.PlaneGeometry(10.9,10.9),material);
   m.rotation.y=a;m.position.set(3755+7.15*Math.sin(a),elevation(3755,1840)+38.25,1840+7.15*Math.cos(a));root.add(m);
 }
 for(const side of [-1,1]){
   add(side*21,.14,55,22,1.15,34,'#839347');
   for(let j=0;j<3;j++)plant(b,side*20,41+j*13,1.44,true);
 }
 for(const side of [-1,1]){
   for(let i=0;i<7;i++){
     const x=side*(32+7.5*i);
     plant(b,x,46+(i%2)*6,1.15,false);
     if(i<6)floweringTree(b,x,72,1.35,i%3);
   }
   for(let i=0;i<5;i++){
     const z=81+i*16;
     floweringTree(b,side*31,z,1.36,(i+1)%3);
     plant(b,side*48,z-5,1.35,false);
     add(side*18,.36,z,1.85,.86,14,'#526b32');
     add(side*18,.79,z,1.74,.26,13,i%2?'#c35443':'#e1a942');
     add(side*21,.015,z,3,.08,16.03,'#b8a280');
   }
 }
 add(0,.024,44,34,.036,34,'#bfa57e',disc);
 add(0,.24,44,14,.85,14,'#c1a377',disc);
 add(0,.69,44,13,.16,13,'#439695',disc);
 for(let j=0;j<4;j++)add(0,1.26+j*.81,44,4-j*.72,1.12,4-j*.72,tile,disc);
 add(0,5.1,44,2.28,2.7,2.28,brass,crown);
 b.finish();
}
function makeStadium(root:T.Group){
 const b=batch(root),{add,sign}=b;
 b.set(2850,1510,0);
 const stripe='#fff6df',clay='#a34532';
 add(0,-1.27,0,258,3.55,213,'#ad9b7d');
 add(0,.6,0,233,.45,198,'#738344');
 // Two straight sections and a semicircle at either end of the track.
 add(0,.86,0,98,.14,128,clay);
 for(const side of [-1,1])add(side*49,.86,0,128,.14,128,clay,disc);
 add(0,.94,0,98,.15,102,'#568345');
 for(const side of [-1,1]){
   add(side*49,.94,0,102,.15,102,'#578743',disc);
   for(let j=0;j<7;j++){
     const r=52+j*1.82;
     add(0,1.04,side*r,98,.035,.19,'#f2c4a3');
     for(let i=0;i<36;i++){
       const a=(i+.5)*Math.PI/36;
       add(side*(49+Math.sin(a)*r),1.04,Math.cos(a)*r,Math.PI*r/36+.08,.03,.17,'#edc7aa',cube,side*a);
     }
   }
 }
 for(let i=0;i<14;i++)add((i-6.5)*7.5,1.045,0,7.5,.075,68,i%2?'#6da643':'#629942');
 const line=(x:number,z:number,w:number,l:number)=>add(x,1.102,z,w,.035,l,stripe);
 line(0,0,.28,68);
 for(let i=0;i<40;i++)add(Math.sin(i*Math.PI/20)*9.15,1.104,Math.cos(i*Math.PI/20)*9.15,1.5,.035,.25,stripe,cube,i*Math.PI/20);
 const rng=randFor(571);
 for(let side of [-1,1]){
   line(0,side*34,105,.24);line(side*52.5,0,.25,68);
   line(side*36,0,.24,40);line(side*47,0,.24,18);
   for(let d of [-1,1]){
     line(side*44.25,d*20,16.5,.24);line(side*49.75,d*9,5.5,.24);
     add(side*52.5,2.3,d*3.66,.2,2.5,.2,stripe);
   }
   add(side*52.5,3.55,0,.2,.2,7.6,stripe);
   for(let row=0;row<13;row++){
     const height=2+1.12*row;
     add(0,height/2,side*(68+row*1.63),153,height,1.77,row%4<2?green:brass);
     for(let col=-6;col<=6;col++)add(col*12,height+.1,side*(68+row*1.63),1.1,.21,1.75,tile);
     for(let k=0;k<24;k++)add(rng()*148-74,height+.45,side*(68+row*1.63),.7,.9,.68,[tile,shade,red,green,brass][Math.floor(rng()*5)]!,stone);
   }
   for(let k=-5;k<=5;k++){
     add(k*14,10,side*89,.62,20,.65,shade,pole);
     add(k*14,19.8,side*83,13.7,.41,16,side===1?green:tile);
     add(k*14,19.44,side*91,13.9,1.5,.5,brass);
   }
   for(const d of [-1,1]){
     add(side*85,20,d*72,.98,40,1,'#899394',pole);
     add(side*85,39.6,d*72,10,5.3,.8,shade,cube,side*d*.4);
     for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
       add(side*85+i*1.7,39.7+j*1.48,d*72-.75*d-i*side*d*.7,1.42,1.2,.2,'#fff6cd',cube,side*d*.4);
     }
   }
 }
 add(0,7.5,93,147,14.5,6,red);
 for(let i=-7;i<=7;i++){
   add(i*9.5,4.8,96.2,6.1,8.4,.44,shade);
   add(i*9.5,9.04,96.7,7,.47,1.46,tile);
   add(i*9.5+4.75,7.4,96.48,.64,14.6,.66,tile);
 }
 sign('KALOS UNIVERSITY STADIUM',0,12.18,97,55,4.55,green);
 add(109,8,0,2,15,33,shade);
 b.set(2957,1510,-Math.PI/2);sign('KALOS   2   –   1   VISITORS',0,10.1,.52,28,8,green);
 b.finish();
}
