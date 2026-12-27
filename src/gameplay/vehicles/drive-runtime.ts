import { cornerLead } from "./chase";
import { canDrive } from "./vehicle-condition";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createDistrictRuntime, type DistrictOptions } from "../district-runtime";
import { initializePhysics } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { DayNight } from "../../engine/tyron/day-night";
import { newDay, type Actor } from "../../simulation/day";
import { distance, elevation } from "../../world/kalagun";
import { loadPack, solid, type VehicleData } from "../kalagun/geometry";
import { buildings } from "../kalagun/buildings";
import { street, terraces, palms } from "../kalagun/street";
import { richness, dressDistrict, pitches, sitesInProgress } from "../kalagun/streetscape";
import { air } from "../kalagun/air";
import { streetLife } from "../kalagun/crowd";
import { driverModel } from "./driver-model";
import { motorSound, particles } from "./feedback";
import { field, stations, provingGround } from "./course";
import { kalagunRoad, road8, margin } from "./roads";
import { boulevard } from "./boulevard";
import { fromExport } from "./handling";
import { createVehiclePhysics, chassisHeight, vehicleYaw, type DriveInput, type Motor } from "./vehicle-physics";
import { applyImpact, conditionScore, freshCondition } from "./vehicle-condition";
import { readWear, restoreTune } from "./garage";
import { distantLane, follow, nearest, lane } from "./circuit";
import fleet from "./fleet.json";
const { damp, clamp } = T.MathUtils;
export const cameras = ["Chase", "Front", "Side", "Wheel", "High"] as const;
export type Readout = {
  speed: number;
  rpm: number;
  gear: number;
  x: number;
  z: number;
  yaw: number;
  fuel: number;
  health: number;
  camera: number;
  surface: string;
  h: Motor["telemetry"];
  name: string;
};
export async function preload(id: string, yard: boolean) {
  const chosen = fleet.find((f) => f.id === id)!;
  const url = "./kalagun/" + chosen.root + chosen.id;
  const [gltf, spec, pack] = await Promise.all([
    new GLTFLoader().loadAsync(url + ".glb"),
    fetch(url + ".json").then((r) => r.json() as Promise<VehicleData>),
    yard ? undefined : loadPack(),
    initializePhysics(),
  ]);
  return { model: gltf.scene, spec, pack };
}
export function drive(
  canvas: HTMLCanvasElement,
  options: DistrictOptions,
  assets: Awaited<ReturnType<typeof preload>>,
  actor: Actor,
  audio: ReturnType<typeof motorSound> | undefined,
  publish: (r: Readout) => void,
  report: (m: string) => void,
) {
  const { spec, model, pack } = assets,
    yard = !pack;
  const d = newDay();
  d.active = actor;
  d.minute = 925;
  const rt = createDistrictRuntime(
    canvas,
    { id: yard ? "proving-ground" : "drive", spawn: { charles: new T.Vector3(), reggie: new T.Vector3(), yaw: 0 } },
    d.wardrobe,
    options,
    () => report("Graphics interrupted. Return to the garage and try again."),
  );
  const { physics, party, renderer, input, simulation } = rt,
    world = physics.world,
    cam = rt.camera.view;
  const scene = new T.Scene(),
    sky = new DayNight(scene, d.minute / 1440);
  const light = scene.children.find((o) => o instanceof T.DirectionalLight) as T.DirectionalLight;
  const tier = richness[options.preset],
    low = tier === 0;
  renderer.shadowMap.enabled = !low;
  renderer.toneMappingExposure = 1.12;
  light.shadow.mapSize.setScalar(tier > 1 ? 1024 : 768);
  Object.assign(light.shadow.camera, { left: -27, right: 27, bottom: -27, top: 27 });
  light.shadow.camera.updateProjectionMatrix();
  const stream = pack ? street(scene, physics, tier, true) : undefined;
  const city = pack ? dressDistrict(scene, options.preset, terraces, palms, true) : undefined;
  const crowd = pack ? streetLife(scene, d, options.preset) : undefined;
  if (pack) {
    buildings(scene, physics, pack, d);
    boulevard(scene, physics);
    for (const [x, z] of pitches) solid(physics, { x, z }, elevation(x, z) + 0.46, 2.28, 0.92, 1.1);
    for (const [x, z] of sitesInProgress) solid(physics, { x, z }, elevation(x, z) + 1.76, 7.1, 3.52, 5.24);
  } else provingGround(scene, physics);
  let start = { x: 219, z: road8(219) + 0.65, yaw: -1.462 };
  if (yard) start = { x: 0, z: 115, yaw: 0 };
  const spawn = (point: typeof start) => ({
    ...point,
    y: chassisHeight + 0.032 + (yard ? 0 : elevation(point.x, point.z)),
  });
  const presetKey = "kala:tune:" + spec.vehicleId,
    wearKey = "kala:drive:" + spec.vehicleId;
  const read = (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  };
  const store = (key: string, value: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };
  let wear = readWear(yard ? null : read(wearKey));
  let wet = false;
  const profile = fromExport(spec);
  const motor = createVehiclePhysics(world, profile, spawn(start), start.yaw, false, (x, z) => {
    const surface = (yard ? field : kalagunRoad)(x, z);
    return wet ? { ...surface, wetness: 1 } : surface;
  });
  const { body, telemetry: h, tune } = motor,
    base = { ...tune };
  Object.assign(tune, restoreTune(base, read(presetKey)));
  motor.rebalance();
  const vehicle = driverModel(scene, model, spec, motor);
  const root = party.roots[actor === "charles" ? 0 : 1]!;
  party.select(actor);
  party.seat("charles", true, new T.Vector3(), 0);
  party.seat("reggie", true, new T.Vector3(), 0);
  const traffic = pack
    ? (
        [
          [pack.bus, pack.busData, 322, 311, 1],
          [pack.car, pack.carData, 228, 325, -1],
        ] as const
      ).map(([mesh, data, x, z, dir]) => {
        const at = lane(nearest({ x, z }), dir, 1.27);
        const m = createVehiclePhysics(world, fromExport(data), spawn(at), at.yaw, false, kalagunRoad);
        const view = driverModel(scene, mesh, data, m);
        const count = dir === 1 ? 4 : 1;
        view.passengers(count);
        m.rebalance(count);
        const target = dir === 1 ? 7.6 : 10;
        return {
          m,
          view,
          dir,
          target,
          condition: freshCondition(),
          route: distantLane(m, dir, target, low ? 113 : tier === 1 ? 145 : 211),
          until: 0,
          command: { forward: 0, strafe: 0, brake: false } as DriveInput,
        };
      })
    : [];
  const weather = air(scene, sky, tier, null);
  weather.refresh();
  const effects = particles(scene);
  let cell = "";
  function streamRoad() {
    const p = body.translation();
    if (!stream) return;
    const focus = [
      { x: p.x, z: p.z, radius: low ? 2 : 3 },
      ...traffic
        .filter((c) => !c.route.distant || distance(c.route.position(), p) < (low ? 103 : tier === 1 ? 135 : 201))
        .map((c) => c.route.position()),
    ];
    const next = focus.map((at) => Math.floor(at.x / 24) + "," + Math.floor(at.z / 24)).join("|");
    if (cell !== next) {
      cell = next;
      stream.update(focus);
    }
  }
  streamRoad();
  world.step();
  let saved = 0,
    duration = 0,
    view = 0,
    angle = start.yaw,
    zoom = 0,
    pitch = 0,
    orbit = 0,
    lag = 0,
    boom = 12,
    station = 0;
  let lastRoad = start;
  const save = () => {
    if (!yard && !store(wearKey, wear)) report("Storage unavailable. Vehicle wear lasts for this drive.");
  };
  function reset(index = station) {
    if (!yard && motor.speed() > 1.4 && body.translation().y > -3) {
      report("Brake to a stop before recovery.");
      return;
    }
    station = index;
    const [, x, z] = stations[index]!;
    const point = yard ? { x, z, yaw: 0 } : lastRoad;
    cell = "";
    stream?.update([{ ...point, radius: 2 }]);
    if (!motor.parkAt(spawn(point), point.yaw)) {
      report("Recovery point obstructed.");
      return;
    }
    angle = point.yaw;
    orbit = 0;
    lag = 0;
    if (yard) wear = readWear(null);
    canvas.focus();
  }
  function changeView(i = (view + 1) % cameras.length) {
    view = i;
    orbit = pitch = zoom = 0;
    boom = 20;
    angle = vehicleYaw(body);
    canvas.focus();
  }
  canvas.addEventListener(
    "keydown",
    (e) => {
      if (e.repeat) return;
      if (e.code === "KeyC") changeView();
      if (e.code === "KeyH") audio?.horn();
      if (e.code === "KeyR") reset();
    },
    { signal: rt.listeners.signal },
  );
  const subject = new T.Vector3(),
    eye = new T.Vector3(),
    aim = new T.Vector3(),
    arm = new T.Vector3();
  const still = options.reducedMotion;
  function camera(dt: number) {
    const yaw = vehicleYaw(body),
      look = input.orbit(dt);
    const chase = view === 0 || view === 4;
    orbit -= look.yaw;
    pitch = clamp(pitch + look.pitch, -0.18, 0.7);
    zoom = clamp(zoom + look.zoom, -1.5, 5);
    if (!look.yaw && h.speed > 1) orbit = damp(orbit, 0, 2.05, dt);
    const speed = Math.min(1, h.speed / 30);
    const desired = yaw + (chase && !still ? cornerLead(h) : 0);
    angle +=
      Math.atan2(Math.sin(desired - angle), Math.cos(desired - angle)) *
      (still || !chase ? 1 : 1 - Math.exp(-(9.8 - 4*clamp(Math.abs(h.slip)*2,0,1)) * dt));
    lag = damp(lag, still ? 0 : h.acceleration * 0.047, 4.4, dt);
    const height = spec.dimensions.height,
      l = profile.length;
    const offset = [0, Math.PI - 0.38, 1.34, 1.03, 0.08][view]!;
    const heading = angle + orbit + offset;
    const distance =
      [l * 0.58 + 4.1 + speed * 0.72 + lag, l * 0.63 + 2.96, l * 1.52, profile.width * 0.57 + 0.69, l + 5.8][view]! +
      zoom;
    subject.copy(body.translation());
    subject.y += height * 0.49 - chassisHeight + 0.16;
    eye.set(
      Math.sin(heading) * distance,
      [height + 1.45 + speed * 0.41, height * 0.63 + 0.53, height + 0.14, 0.52, 7.3][view]! + pitch * distance,
      Math.cos(heading) * distance,
    );
    eye.y -= height * 0.49 + 0.16;
    eye.add(subject);
    if (view === 3) {
      const w = h.wheels.find((w) => w.x > 0 && w.front) ?? h.wheels[0]!;
      subject
        .set(w.x, w.radius + 0.1, w.z)
        .applyQuaternion(vehicle.frame.quaternion)
        .add(vehicle.frame.position);
      eye
        .set(w.x + 1.32, 0.5, w.z + 1.17)
        .applyQuaternion(vehicle.frame.quaternion)
        .add(vehicle.frame.position);
    }
    arm.subVectors(eye, subject);
    const len = arm.length();
    arm.normalize();
    const hit = world.castRay(
      new RAPIER.Ray(subject, arm),
      len + 0.15,
      true,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      body,
    );
    const room = hit ? Math.max(0.42, hit.timeOfImpact - 0.2) : len;
    boom = Math.min(room, damp(boom, room, 5, dt));
    cam.position.copy(subject).addScaledVector(arm, boom);
    if (!still) cam.position.y += Math.sin(duration * 91) * Math.min(0.12, h.impact * 0.016);
    const ahead = chase ? 0.88 + speed * 1.74 : view === 3 ? 0.64 : 0;
    aim.set(-Math.sin(angle) * ahead, chase ? 0.36 : 0, -Math.cos(angle) * ahead).add(subject);
    cam.fov = [56 + (still ? 0 : speed * 10), 44, 41, 68, 54][view]!;
    cam.near = 0.049;
    cam.far = low ? 151 : 182;
    cam.updateProjectionMatrix();
    cam.lookAt(aim);
  }
  function tick(dt: number, intent: DriveInput) {
    motor.prepare(dt, intent, wear.condition, wear.fuel);
    for (const c of traffic) {
      if (c.route.step(dt, body.translation(), elevation)) continue;
      const range = distance(body.translation(), c.m.body.translation());
      if (c.until <= duration || range < 34) {
        c.command = follow(c.m, c.target, c.dir, 1.27);
        c.until = duration + (range > 78 ? 0.1 : 0.05);
      }
      const controls = c.command;
      const other = c.m.body.translation(),
        yaw = vehicleYaw(c.m.body);
      const point = body.translation(),
        dx = point.x - other.x,
        dz = point.z - other.z;
      const ahead = -(dx * Math.sin(yaw) + dz * Math.cos(yaw));
      if (ahead > 0 && ahead < 5 + c.m.speed() * 0.82 && Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < 1.97) {
        controls.forward = 0;
        controls.brake = true;
      }
      c.m.prepare(dt, controls, c.condition, 1);
    }
    world.step();
    for (const c of traffic) {
      if (c.route.distant) continue;
      const hit = c.m.impact();
      if (hit) c.condition = applyImpact(c.condition, hit);
    }
    const hit = motor.impact();
    if (hit) {
      wear.condition = applyImpact(wear.condition, hit);
      save();
    }
    wear.fuel = Math.max(0, wear.fuel - dt * h.speed * 0.0025 * (1 + wear.condition.parts.fuelSystem * 3));
    duration += dt;
    saved += dt;
    const p = body.translation();
    if (!yard && p.y < -4) reset();
    if (saved > 2) {
      saved = 0;
      save();
      if (!yard && margin(p.x, p.z) < -1.25 && Math.abs(h.roll) < 0.14 && h.speed > 2)
        lastRoad = { x: p.x, z: p.z, yaw: vehicleYaw(body) };
    }
  }
  function advance(dt: number, intent: DriveInput | undefined, draw: boolean) {
    streamRoad();
    simulation.advance(dt, (step) => tick(step, intent ?? input.movement()));
    const p = body.translation(),
      yaw = vehicleYaw(body);
    if (draw) {
      vehicle.draw(dt, wear.condition.parts.body);
      party.draw(1, dt, still, { [actor]: { grip: "wheel" } });
      vehicle.seat(root, 0);
      for (const c of traffic) {
        c.view.frame.visible = !c.route.distant && distance(c.m.body.translation(), p) < 85;
        if (c.view.frame.visible) c.view.draw(dt, c.condition.parts.body);
      }
      effects(h, vehicle.frame, dt, profile.length);
      camera(dt);
      audio?.update(h, canDrive(wear.condition, wear.fuel));
      city?.update(p, low ? 50 : 86);
      crowd?.update(dt, p);
      sky.setMinutes(d.minute + duration * 0.12);
      sky.positionLights(cam.position, []);
      weather.update(dt, cam, true, p, h.speed, traffic[0]?.view.frame.position ?? subject, 0, still);
      renderer.render(scene, cam);
      publish({
        speed: h.speed * 3.6,
        rpm: h.rpm,
        gear: h.gear,
        x: p.x,
        z: p.z,
        yaw,
        fuel: wear.fuel,
        health: conditionScore(wear.condition),
        camera: view,
        surface: h.wheels.find((w) => w.ground)?.surface ?? "air",
        h,
        name: spec.name,
      });
    }
  }
  let last = 0;
  function render(now: number) {
    const dt = last ? Math.min(0.083, (now - last) / 1000) : 1 / 60;
    last = now;
    advance(dt, undefined, true);
  }
  canvas.focus();
  renderer.setAnimationLoop(render);
  return {
    motor,
    controls: input.keys,
    base,
    reset,
    changeView,
    load(n: number, cargo: number) {
      vehicle.passengers(n);
      motor.rebalance(n, cargo);
      canvas.focus();
    },
    wet(value: boolean) {
      wet = value;
      canvas.focus();
    },
    repair() {
      wear = readWear(null);
      save();
      canvas.focus();
    },
    saveTune() {
      report(store(presetKey, tune) ? "Saved for " + spec.name : "Local storage unavailable.");
      canvas.focus();
    },
    dispose() {
      renderer.setAnimationLoop(null);
      save();
      vehicle.dispose();
      for (const c of traffic) c.view.dispose();
      weather.dispose();
      crowd?.dispose();
      stream?.dispose();
      sky.dispose();
      disposeMeshScene(scene);
      rt.dispose();
    },
  };
}
