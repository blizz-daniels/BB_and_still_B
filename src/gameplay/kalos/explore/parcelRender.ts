import * as T from "three";
import {beachLand} from "./beachPlan";
import {
  batch,
  cube,
  disc,
  plant,
  stone,
  pole,
  crown,
  type Batch,
} from "../street";
import { elevation } from "../roads";
import { streetBox } from "../collision";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import {
  allParcels,
  allBays,
  grandParcel,
  worldPoint,
  pavedRects,
  groves,
  meadows,
  woodlands, canopyTrees,
  localLanes,
  localLinks,
  publicSpaces,
  approachRects,
  contains,
  type PublicSpace,
  type Point,
  type Bay,
  type Rectangle,
} from "./parcelPlan";
import { capitalTypes } from "../capital-types";

type Shape = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
  material: "wood" | "metal" | "masonry";
};
type Tile = {
  x: number;
  z: number;
  root: T.Group;
  b: Batch;
  shapes: Shape[];
  bodies?: ReturnType<PhysicsWorld["addBox"]>[];
  detail: T.Group;
  d: Batch;
  surfaces: Map<string, { vertices: number[]; indices: number[] }>;
};
const sand = "#c7b69b",
  cream = "#f1dfbd",
  steel = "#263e42",
  grass = "#54774b",
  asphalt = "#626669",
  line = "#f3e6bc";
export function compoundWorld(scene: T.Scene, physics: PhysicsWorld) {
  const tiles = new Map<string, Tile>();
  const tile = (p: Point) => {
    const x = Math.floor(p.x / 112) * 112 + 56,
      z = Math.floor(p.z / 112) * 112 + 56,
      k = x + "/" + z;
    let t = tiles.get(k);
    if (!t) {
      const root = new T.Group(),
        detail = new T.Group();
      root.add(detail);
      scene.add(root);
      t = {
        x,
        z,
        root,
        b: batch(root),
        detail,
        d: batch(detail),
        shapes: [],
        surfaces: new Map(),
      };
      tiles.set(k, t);
    }
    return t;
  };
  function box(
    t: Tile,
    p: Point & { r: number },
    x: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    y = 0,
    material: Shape["material"] = "masonry",
    solid = true,
  ) {
    const a = worldPoint(p, x, z),
      level = elevation(a.x, a.z) - 0.08;
    t.b.set(a.x, a.z, p.r, false, level);
    t.b.add(0, y + h / 2, 0, w, h, d, color, cube, 0, 0, false);
    if (solid)
      t.shapes.push({
        ...a,
        y: level + y + h / 2,
        w,
        h,
        d,
        yaw: p.r,
        material,
      });
  }
  function fence(
    t: Tile,
    p: Point & { r: number },
    x: number,
    z: number,
    w: number,
    h: number,
    angle: number,
    wall: boolean,
  ) {
    if (w < 0.45) return;
    const a = worldPoint(p, x, z),
      rot = { ...a, r: p.r + angle };
    // Stepped foundation follows the actual sloping ground. One collider per
    // visible segment rather than one per decorative rail.
    const n = Math.ceil(w / 3.6);
    for (let i = 0; i < n; i++) {
      const at = w * ((i + 0.5) / n - 0.5),
        s = w / n,
        base = wall ? h : 0.48;
      box(
        t,
        rot,
        at,
        0,
        s + 0.035,
        base,
        0.26,
        wall ? sand : cream,
        0,
        "masonry",
        wall,
      );
      if (!wall) {
        box(
          t,
          rot,
          at,
          0,
          s + 0.035,
          0.09,
          0.24,
          steel,
          h - 0.08,
          "metal",
          false,
        );
        box(t, rot, at, 0, s + 0.035, 0.07, 0.15, steel, 0.58, "metal", false);
        const c = worldPoint(rot, at, 0);
        t.shapes.push({
          ...c,
          y: elevation(c.x, c.z) - 0.08 + h / 2,
          w: s + 0.035,
          h,
          d: 0.22,
          yaw: rot.r,
          material: "metal",
        });
        const bars = Math.max(2, Math.ceil(s / 0.42));
        for (let j = 0; j < bars; j++)
          box(
            t,
            rot,
            at + s * ((j + 0.5) / bars - 0.5),
            0,
            0.055,
            h - 0.49,
            0.065,
            steel,
            0.48,
            "metal",
            false,
          );
      }
      if (i === 0 || i === n - 1 || i % 2 === 0)
        box(
          t,
          rot,
          at - s / 2,
          0,
          0.4,
          h + 0.17,
          0.42,
          cream,
          0,
          "masonry",
          false,
        );
    }
  }
  function tree(
    t: Tile,
    p: Point & { r: number },
    x: number,
    z: number,
    scale: number,
    palm: boolean,
  ) {
    const a = worldPoint(p, x, z);
    t.b.set(a.x, a.z, p.r, false, elevation(a.x, a.z) - 0.12);
    plant(t.b, 0, 0, scale, palm);
    const h = scale * (palm ? 7 : 3.5);
    t.shapes.push({
      ...a,
      y: elevation(a.x, a.z) - 0.12 + h / 2,
      w: 0.34,
      h,
      d: 0.34,
      yaw: 0,
      material: "wood",
    });
  }
  // Surface decoration is tessellated against terrain and intentionally does
  // not add raised collision plates (no bumps or invisible steps).
  function surface(
    t: Tile,
    p: Rectangle,
    color: string,
    height = -0.065,
    minY = -Infinity,
  ) {
    let mesh = t.surfaces.get(color);
    if (!mesh) {
      mesh = { vertices: [], indices: [] };
      t.surfaces.set(color, mesh);
    }
    const { vertices, indices } = mesh;
    const a = vertices.length / 3,
      nx = Math.max(1, Math.ceil(p.w / 2.2)),
      nz = Math.max(1, Math.ceil(p.d / 2.2));
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const q = worldPoint(p, p.w * (i / nx - 0.5), p.d * (j / nz - 0.5));
        vertices.push(q.x, Math.max(elevation(q.x, q.z) + height, minY), q.z);
        if (i && j) {
          const n = a + i * (nz + 1) + j;
          indices.push(n, n - 1, n - nz - 2, n, n - nz - 2, n - nz - 1);
        }
      }
  }
  function trim(
    t: Tile,
    p: Point & { r: number },
    x: number,
    z: number,
    w: number,
    d: number,
    color: string,
  ) {
    const q = worldPoint(p, x, z);
    surface(t, { ...q, r: p.r, w, d }, color, -0.024);
  }
  function planter(
    t: Tile,
    p: Point & { r: number },
    x: number,
    z: number,
    w: number,
    d: number,
    seed: number,
  ) {
    box(t, p, x, z, w, 0.2, d, sand, 0, "masonry", true);
    box(t, p, x, z, w - 0.12, 0.38, d - 0.12, grass, 0.12, "wood", false);
    const a = worldPoint(p, x, z);
    t.d.set(a.x, a.z, p.r, false, elevation(a.x, a.z));
    for (let j = 0; j < 4; j++)
      t.d.add(
        w * ((j + 0.5) / 4 - 0.5),
        0.52,
        0,
        0.3,
        0.34,
        0.32,
        ["#d98b55", "#e5c682", "#bd6067"][(seed + j) % 3]!,
        disc,
        0,
        0,
        false,
      );
  }
  function bench(t: Tile, p: Point & { r: number }, x: number, z: number) {
    box(t, p, x, z, 1.65, 0.12, 0.52, "#a67147", 0.44, "wood", true);
    for (const s of [-1, 1])
      box(t, p, x + s * 0.66, z, 0.12, 0.42, 0.37, steel, 0, "metal", true);
    box(t, p, x, z - 0.22, 1.65, 0.31, 0.08, "#a67147", 0.65, "wood", true);
  }
  // Neighbourhood equipment is deliberately compact; all paths remain
  // terrain-level and physical props use the same streamed collision shapes.
  const lawn = "#759449",
    hedge = "#426b48",
    brick = "#aa7861",
    pebble = "#ccbda4";
  type Spray = {
    p: Point;
    y: number;
    root: T.Group;
    mesh: T.InstancedMesh;
    phase: number;
  };
  const sprays: Spray[] = [];
  const sprayGeo = new T.IcosahedronGeometry(0.5, 0);
  const sprayMat = new T.MeshBasicMaterial({
    color: "#d1f7ff",
    transparent: true,
    opacity: 0.8,
  });
  function round(
    t: Tile,
    p: Point & { r: number },
    x: number,
    z: number,
    d: number,
    h: number,
    y: number,
    color: string,
    shape: T.BufferGeometry = disc,
  ) {
    const a = worldPoint(p, x, z);
    t.b.set(a.x, a.z, p.r, false, elevation(a.x, a.z) - 0.08);
    t.b.add(0, y + h / 2, 0, d, h, d, color, shape, 0, 0, false);
  }
  function path(t: Tile, p: Rectangle, color = pebble, level = -0.038) {
    surface(t, p, color, level);
  }
  function civicLamp(t: Tile, p: Point & { r: number }, x: number, z: number) {
    box(t, p, x, z, 0.22, 0.18, 0.22, "#555c5c", 0, "metal", false);
    box(t, p, x, z, 0.105, 3.5, 0.105, steel, 0, "metal", true);
    box(t, p, x, z, 0.58, 0.11, 0.22, steel, 3.43, "metal", false);
    box(t, p, x, z, 0.43, 0.09, 0.18, "#f1d99d", 3.36, "metal", false);
  }
  const rim=new T.TorusGeometry(.23,.025,5,22).rotateX(Math.PI/2);
  function basketball(t:Tile,p:Rectangle,full:boolean){
    const width=full?15:9.4,half=full?14:4.7;
    const paint=(x:number,z:number,w:number,d:number,c="#fff1cf",r=0,h=-.006)=>
      surface(t,{...worldPoint(p,x,z),r:p.r+r,w,d},c,h);
    const arc=(z:number,r:number,a:number,b:number)=>{
      const n=Math.ceil((b-a)*r/.42);
      for(let i=0;i<n;i++){
        const u=a+(b-a)*(i+.5)/n;
        paint(Math.sin(u)*r,z+Math.cos(u)*r,r*(b-a)/n+.016,.089,undefined,u);
      }
    };
    paint(0,0,width+1.7,2*half+1.7,"#245960",0,-.043);
    paint(0,0,width,2*half,"#398489",0,-.031);
    for(const side of [-1,1]){
      paint(side*width/2,0,.09,half*2);paint(0,side*half,width,.09);
    }
    if(full){paint(0,0,width,.09);arc(0,1.8,0,Math.PI*2)}
    for(const side of full?[-1,1]:[-1]){
      const key=full?5.8:3.8, kw=full?4.9:3.5;
      paint(0,side*(half-key/2),kw,key,"#cb6945",0,-.018);
      for(const x of [-kw/2,kw/2])paint(x,side*(half-key/2),.09,key);
      paint(0,side*(half-key),kw,.09);
      arc(side*(half-key),full?1.8:1.2,0,2*Math.PI);
      const angle=side<0?0:Math.PI;
      arc(side*(half-1.4),full?6.7:4.15,angle-Math.PI/2,angle+Math.PI/2);
      for(const x of [-1,1])paint(x*(full?6.7:4.15),side*(half-.7),.09,1.4);
      box(t,p,0,side*(half+.5),.2,3.55,.2,steel,0,"metal");
      box(t,p,0,side*(half-.2),.15,.18,1.6,steel,3.4,"metal",false);
      const board=side*(half-1.08);
      box(t,p,0,board,1.8,1.08,.1,"#fff6df",2.95,"metal",false);
      for(const x of [-.31,.31])box(t,p,x,board-side*.06,.05,.46,.025,"#b44b2d",3.13,"metal",false);
      for(const y of [3.13,3.57])box(t,p,0,board-side*.06,.66,.05,.025,"#b44b2d",y,"metal",false);
      const pos=worldPoint(p,0,side*(half-1.4));
      t.b.set(pos.x,pos.z,p.r,false,elevation(pos.x,pos.z));
      t.b.add(0,3.05,0,1,1,1,"#f25324",rim,0,0,false);
      for(let i=0;i<10;i++)t.b.add(.19*Math.sin(i*.628),2.88,.19*Math.cos(i*.628),.017,.33,.017,"#f9f1d8",cube,0,0,false);
    }
  }
  function sports(t:Tile,p:Rectangle){
    const court={...worldPoint(p,-6.5,0),r:p.r,w:15,d:28};
    surface(t,p,"#baa88c",-.06);
    basketball(t,court,true);
    // Open-sided spectator pavilion, benches, access aisle and sun screen.
    for(const x of [4.6,11.2])for(const z of [-7,0,7])
      box(t,p,x,z,.22,4,.22,steel,0,"metal");
    box(t,p,7.9,0,7.7,.24,15.3,"#245160",4,"metal",false);
    box(t,p,4.05,0,.16,.36,15.4,"#e0a441",3.9,"metal",false);
    for(let row=0;row<3;row++)for(const side of [-1,1]){
      const x=6+row*1.35;
      box(t,p,x,side*3.8,1.35,.25+row*.35,5.9,"#948d81");
      for(let j=0;j<7;j++)box(t,p,x,side*(1.35+j*.81),.7,.27,.72,j%3?"#347c85":"#db873b",.25+row*.35,"wood");
    }
    for(const side of [-1,1]){
      for(const z of [-15,15])civicLamp(t,p,side*15.6,z);
      for(const x of [5,10,15])tree(t,p,x,side*16,.9,true);
      // Pull-up bars and parallel bars on rubber surfacing.
      const z=side*11.4;
      surface(t,{...worldPoint(p,9.5,z),r:p.r,w:11,d:5.6},"#955744",-.035);
      for(const x of [6,9,12])for(const dz of [-.5,.5]){
        const h=x===6?2.35:1.15;
        for(const dx of [-1,1])box(t,p,x+dx,z+dz,.095,h,.095,steel,0,"metal");
        box(t,p,x,z+dz,2.15,.1,.1,"#efb440",h,"metal");
      }
    }
    for(const z of [-7,0,7])tree(t,p,15,z,.92,false);
    fence(t,p,-6.5,-15.9,16.8,2.1,0,false);
    fence(t,p,-8.5,15.9,12.8,2.1,0,false);
    fence(t,p,-15.6,0,32,2.1,Math.PI/2,false);
    t.b.set(p.x,p.z,p.r,false,elevation(p.x,p.z));
    t.b.sign("WEST ISLAND SPORTS",7.9,3.65,7.7,7,.68,"#174859");
  }
  function park(s: PublicSpace) {
    const p = s.rect,
      t = tile(p),
      w = p.w / 2,
      d = p.d / 2;
    // Clipped lawns and generous central pedestrian access.
    surface(t, p, lawn, -0.059);
    path(tile(s.path), s.path);
    if(s.kind==="sports"){sports(t,p);return;}
    trim(t, p, 0, d - 3.1, 2.5, 6.2, pebble);
    for (const side of [-1, 1]) {
      const x = side * (w - 1.45);
      for (const z of [-d + 1.6, d - 1.7])
        tree(
          t,
          p,
          x,
          z,
          0.72 + ((s.seed >>> 3) % 5) * 0.09,
          (s.seed + side) % 3 === 0,
        );
      // Neat edge planting and seating facing the main green.
      planter(t, p, x, 0, 0.88, Math.min(4.6, d - 4), s.seed);
      const seated = {
        ...worldPoint(p, side * (w - 3.2), d - 2.6),
        r: p.r - (side * Math.PI) / 2,
      };
      bench(t, seated, 0, 0);
      civicLamp(t, p, side * 3.25, d - 1.05);
    }
    const inner = {
      ...worldPoint(p, 0, -0.65),
      r: p.r,
      w: Math.min(10.4, p.w - 5.2),
      d: Math.min(10.4, p.d - 5.2),
    };
    if (s.kind === "fountain" || s.kind === "sculpture") {
      surface(t, inner, "#b9a88c", -0.034);
      trim(t, p, 0, d - 4.4, 2.2, 3.4, pebble);
      for (const side of [-1, 1]) {
        trim(t, p, side * 3, -0.65, 0.16, 8, "#e4d4b7");
        trim(t, p, 0, side * 3.6 - 0.65, 8, 0.16, "#e4d4b7");
      }
      if (s.kind === "fountain") {
        round(t, p, 0, -0.65, 6.25, 0.43, 0, "#c6b195");
        round(t, p, 0, -0.65, 5.62, 0.052, 0.38, "#459fbb");
        round(t, p, 0, -0.65, 1.34, 0.62, 0.43, "#b4a18c");
        round(t, p, 0, -0.65, 0.78, 0.95, 0.9, "#ccb99b", pole);
        round(t, p, 0, -0.65, 1.85, 0.19, 1.82, "#d6c3a5");
        round(t, p, 0, -0.65, 1.56, 0.07, 1.99, "#65c4de");
        round(t, p, 0, -0.65, 0.52, 0.4, 2.0, "#c5b495", pole);
        // Low octagonal basin approximates the visible circular footprint.
        const centre = worldPoint(p, 0, -0.65);
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6,
            at = {
              x: centre.x + 2.96 * Math.sin(a),
              z: centre.z + 2.96 * Math.cos(a),
              r: a + Math.PI / 2,
            };
          box(t, at, 0, 0, 0.19, 0.48, 1.57, "#d8c4a5", 0, "masonry", true);
        }
        const mesh = new T.InstancedMesh(sprayGeo, sprayMat, 28);
        mesh.frustumCulled = false;
        const root = new T.Group(),
          y = elevation(centre.x, centre.z);
        root.position.set(centre.x, y, centre.z);
        root.add(mesh);
        t.root.add(root);
        sprays.push({ p: centre, y, root, mesh, phase: s.seed % 71 });
      } else {
        // Bronze figure on a stone plinth; each is a small garden sculpture.
        box(t, p, 0, -0.7, 2.4, 0.32, 2.4, "#b6a792");
        box(t, p, 0, -0.7, 1.68, 0.58, 1.68, "#83796b", 0.32);
        const bronze = s.seed % 2 ? "#8e7043" : "#547a72";
        for (const side of [-1, 1]) {
          box(
            t,
            p,
            side * 0.16,
            -0.7,
            0.24,
            0.75,
            0.3,
            bronze,
            0.9,
            "metal",
            false,
          );
          const arm = { ...worldPoint(p, side * 0.42, -0.7), r: p.r };
          box(t, arm, 0, 0, 0.2, 0.75, 0.22, bronze, 1.65, "metal", false);
        }
        round(t, p, 0, -0.7, 0.74, 0.84, 1.65, bronze, pole);
        round(t, p, 0, -0.7, 0.48, 0.52, 2.48, bronze, stone);
        const figure=worldPoint(p,0,-.7);
        t.b.set(figure.x,figure.z,p.r,false,elevation(figure.x,figure.z)-.08);
        t.b.add(0,2.38,0,.95,.22,.47,bronze,stone,0,0,false);
        t.b.add(0,1.64,0,.64,.2,.42,bronze,stone,0,0,false);
        t.b.add(0,2.51,0,.25,.21,.26,bronze,pole,0,0,false);
        // Collider matches the central plinth, not the open square.
        t.shapes.push({
          ...worldPoint(p, 0, -0.7),
          y: elevation(p.x, p.z) + 1.22,
          w: 1.1,
          h: 2.5,
          d: 1.1,
          yaw: p.r,
          material: "metal",
        });
      }
    } else if (s.kind === "pergola") {
      surface(t, inner, "#c4b28f", -0.033);
      for (const x of [-3.7, 3.7])
        for (const z of [-3.6, 1.9])
          box(t, p, x, z, 0.27, 2.95, 0.27, "#825b3f", 0, "wood");
      for (const x of [-3.7, 3.7])
        box(t, p, x, -0.85, 0.23, 0.22, 6.15, "#79573f", 2.84, "wood", false);
      for (let z = -3.9; z <= 2.3; z += 0.62)
        box(t, p, 0, z, 8.3, 0.15, 0.22, "#9c744f", 3.06, "wood", false);
      for (let x = -3.5; x <= 3.5; x += 1.4)
        box(t, p, x, -0.85, 0.18, 0.09, 6.55, "#b49068", 3.23, "wood", false);
      for (const side of [-1, 1]) {
        const seat = {
          ...worldPoint(p, side * 2.6, -0.85),
          r: p.r - (side * Math.PI) / 2,
        };
        bench(t, seat, 0, 0);
        planter(t, p, side * 3.2, -3.15, 1.3, 1.5, s.seed);
      }
    } else if (s.kind === "garden") {
      // Kitchen gardens: double beds, low border masonry, flowers and leaf crops.
      trim(t, p, 0, -0.6, 2.3, 10.1, pebble);
      for (const side of [-1, 1])
        for (const z of [-3.7, -0.8, 2.1]) {
          box(t, p, side * 3.15, z, 3.05, 0.21, 2.25, brick);
          box(
            t,
            p,
            side * 3.15,
            z,
            2.78,
            0.12,
            2.01,
            "#735942",
            0.21,
            "wood",
            false,
          );
          for (let i = 0; i < 5; i++)
            for (let j = 0; j < 3; j++)
              round(
                t,
                p,
                side * 3.15 + (i - 2) * 0.48,
                z + (j - 1) * 0.5,
                0.31,
                0.3,
                0.33,
                i % 3 === 0 ? "#b1b752" : hedge,
                crown,
              );
        }
      box(t, p, 0, -d + 1.6, 2.5, 1.7, 1.65, "#b7a486");
      box(t, p, 0, -d + 1.6, 2.8, 0.16, 1.95, steel, 1.7, "metal", false);
    } else if (s.kind === "play") {
      surface(
        t,
        { ...inner, w: Math.min(10, inner.w), d: 8.7 },
        "#d4aa70",
        -0.034,
      );
      // Swing frame and slide, with clear approach and surrounding lawn.
      for (const x of [-3.5, -0.75])
        for (const z of [-2.8, -0.5])
          box(t, p, x, z, 0.12, 2.5, 0.12, "#446c79", 0, "metal");
      box(
        t,
        p,
        -2.12,
        -1.65,
        3.05,
        0.13,
        0.13,
        "#e5b14f",
        2.48,
        "metal",
        false,
      );
      for (const x of [-2.75, -1.5]) {
        for (const dx of [-0.26, 0.26])
          box(
            t,
            p,
            x + dx,
            -1.65,
            0.035,
            1.8,
            0.035,
            steel,
            0.72,
            "metal",
            false,
          );
        box(t, p, x, -1.65, 0.65, 0.1, 0.34, "#bc6853", 0.65, "wood", true);
      }
      for (const x of [1.15, 3.35])
        for (const z of [-3.2, -1.35])
          box(t, p, x, z, 0.17, 1.58, 0.17, "#476b73", 0, "metal");
      box(t, p, 2.25, -2.25, 2.4, 0.13, 2.12, "#e1b44d", 1.48, "wood", true);
      for (let i = 0; i < 7; i++) {
        box(
          t,
          p,
          2.25,
          -1.18 + i * 0.42,
          1.05,
          0.11,
          0.48,
          "#b65b45",
          Math.max(0.12, 1.36 - i * 0.2),
          "metal",
          true,
        );
      }
      for (let i = 0; i < 5; i++)
        box(
          t,
          p,
          0.9,
          -2.7 + i * 0.09,
          0.8,
          0.07,
          0.15,
          steel,
          0.22 + i * 0.25,
          "metal",
          false,
        );
    } else {
      basketball(t,inner,false);
    }
  }
  function bollard(t: Tile, p: Point & { r: number }, x: number, z: number) {
    box(t, p, x, z, 0.14, 0.83, 0.14, steel, 0, "metal", true);
    box(t, p, x, z, 0.17, 0.12, 0.17, "#d6ae57", 0.68, "metal", false);
  }
  function bay(b: Bay) {
    const t = tile(b),
      p = { ...b, r: b.yaw };
    const hotel = b.kind === "hotel",
      base = hotel ? elevation(928, 4088) + 0.058 : -Infinity;
    if (hotel || b.kind === "roadside")
      surface(
        t,
        { ...p, w: b.width + 0.55, d: b.length + 0.52 },
        asphalt,
        hotel ? 0.055 : -0.065,
        base,
      );
    const mark = (x: number, z: number, w: number, d: number) =>
      surface(
        t,
        { ...worldPoint(p, x, z), r: p.r, w, d },
        line,
        hotel ? 0.082 : -0.024,
        base + 0.024,
      );
    for (const side of [-1, 1]) mark((side * b.width) / 2, 0, 0.095, b.length);
    mark(0, -b.length / 2, b.width, 0.1);
    if (b.kind === "roadside") mark(0, b.length / 2, b.width, 0.1);
  }
  for (const p of allParcels) {
    const q = p.building,
      t = tile(q),
      f = q.l / 2,
      family = capitalTypes[q.id]!.family,
      wide = p.half > 11,
      emergency = p.gate > q.w - 1;
    const area = p.front - f;
    if (p.fenced) {
      const masonry = family === "Housing" && q.id % 3 === 0;
      const h = masonry ? 1.45 : 1.66;
      fence(t, q, 0, p.rear, 2 * p.half, h, 0, masonry);
      for (const side of [-1, 1])
        fence(
          t,
          q,
          side * p.half,
          (p.front + p.rear) / 2,
          p.front - p.rear,
          h,
          Math.PI / 2,
          masonry,
        );
      // Open vehicular gate and matching entrance piers; keep all emergency
      // bays open for wide vehicles. Recessed fixed leaves cannot swing into traffic.
      for (const side of [-1, 1]) {
        const span = p.half - p.gate / 2;
        fence(
          t,
          q,
          side * (p.gate / 2 + span / 2),
          p.front,
          span,
          h,
          0,
          masonry,
        );
        box(
          t,
          q,
          side * (p.gate / 2 + 0.28),
          p.front,
          0.55,
          2.12,
          0.61,
          cream,
          0,
          "masonry",
        );
        box(
          t,
          q,
          side * (p.gate / 2 + 0.28),
          p.front,
          0.66,
          0.18,
          0.71,
          q.trim,
          2.12,
          "masonry",
          false,
        );
        if (!emergency && area > 10) {
          for (let i = 0; i < 3; i++)
            box(
              t,
              q,
              side * Math.min(p.half - 0.46, p.gate / 2 + 0.63),
              p.front - 0.45 - i * 0.8,
              0.085,
              1.62,
              0.08,
              steel,
              0.12,
              "metal",
              false,
            );
          box(
            t,
            q,
            side * (p.gate / 2 + 0.63),
            p.front - 1.3,
            0.08,
            0.11,
            2.1,
            steel,
            1.64,
            "metal",
            false,
          );
        }
      }
    }
    if (!emergency) {
      // Keep the facade's existing ramp and visitor conversation positions clear.
      for (const side of [-1, 1]) {
        if (p.fenced && p.half > 7.4) {
          const x = side * (p.half - 1.15),
            z = p.rear + 2.15;
          tree(t, q, x, z, 0.6 + (q.id % 4) * 0.1, q.id % 3 === 0);
        }
        if (area >= 8.2 && wide && p.bays.length === 0) {
          planter(t, q, side * (p.half - 2.2), f + 6.15, 2.8, 1.05, q.id);
          if (
            family === "Food" ||
            family === "Hospitality" ||
            family === "Leisure"
          )
            bench(t, q, side * (p.half - 2.4), f + 4.85);
          else
            tree(t, q, side * (p.half - 2.25), f + 6.15, 0.72, q.id % 2 === 0);
        } else if (area >= 12.6 && wide) {
          planter(t, q, side * (p.half - 1.9), f + 1.15, 2.85, 0.78, q.id);
        }
      }
      // Path centerline remains open between curb and entrance. Use contrasting
      // pavers, not a collidable curb crossing the doorway or traffic aisle.
      trim(t, q, 0, f + area / 2, 3.2, area, "#c9b79a");
    }
  }
  for (const l of localLanes) {
    const p = { ...l.anchor, r: l.r };
    // Thin walkways on each side of the local shared street. The road and
    // turning head remain smooth continuous pavement for ordinary vehicles.
    for (const side of [-1, 1]) {
      surface(
        tile(l.road),
        {
          ...worldPoint(p, side * 3.95, l.length / 2),
          r: l.r,
          w: 1.45,
          d: l.length,
        },
        "#bcae91",
        -0.048,
      );
      for (let at = 18; at < l.length - 7; at += 20.5) {
        const q = worldPoint(p, side * 4.35, at);
        if (
          !approachRects.some((a) => contains(a, q, 1)) &&
          !publicSpaces.some((s) => contains(s.path, q, 0.8))
        )
          civicLamp(tile(q), p, side * 4.35, at);
      }
    }
    const pos = worldPoint(p, 4.55, 11);
    if (!approachRects.some((a) => contains(a, pos, 0.6))) {
      box(tile(pos), p, 4.55, 11, 0.11, 2.2, 0.11, steel, 0, "metal");
      box(
        tile(pos),
        p,
        4.55,
        11,
        1.65,
        0.35,
        0.12,
        "#2b645c",
        1.82,
        "metal",
        false,
      );
    }
  }
  for (const l of localLinks)
    for (const side of [-1, 1])
      surface(
        tile(l.road),
        {
          ...worldPoint(l.road, side * 3.95, 0),
          r: l.road.r,
          w: 1.45,
          d: l.road.d,
        },
        "#bcae91",
        -0.048,
      );
  for (const s of publicSpaces) park(s);
  for (const p of pavedRects)
    if (
      !allBays.some((b) => b.kind !== "property" && b.x === p.x && b.z === p.z)
    )
      surface(tile(p), p, "#65696b");
  for (const b of allBays) bay(b);
  const g = grandParcel,
    t = tile(g);
  for (const side of [-1, 1])
    surface(
      t,
      { ...worldPoint(g, side * 25.8, 27.9), r: 0, w: 8.3, d: 28.4 },
      "#a49c87",
      0.032,
      elevation(g.x, g.z) + 0.035,
    );
  // Coherent leafy green belts are rendered with simplified batched crowns
  // (not the heavier street tree mesh) and a clear central lawn corridor.
  for(const w of woodlands){
    if(beachLand(w.rect,15))continue;
    const p=w.rect,t=tile(p);
    for(const side of [-1,1]){
      const patch={...worldPoint(p,side*p.w*.245,0),r:p.r,w:p.w*.39,d:p.d*.92};
      surface(t,patch,w.seed%2?"#78934d":"#708e4a",-.075);
      for(let i=0;i<7;i++){
        const q=worldPoint(p,side*(p.w*.2+(i%3)*.8),p.d*((i+.5)/7-.5)*.9);
        t.b.set(q.x,q.z,p.r,false,elevation(q.x,q.z)-.11);
        t.b.add(0,.33,0,.8,.64,.72,i%3===0?"#9da54d":"#507541",crown,0,0,false);
      }
    }
    for(const q of w.trees){
      if(q.palm){tree(t,{...q,r:p.r},0,0,q.scale,true);continue;}
      const h=3.4*q.scale;
      t.b.set(q.x,q.z,p.r,false,elevation(q.x,q.z)-.12);
      t.b.add(0,h/2,0,.34,h,.34,"#765d42",pole,0,0,false);
      t.b.add(0,h+.3,0,4.7*q.scale,3.2*q.scale,4.6*q.scale,"#4b743d",crown,0,0,false);
      t.b.add(-1.25*q.scale,h+.65,.8*q.scale,2.95*q.scale,2.4*q.scale,2.8*q.scale,"#638d48",crown,.7,0,false);
      t.b.add(1.15*q.scale,h+.62,-.7*q.scale,3.1*q.scale,2.5*q.scale,3.1*q.scale,"#7a9b4a",crown,.9,0,false);
      t.shapes.push({...q,y:elevation(q.x,q.z)-.12+h/2,w:.34,h,d:.34,yaw:0,material:"wood"});
    }
  }
  for(const q of canopyTrees){
    if(beachLand(q,2))continue;
    const t=tile(q),h=3.6*q.scale,y=elevation(q.x,q.z)-.15;
    t.b.set(q.x,q.z,q.seed%63/10,false,y);
    t.b.add(0,h/2,0,.36,h,.36,"#674737",pole,0,0,false);
    const shade=["#36693c","#587e35","#397348","#617e3c"][q.seed%4]!;
    t.b.add(0,h+.65,0,5.65*q.scale,4.7*q.scale,5.4*q.scale,shade,stone,0,.16,false);
    t.b.add(1.28,h+1.76,.56,3.8*q.scale,3.35*q.scale,3.7*q.scale,q.seed%2?"#729943":"#528249",stone,.7,.12,false);
    t.shapes.push({x:q.x,z:q.z,y:y+h/2,w:.36,h,d:.36,yaw:0,material:"wood"});
  }
  // Low, irregular beds of wild grass soften the grass-plane without adding
  // collision obstacles or expensive individual draw calls.
  for (const a of meadows) {
    if(beachLand(a,6))continue;
    const t = tile(a),
      p = { ...a, r: (a.seed % 628) / 100 };
    for (let i = 0; i < 10; i++) {
      const x = Math.sin(i * 2.399 + a.seed) * (1.4 + i * 0.69),
        z = Math.cos(i * 2.399 + a.seed) * (1.4 + i * 0.69);
      const q = worldPoint(p, x, z);
      t.b.set(q.x, q.z, p.r + i * 0.71, false, elevation(q.x, q.z) - 0.12);
      const h = 0.24 + ((a.seed >>> i) % 7) * 0.09;
      t.b.add(
        0,
        h * 0.5,
        0,
        0.55,
        h,
        0.39,
        i % 3 === 0 ? "#8da44d" : "#557239",
        crown,
        0,
        0.06,
        false,
      );
      if (i % 3 === 0)
        t.b.add(
          0.21,
          h * 0.5,
          -0.1,
          0.25,
          h * 1.28,
          0.22,
          "#a3ae5e",
          stone,
          0.5,
          0.21,
          false,
        );
    }
  }
  // Pocket greens break up the leftover land between the perimeter roads.
  for (const grove of groves) {
    if(beachLand(grove,8))continue;
    const tile0 = tile(grove);
    for (const a of grove.trees)
      tree(tile0, { ...a, r: 0 }, 0, 0, a.scale, a.palm);
    if (grove.pocket) {
      const p = { ...grove, r: (grove.seed % 628) / 100 };
      surface(tile0, { ...p, w: 5.7, d: 5.7 }, "#b9ae91");
      bench(tile0, p, 0, -1.5);
      planter(tile0, p, 0, 2.0, 3.9, 0.8, grove.seed);
    }
  }
  // The Grand's existing porte-cochère, pickup lane and lifts are unchanged.
  // A broad central vehicle gate with separate pedestrian gaps fits the court.
  fence(t, g, 0, g.rear, g.half * 2, 2.12, 0, false);
  for (const side of [-1, 1]) {
    fence(
      t,
      g,
      side * g.half,
      (g.rear + g.front) / 2,
      g.front - g.rear,
      2.12,
      Math.PI / 2,
      false,
    );
    // Central gate ±11, pedestrian gaps ±15..20, outer perimeter to ±30.4.
    fence(t, g, side * 13, g.front, 4, 2.02, 0, false);
    fence(t, g, side * 25.2, g.front, 10.35, 2.02, 0, false);
    for (const x of [11, 20]) {
      box(t, g, x * side, g.front, 0.92, 2.82, 0.92, cream);
      box(
        t,
        g,
        x * side,
        g.front,
        1.14,
        0.24,
        1.14,
        "#c58b45",
        2.82,
        "masonry",
        false,
      );
    }
    for (const z of [-14.5, -7.5, 5, 11])
      tree(t, g, side * 27.3, z, 0.95, z % 2 !== 0);
    planter(t, g, side * 23.2, 18, 3.3, 1.3, 2);
    planter(t, g, side * 23.4, 39, 2.8, 1.1, 3);
    bench(t, g, side * 22.5, 37.4);
    for (const x of [22.4, 29.4]) bollard(t, g, side * x, 27.5);
  }
  // Porter's/security shelter is tucked beside the eastern vehicle court,
  // outside the guest routes and parallel parking spaces.
  box(t, g, 27.1, 38.8, 3.3, 2.4, 2.6, sand);
  box(t, g, 27.1, 38.8, 3.65, 0.21, 2.95, steel, 2.4, "masonry", false);
  box(t, g, 27.1, 40.12, 2.6, 1.02, 0.07, "#4c7884", 1.04, "metal", false);
  t.b.set(g.x, g.z, 0, false, elevation(g.x, g.z));
  t.b.sign("KALOS GRAND  /  GUEST ENTRY", 0, 4.49, 43.67, 13, 0.62, "#285157");
  // Entry monument overhead sign remains above the tallest service vehicle.
  for (const side of [-1, 1])
    box(t, g, side * 10.8, 43.4, 0.46, 4.6, 0.55, "#d0b17a");
  box(t, g, 0, 43.4, 21.9, 0.25, 0.48, "#285157", 4.35, "metal", false);
  // The ground-level hotel entry has a central lane, not decorative obstructions.
  const gateRoot = new T.Group();
  scene.add(gateRoot);
  const gatePivot = new T.Group();
  gateRoot.add(gatePivot);
  const gateLevel = elevation(g.x, g.z) + 0.04;
  gatePivot.position.set(g.x + 5.2, gateLevel + 0.98, g.z + g.front - 0.7);
  const armMat = new T.MeshLambertMaterial({ color: "#efe0af" }),
    accentMat = new T.MeshLambertMaterial({ color: "#b34f31" });
  const arm = new T.Mesh(new T.BoxGeometry(5.1, 0.12, 0.16), armMat);
  arm.position.x = -2.55;
  gatePivot.add(arm);
  for (let j = 0; j < 4; j++) {
    const stripe = new T.Mesh(new T.BoxGeometry(0.44, 0.125, 0.169), accentMat);
    stripe.position.x = -0.55 - j * 1.25;
    gatePivot.add(stripe);
  }
  arm.castShadow = true;
  box(t, g, 5.2, g.front - 0.7, 0.35, 1.05, 0.42, "#34565b", 0, "metal");
  const body = physics.addBox(
    { x: g.x + 2.65, y: gateLevel + 0.98, z: g.z + g.front - 0.7 },
    { x: 5.1, y: 0.12, z: 0.16 },
    new T.Quaternion(),
  );
  body.userData = streetBox("metal", 5.1, 0.12, 0.16);
  let raised = Math.PI / 2;
  gatePivot.rotation.z = -raised;
  body.setTranslation(
    {
      x: gatePivot.position.x,
      y: gatePivot.position.y + 2.55,
      z: gatePivot.position.z,
    },
    true,
  );
  body.setRotation(
    new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -raised),
    true,
  );
  function tickGate(p: Point, dt: number, night: boolean, traffic: Point[]) {
    const m = new T.Matrix4(),
      q = new T.Quaternion(),
      v = new T.Vector3(),
      sz = new T.Vector3(0.065, 0.085, 0.065);
    for (const spray of sprays) {
      const active = Math.hypot(p.x - spray.p.x, p.z - spray.p.z) < 125;
      spray.root.visible = active;
      if (!active) continue;
      spray.phase = (spray.phase + dt * 0.85) % 1;
      for (let j = 0; j < spray.mesh.count; j++) {
        const f = (spray.phase + j * 0.139) % 1,
          angle = (j * Math.PI * 2) / 7,
          r = 0.22 + f * 2.15;
        v.set(
          Math.cos(angle) * r,
          1.98 + Math.sin(f * Math.PI) * 0.93 - f * 0.9,
          Math.sin(angle) * r,
        );
        m.compose(v, q, sz);
        spray.mesh.setMatrixAt(j, m);
      }
      spray.mesh.instanceMatrix.needsUpdate = true;
    }
    const approach =
      Math.hypot(p.x - g.x, p.z - (g.z + g.front)) < 19 ||
      traffic.some((a) => Math.hypot(a.x - g.x, a.z - (g.z + g.front)) < 13);
    raised = T.MathUtils.clamp(
      raised + (approach || !night ? 1 : -1) * dt * 1.6,
      0,
      Math.PI / 2,
    );
    gatePivot.rotation.z = -raised;
    body.setTranslation(
      {
        x: gatePivot.position.x - Math.cos(raised) * 2.55,
        y: gatePivot.position.y + Math.sin(raised) * 2.55,
        z: gatePivot.position.z,
      },
      true,
    );
    body.setRotation(
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -raised),
      true,
    );
  }
  const mats = new Map<string, T.MeshLambertMaterial>();
  for (const v of tiles.values()) {
    for (const [color, data] of v.surfaces) {
      let mat = mats.get(color);
      if (!mat) {
        mat = new T.MeshLambertMaterial({ color, side: T.DoubleSide });
        mats.set(color, mat);
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute(
        "position",
        new T.Float32BufferAttribute(data.vertices, 3),
      );
      geo.setIndex(data.indices);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh = new T.Mesh(geo, mat);
      mesh.receiveShadow = true;
      v.root.add(mesh);
    }
    v.b.finish();
    v.d.finish();
    v.root.visible = false;
  }
  let last: Point = { x: Infinity, z: Infinity },
    quality = false;
  function update(p: Point, high: boolean) {
    if (Math.hypot(last.x - p.x, last.z - p.z) < 9 && quality === high) return;
    last = { ...p };
    quality = high;
    for (const v of tiles.values()) {
      const d = Math.hypot(v.x - p.x, v.z - p.z);
      v.root.visible = d < (high ? 365 : 270);
      v.detail.visible = high && d < 230;
      if (d < 160 && !v.bodies) {
        v.bodies = v.shapes.map((s) => {
          const body = physics.addBox(
            { x: s.x, y: s.y, z: s.z },
            { x: s.w, y: s.h, z: s.d },
            new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), s.yaw),
          );
          body.userData = {
            ...streetBox(s.material, s.w, s.h, s.d),
            climbable: s.h >= 1.23 && s.h < 2.3 && s.d < 0.7,
            vaultable: s.h < 1.23 && s.h > 0.4 && s.d < 0.7,
          };
          return body;
        });
      } else if (d > 210 && v.bodies) {
        for (const b of v.bodies) physics.world.removeRigidBody(b);
        v.bodies = undefined;
      }
    }
  }
  return {
    update,
    tickGate,
    dispose() {
      physics.world.removeRigidBody(body);
      for (const v of tiles.values())
        for (const b of v.bodies ?? []) physics.world.removeRigidBody(b);
    },
  };
}
