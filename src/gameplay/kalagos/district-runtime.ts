import {
  ACESFilmicToneMapping, CircleGeometry, Fog, MathUtils, Mesh, MeshBasicMaterial, PCFShadowMap, Vector3, WebGLRenderer,
} from "three";
import { FixedStep } from "../../engine/core/fixed-step";
import { TimingWindow } from "../../engine/core/performance";
import { cameraRelativeMovement, SceneInput } from "../../engine/input/scene-input";
import { characterFootOffset, PhysicsWorld } from "../../engine/physics/physics-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { FollowCamera } from "../../engine/rendering/follow-camera";
import { graphicsPresets } from "../../engine/rendering/graphics-presets";
import type { GraphicsPresetName } from "../../engine/rendering/graphics-presets";
import { compileWorld } from "../../world/compile-world";
import type { Point } from "../../world/world-blueprint";
import { createProtagonistParty } from "../characters/protagonist-party";
import type { ProtagonistSample } from "../characters/protagonist-party";
import type { Wardrobe } from "../characters/protagonist-definitions";
import { createBuildingRuntime } from "./building-runtime";
import type { BuildingContext } from "./building-runtime";
import { interiorCameraLimit } from "./buildings";
import type { CitizenStore, SocietyState, Topic } from "./citizen-store";
import { makeDistrictScene } from "./district-scene";
import { marketQuarter, spawn } from "./market-quarter";
import type { PropertyRecords, PropertyStore } from "./property-store";
import { openSociety } from "./society-runtime";
import type { SocietySample } from "./society-runtime";
import { createTrafficView } from "./traffic-view";
import { openVehicles } from "./vehicle-runtime";
import type { VehicleContext } from "./vehicle-runtime";
import type { VehicleRecords, VehicleStore } from "./vehicle-store";

interface DistrictOptions {
  preset: GraphicsPresetName;
  reducedMotion: boolean;
}

export interface DistrictSample extends ProtagonistSample {
  cameraHeading: number;
  building?: BuildingContext;
  society: SocietySample;
  vehicle?: VehicleContext;
  vehicleNotice?: string;
  parkedVehicles: { at: Point; heading: number }[];
}

export function openDistrict(canvas: HTMLCanvasElement, wardrobe: Wardrobe, initial: DistrictOptions,
  property: { records: PropertyRecords; store?: PropertyStore },
  residents: { state: SocietyState; store?: CitizenStore },
  garage: { records: VehicleRecords; store?: VehicleStore },
  onSample: (sample: DistrictSample) => void, onContextLoss: () => void) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "default" });
  if (!context) throw new Error("WebGL 2 is unavailable. Enable graphics acceleration in a compatible desktop browser.");
  const renderer = new WebGLRenderer({ canvas, context, antialias: false });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = PCFShadowMap;

  const compiled = compileWorld(marketQuarter);
  const spawnAt = (point: Point) => new Vector3(point[0], compiled.heightAt(point) + characterFootOffset + 0.035, point[1]);
  const firstSpawn = spawnAt(spawn.charles);
  const physics = new PhysicsWorld(firstSpawn);
  let district: ReturnType<typeof makeDistrictScene> | undefined;
  let party: ReturnType<typeof createProtagonistParty>;
  let buildings: ReturnType<typeof createBuildingRuntime>;
  let society: ReturnType<typeof openSociety>;
  let traffic: ReturnType<typeof createTrafficView>;
  let vehicles: ReturnType<typeof openVehicles>;
  try {
    district = makeDistrictScene(compiled, physics);
    party = createProtagonistParty(physics, firstSpawn, wardrobe, { secondSpawn: spawnAt(spawn.reggie), heading: spawn.yaw });
    buildings = createBuildingRuntime(district.scene, physics, district.sites, property.records, property.store);
    traffic = createTrafficView(district.scene, compiled, physics);
    society = openSociety(district.scene, compiled, traffic, residents.state, residents.store);
    vehicles = openVehicles(district.scene, physics, compiled, party, traffic, garage.records, garage.store);
  } catch (error) {
    if (district) disposeMeshScene(district.scene);
    physics.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  const { scene, ambient, sun, foliage } = district;
  scene.add(...party.roots);
  const contactGeometry = new CircleGeometry(0.31, 15);
  const contactMaterial = new MeshBasicMaterial({ color: 0x4c4a36, transparent: true, opacity: 0.24, depthWrite: false });
  const footprints = party.roots.map(() => {
    const mesh = new Mesh(contactGeometry, contactMaterial);
    mesh.rotation.x = -Math.PI / 2;
    mesh.scale.set(1.12, 0.85, 1);
    scene.add(mesh);
    return mesh;
  });

  const input = new SceneInput(canvas);
  const camera = new FollowCamera();
  camera.view.fov = 65;
  camera.frame(spawn.yaw, 0.22, 4.75);
  const simulation = new FixedStep();
  const timing = new TimingWindow();
  const listeners = new AbortController();
  let options = initial;
  let previous: number | undefined;
  let lastSample = -Infinity;
  let disposed = false;
  let wasRiding = false;
  let lastOrbit = -Infinity;
  let walkers = society.walkers();
  const obstruction = physics.firstFixedHit.bind(physics);

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const preset = graphicsPresets[options.preset];
    const scale = Math.min(preset.scale, preset.maxHeight / height);
    renderer.setSize(Math.round(width * scale), Math.round(height * scale), false);
    camera.view.aspect = width / height;
    camera.view.updateProjectionMatrix();
  }

  function configure(next: DistrictOptions) {
    options = next;
    const settings = graphicsPresets[next.preset];
    camera.view.far = settings.viewDistance + 16;
    foliage.visible = settings.foliage;
    const fog = scene.fog as Fog;
    fog.near = settings.viewDistance * 0.46;
    fog.far = camera.view.far - 1;
    renderer.shadowMap.enabled = settings.shadowSize > 0;
    if (settings.shadowSize > 0 && sun.shadow.mapSize.x !== settings.shadowSize) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(settings.shadowSize, settings.shadowSize);
    }
    resize();
  }

  function step(seconds: number) {
    const sample = party.sample();
    buildings.step(seconds, sample);
    const intent = input.movement();
    const movement = buildings.freezesMovement || society.talking || vehicles.riding
      ? { x: 0, z: 0, jump: false } : cameraRelativeMovement(intent, camera.yaw, 2.7, 5.3);
    const driving = { forward: intent.forward, strafe: intent.strafe, brake: intent.brake };
    const outside = Object.entries(sample.actors).flatMap(([id, actor]): Point[] =>
      vehicles.riding && id === sample.active ? [] : [[actor.x, actor.z]]);
    traffic.step(seconds, [...walkers, ...outside]);
    vehicles.prepare(seconds, driving);
    party.step(seconds, movement);
    vehicles.afterStep(seconds, driving);
  }

  function render(now: number) {
    const elapsed = previous === undefined ? 1 / 60 : Math.max(0, (now - previous) / 1000);
    previous = now;
    const seconds = Math.min(elapsed, 0.1);
    if (import.meta.env.DEV) timing.add(elapsed * 1000);
    const orbit = input.orbit(seconds);
    camera.orbit(orbit, 1);
    if (orbit.yaw) lastOrbit = now;
    const alpha = simulation.advance(elapsed, step);
    const foot = party.draw(alpha, seconds, options.reducedMotion);
    const vehicle = vehicles.draw(alpha);
    const subject = vehicle ?? foot;
    if (Boolean(vehicle) !== wasRiding) {
      camera.frame(vehicle ? vehicles.heading : camera.yaw, vehicle ? 0.29 : 0.22, vehicle ? 7.2 : 4.75);
      wasRiding = Boolean(vehicle);
    } else if (vehicle && vehicles.speed > 1 && now - lastOrbit > 1250) {
      const turn = MathUtils.euclideanModulo(vehicles.heading - camera.yaw + Math.PI, 2 * Math.PI) - Math.PI;
      if (!options.reducedMotion) camera.yaw += turn * (1 - Math.exp(-3.4 * seconds));
    }
    const sample = party.sample();
    const building = buildings.sample(sample);
    const indoors = !vehicle && !!building.indoors;
    const active = sample.actors[sample.active];
    society.update(document.hidden ? 0 : elapsed, { actor: sample.active, at: [active.x, active.z], indoors: indoors || !!vehicle });
    walkers = society.walkers();
    traffic.draw([active.x, active.z]);
    const room = indoors ? building.indoors?.site : undefined;
    camera.place(subject, seconds, vehicle ? 0 : indoors ? 0.35 : 0.61, options.reducedMotion, (origin, direction, distance) => {
      const hit = obstruction(origin, direction, distance);
      const limit = room && interiorCameraLimit(room, origin, direction, distance);
      return hit === undefined ? limit : Math.min(hit, limit ?? Infinity);
    }, indoors ? 2.65 : Infinity);
    ambient.intensity = indoors ? 1.08 : 2.0;
    sun.intensity = indoors ? 0.58 : 2.2;
    const closeCamera = indoors && camera.view.position.distanceToSquared(subject) < 1.39;
    for (const [index, actor] of party.roots.entries()) {
      actor.visible = actor !== party.activeRoot || (!closeCamera && !vehicle);
      const footprint = footprints[index]!;
      const floor = buildings.floorAt({ x: actor.position.x, y: actor.position.y + characterFootOffset, z: actor.position.z });
      const y = floor ?? compiled.heightAt([actor.position.x, actor.position.z]);
      footprint.position.set(actor.position.x, y + (floor === undefined ? 0.077 : 0.072), actor.position.z);
      footprint.visible = actor.visible && !renderer.shadowMap.enabled && actor.position.y - y < 0.21;
    }
    if (renderer.shadowMap.enabled) {
      sun.target.position.set(subject.x, 0, subject.z);
      sun.position.set(subject.x - 26, 38, subject.z + 17);
    }
    renderer.render(scene, camera.view);
    if (now - lastSample < 125) return;
    lastSample = now;
    const street = society.sample();
    const vehicleContext = society.talking || indoors ? undefined : vehicles.context(sample);
    onSample({ ...sample, cameraHeading: camera.yaw, building: vehicle ? undefined : building.info, society: street,
      vehicle: vehicleContext, vehicleNotice: vehicleContext ? undefined : vehicles.notice, parkedVehicles: vehicles.pins() });
    canvas.dataset.loadedInteriors = String(buildings.loadedCount);
    canvas.dataset.districtMinute = String(street.minute);
    canvas.dataset.citizenLevels = JSON.stringify(street.levels);
    if (import.meta.env.DEV) {
      const measured = timing.summarize();
      canvas.dataset.renderStats = JSON.stringify({
        width: canvas.width, height: canvas.height, draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles, ...measured,
      });
    }
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  function switchProtagonist() {
    if (vehicles.riding) return;
    society.end();
    party.toggle();
    lastSample = -Infinity;
  }
  function interact() {
    if (vehicles.riding) return;
    buildings.interact(party.sample());
    lastSample = -Infinity;
  }
  function talk() {
    if (vehicles.riding) return;
    const sample = party.sample();
    const at = sample.actors[sample.active];
    society.talk({ actor: sample.active, at: [at.x, at.z], indoors: !!buildings.sample(sample).indoors });
    lastSample = -Infinity;
  }
  function vehicleAction(service = false) {
    if (society.talking || buildings.sample(party.sample()).indoors) return;
    if (service) vehicles.service();
    else vehicles.action();
    lastSample = -Infinity;
  }
  canvas.addEventListener("keydown", (event) => {
    if (!["KeyQ", "KeyE", "KeyT", "KeyF", "KeyR"].includes(event.code) || event.repeat) return;
    event.preventDefault();
    if (event.code === "KeyQ") switchProtagonist();
    else if (event.code === "KeyE") interact();
    else if (event.code === "KeyT") talk();
    else vehicleAction(event.code === "KeyR");
  }, { signal: listeners.signal });
  window.addEventListener("pagehide", () => vehicles.checkpoint(), { signal: listeners.signal });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    onContextLoss();
  }, { signal: listeners.signal });
  configure(initial);
  renderer.setAnimationLoop(render);

  return {
    configure,
    switchProtagonist,
    interact,
    talk,
    vehicleAction,
    waitHour() {
      society.waitHour();
      lastSample = -Infinity;
    },
    speak(topic: Topic) {
      void society.speak(topic);
      lastSample = -Infinity;
    },
    endConversation() {
      society.end();
      lastSample = -Infinity;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      listeners.abort();
      input.dispose();
      resizeObserver.disconnect();
      vehicles.dispose();
      traffic.dispose();
      society.dispose();
      buildings.dispose();
      party.dispose();
      sun.shadow.dispose();
      disposeMeshScene(scene);
      physics.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}
