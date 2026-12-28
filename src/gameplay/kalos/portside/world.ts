import {tide} from '../models/marine';
import * as T from 'three';
import { createSkin, neighbourRecipe } from '../../kalagun/cast/model';
import { neighbours } from '../../kalagun/neighbours';
import { perform } from '../../kalagun/cast/performance';
import { disposeMeshScene } from '../../../engine/rendering/dispose-scene';
import { Chassis, vehicle } from '../motor';
import { gripWheel } from '../driver';
import { shuttle } from '../life';
import { fleet } from '../fleet';
import { elevation } from '../roads';
import { gatewayStation } from '../owu/identity';
import { estateShot } from '../estates/camera';
import { financeShot } from '../finance/camera';
import { civicShot } from '../civic/camera';
import type { Ride } from './ride';
const wrap = (a: number, b: number) => a - b * Math.floor(a / b);
export function skyAndWater(world: T.Scene, radius: number, cloudLayer=false, ownSky=true) {
  const cycle={night:{value:0},dusk:{value:0},solar:{value:new T.Vector3(-.62,.32,.63).normalize()},wetSky:{value:0}};
  const sky = new T.Mesh(
    new T.SphereGeometry(radius, 32, 24),
    new T.ShaderMaterial({
      uniforms:cycle,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir; uniform float night,dusk,wetSky;uniform vec3 solar;
   float fleck(vec2 p){
     vec3 k=fract(p.xyx*.1031);
     k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);
   }
   float vapor(vec2 p){
     vec2 u=fract(p);u=u*u*(3.-2.*u);
     vec2 i=floor(p);
     return mix(mix(fleck(i),fleck(i+vec2(1.,0.)),u.x),mix(fleck(i+vec2(0.,1.)),fleck(i+1.),u.x),u.y);
   }
  void main(){
   vec3 d=normalize(dir);
   float u=smoothstep(-.085,.62,d.y);
   vec3 color=mix(vec3(1.,.80,.57),vec3(.085,.38,.69),pow(u,.55));
   ${cloudLayer?`if(d.y>0.){
    vec2 p=d.xz*3./(d.y+.09);
    float cover=.61*vapor(p)+.26*vapor(3.*p)+.13*vapor(8.2*p);
    color=mix(vec3(1.,.78,.53),vec3(.047,.25,.67),sqrt(u));
    color=mix(color,vec3(1.32,1.17,.98),.81*smoothstep(.47,.81,cover)*smoothstep(.035,.28,d.y));
   }`:''}
   vec3 afterglow=mix(vec3(1.15,.31,.105),vec3(.085,.067,.23),sqrt(u));
   color=mix(color,afterglow,.87*dusk);
   vec3 midnight=mix(vec3(.026,.043,.105),vec3(.002,.005,.022),sqrt(u));
   vec2 starCell=d.xz*392./(d.y+.16);
   float stars=step(.996,fleck(floor(starCell)))*(1.-smoothstep(.04,.28,length(fract(starCell)-.5)))*u;
   float moon=max(0.,dot(d,-solar));
   midnight+=vec3(.56,.73,1.)*(stars+.09*pow(moon,45.)+.13*pow(moon,340.)+smoothstep(.99931,.99943,moon));
   color=mix(color,midnight,night);
   float sun=max(0.,dot(d,solar));
   color+=vec3(1.,.72,.38)*(.36*pow(sun,18.)+.87*pow(sun,520.)+step(.9996,sun));
   color=mix(color,mix(vec3(.36,.44,.5),vec3(.012,.025,.052),night),wetSky*.78);
   gl_FragColor=vec4(color,1.);
   #include <colorspace_fragment>
  }`,
    }),
  );
  const water = new T.Mesh(
    new T.PlaneGeometry(6500, 7300),
    new T.ShaderMaterial({
      uniforms: { ...cycle, clock: { value: 0 } },
      vertexShader: `varying vec3 p;
  void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float clock,night,dusk;varying vec3 p;
  void main(){
   float d=distance(cameraPosition,p);
   float v=sin(p.x*1.65+clock*1.3+sin(p.z*.69))*cos(p.z*.61-.65*clock)+.44*sin(p.z*3.27+.65*clock+p.x*.55);
   vec3 c=mix(vec3(.013,.194,.202),vec3(.043,.42,.43),.44+.31*v);
   c+=smoothstep(1.,1.4,v)*vec3(.67,.56,.34);
   c=mix(c,vec3(.004,.025,.059)+vec3(.045,.087,.155)*smoothstep(.58,1.7,v),night);
   vec3 edge=mix(mix(vec3(1.,.82,.64),vec3(.95,.32,.14),dusk),vec3(.015,.033,.081),night);
   gl_FragColor=vec4(mix(c,edge,1.-exp(-d*d*.000008)),1.);
   #include <colorspace_fragment>
  }`,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(1700, -0.56, 5200);
  if (ownSky) world.add(sky);
  else { sky.geometry.dispose(); sky.material.dispose(); }
  world.add(water);
  return (eye: T.Vector3, t: number,state?:{night:number;dusk:number;sun:T.Vector3},wet=false) => {
    if(state){
      cycle.night.value=state.night;cycle.dusk.value=state.dusk;
      cycle.solar.value.copy(state.sun);cycle.wetSky.value=wet?1:0
    }
    sky.position.copy(eye);
    water.material.uniforms.clock!.value = t;
  };
}
export function createWorld(canvas: HTMLCanvasElement, ride: Ride, software = false) {
  const { drive, offset, pose, total, hold, nearJunction, width, district, village } = ride;
  const mobile = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4;
  const compact =
    !!(ride.estates || ride.express) &&
    (mobile || software || navigator.maxTouchPoints > 0 || Math.min(innerWidth, innerHeight) < 600);
  const options: T.WebGLRendererParameters = {
    canvas,
    antialias: !mobile && !compact,
    alpha: false,
    powerPreference: compact ? 'default' : 'high-performance',
  };
  if (!software && ride.softwareRenderer) {
    const gl = canvas.getContext('webgl2', {
      antialias: !!options.antialias,
      alpha: false,
      powerPreference: options.powerPreference!,
    });
    if (!gl || gl.isContextLost()) throw new Error('WebGL 2 unavailable');
    options.context = gl;
  }
  const gpu = software ? undefined : new T.WebGLRenderer(options);
  const renderer = gpu ?? ride.softwareRenderer!(canvas);
  if (gpu) {
    gpu.shadowMap.enabled = !compact;
    gpu.shadowMap.type = T.PCFShadowMap;
  }
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(53, 1, 0.12, 1150);
  world.fog = new T.FogExp2('#ffe5c6', 0.0042);
  cam.far = software ? 225 : compact ? 340 : 1150;
  const sky = skyAndWater(world, Math.min(920, cam.far - 5));
  const sun = new T.DirectionalLight(0xffdfa6, 2.65);
  sun.castShadow = !compact;
  sun.shadow.mapSize.setScalar(mobile ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 2, far: 250 });
  sun.shadow.bias = -0.00024;
  sun.shadow.normalBias = 0.048;
  world.add(new T.HemisphereLight(0xc1e1ff, 0xffc28b, 1.68), sun, sun.target);
  const update = district(world, compact, software);
  const spec = fleet[ride.finance ? 35 : 21]!,
    car = vehicle(spec, !software),
    chassis = new Chassis(spec);
  const sway=tide(world),stored:T.Object3D[]=[];
  world.traverse(o=>{if(o instanceof T.Mesh&&o.userData.creatorId)stored.push(o)});
  world.add(car.root);
  function person(index: number) {
    const n = neighbours[index % neighbours.length]!;
    const { root, body } = createSkin(neighbourRecipe(n), n.name);
    const animation = perform(root, index * 0.137);
    animation.reset();
    body.castShadow = true;
    return { root, animation };
  }
  const driver = software ? undefined : person(126);
  if (driver) {
    driver.animation.update(0.25, 0, true, 'Sit');
    driver.root.rotation.y = Math.PI;
    driver.root.updateMatrixWorld(true);
    driver.root.position
      .set(...spec.seats[0]!)
      .sub(driver.root.getObjectByName('pelvis')!.getWorldPosition(new T.Vector3()));
    gripWheel(driver.root, spec);
    car.body.add(driver.root);
  }
  const walkers = Array.from({ length: software ? 0 : compact ? 6 : mobile ? 12 : 20 }, (_, i) => {
    const p = person(i * 7);
    world.add(p.root);
    return p;
  });
  const cars = [0, 34, 61, 82, 41, 3, 86, 22, 57, 88, 14, 72, 12, 47, 9, 89, 67, 36]
    .slice(0, compact ? 12 : 18)
    .map((id, i) => {
      const m = vehicle(fleet[id]!,false,i===3||i===9||i===15);
      if (i === 3 || i === 9 || i === 15)
        shuttle(
          m.root,
          ride.express
            ? 'KALOS • KALAGUN'
            : ride.estates
              ? 'PALM COURT  •  CROWN'
              : ride.finance
                ? 'FINANCE  •  PARK'
                : ride.civic
                  ? 'CIVIC  •  HEIGHTS'
                  : village
                    ? 'OWU • JUNCTION'
                    : 'PORTSIDE  •  TOWN',
        );
      world.add(m.root);
      return m;
    });
  let last = -1;
  function frame(t: number, view: string, quality: number) {
    const { s, v, a } = drive(t),
      p = pose(s),
      g = elevation(p.x, p.z) + (ride.height?.(s) ?? 0);
    const dt = t - last;
    if (dt < 0 || dt > 1) {
      chassis.heave = chassis.pitch = chassis.roll = chassis.lateral = chassis.vertical = chassis.angular = 0;
    }
    for (let k = 0; k < Math.max(1, Math.min(15, Math.ceil(60 * dt))); k++)
      chassis.step(s, v, a, 1 / 60, pose, []);
    car.place(s, -1.8, false, chassis, pose, []);
    if (ride.height && ride.offsetHeight) {
      car.root.position.y += ride.height(s);
      car.root.rotation.x -= ride.offsetHeight(s);
    }
    if (village && width(s) < 5) {
      const rough = Math.min(1, v / 4);
      car.body.position.y += rough * (0.017 * Math.sin(2.1 * s) + 0.012 * Math.sin(0.71 * s));
      car.body.rotation.z += rough * 0.012 * Math.sin(1.4 * s);
    }
    update(s, t);
    cars.forEach((c, i) => {
      const reverse = i < 9;
      const parked = i >= 12;
      const u = parked
        ? s - 40 + wrap(95 + 44 * i - s, 264)
        : reverse
          ? s - 52 + wrap(92 + 41 * i - t * 8.2 - s, 369)
          : s + 37 + (i - 9) * 42 + 5 * Math.sin(0.2 * t);
      c.root.visible =
        (!compact || (Math.abs(u - s) < (software ? 85 : 172) && (!software || i % 2 === 1))) &&
        (!ride.express ||
          (!parked &&
            Math.abs(u - hold) > 32 &&
            u < total - 120 &&
            (reverse || u < hold - 40 || s > hold + 13))) &&
        (!ride.estates ||
          (!parked &&
            !(reverse && ride.onCircle?.(u)) &&
            Math.abs(u - hold) > 22 &&
            (u < hold || i % 3 === 1))) &&
        (!ride.finance || !parked) &&
        (!ride.civic || (!parked && u < hold - 36)) &&
        (!village || (u < 610 && !parked && i % 2 === 0)) &&
        u > 0 &&
        u < total - 64 &&
        (!parked || (u > 250 && Math.abs(u - hold) > 35 && !nearJunction(pose(u).x, pose(u).z, 5))) &&
        (reverse || parked || u < hold - 18 || s > hold - 2);
      if (c.root.visible)
        c.place(
          u,
          ride.trafficLane?.(u, i, reverse) ??
            (parked ? (i % 2 ? -1 : 1) * (width(u) - 1.6) : reverse ? 1.8 : -1.8),
          reverse || (parked && i % 2 === 0),
          undefined,
          pose,
          [],
        );
      if (c.root.visible && ride.height && ride.offsetHeight) {
        c.root.position.y += ride.height(u);
        c.root.rotation.x -= (reverse ? -1 : 1) * ride.offsetHeight(u);
      }
    });
    walkers.forEach(({ root, animation }, i) => {
      if (village && Math.hypot(p.x - 4660, p.z - 5990) < 120 && i < 10) {
        const n = i % 5,
          shop = i >= 5;
        root.visible = true;
        root.position.set(shop ? 4671 + n * 4.8 : 4634 + n * 4.7, 0.035, shop ? 5999.9 : 5973.4);
        root.rotation.y = shop ? 0 : Math.PI;
        animation.update(0.04, 0, true, 'Talk');
        return;
      }
      const dir = i % 3 === 0 ? -1 : 1,
        side = i % 2 ? 1 : -1,
        speed = i % 4 === 0 ? 0 : 1.08 + (i % 3) * 0.18;
      const u = s - 34 + wrap(i * 17.71 + dir * t * speed - s, 145);
      root.visible =
        u > 0 &&
        u < total &&
        (ride.express || !ride.height?.(u)) &&
        !ride.onCircle?.(u) &&
        (!ride.express || ((u < ride.entry! - 10 || u > ride.town! + 25) && u < total - 41)) &&
        (village
          ? u < 1660 || u > 2190 || i % 6 === 0
          : Math.abs(u - hold - 7) > 5 && !(u > 1800 && u < 2400 && i % 3 !== 0));
      if (!root.visible) return;
      const q = offset(u, side * (width(u) + 0.85));
      if (nearJunction(q.x, q.z, 2)) {
        root.visible = false;
        return;
      }
      root.position.set(q.x, elevation(q.x, q.z) + (ride.express ? ride.height?.(u) ?? 0 : 0) + (village ? 0.035 : 0.11), q.z);
      root.rotation.y = q.yaw + (speed === 0 ? (-side * Math.PI) / 2 : dir > 0 ? Math.PI : 0);
      if (dt < 0) animation.reset();
      animation.update(Math.min(0.11, Math.max(0.001, dt)), speed, true, speed ? undefined : 'Talk');
    });
    last = t;
    sun.target.position.set(p.x, g, p.z);
    sun.position.set(p.x - 53, g + 62, p.z + 37);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const factor =
      Math.min(
        devicePixelRatio,
        Math.sqrt((software ? 152000 : compact ? 460000 : mobile ? 850000 : 1660000) / (w * h)),
      ) * quality;
    const ww = Math.round(w * factor),
      hh = Math.round(h * factor);
    if (canvas.width !== ww || canvas.height !== hh) renderer.setSize(ww, hh, false);
    cam.aspect = w / h;
    const u = Math.sin(p.yaw),
      c = Math.cos(p.yaw);
    const spot = (ahead: number, y: number, left: number) =>
      new T.Vector3(p.x + u * ahead + c * left, g + y, p.z + c * ahead - u * left);
    const target = (ahead: number, y: number) => {
      const q = pose(s + ahead);
      return new T.Vector3(q.x, elevation(q.x, q.z) + (ride.height?.(s + ahead) ?? 0) + y, q.z);
    };
    const portrait = w < h;
    let eye = spot(portrait ? -11 : -9, 4.35, 0.2),
      aim = target(9, 1.46),
      fov = portrait ? 67 : 54;
    const film = view === 'film',
      end = s > total - 63;
    if (view === 'bonnet') {
      eye = spot(1.12, 1.66, 0);
      aim = target(18, 1.2);
      fov = 68;
    } else if (view === 'high') {
      eye = spot(-47, 62, 18);
      aim = target(14, 0);
      fov = 53;
    } else if (film && ride.shot) {
      ({ eye, aim, fov } = ride.shot(s, portrait, spot));
    } else if (film && ride.estates) {
      ({ eye, aim, fov } = estateShot(s, portrait, spot));
    } else if (film && ride.finance) {
      ({ eye, aim, fov } = financeShot(s, portrait, spot));
    } else if (film && ride.civic) {
      ({ eye, aim, fov } = civicShot(s, portrait, spot));
    } else if (film && village) {
      if (s > gatewayStation - 50 && s < gatewayStation - 5) {
        // Frame the entrance above the approaching car. Match the road tangent on both screen shapes.
        const gate = offset(gatewayStation, 0),
          progress = (s - gatewayStation + 50) / 45;
        const reach = portrait ? 31 - 5 * progress : 25 - 9 * progress;
        eye.set(gate.x - Math.sin(gate.yaw) * reach, 3.35, gate.z - Math.cos(gate.yaw) * reach);
        aim.set(gate.x, 5.1, gate.z);
        fov = portrait ? 68 : 37;
      } else if (s > 1080 && s < 1245) {
        eye = spot(-13, 12, 0.45);
        aim = target(11, 2.5).lerp(new T.Vector3(4660, 4, 5990), 0.46);
        // The car waits beside the market. Keep the camera moving over the stalls.
        if (t >= ride.pauseAt && t < ride.pauseAt + 6) {
          const a = (t - ride.pauseAt) * 0.14;
          eye.set(4660 - 17 * Math.cos(a), 4.4, 5990 - 17 * Math.sin(a) - 10);
          aim.set(4660, 4.45, 5990);
          fov = portrait ? 51 : 46;
        }
      } else if (s > total - 64) {
        const rise = Math.max(0, Math.min(1, (s - total + 64) / 63));
        eye = spot(-9, 5, 0).lerp(new T.Vector3(4631, 18, 6044), rise);
        aim = target(9, 2).lerp(new T.Vector3(4660, 4, 5990), rise);
      } else if ((s > 1730 && s < 2100) || (s > 2300 && s < 2400)) {
        eye = spot(-26, 19, 5);
        aim = target(22, 1.5);
      } else if ((s > 630 && s < 898) || (s > 1320 && s < 1550) || (s > 2620 && s < 2760)) {
        eye = spot(-7, 2.7, 1.9);
        aim = target(12, 1.8);
      }
    } else if (film) {
      if ((s > 1435 && s < 1715) || (s > 1860 && s < 2295) || end) {
        if (s < 1715) {
          eye = spot(-35, 24, 12);
          aim = spot(22, 2, -28);
        } else if (!end) {
          eye = spot(-44, 42, 23);
          aim = spot(25, 9, -34);
        } else {
          const rise = Math.min(1, (s - total + 63) / 63);
          const arc = rise * rise * (3 - 2 * rise);
          eye = spot(-11, 5, 0).lerp(new T.Vector3(1883, 62, 6317), arc);
          aim = spot(17, 2, 0).lerp(new T.Vector3(2080, 0, 6120), arc);
        }
      } else if (
        (s > 475 && s < 655) ||
        (s > 1120 && s < 1230) ||
        (s > 2610 && s < 2760) ||
        (s > 3080 && s < 3220)
      ) {
        eye = spot(-23, 18, -5);
        aim = target(16, 1);
      } else if (
        (s > 265 && s < 380) ||
        (s > 780 && s < 954) ||
        (s > 2365 && s < 2450) ||
        (s > 3720 && s < 3850)
      ) {
        eye = spot(-8.3, 2.12, 2.3);
        aim = target(10, 1.58);
      } else if (s > 1715 && s < 1861) {
        eye = spot(-12, 5.4, 3);
        aim = spot(24, 5, portrait ? -7 : -4);
      }
    }
    if (view === 'bonnet') eye.y += chassis.heave;
    const fog = world.fog as T.FogExp2;
    fog.density = ride.finance
      ? eye.y > 16
        ? 0.00185
        : 0.00248
      : ride.civic
        ? eye.y > 14
          ? 0.00295
          : 0.00395
        : village
          ? eye.y > 15
            ? 0.006
            : 0.0076
          : eye.y > 15
            ? 0.00295
            : 0.00435;
    if (ride.express && !compact) fog.density = eye.y > 16 ? 0.0038 : 0.0049;
    if (compact) {
      fog.density = eye.y > 18 ? 0.0049 : 0.0064;
    }
    cam.position.copy(eye);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.lookAt(aim);
    sky(eye, t);
    sway(t);
    for(const o of stored)o.visible=o.position.distanceToSquared(eye)<(software?75:mobile?135:225)**2;
    renderer.render(world, cam);
  }
  return {
    frame,
    dispose() {
      driver?.animation.dispose();
      for (const p of walkers) p.animation.dispose();
      sun.shadow.dispose();
      disposeMeshScene(world);
      renderer.dispose();
    },
  };
}
