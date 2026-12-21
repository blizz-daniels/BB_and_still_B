import * as T from "three";
import { elevation, type XZ } from "../../world/kalagun";
import { palms } from "./street";

export const tradeWind = { direction: 1.19, strength: 0.68, turbulence: 0.33, gust: 1.16 };
export function windAt(t: number, settings = tradeWind) {
  const { direction, strength, turbulence, gust } = settings;
  const angle = direction + turbulence * Math.sin(0.29 * t);
  const speed = strength * (1 + turbulence * Math.sin(0.88 * t) + gust * Math.max(0, Math.sin(0.41 * t)) ** 6);
  return { x: Math.cos(angle) * speed, z: Math.sin(angle) * speed };
}

// Light litter has independent phase and a repeating, wind-driven skip across the verge.
// Recycle plumes in world space so they persist behind moving vehicles and fade when stopped.
export function breeze(scene: T.Scene, tier: number) {
  const count = 5 + 5 * tier,
    obj = new T.Object3D(),
    colour = new T.Color();
  const sheets = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({ side: T.DoubleSide }),
    count * 2,
  );
  const bags = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.12),
    new T.MeshLambertMaterial({ transparent: true, opacity: 0.71 }),
    count,
  );
  for (const mesh of [sheets, bags]) {
    scene.add(mesh);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  for (let i = 0; i < count; i++) {
    sheets.setColorAt(i, colour.setHex(i % 3 ? 0xdaad4b : 0x827b27));
    sheets.setColorAt(i + count, colour.setHex(i % 3 ? 0xe1d8b7 : 0xa1d7d3));
    bags.setColorAt(i, colour.setHex(i % 2 ? 0xd4edea : 0x38424d));
  }
  const motes = 64 * tier,
    pts = new T.BufferGeometry(),
    cloud = new T.BufferAttribute(new Float32Array(motes * 3), 3);
  pts.setAttribute("position", cloud);
  const dust = new T.Points(
    pts,
    new T.PointsMaterial({
      size: 0.019,
      transparent: true,
      color: 0xffdc91,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  dust.frustumCulled = false;
  if (tier) scene.add(dust);
  const plume = new T.InstancedMesh(
    new T.IcosahedronGeometry(0.5),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.061, color: 0xe4ae6b, depthWrite: false }),
    24,
  );
  const trail = Array.from({ length: 24 }, () => ({ x: 0, z: 0, life: 2 }));
  if (tier) scene.add(plume);
  plume.frustumCulled = false;
  let time = 0,
    travel = 0,
    frame = 0;
  const wind = { value: new T.Vector4() };
  return {
    wind,
    dispose() {
      dust.geometry.dispose();
      dust.material.dispose();
      if (!tier) {
        plume.geometry.dispose();
        plume.material.dispose();
        plume.dispose();
      }
    },
    update(
      dt: number,
      eye: T.Vector3,
      light: number,
      car: XZ,
      speed: number,
      bus: XZ,
      busSpeed: number,
      reduced: boolean,
    ) {
      time += dt;
      const w = windAt(time);
      travel += dt * Math.hypot(w.x, w.z);
      wind.value.set(time, w.x, w.z, reduced ? 0.35 : 1);
      sheets.count = bags.count = 0;
      const set = (mesh: T.InstancedMesh, index: number) => {
        obj.updateMatrix();
        mesh.setMatrixAt(index, obj.matrix);
      };
      for (let i = 0; i < count; i++) {
        const x = 216 + ((i * 17.312) % 74),
          f = (travel * 0.084 + i * 0.619) % 1;
        const z = 399 - ((x - 210) * 9) / 82 + f * 13 - 6;
        const arc = Math.abs(Math.sin(f * 24.5 + i)) ** 2;
        obj.position.set(x + f * 3, elevation(x, z) + 0.087 + arc * 0.38, z);
        obj.rotation.set(i + f * 18, arc, f * 14);
        obj.scale.set(0.9, 1.32, 0.72);
        if (i % 3 === 0 && f < 0.91) set(bags, bags.count++);
        obj.rotation.x += 1.15;
        obj.scale.set(0.15, 0.21, 0.15);
        obj.position.set(x + 2, elevation(x, z) + 0.11 + arc * 0.14, z + 1.8);
        set(sheets, sheets.count++);
        const [a, b] = palms[i % palms.length]!;
        obj.position.set(a + Math.sin(f * 16) * 0.73 + f * 2, 0.09 + (1 - f) ** 2 * 5, b + f * 4.3);
        obj.rotation.set(f * 39, f * 13, arc * 3);
        obj.scale.set(0.065, 0.195, 1);
        set(sheets, sheets.count++);
      }
      sheets.instanceMatrix.needsUpdate = bags.instanceMatrix.needsUpdate = true;
      if (!tier) return;
      dust.visible = !reduced;
      dust.material.opacity = light * 0.43;
      for (let i = 0; i < motes; i++) {
        const wrap = (a: number, b: number) => T.MathUtils.euclideanModulo(a - b + 10, 20) - 10 + b;
        cloud.setXYZ(
          i,
          wrap(i * 3.257 + travel * 0.23, eye.x),
          0.18 + ((i * 2.38) % 5.7) + 0.17 * Math.sin(time + i),
          wrap(i * 13.97 + travel * 0.54, eye.z),
        );
      }
      cloud.needsUpdate = true;
      if (Math.floor(time * 13) !== frame) {
        frame = Math.floor(time * 13);
        if (speed > 1) Object.assign(trail[frame % 12]!, { x: car.x, z: car.z, life: 0 });
        if (busSpeed > 1) Object.assign(trail[(frame % 12) + 12]!, { x: bus.x, z: bus.z, life: 0 });
      }
      plume.count = 0;
      for (const [i, p] of trail.entries()) {
        p.life += dt;
        if (p.life >= 1) continue;
        p.x += w.x * dt;
        p.z += w.z * dt;
        obj.position.set(p.x + Math.sin(i * 11.22) * 0.72, 0.15 + p.life * 0.58, p.z);
        obj.scale.setScalar(0.97 * Math.sin(p.life * Math.PI));
        set(plume, plume.count++);
      }
      plume.instanceMatrix.needsUpdate = true;
    },
  };
}
