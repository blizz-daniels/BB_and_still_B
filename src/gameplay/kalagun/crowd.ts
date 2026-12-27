import { yieldContact } from "../physics/impact";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { createSkin, neighbourRecipe } from "./cast/model";
import { perform } from "./cast/performance";
import { neighbours, routine, type Neighbour } from "./neighbours";
import { distance, roadSurface, elevation, type XZ } from "../../world/kalagun";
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
  const { root, body } = createSkin(neighbourRecipe(n), n.name);
  const animation = perform(root, n.offset * 0.176);
  animation.reset();
  return { root, body, animation };
}
export function streetLife(
  scene: T.Scene,
  d: Day,
  preset: GraphicsPresetName,
  physics?: PhysicsWorld,
  footstep?: (p: XZ, index: number, grass: boolean) => void,
) {
  const [near, far, limit] = crowdRange[preset];
  const active = new Map<
    number,
    {
      model: ReturnType<typeof walker>;
      elapsed: number;
      stride: number;
      foot: number;
      body?: RAPIER.RigidBody;
      cooldown: number;
      dx: number;
      dz: number;
    }
  >();
  // Preserve each identity and its skin out to the streaming boundary.
  // Only the animation frequency and shadows vary with distance.
  const feet = new T.InstancedMesh(
    new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x352219, transparent: true, opacity: 0.31, depthWrite: false }),
    neighbours.length,
  );
  feet.frustumCulled = false;
  feet.count = 0;
  scene.add(feet);
  const matrix = new T.Matrix4();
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
    feet.count = 0;
    for (const [i, { n, pose, dist }] of states.entries()) {
      let item = active.get(n.number);
      if (dist > far) {
        if (item) retire(n.number);
        continue;
      }
      const detailed = dist < 7 || (i < limit && dist < near);
      const { x, z, yaw, pace } = pose,
        y = elevation(x, z),
        h = n.appearance.height;
      if (dist < best && Math.abs(d.people[d.active].y - y - 0.85) < 0.85) {
        best = dist;
        closest = n;
      }
      feet.setMatrixAt(feet.count++, matrix.makeScale(0.33, 0.33, 0.23).setPosition(x, y + 0.024, z));
      if (!item) {
        const model = walker(n);
        model.root.rotation.y = yaw;
        model.root.userData.assetId = n.assetId;
        scene.add(model.root);
        item = { model, stride: (n.number * 0.16) % 0.62, foot: n.number % 3, elapsed: 0, cooldown: 0, dx: 0, dz: 0 };
        active.set(n.number, item);
      }
      item.model.body.castShadow = detailed;
      const root = item.model.root;
      const dx = x - p.x,
        dz = z - p.z;
      const onFoot =
        d.car.driver !== d.active && d.bus.passenger !== d.active && Math.abs(d.people[d.active].y - y - 0.85) < 0.8;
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
        physics.world.createCollider(RAPIER.ColliderDesc.capsule(0.52 * h, 0.28 * h).setSensor(true), item.body);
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
      // Only the two nearest moving neighbours may add steps to the mix.
      if (footstep && i < 2 && dist < 7 && onFoot && pace > 0 && item.cooldown < 1.25) {
        item.stride += pace * dt;
        if (item.stride >= 0.62) {
          item.stride %= 0.62;
          footstep(root.position, item.foot, !roadSurface(root.position));
          item.foot = (item.foot + 1) % 3;
        }
      }
      item.elapsed += dt;
      if (dist < 10 || item.elapsed > (detailed ? 0.065 : 0.125)) {
        const talking = exchange?.id === n.number;
        item.model.animation.update(
          item.elapsed,
          pace,
          true,
          talking ? "Talk" : pace > 0 && item.cooldown < 1.24 ? "Stroll" : undefined,
        );
        item.elapsed = 0;
      }
    }
    feet.instanceMatrix.needsUpdate = true;
  }
  return {
    update,
    contact(p: XZ & { y: number }, v: XZ, dt: number) {
      for (const item of active.values()) {
        const pos = item.model.root.position;
        const push = yieldContact(p, v, pos, dt);
        if (!push) continue;
        const len = Math.hypot(push.x, push.z);
        if (
          len < 0.0001 ||
          physics?.firstFixedHit(
            { x: pos.x, y: pos.y + 0.8, z: pos.z },
            { x: push.x / len, y: 0, z: push.z / len },
            len + 0.27,
          ) !== undefined
        )
          continue;
        item.dx += push.x;
        item.dz += push.z;
        if (item.cooldown <= 0) {
          item.model.animation.react(push.closing > 2 ? "Brace" : "Flinch");
          item.cooldown = 1.15;
        }
      }
    },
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
