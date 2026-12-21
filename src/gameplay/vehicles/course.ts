import * as T from "three";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { box, solid, batch, sign } from "../kalagun/geometry";
import type { Road } from "./handling";
export const stations = [
  ["Acceleration / 80 km/h stop", 0, 115],
  ["Slalom", 26, 100],
  ["Wet braking", 53, 100],
  ["Gravel / mud / sand", 78, 100],
  ["Bumps & potholes", 103, 100],
  ["Hill / jump", 128, 100],
  ["Rough track", 153, 100],
  ["Barrier", 178, 100],
  ["Skidpad", -67, 39],
  ["S bends", -80, -120],
] as const;
export const field: Road = (x, z) => {
  if (z < -57 || z > 62) return { surface: "asphalt" };
  if (Math.abs(x - 53) < 9) return { surface: "wet" };
  if (Math.abs(x - 78) < 9) return { surface: z > 19 ? "gravel" : z > -22 ? "mud" : "sand" };
  if (Math.abs(x - 103) < 9) {
    const d = Math.abs(((z + 120 - x * 0.23) % 14) - 7);
    if (z > 0 && d < 0.85) return { surface: "bump", lift: 0.062 * (1 + Math.cos((d * Math.PI) / 0.85)) };
    if (z < 0 && Math.abs(Math.sin(x * 1.57)) > 0.42 && d < 1) return { surface: "pothole", lift: -0.11 * (1 - d) };
  }
  if (Math.abs(x - 153) < 9) return { surface: "broken", lift: 0.047 * Math.sin(z * 1.8 + x) * Math.cos(x * 2) };
  return { surface: "asphalt" };
};
export function provingGround(scene: T.Scene, physics: PhysicsWorld) {
  const g = new T.Group();
  scene.add(g);
  box(g, 0x57575a, 25, -0.16, -112, 360, 0.32, 512);
  solid(physics, { x: 25, z: -112 }, -0.16, 360, 0.32, 512);
  const barrier = (x: number, z: number, w: number, d: number, yaw = 0) => {
    box(g, 0xf2b340, x, 0.55, z, w, 1.1, d, yaw);
    box(g, 0x393936, x, 0.69, z, w + 0.03, 0.18, d + 0.03, yaw);
    solid(physics, { x, z }, 0.55, w, 1.1, d, yaw);
  };
  for (const [name, x, z] of stations) {
    sign(scene, name, "KALA   /   VEHICLE TESTING", x + 7, 2, z - 5, 6);
    if (x < 0) continue;
    for (const s of [-1, 1]) box(g, 0xf7e4bc, x + s * 9, 0.006, -111, 0.11, 0.01, 500);
    for (let v = -350; v < 116; v += 6) box(g, 0xcfc8a9, x, 0.014, v, 0.115, 0.015, 2);
  }
  for (let z = -325; z <= 100; z += 25) sign(scene, 100 - z + " m", "STRAIGHT", 6, 1.1, z, 3);
  for (let i = 0; i < 14; i++) {
    box(g, 0xbe5134, 0, 0.019, -218 - i * 2, 17, 0.01, 1);
    barrier(26 + Math.sin((i * Math.PI) / 2) * 2, 63 - i * 12, 0.55, 0.55);
  }
  for (const [z, d, color] of [
    [42, 40, 0xb79463],
    [-1.5, 41, 0x764429],
    [-39.5, 35, 0xdbab62],
  ] as const)
    box(g, color, 78, 0.005, z, 18, 0.01, d);
  box(g, 0x40748d, 53, 0.006, 2.5, 18, 0.01, 119);
  box(g, 0x856a57, 153, 0.006, 2.5, 18, 0.01, 119);
  for (let j = 0; j < 8; j++)
    for (let k = 0; k < 18; k++) {
      const x = 94.5 + k,
        z = 56 - j * 14 + 0.23 * (x - 103);
      if (z > 0) box(g, k % 2 ? 0xf9c24e : 0x201c23, x, 0.055, z, 1.03, 0.11, 1.5, -0.226);
      else if (k % 2) box(g, 0x28242a, x + 0.5, 0.009, z + 0.115, 1.35, 0.015, 1.86, -0.226);
    }
  // A continuous triangle strip gives the ramp and hill real contact normals.
  const points: number[] = [],
    indices: number[] = [];
  for (const [z, y] of [
    [68, 0],
    [39, 6],
    [31, 6],
    [2, 0],
    [-22, 0],
    [-33, 2.8],
  ] as const) {
    const i = points.length / 3;
    points.push(119, y + 0.03, z, 137, y + 0.03, z);
    if (i) indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
  const v = new Float32Array(points),
    faces = new Uint32Array(indices);
  physics.addTerrain(v, faces);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(v, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  scene.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x939081, side: T.DoubleSide })));
  barrier(178, 0, 18, 1);
  barrier(25, -365, 356, 1);
  barrier(25, 141, 356, 1);
  for (const x of [-153, 203]) barrier(x, -112, 1, 506);
  for (let i = 0; i < 120; i++) {
    const a = (i * Math.PI) / 60;
    for (const r of [17, 26, 43, 57])
      box(g, 0xffdd96, -67 + Math.sin(a) * r, 0.016, -20 + Math.cos(a) * r, r * 0.053, 0.012, 0.15, a);
  }
  for (let i = 0; i < 38; i++) {
    const z = -125 - i * 5,
      a = i * 0.22;
    for (const s of [-1, 1]) barrier(-80 + 32 * Math.sin(a) + s * 15, z, 1, 5.1);
  }
  batch(g);
}
