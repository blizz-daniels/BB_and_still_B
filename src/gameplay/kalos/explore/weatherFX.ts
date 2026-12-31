import * as T from "three";
import type { WeatherState } from "./climate";
import type { Driver } from "./flow";

type Contact = {
  ground: boolean;
  point: T.Vector3;
  x: number;
  surface: string;
};
type Vehicle = {
  motor: {
    telemetry: { wheels: Contact[] };
    body: { linvel(): { x: number; z: number } };
  };
};
const fract = (v: number) => v - Math.floor(v);
const rand = (i: number) => fract(Math.sin(i * 137.37 + 3) * 39813.41);

type Pool = { x: number; y: number; z: number; i: number };
const poolSize = (i: number, water: number) =>
  water > 0.02 && rand(i + 6) > 0.42
    ? Math.sqrt(water) * (0.85 + rand(i + 72) * 2.4)
    : 0;

// Invert the rendered plane's rotation and nonuniform scale, then apply
// the same irregular shoreline as its fragment shader. Ignore faded edges.
export function inPool(
  a: Pool,
  p: Pick<T.Vector3, "x" | "y" | "z">,
  water: number,
) {
  const dx = p.x - a.x,
    dz = p.z - a.z;
  if (Math.abs(dx) > 1.7 || Math.abs(dz) > 1.7 || Math.abs(p.y - a.y) > 0.12)
    return false;
  const size = poolSize(a.i, water);
  if (!size) return false;
  const c = Math.cos(a.i),
    s = Math.sin(a.i);
  const u = (2 * (dx * c - dz * s)) / size,
    v = (2 * (dx * s + dz * c)) / (size * 0.54);
  const edge =
    0.09 * Math.sin(p.x * 5 + Math.sin(p.z * 4)) +
    0.05 * Math.cos(9 * p.z + p.x);
  return (
    Math.abs(u) <= 1 && Math.abs(v) <= 1 && Math.hypot(u, v) + edge <= 0.83
  );
}

export function weatherFX(scene: T.Scene, compact: boolean) {
  const group = new T.Group();
  scene.add(group);
  const vec = new T.Object3D();
  function batch(geometry: T.BufferGeometry, material: T.Material, n: number) {
    const mesh = new T.InstancedMesh(geometry, material, n);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);
    return mesh;
  }
  function lines(n: number, color: number, opacity: number) {
    const geo = new T.BufferGeometry();
    const positions = new T.BufferAttribute(
      new Float32Array(n * 6),
      3,
    ).setUsage(T.DynamicDrawUsage);
    geo.setAttribute("position", positions);
    const mesh = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color,
        opacity,
        transparent: true,
        depthWrite: false,
      }),
    );
    mesh.frustumCulled = false;
    group.add(mesh);
    return { positions, geo, mesh };
  }
  const max = compact ? 860 : 1520;
  const drops = lines(max, 0xd4ebff, 0.57);
  const cap = compact ? 140 : 300;
  const spray = lines(cap, 0xe3f7ff, 0.82);
  // Small translucent billboards follow the droplets during their initial rise.
  const mist = batch(
    new T.PlaneGeometry(),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;
    void main(){
     v=uv*2.-1.;
     vec4 center=modelViewMatrix*instanceMatrix[3];
     center.xy+=position.xy*vec2(instanceMatrix[0][0],instanceMatrix[1][1]);
     gl_Position=projectionMatrix*center;
    }`,
      fragmentShader: `varying vec2 v;
    void main(){
      float a=max(0.,1.-dot(v,v));
      gl_FragColor=vec4(.75,.87,.94,.126*a*a);
    }`,
    }),
    cap,
  );
  const particles = Array.from({ length: cap }, () => ({
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 1,
  }));
  let cursor = 0,
    trace = 0;
  const marks = Array.from({ length: cap }, () => ({
    x: 0,
    y: 0,
    z: 0,
    rot: 0,
    len: 0,
    age: 10,
  }));
  const tracks = batch(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x253035,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
    cap,
  );
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      amount: { value: 0 },
      precip: { value: 0 },
    },
    vertexShader: `varying vec2 v;varying vec3 w;
 void main(){v=uv*2.-1.;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec2 v;varying vec3 w;uniform float time,amount,precip;
 void main(){
 float r=length(v)+.09*sin(w.x*5.+sin(w.z*4.))+.05*cos(9.*w.z+w.x);
 float edge=1.-smoothstep(.76,.91,r);
 if(edge<.01)discard;
 vec2 q=w.xz*2.;
 float age=fract(time*1.7+fract(sin(dot(floor(q),vec2(13.,77.)))*946.));
 float ring=(1.-smoothstep(.01,.05,abs(length(fract(q)-.5)-age*.43)))*(1.-age)*precip;
 float glint=pow(1.-abs(normalize(cameraPosition-w).y),3.);
 vec3 col=mix(vec3(.055,.11,.15),vec3(.56,.74,.86),glint)+.36*ring;
 gl_FragColor=vec4(col,edge*amount*.78);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const pools = batch(new T.PlaneGeometry().rotateX(-Math.PI / 2), mat, 121);
  const paper = batch(
    new T.PlaneGeometry(0.15, 0.22),
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    121,
  );
  const grid: Pool[] = [];
  let cx = Infinity,
    cz = Infinity;
  const color = new T.Color();
  function update(
    dt: number,
    s: WeatherState,
    p: T.Vector3,
    indoors: boolean,
    vehicle: Vehicle | undefined,
    fleet: Driver[],
    height: (x: number, z: number) => number | undefined,
  ) {
    group.visible = !indoors;
    if (indoors) {
      for (const a of particles) a.age = 1;
      for (const m of marks) m.age = 10;
      return;
    }
    const t = s.clock,
      gust =
        (1.2 + 0.7 * Math.sin(t * 0.85) + 0.45 * Math.sin(t * 2.3)) *
        (1 + 2 * s.rain);
    const n = Math.floor(max * s.rain);
    for (let i = 0; i < n; i++) {
      const y = fract(rand(i + 202) - t * (0.83 + 0.3 * rand(i + 330))) * 16;
      const x = p.x + fract(rand(i) + t * 0.08 - p.x / 34) * 34 - 17,
        z = p.z + fract(rand(i + 31) - p.z / 34) * 34 - 17;
      drops.positions.setXYZ(2 * i, x, p.y + y - 4, z);
      drops.positions.setXYZ(
        2 * i + 1,
        x + gust * 0.026,
        p.y + y - 4.39,
        z - 0.055,
      );
    }
    drops.geo.setDrawRange(0, 2 * n);
    drops.positions.needsUpdate = n > 0;
    const gx = Math.floor(p.x / 5),
      gz = Math.floor(p.z / 5);
    if (gx !== cx || gz !== cz) {
      cx = gx;
      cz = gz;
      grid.length = 0;
      for (let j = -5; j <= 5; j++)
        for (let k = -5; k <= 5; k++) {
          const i = (gx + j) * 179 + (gz + k);
          const x = (gx + j + rand(i)) * 5,
            z = (gz + k + rand(i + 99)) * 5;
          const y = height(x, z);
          if (y !== undefined) grid.push({ x, y, z, i });
        }
    }
    mat.uniforms.time!.value = t;
    mat.uniforms.amount!.value = s.water;
    mat.uniforms.precip!.value = s.rain;
    let wet = 0,
      bits = 0;
    for (const a of grid) {
      const { x, y, z, i } = a;
      const size = poolSize(i, s.water);
      if (size) {
        vec.position.set(x, y + 0.014, z);
        vec.rotation.set(0, i, 0);
        vec.scale.set(size, 1, size * 0.54);
        vec.updateMatrix();
        pools.setMatrixAt(wet++, vec.matrix);
      }
      if (rand(i + 62) < 0.24) {
        const lift =
          Math.max(0, Math.sin(t * 1.4 + i) - 0.54) *
          gust *
          (1 - s.water * 0.9);
        vec.position.set(
          x + Math.sin(t * 0.53 + i) * 0.48,
          y + 0.035 + lift * 0.32,
          z + 0.16 * Math.cos(t + i),
        );
        vec.rotation.set(-1.56 + lift, i + Math.sin(t + i), lift * 2);
        vec.scale.setScalar(0.7 + rand(i));
        vec.updateMatrix();
        paper.setMatrixAt(bits, vec.matrix);
        paper.setColorAt(
          bits++,
          color.set([0xd4bd91, 0xe6e2cf, 0x98613d, 0xafa66b][Math.abs(i) % 4]!),
        );
      }
    }
    pools.count = wet;
    paper.count = bits;
    if (paper.instanceColor) paper.instanceColor.needsUpdate = true;
    function splash(
      x: number,
      y: number,
      z: number,
      vx: number,
      vz: number,
      side: number,
      scale: number,
    ) {
      const speed = Math.hypot(vx, vz);
      if (speed < 1.5 || s.water < 0.04) return;
      const len = Math.min(1.8, speed * dt + 0.08);
      const m = marks[trace++ % cap]!;
      m.x = x - vx * dt * 0.5;
      m.y = y + 0.023;
      m.z = z - vz * dt * 0.5;
      m.rot = Math.atan2(vx, vz);
      m.len = len;
      m.age = 0;
      const pool = grid.some(
        (a) =>
          rand(a.i + 6) > 0.42 &&
          (a.x - x) ** 2 + (a.z - z) ** 2 <
            s.water * (0.44 + rand(a.i + 72) * 1.3) ** 2,
      );
      const force =
        Math.min(1, speed / 14) * s.water * scale * (pool ? 1.65 : 0.86);
      const count = Math.floor(
        force * dt * (compact ? 95 : 175) + Math.random(),
      );
      for (let i = 0; i < count; i++) {
        const a = particles[cursor++ % cap]!,
          out = side * (0.7 + Math.random() * 2.2);
        a.x = x;
        a.y = y + 0.06;
        a.z = z;
        a.age = 0;
        a.vx = -vx * 0.05 - (vz / speed) * out;
        a.vz = -vz * 0.05 + (vx / speed) * out;
        a.vy = (1.4 + Math.random() * 3.1) * Math.sqrt(force);
      }
    }
    if (vehicle) {
      const v = vehicle.motor.body.linvel();
      for (const w of vehicle.motor.telemetry.wheels)
        if (w.ground)
          splash(
            w.point.x,
            w.point.y,
            w.point.z,
            v.x,
            v.z,
            Math.sign(w.x),
            w.surface === "grass" ? 0.7 : 1,
          );
    }
    if (s.water > 0.05) {
      let remaining = compact ? 2 : 4;
      for (const c of fleet) {
        if (
          !c.enabled ||
          c.speed < 2 ||
          Math.abs(c.x - p.x) > 19 ||
          Math.abs(c.z - p.z) > 19
        )
          continue;
        const x = c.x - c.dx * c.half * 0.58,
          z = c.z - c.dz * c.half * 0.58,
          y = height(x, z);
        if (y === undefined) continue;
        for (const side of [-1, 1])
          splash(
            x - c.dz * 0.77 * side,
            y,
            z + c.dx * 0.77 * side,
            c.dx * c.speed,
            c.dz * c.speed,
            side,
            0.65,
          );
        if (!--remaining) break;
      }
    }
    let count = 0,
      clouds = 0;
    for (const a of particles) {
      a.age += dt;
      if (a.age > 0.48) continue;
      a.vy -= 15 * dt;
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      a.y += a.vy * dt;
      if (a.age < 0.32 && a.y > p.y - 1.3) {
        const r = (1 - a.age / 0.32) * s.water;
        vec.position.set(a.x, a.y, a.z);
        vec.rotation.set(0, 0, 0);
        vec.scale.set(0.58 * r, 0.38 * r, 1);
        vec.updateMatrix();
        mist.setMatrixAt(clouds++, vec.matrix);
      }
      spray.positions.setXYZ(count++, a.x, a.y, a.z);
      spray.positions.setXYZ(
        count++,
        a.x - a.vx * 0.027,
        a.y - a.vy * 0.027,
        a.z - a.vz * 0.027,
      );
    }
    mist.count = clouds;
    mist.instanceMatrix.needsUpdate = true;
    spray.geo.setDrawRange(0, count);
    spray.positions.needsUpdate = count > 0;
    let used = 0;
    for (const m of marks) {
      m.age += dt;
      if (m.age > 1.6) continue;
      vec.position.set(m.x, m.y, m.z);
      vec.rotation.set(0, m.rot, 0);
      vec.scale.set(0.24 * (1 - m.age / 1.6), 1, m.len);
      vec.updateMatrix();
      tracks.setMatrixAt(used++, vec.matrix);
    }
    tracks.count = used;
    for (const mesh of [tracks, pools, paper])
      mesh.instanceMatrix.needsUpdate = true;
  }
  return {
    update,
    puddleAt: (point: T.Vector3) =>
      group.visible &&
      grid.some((a) => inPool(a, point, mat.uniforms.amount!.value)),
    stats: () => [
      pools.count,
      tracks.count,
      spray.geo.drawRange.count / 2,
      paper.count,
    ],
  };
}
