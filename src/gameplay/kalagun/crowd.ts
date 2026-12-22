import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { createSkin, neighbourRecipe } from "./cast/model";
import { perform } from "./cast/performance";
import { neighbours, routine, type Neighbour } from "./neighbours";
import { distance, elevation, type XZ } from "../../world/kalagun";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import type { Day } from "../../simulation/day";
import type { GraphicsPresetName } from "../../engine/rendering/graphics-presets";

export const crowdRange = {
  Potato: [11, 22, 5],
  Low: [16, 30, 8],
  Medium: [22, 42, 15],
  High: [29, 54, 24],
  Ultra: [37, 70, 50],
} as const;
function walker(n: Neighbour) {
  const { root } = createSkin(neighbourRecipe(n), n.name);
  const animation = perform(root, n.offset * 0.176);
  animation.reset();
  return { root, animation };
}
export function streetLife(scene: T.Scene, d: Day, preset: GraphicsPresetName, physics?: PhysicsWorld) {
  const [near, far, limit] = crowdRange[preset];
  const active = new Map<
    number,
    {
      model: ReturnType<typeof walker>;
      elapsed: number;
      body?: RAPIER.RigidBody;
      cooldown: number;
      dx: number;
      dz: number;
    }
  >();
  // One draw for distant walkers. Only the near set uses articulated bodies.
  const proxies = new T.InstancedMesh(
    new T.CylinderGeometry(0.83, 1, 1, 6),
    new T.MeshLambertMaterial(),
    neighbours.length * 7,
  );
  proxies.frustumCulled = false;
  proxies.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(proxies);
  const feet = new T.InstancedMesh(
    new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x352219, transparent: true, opacity: 0.31, depthWrite: false }),
    neighbours.length,
  );
  feet.frustumCulled = false;
  proxies.count = feet.count = 0;
  scene.add(feet);
  const matrix = new T.Matrix4(),
    shape = new T.Object3D(),
    dye = new T.Color();
  let closest: Neighbour | undefined;
  let exchange: { id: number; until: number; x: number; z: number } | undefined;
  const states = neighbours.map((n) => ({ n, pose: routine(n, d.minute), next: 0, dist: Infinity }));
  function retire(id: number) {
    const item = active.get(id)!;
    scene.remove(item.model.root);
    item.model.animation.dispose();
    if (item.body) physics!.world.removeRigidBody(item.body);
    disposeMeshScene(item.model.root);
    active.delete(id);
  }
  function update(dt: number, p: XZ) {
    closest = undefined;
    let best = 2.45;
    if (exchange && (d.minute >= exchange.until || distance(exchange, p) > 3.5)) exchange = undefined;
    for (const state of states) {
      if (d.minute >= state.next || state.dist < far + 4 || distance(state.pose, p) < far + 3) {
        state.pose = routine(state.n, d.minute);
        state.next = d.minute + 0.48;
      }
      if (exchange?.id === state.n.number) {
        state.pose = {
          ...state.pose,
          active: true,
          x: exchange.x,
          z: exchange.z,
          pace: 0,
          yaw: Math.atan2(exchange.x - p.x, exchange.z - p.z),
        };
      }
      state.dist = state.pose.active ? distance(p, state.pose) : Infinity;
    }
    states.sort((a, b) => a.dist - b.dist || a.n.number - b.n.number);
    proxies.count = feet.count = 0;
    for (const [i, { n, pose, dist }] of states.entries()) {
      let item = active.get(n.number);
      const detailed = dist < 3 || (i < limit && dist < near + (item ? 2 : 0));
      if (!detailed && item) retire(n.number);
      if (dist > far) continue;
      const { x, z, yaw, pace } = pose,
        y = elevation(x, z),
        h = n.appearance.height;
      if (dist < best && Math.abs(d.people[d.active].y - y - 0.85) < 0.85) {
        best = dist;
        closest = n;
      }
      feet.setMatrixAt(feet.count++, matrix.makeScale(0.33, 0.33, 0.23).setPosition(x, y + 0.024, z));
      if (detailed) {
        if (!item) {
          const model = walker(n);
          model.root.rotation.y = yaw;
          model.root.userData.assetId = n.assetId;
          scene.add(model.root);
          item = { model, elapsed: 0, cooldown: 0, dx: 0, dz: 0 };
          active.set(n.number, item);
        }
        const root = item.model.root;
        const dx = x - p.x,
          dz = z - p.z;
        const onFoot =
          d.car.driver !== d.active &&
          d.bus.passenger !== d.active &&
          Math.abs(d.people[d.active].y - y - 0.85) < 0.8;
        item.cooldown = Math.max(0, item.cooldown - dt);
        const nearPlayer = onFoot && dist < 0.8 && dist > 0.001;
        // Give way at close range. Relax back to the scheduled route after passing.
        const weight = 1 - Math.exp(-dt * (nearPlayer ? 10 : 4));
        item.dx += ((nearPlayer ? (dx / dist) * (0.8 - dist) : 0) - item.dx) * weight;
        item.dz += ((nearPlayer ? (dz / dist) * (0.8 - dist) : 0) - item.dz) * weight;
        root.position.set(x + item.dx, y, z + item.dz);
        if (physics && dist < 6 && !item.body) {
          item.body = physics.world.createRigidBody(
            RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + 0.86 * h, z),
          );
          physics.world.createCollider(RAPIER.ColliderDesc.capsule(0.52 * h, 0.28 * h), item.body);
        }
        if (item.body && dist > 7) {
          physics!.world.removeRigidBody(item.body);
          item.body = undefined;
        }
        if (item.body) {
          item.body.setNextKinematicTranslation({ x: root.position.x, y: y + 0.86 * h, z: root.position.z });
          if (nearPlayer && item.cooldown === 0 && !exchange && dist < 0.67) {
            item.model.animation.react("Flinch");
            item.cooldown = 1.8;
          }
        }
        const a = yaw - root.rotation.y;
        root.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 10);
        item.elapsed += dt;
        if (dist < 10 || item.elapsed > (dist < 18 ? 0.065 : 0.15)) {
          const talking = exchange?.id === n.number;
          item.model.animation.update(
            item.elapsed,
            pace,
            true,
            talking ? "Talk" : pace > 0 && item.cooldown < 1.24 ? "Stroll" : undefined,
          );
          item.elapsed = 0;
        }
      } else {
        const a = n.appearance;
        const part = (dx: number, height: number, dz: number, w: number, l: number, c: number) => {
          shape.position.set(
            x + Math.cos(yaw) * dx + Math.sin(yaw) * dz,
            y + height * h,
            z + Math.cos(yaw) * dz - Math.sin(yaw) * dx,
          );
          shape.scale.set(w, h * l, w * 0.83);
          shape.rotation.y = yaw;
          shape.updateMatrix();
          proxies.setMatrixAt(proxies.count, shape.matrix);
          proxies.setColorAt(proxies.count++, dye.setHex(c));
        };
        part(0, 1.15, 0, 0.22, 0.58, a.shirt);
        part(0, 1.6, 0, 0.117, 0.27, a.skin);
        part(0, 1.76, 0, 0.14, 0.135, a.hair);
        for (const side of [-1, 1]) {
          const step = pace ? Math.sin(d.minute * 11 + n.offset) * 0.13 * side : 0;
          part(0.094 * side, 0.455, step, 0.086, 0.89, a.trousers);
          part(0.232 * side, 1.15, -step, 0.058, 0.47, a.skin);
        }
      }
    }
    feet.instanceMatrix.needsUpdate = proxies.instanceMatrix.needsUpdate = true;
    if (proxies.instanceColor) proxies.instanceColor.needsUpdate = true;
  }
  return {
    update,
    get closest() {
      return closest?.name;
    },
    get count() {
      return feet.count;
    },
    greet() {
      const n = closest;
      if (!n) return;
      const { x, z } = active.get(n.number)!.model.root.position;
      exchange = { id: n.number, until: d.minute + 2, x, z };
      const key = d.active + "-" + n.number;
      const met = (d.greetings ??= {});
      const again = met[key] !== undefined;
      met[key] = Math.floor(d.minute);
      return n.name + " · " + n.job + " — " + (again ? "Good to see you again! " : "") + n.line;
    },
    dispose() {
      for (const id of active.keys()) retire(id);
    },
  };
}
