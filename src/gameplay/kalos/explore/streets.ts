import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { perform } from "../../kalagun/cast/performance";
import { neighbours } from "../../kalagun/neighbours";
import { creatorRig, parked, platform } from "../models/creator";
import { elevation } from "../roads";
import { surface } from "../motor";
import { batch, cube, pole, stone } from "../street";
import {
  traffic,
  pose,
  signals,
  stop,
  type Place,
  type Obstacle,
  type Driver,
  type Density,
} from "./flow";
import {
  advancePeople,
  closest,
  greet,
  population,
  type Resident,
} from "./publicLife";

const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.z - b.z);
function furniture(group: T.Group) {
  const b = batch(group),
    lights: { axis: number; red: T.Mesh; green: T.Mesh }[] = [];
  const bay = pose(stop, 1, -9.85);
  b.set(bay.x, bay.z, bay.yaw - Math.PI / 2);
  for (const x of [-2.25, 2.25])
    b.add(x, 1.54, 0, 0.115, 3, 0.115, "#25393c", pole);
  b.add(0, 2.98, 0.65, 4.98, 0.18, 1.92, "#f7b926");
  b.add(0, 2.68, 1.51, 4.96, 0.54, 0.13, "#155356");
  b.sign("GRAND   /   MARINA", 0, 2.69, 1.59, 4.76, 0.48, "#155356");
  for (const [axis, j] of signals.entries())
    for (const dir of [-1, 1]) {
      const p = pose(j - 11 * dir, dir, axis === 0 ? 8.65 : 7.1);
      b.set(p.x, p.z, p.yaw + Math.PI);
      b.add(0, 1.9, 0, 0.15, 3.8, 0.15, "#334648", pole);
      b.add(0, 3.7, 0, 0.65, 1.43, 0.42, "#222531");
      const lamp = (y: number, color: string) => {
        const mesh = new T.Mesh(
          new T.CircleGeometry(0.227, 14),
          new T.MeshBasicMaterial({ color, toneMapped: false }),
        );
        b.attach(mesh, 0, y, 0.222);
        return mesh;
      };
      lights.push({
        axis,
        red: lamp(4, "#ff2416"),
        green: lamp(3.4, "#36ff97"),
      });
      const mark = pose(j - 10.1 * dir, dir, 2.55);
      b.set(mark.x, mark.z, mark.yaw, true);
      b.add(0, 0.05, 0, 4.8, 0.015, 0.24, "#fff2c5");
    }
  b.finish();
  return (axis: number) => {
    for (const l of lights) {
      l.green.visible = l.axis === axis;
      l.red.visible = !l.green.visible;
    }
  };
}
const paints = [
  "#a93928",
  "#184956",
  "#d1ceba",
  "#454150",
  "#70919b",
  "#b6aca1",
  "#2a3944",
];
function vehicle(
  c: Driver,
  paint: string,
  distant: boolean,
  finish?: (root: T.Group) => void,
) {
  if (distant) {
    const root = new T.Group();
    const shell = parked(c.model, paint);
    shell.castShadow = false;
    root.add(shell);
    return { rig: { root, wheels: [] }, brakes: new T.Group(), used: false };
  }
  const rig = creatorRig(c.model, paint, true);
  finish?.(rig.root);
  const data = platform(c.model),
    [x, y, z] = data.drive.seat as [number, number, number];
  const brakes = new T.Group(),
    b = batch(rig.root);
  b.set(0, 0, 0, false, 0);
  b.add(x, y + 0.29, z, 0.43, 0.56, 0.32, "#3c5169", stone);
  b.add(x, y + 0.58, z + 0.03, 0.234, 0.294, 0.242, "#653922", stone);
  b.add(x, y + 0.67, z + 0.016, 0.244, 0.153, 0.25, "#201a1c", stone);
  for (const side of [-1, 1]) {
    if (c.model === 8)
      for (const h of [0.83, 0.96])
        b.add(
          side * data.width * 0.5,
          h,
          0,
          0.022,
          0.08,
          data.length * 0.91,
          "#252326",
          cube,
        );
    const brake = new T.Mesh(
      new T.BoxGeometry(0.26, 0.11, 0.055),
      new T.MeshBasicMaterial({ color: "#ff3011", toneMapped: false }),
    );
    brake.position.set(
      data.width * 0.34 * side,
      data.height * 0.46,
      -data.length * 0.5,
    );
    brakes.add(brake);
  }
  b.finish();
  const shade = new T.Mesh(
    new T.PlaneGeometry(data.width * 1.06, data.length * 0.96).rotateX(
      -Math.PI / 2,
    ),
    new T.MeshBasicMaterial({
      color: "#191422",
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
  );
  shade.position.y = 0.04;
  rig.root.add(brakes, shade);
  return { rig, brakes, used: false };
}
function actor(p: Resident) {
  const profile = neighbours[(p.id * 7 + 3) % neighbours.length]!;
  const { root } = createSkin(neighbourRecipe(profile), p.name),
    anim = perform(root, p.id * 0.23);
  anim.reset();
  root.traverse((o) => {
    if (o instanceof T.Mesh) o.castShadow = true;
  });
  return { root, anim, elapsed: 0, alarm: false };
}
export function streets(
  exterior: T.Scene,
  physics: PhysicsWorld,
  paint?: (root: T.Group) => void,
) {
  const group = new T.Group();
  exterior.add(group);
  const lights = furniture(group);
  const models = new Map<string, ReturnType<typeof vehicle>[]>(),
    cast = new Map<number, ReturnType<typeof actor>>();
  // Only the immediate neighbourhood needs physics. Never teleport a live
  // kinematic body across the map when changing a district or resetting.
  const bodies = new Map<number, RAPIER.RigidBody>();
  const rotation = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0);
  let sim = traffic(),
    people = population(),
    first = true,
    time = 0;
  function reset(density: Density) {
    for (const body of bodies.values()) physics.world.removeRigidBody(body);
    bodies.clear();
    for (const a of cast.values()) {
      a.anim.reset();
      a.elapsed = 0;
      a.alarm = false;
    }
    people = population();
    sim = traffic(density);
    first = true;
    time = 0;
  }
  function nearby(
    id: number,
    p: Place,
    focus: Place,
    y: number,
    yaw: number,
    model?: number,
  ) {
    let body = bodies.get(id);
    if (distance(p, focus) > 48) {
      if (body) {
        physics.world.removeRigidBody(body);
        bodies.delete(id);
      }
      return;
    }
    const pos = { x: p.x, y, z: p.z };
    rotation.setFromAxisAngle(up, yaw);
    if (!body) {
      body = physics.world.createRigidBody(
        RAPIER.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(p.x, y, p.z)
          .setRotation(rotation),
      );
      const m = model ? platform(model) : undefined;
      physics.world.createCollider(
        m
          ? RAPIER.ColliderDesc.cuboid(
              m.width * 0.48,
              m.height * 0.4,
              m.length * 0.49,
            )
          : RAPIER.ColliderDesc.capsule(0.54, 0.26),
        body,
      );
      bodies.set(id, body);
    }
    body.setNextKinematicTranslation(pos);
    body.setNextKinematicRotation(rotation);
  }
  const ground = (c: Driver) =>
    elevation(c.x, c.z) + (c.s < 275 ? surface(c.s) : 0.03);
  function step(
    dt: number,
    focus: Place,
    foot: Place | undefined,
    obstacles: Obstacle[],
    density: Density,
  ) {
    time += dt;
    advancePeople(
      people,
      dt,
      focus,
      foot,
      obstacles,
      sim.walking,
      density,
      first,
      sim.cars.find((c) => c.dwell > 0),
    );
    first = false;
    if (foot) obstacles.push({ ...foot, radius: 0.39 });
    for (const p of people)
      if (!p.enabled && bodies.has(-1 - p.id)) {
        physics.world.removeRigidBody(bodies.get(-1 - p.id)!);
        bodies.delete(-1 - p.id);
      } else if (p.enabled) {
        if (p.walking || distance(p, focus) < 46)
          obstacles.push({ x: p.x, z: p.z, radius: 0.34 });
        nearby(-1 - p.id, p, focus, elevation(p.x, p.z) + 0.9, p.yaw);
      }
    sim.update(
      dt,
      obstacles,
      focus,
      density,
      people.some((p) => p.walking),
    );
    for (const c of sim.cars)
      if (!c.enabled && bodies.has(c.id)) {
        physics.world.removeRigidBody(bodies.get(c.id)!);
        bodies.delete(c.id);
      } else if (c.enabled && (bodies.has(c.id) || distance(c, focus) < 48))
        nearby(
          c.id,
          c,
          focus,
          ground(c) + platform(c.model).height * 0.54,
          c.yaw,
          c.model,
        );
  }
  function draw(dt: number, focus: Place, high: boolean) {
    let cars = 0,
      walkers = 0;
    lights(sim.green);
    for (const pool of models.values())
      for (const m of pool) {
        m.used = false;
        m.rig.root.visible = false;
      }
    for (const c of sim.cars) {
      if (!c.enabled) continue;
      const range = distance(c, focus);
      if (range > (high ? 150 : 96)) continue;
      const distant = range > (high ? 88 : 54);
      const paintId =
        c.model === 8 || c.model === 9
          ? "#ffb412"
          : paints[(c.id * 5) % paints.length]!;
      const key = c.model + paintId + (distant ? "far" : "");
      let pool = models.get(key);
      if (!pool) {
        pool = [];
        models.set(key, pool);
      }
      let m = pool.find((m) => !m.used);
      if (!m) {
        m = vehicle(c, paintId, distant, paint);
        pool.push(m);
        group.add(m.rig.root);
      }
      cars++;
      m.used = true;
      const { root, wheels } = m.rig;
      root.visible = true;
      root.position.set(c.x, ground(c), c.z);
      const front = pose(c.s + 2 * c.dir, c.dir),
        back = pose(c.s - 2 * c.dir, c.dir);
      const steer = front.yaw - back.yaw;
      root.rotation.set(
        -Math.atan(
          (elevation(front.x, front.z) - elevation(back.x, back.z)) / 4,
        ),
        c.yaw,
        0,
        "YXZ",
      );
      for (const w of wheels) {
        if (w.end === 1)
          w.mount.rotation.y =
            0.62 * Math.atan2(Math.sin(steer), Math.cos(steer));
        w.wheel.rotation.x = c.travel / w.radius;
      }
      m.brakes.visible = c.braking;
    }
    for (const p of people) {
      const range = distance(p, focus);
      let a = cast.get(p.id);
      if (!p.enabled || range > (high ? 78 : 54)) {
        if (a) a.root.visible = false;
        continue;
      }
      walkers++;
      if (!a) {
        a = actor(p);
        cast.set(p.id, a);
        group.add(a.root);
      }
      const { root, anim } = a;
      root.visible = true;
      const h = elevation(p.x, p.z);
      const hit = physics.firstFixedHit(
        { x: p.x, y: h + 0.48, z: p.z },
        { x: 0, y: -1, z: 0 },
        1.1,
      );
      root.position.set(p.x, hit === undefined ? h : h + 0.485 - hit, p.z);
      root.rotation.y = p.yaw;
      if (p.alarm > 0 && !a.alarm) anim.react("Flinch");
      a.alarm = p.alarm > 0;
      a.elapsed += dt;
      if (range < 19 || a.elapsed > 0.084) {
        const chat =
          p.role === "chat" && Math.floor(time / 2.6) % 2 === p.id % 2;
        anim.update(
          a.elapsed,
          p.pace,
          true,
          p.talk || chat
            ? "Talk"
            : p.pace > 0
              ? p.role === "run"
                ? undefined
                : "Stroll"
              : p.role === "door"
                ? "Formal"
                : p.role === "wait"
                  ? "Fold"
                  : undefined,
        );
        a.elapsed = 0;
      }
    }
    return {
      cars,
      walkers,
      walking: people.filter((p) => p.walking).length,
      stopped: sim.cars.filter(
        (c) => c.enabled && c.speed < 0.2 && distance(c, focus) < 70,
      ).length,
    };
  }
  return {
    reset,
    step,
    draw,
    closest: (p: Place) => closest(people, p),
    greet,
    dispose: () => {
      for (const a of cast.values()) a.anim.dispose();
    },
  };
}
