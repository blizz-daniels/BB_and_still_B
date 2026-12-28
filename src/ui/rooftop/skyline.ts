import * as T from "three";
import { DayNight } from "../../engine/tyron/day-night";
import { building, type Batch } from "../../gameplay/kalos/street";
import { capitalTypes } from "../../gameplay/kalos/capital-types";

// The capital at blue hour. Keep the Tyron solar ephemeris and cloud field,
// but expose the sunset for a camera looking directly into the light.
export function evening(scene: T.Scene) {
  const light = new DayNight(scene, (17 + 32 / 60) / 24);
  const sky = light.sky.material;
  sky.fragmentShader = `
 varying vec3 direction;
 uniform sampler2D cloudMap;
 uniform vec3 sunDirection;
 uniform float elapsed;
 float n(vec2 p){return texture2D(cloudMap,p).r;}
 void main(){
   vec3 ray=normalize(direction);
   vec2 p=ray.xy/max(.01,-ray.z);
   vec2 sun=sunDirection.xy/-sunDirection.z;
   vec2 d=p-sun;
   float radius=length(d);
   float h=p.y;
   float t=elapsed*.0009;
   vec3 high=vec3(.17,.14,.30), rose=vec3(.93,.37,.36);
   vec3 c=mix(rose,high,smoothstep(.09,.44,h+.07*radius));
   c=mix(c,vec3(1.,.65,.32),1.-smoothstep(.0,.205,h));
   float shine=exp(-radius*3.1);
   c+=vec3(.39,.26,.065)*shine;
   vec2 q=vec2(p.x-t,h*3.2+p.x*.18);
   q.y+=n(q*.28)*.135;
   float noise=n(q*.56)*.61+n(q*1.5)*.25+n(q*3.3)*.1+n(q*6.)*.04;
   float cloud=smoothstep(.52,.635,noise)*smoothstep(-.01,.16,h);
   float edge=smoothstep(.485,.535,noise)*(1.-smoothstep(.535,.60,noise));
   c=mix(c,mix(vec3(.24,.145,.29),vec3(.85,.29,.28),shine),cloud*.77);
   c+=vec3(.94,.365,.095)*edge*.45*(1.-smoothstep(.08,.42,h))*smoothstep(.015,.09,h);
   c+=vec3(.38,.35,.135)*exp(-radius*8.)+vec3(.28,.24,.12)*exp(-abs(d.y)*22.-abs(d.x)*3.);
   float disk=1.-smoothstep(.064,.066,radius);
   c=mix(c,vec3(1.,1.,.837),disk);
   float streak=smoothstep(.58,.69,n(vec2(p.x*.45-t*1.5,h*6.3)))*(1.-smoothstep(.015,.1,h));
   c=mix(c,vec3(1.,.57,.20),streak*.56);
   gl_FragColor=vec4(c,1.);
 }`;
  const dusk = light.sunDirection.clone();
  return {
    light,
    align(x: number) {
      light.sunDirection
        .set(x, dusk.y * Math.sqrt((1 + x * x) / (1 - dusk.y * dusk.y)), -1)
        .normalize();
      light.positionLights(new T.Vector3(), []);
    },
  };
}

const vertexShader = `
varying vec3 pos, norm, tint;
void main(){
 mat4 m=modelMatrix*instanceMatrix;
 pos=(m*vec4(position,1.)).xyz;
 norm=normalize(mat3(m)*normal);
 tint=instanceColor;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}`;
const fragmentShader = `
uniform vec3 sun;
varying vec3 pos,norm,tint;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
void main(){
 float z=-pos.z;
 float u=pos.x/(z+5.);
 float dx=abs(u+sun.x/sun.z);
 float heat=exp(-dx*2.9);
 float haze=1.-exp(-z*.00305);
 float side=max(0.,dot(sun,norm));
 float value=dot(tint,vec3(.23,.60,.17));
 vec3 dusk=mix(vec3(.325,.18,.34),vec3(1.,.40,.235),heat);
 vec3 c=vec3(.045,.048,.125)+dusk*(.06+.29*value+norm.y*.18+norm.x*.11);
 c+=vec3(.85,.33,.10)*side*(.5+.5*value)*(.35+heat);
 float ledge=step(.88,tint.r)*step(tint.b,.16);
 c+=vec3(1.,.67,.22)*ledge;
 if(z>205. && abs(norm.y)<.1){
   vec2 grid=vec2((pos.x+pos.z)*.29,pos.y*.303);
   vec2 f=fract(grid);
   float lit=step(.91,hash(floor(grid)))*step(.28,f.x)*step(.45,f.y);
   c+=vec3(.76,.4,.12)*lit;
 }
 vec3 fog=mix(vec3(.83,.355,.395),vec3(1.,.64,.25),heat);
 c=mix(c,fog,haze);
 c+=heat*vec3(.32,.135,.015)*smoothstep(-.32,.04,pos.y/z);
 c*=1.-.56*smoothstep(.11,.49,-pos.y/z);
 gl_FragColor=vec4(c,1.);
}`;

// Use the street builder's local coordinates. Merge facade boxes in a
// single unlit pass, dropping sign canvases that are subpixel at this range.
export function skyline(scene: T.Scene, sun: T.Vector3) {
  let state = 952;
  const rand = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const parts: T.Matrix4[] = [],
    colors: T.Color[] = [];
  const base = new T.Matrix4();
  const add: Batch["add"] = (x, y, z, w, h, d, tint, _g, a = 0, tilt = 0) => {
    // Cull subpixel mullions, joints and distant trim at menu resolution.
    if (
      Math.max(w, h, d) < 0.32 ||
      (!tilt && Math.max(Math.min(w, h), Math.min(h, d), Math.min(d, w)) < 0.18)
    )
      return;
    const col = tint === "#305565" && rand() > 0.79 ? "#ffb445" : tint;
    parts.push(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(0, a, tilt))
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z)
        .premultiply(base),
    );
    colors.push(new T.Color(col));
  };
  const kit: Batch = {
    add,
    set() {},
    sign() {},
    finish() {},
    attach(obj) {
      return obj;
    },
  };
  for (let layer = 0; layer < 4; layer++) {
    const z = 210 + layer * 125;
    for (let x = -z * 1.55; x < z * 1.4; x += 10 + rand() * 15) {
      const w = 9 + rand() * 17,
        depth = z + rand() * 29;
      const hill = 0.05 + 0.155 * (0.5 + 0.5 * Math.cos((x / z) * 15 + 3));
      const top = (rand() * hill - 0.05) * z * 0.6 - 6;
      base.makeRotationY(rand() * 0.7 - 0.35).setPosition(x, top, -depth);
      add(0, -64, 0, w, 128, 17, "#655168");
      add(1, 1.8, 0, w * 0.54, 3.6, 12, "#433749");
      if (rand() < 0.34) add(-3, 5, 0, 0.44, 10 + rand() * 14, 0.44, "#463544");
    }
  }
  const tower = (
    x: number,
    z: number,
    top: number,
    id: number,
    floors: number,
    w: number,
    angle: number,
  ) => {
    const h = capitalTypes[id]!.rise * floors;
    base.makeRotationY(angle).setPosition(x, top - h, -z);
    building(kit, id, "", [w, w * 0.74, floors], false);
    if (id % 3 === 0) {
      add(0.4, h + 5, 0, 0.31, 10, 0.31, "#271c35");
      add(0.4, h + 10, 0, 0.45, 0.4, 0.45, "#ff8822");
      add(0, h + 6, 0, 2, 0.2, 0.2, "#281737");
    }
  };
  for (const [x, z, y, id, f, w, a] of [
    [-146, 168, 18, 61, 22, 22, 0.42],
    [-102, 151, 9, 50, 21, 21, -0.18],
    [-59, 159, 30, 54, 24, 19, 0.48],
    [-32, 162, 6, 63, 23, 16, -0.22],
    [-9, 174, 2, 58, 20, 13, 0.3],
    [12, 164, -6, 69, 16, 14, -0.2],
    [101, 173, 15, 54, 22, 19, -0.4],
    [119, 148, 23, 60, 24, 18, 0.34],
    [-95, 104, -3, 55, 13, 15, -0.46],
    [-56, 104, 1, 74, 14, 18, 0.21],
    [-33, 96, -11, 78, 10, 12, 0.22],
    [-12, 88, -14, 50, 10, 13, -0.48],
    [6, 112, -19, 68, 9, 17, 0.18],
    [68, 110, -7, 57, 11, 17, 0.33],
    [85, 97, -1, 52, 14, 14, -0.21],
    [-56, 62, -9, 51, 10, 17, 0.32],
    [-27, 56, -17, 100, 9, 14, -0.22],
    [-7, 55, -19, 107, 8, 13, 0.45],
    [13, 72, -19, 63, 8, 13, 0.5],
    [43, 66, -13, 61, 9, 11, -0.4],
  ] as const)
    tower(x, z, y, id, f, w, a);
  // The lagoon crossing, seen from above.
  base.identity();
  add(32, -14, -145, 123, 0.85, 6, "#1b1d33");
  for (const x of [21, 57]) {
    add(x, -17, -145, 1, 44, 1, "#424254");
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const l = 5 + i * 2,
          b = 18 - i * 1.33;
        add(
          x + (s * l) / 2,
          -13.8 + b / 2,
          -145,
          0.16,
          Math.hypot(l, b),
          0.16,
          "#583635",
          undefined,
          0,
          s * Math.atan2(l, b),
        );
      }
  }
  for (let i = 0; i < 40; i++)
    add(i * 2, -13.42, -142, 0.38, 0.29, 0.28, "#fda043");
  const city = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { sun: { value: sun } },
    }),
    parts.length,
  );
  parts.forEach((m, i) => {
    city.setMatrixAt(i, m);
    city.setColorAt(i, colors[i]!);
  });
  scene.add(city);
  const water = new T.Mesh(
    new T.PlaneGeometry(2200, 1200),
    new T.ShaderMaterial({
      uniforms: { sun: { value: sun }, time: { value: 0 } },
      vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform vec3 sun;uniform float time;
   void main(){
    float u=p.x/(5.-p.z)+sun.x/sun.z;
    float a=abs(u);
    float wave=.51+.49*sin(25.*sin(floor(p.z*2.)*.752)+time*1.8+u*29.);
    float glow=exp(-a*4.);
    vec3 c=mix(vec3(.19,.117,.244),vec3(1.,.45,.18),glow);
    c+=vec3(1.,.87,.48)*exp(-a*20.)*wave;
    gl_FragColor=vec4(c*(.89+.11*wave),1.);
   }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -35, -570);
  scene.add(water);
  return water.material.uniforms.time!;
}
