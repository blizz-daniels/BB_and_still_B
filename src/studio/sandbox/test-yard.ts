import {
  BoxGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, Fog, Group, HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, Quaternion, Scene, SphereGeometry, SRGBColorSpace, Vector3,
} from "three";
import type { RigidBody } from "@dimforge/rapier3d-compat";
import { PhysicsWorld } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";

const spawn = new Vector3(0, 0.89, 3.7);
const paint = {
  apron: 0xaaa58e, chalk: 0xf3e8c7, signal: 0xedb64f, rust: 0xb85936,
  dark: 0x253930, jade: 0x347658, foam: 0x74a17e, cream: 0xddc9a2,
  glass: 0x36636a, metal: 0x52635d, bark: 0x6a4a31,
};

export function createTestYard() {
  const scene = new Scene();
  scene.background = new Color(0xb8d5c7);
  scene.fog = new Fog(0xb8d5c7, 24, 50);
  const physics = new PhysicsWorld(spawn);
  const extraFoliage = new Group();
  scene.add(extraFoliage);
  const materials = new Map<number, MeshStandardMaterial>();
  const cube = new BoxGeometry(1, 1, 1);
  const staticCubes = new Map<string, Mesh<BoxGeometry, MeshStandardMaterial>[]>();
  const trunk = new CylinderGeometry(0.09, 0.17, 1, 7);
  const canopy = new IcosahedronGeometry(1, 1);
  const ball = new SphereGeometry(1, 14, 10);
  const crates: { body: RigidBody; view: Group; base: Vector3 }[] = [];

  function material(color: number) {
    let surface = materials.get(color);
    if (!surface) {
      surface = new MeshStandardMaterial({ color, roughness: 0.88 });
      materials.set(color, surface);
    }
    return surface;
  }

  function box(
    parent: Group | Scene, x: number, y: number, z: number,
    width: number, height: number, depth: number, color: number, castShadow = false,
  ) {
    const mesh = new Mesh(cube, material(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if (parent === scene) {
      const key = `${mesh.material.uuid}:${castShadow}`;
      const group = staticCubes.get(key) ?? [];
      group.push(mesh);
      staticCubes.set(key, group);
    }
    return mesh;
  }

  function solid(
    x: number, y: number, z: number, width: number, height: number, depth: number,
    color: number, slope = 0, castShadow = true,
  ) {
    const surface = box(scene, x, y, z, width, height, depth, color, castShadow);
    surface.rotation.x = slope;
    physics.addBox(surface.position, surface.scale, surface.quaternion);
    return surface;
  }

  scene.add(new HemisphereLight(0xfff4de, 0x6c795b, 2));
  const sun = new DirectionalLight(0xffe6ad, 2.35);
  sun.position.set(-12, 19, 10);
  sun.target.position.set(0, 0, -3);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 15, bottom: -15, near: 0.5, far: 48 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.045;
  sun.shadow.bias = -0.00025;
  scene.add(sun, sun.target);

  box(scene, 0, -0.46, -4, 85, 0.5, 86, 0x788c65);
  solid(0, -0.18, -2, 22, 0.36, 23, paint.apron, 0, false);
  for (const side of [-1, 1]) {
    solid(side * 10, 0.56, -2, 0.48, 1.12, 22.3, paint.foam);
    box(scene, side * 10, 1.13, -2, 0.62, 0.12, 22.3, paint.cream);
    for (const z of [-11, -6, -1, 4, 9]) {
      box(scene, side * 10, 0.69, z, 0.73, 1.39, 0.66, paint.jade);
    }
  }
  // The rear barrier doubles as the camera-collision fixture.
  solid(0, 1.1, 8.65, 19.8, 2.2, 0.42, paint.foam);
  box(scene, 0, 2.21, 8.65, 19.8, 0.13, 0.55, paint.cream);
  solid(0, 0.72, -13.2, 20.2, 1.44, 0.45, paint.foam);

  // Workshop facade, shutters, vents and awning.
  solid(-1.7, 1.9, -10.2, 11.9, 3.8, 3.8, paint.jade);
  box(scene, -1.7, 3.79, -10.2, 12.25, 0.26, 4.05, paint.cream, true);
  box(scene, -1.7, 0.43, -8.28, 11.9, 0.86, 0.055, paint.dark);
  for (const x of [-4.65, 0]) {
    box(scene, x, 1.34, -8.28, 3.15, 2.68, 0.11, paint.dark);
    box(scene, x, 1.28, -8.19, 2.93, 2.49, 0.12, paint.metal);
    for (let line = 0; line < 13; line++) {
      box(scene, x, 0.19 + line * 0.178, -8.11, 2.9, 0.022, 0.02, 0x6b7f72);
    }
    box(scene, x + 0.32, 0.49, -8.08, 0.23, 0.07, 0.04, paint.chalk);
  }
  for (let stripe = 0; stripe < 12; stripe++) {
    const x = -6.2 + stripe * 0.72;
    const color = stripe % 2 === 0 ? paint.cream : paint.jade;
    const awning = box(scene, x, 2.88, -7.5, 0.723, 0.1, 1.61, color, true);
    awning.rotation.x = 0.19;
    box(scene, x, 2.66, -6.71, 0.722, 0.21, 0.07, color);
  }
  for (const x of [-6.56, 2.08]) solid(x, 1.34, -6.74, 0.15, 2.68, 0.15, paint.dark);

  const signSource = document.createElement("canvas");
  signSource.width = 512;
  signSource.height = 128;
  const lettering = signSource.getContext("2d");
  if (lettering) {
    lettering.fillStyle = "#223b2e";
    lettering.fillRect(0, 0, 512, 128);
    lettering.strokeStyle = "#debd72";
    lettering.lineWidth = 4;
    lettering.strokeRect(9, 9, 494, 110);
    lettering.fillStyle = "#f5e9c8";
    lettering.font = "bold 63px sans-serif";
    lettering.textAlign = "center";
    lettering.fillText("KALA WORKS", 256, 87, 445);
    const texture = new CanvasTexture(signSource);
    texture.colorSpace = SRGBColorSpace;
    const sign = new Mesh(cube, new MeshBasicMaterial({ map: texture }));
    sign.scale.set(3.79, 0.69, 0.055);
    sign.position.set(-2.31, 3.33, -8.18);
    scene.add(sign);
  }

  solid(6.42, 1.65, -9.78, 4.36, 3.3, 4.6, 0xb47b4c);
  box(scene, 6.42, 3.3, -9.78, 4.7, 0.28, 4.95, paint.rust, true);
  box(scene, 6.65, 1.98, -7.44, 2.4, 1.28, 0.08, paint.dark);
  box(scene, 6.65, 1.98, -7.38, 2.18, 1.09, 0.08, paint.glass);
  box(scene, 6.65, 1.98, -7.31, 0.075, 1.1, 0.055, paint.cream);
  box(scene, 6.65, 1.98, -7.31, 2.2, 0.075, 0.055, paint.cream);
  box(scene, 6.65, 1.37, -7.29, 2.57, 0.14, 0.31, paint.cream);

  const ramp = solid(-4.55, 0.46, -1.85, 3.1, 0.2, 5.05, 0xb87945, 0.22);
  solid(-4.55, 0.53, -5.18, 3.1, 1.06, 1.73, 0xb87945);
  // Markings are parented to the ramp plane without inheriting its non-uniform scale.
  const bands = new Group();
  bands.position.copy(ramp.position);
  bands.quaternion.copy(ramp.quaternion);
  scene.add(bands);
  for (const x of [-1.49, 1.49]) box(bands, x, 0.103, 0, 0.078, 0.012, 4.91, paint.signal);
  for (const z of [-1.86, -0.94, -0.02, 0.9, 1.82]) {
    box(bands, 0, 0.103, z, 0.44, 0.012, 0.08, paint.chalk);
  }

  for (let index = 0; index < 9; index++) {
    box(scene, 2.85, 0.005, 5.8 - index * 1.34, 0.075, 0.012, 0.68, paint.chalk);
  }
  box(scene, 0, 0.006, 4.7, 2.45, 0.014, 0.1, paint.chalk);
  for (const x of [-1.25, 1.25]) {
    box(scene, x, 0.006, 3.85, 0.1, 0.014, 1.8, paint.chalk);
  }
  for (const x of [4.3, 8]) {
    solid(x, 0.24, -4.88, 0.35, 0.48, 0.35, paint.dark);
    box(scene, x, 0.34, -4.88, 0.37, 0.09, 0.37, paint.signal);
  }

  function tree(x: number, z: number, size: number, extra = false) {
    const parent = extra ? extraFoliage : scene;
    const stem = new Mesh(trunk, material(paint.bark));
    stem.scale.y = size * 2.4;
    stem.position.set(x, stem.scale.y / 2, z);
    stem.castShadow = true;
    parent.add(stem);
    for (let part = 0; part < 3; part++) {
      const crown = new Mesh(canopy, material([0x4d7654, 0x5c8c58, 0x7c9d5b][part]!));
      crown.position.set(x + (part - 1) * size * 0.58, (2.25 + (part % 2) * 0.5) * size, z - part * 0.2);
      crown.scale.set(size * 0.92, size * 0.96, size * 0.8);
      crown.castShadow = true;
      parent.add(crown);
    }
  }
  tree(9.05, -4.85, 1.43);
  tree(-8.9, -5.2, 1.35);
  tree(12.35, -9, 1.85, true);
  tree(-13.2, -11, 1.58, true);
  tree(3.1, -13.8, 1.95, true);
  tree(-8.9, -14.9, 1.65, true);
  for (let index = 0; index < 8; index++) {
    const x = -25 + index * 7.6;
    const height = 4.7 + (index % 3) * 1.3;
    box(scene, x, height / 2, -21 - (index % 2) * 3, 5.4, height, 4.8, index % 2 ? 0x83a296 : 0x94ae9e);
    box(scene, x + 0.7, height + 0.3, -21 - (index % 2) * 3, 2.1, 0.65, 2, 0x87a393);
  }

  for (const [index, color] of [paint.rust, paint.signal, paint.jade].entries()) {
    const base = new Vector3((index - 1) * 1.19, 0.46, -2.7);
    const view = new Group();
    box(view, 0, 0, 0, 0.84, 0.84, 0.84, color, true);
    for (const x of [-0.33, 0.33]) {
      for (const face of [-1, 1]) {
        box(view, x, 0, face * 0.424, 0.086, 0.84, 0.018, paint.cream);
        box(view, face * 0.424, 0, x, 0.018, 0.84, 0.086, paint.cream);
      }
    }
    for (const edge of [-0.347, 0.347]) {
      box(view, 0, edge, 0.427, 0.845, 0.075, 0.02, paint.cream);
      box(view, 0, edge, -0.427, 0.845, 0.075, 0.02, paint.cream);
    }
    view.position.copy(base);
    scene.add(view);
    const body = physics.addBox(base, new Vector3(0.85, 0.84, 0.85), new Quaternion(), true);
    crates.push({ body, view, base });
  }

  const probe = new Group();
  const shell = new Mesh(new CapsuleGeometry(0.3, 0.67, 6, 14), material(paint.dark));
  shell.position.y = -0.19;
  shell.castShadow = true;
  probe.add(shell);
  const jacket = new Mesh(new CapsuleGeometry(0.308, 0.29, 5, 14), material(paint.signal));
  jacket.position.y = 0.07;
  probe.add(jacket);
  const helmet = new Mesh(ball, material(paint.chalk));
  helmet.position.y = 0.55;
  helmet.scale.set(0.277, 0.25, 0.277);
  helmet.castShadow = true;
  probe.add(helmet);
  const visor = new Mesh(ball, material(paint.glass));
  visor.scale.set(0.17, 0.102, 0.087);
  visor.position.set(0, 0.55, -0.226);
  probe.add(visor);
  box(probe, 0, 0.07, 0.284, 0.19, 0.33, 0.08, paint.rust);
  scene.add(probe);
  const marker = new Mesh(new CircleGeometry(0.48, 20), new MeshBasicMaterial({
    color: 0x354033, transparent: true, opacity: 0.25, depthWrite: false,
  }));
  marker.rotation.x = -Math.PI / 2;
  scene.add(marker);

  for (const group of staticCubes.values()) {
    const first = group[0];
    if (!first || group.length < 2) continue;
    const batch = new InstancedMesh(cube, first.material, group.length);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = true;
    for (const [index, mesh] of group.entries()) {
      mesh.updateMatrix();
      batch.setMatrixAt(index, mesh.matrix);
      mesh.removeFromParent();
    }
    batch.computeBoundingSphere();
    scene.add(batch);
  }
  staticCubes.clear();

  function resetCrates(drop: boolean): void {
    crates.forEach(({ body, base }, index) => {
      body.setTranslation({ x: base.x, y: base.y + (drop ? 2.8 + index * 0.48 : 0), z: base.z }, true);
      const halfAngle = drop ? 0.18 * index : 0;
      body.setRotation({ x: 0, y: Math.sin(halfAngle), z: 0, w: Math.cos(halfAngle) }, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
    });
    physics.world.propagateModifiedBodyPositionsToColliders();
  }

  return {
    scene, physics, sun, extraFoliage, crates, probe, marker, spawn, resetCrates,
    dispose() {
      sun.shadow.dispose();
      disposeMeshScene(scene);
      physics.dispose();
    },
  };
}
