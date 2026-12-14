import {
  ACESFilmicToneMapping, CircleGeometry, Fog, Mesh, MeshBasicMaterial, PCFShadowMap, Vector3, WebGLRenderer,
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

interface DistrictOptions {
  preset: GraphicsPresetName;
  reducedMotion: boolean;
}

export interface DistrictSample extends ProtagonistSample {
  cameraHeading: number;
  building?: BuildingContext;
  society: SocietySample;
}

export function openDistrict(canvas: HTMLCanvasElement, wardrobe: Wardrobe, initial: DistrictOptions,
  property: { records: PropertyRecords; store?: PropertyStore },
  residents: { state: SocietyState; store?: CitizenStore },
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
  try {
    district = makeDistrictScene(compiled, physics);
    party = createProtagonistParty(physics, firstSpawn, wardrobe, { secondSpawn: spawnAt(spawn.reggie), heading: spawn.yaw });
    buildings = createBuildingRuntime(district.scene, physics, district.sites, property.records, property.store);
    society = openSociety(district.scene, compiled, residents.state, residents.store);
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
    buildings.step(seconds, party.sample());
    const intent = input.movement();
    const movement = buildings.freezesMovement || society.talking
      ? { x: 0, z: 0, jump: false } : cameraRelativeMovement(intent, camera.yaw, 2.7, 5.3);
    party.step(seconds, movement);
  }

  function render(now: number) {
    const elapsed = previous === undefined ? 1 / 60 : Math.max(0, (now - previous) / 1000);
    previous = now;
    const seconds = Math.min(elapsed, 0.1);
    if (import.meta.env.DEV) timing.add(elapsed * 1000);
    camera.orbit(input.orbit(seconds), 1);
    const alpha = simulation.advance(elapsed, step);
    const subject = party.draw(alpha, seconds, options.reducedMotion);
    const sample = party.sample();
    const building = buildings.sample(sample);
    const indoors = !!building.indoors;
    const active = sample.actors[sample.active];
    society.update(document.hidden ? 0 : elapsed, { actor: sample.active, at: [active.x, active.z], indoors },
      [[sample.actors.charles.x, sample.actors.charles.z], [sample.actors.reggie.x, sample.actors.reggie.z]]);
    const room = building.indoors?.site;
    camera.place(subject, seconds, indoors ? 0.35 : 0.61, options.reducedMotion, (origin, direction, distance) => {
      const hit = obstruction(origin, direction, distance);
      const limit = room && interiorCameraLimit(room, origin, direction, distance);
      return hit === undefined ? limit : Math.min(hit, limit ?? Infinity);
    }, indoors ? 2.65 : Infinity);
    ambient.intensity = indoors ? 1.08 : 2.0;
    sun.intensity = indoors ? 0.58 : 2.2;
    const closeCamera = indoors && camera.view.position.distanceToSquared(subject) < 1.39;
    for (const [index, actor] of party.roots.entries()) {
      actor.visible = actor !== party.activeRoot || !closeCamera;
      const footprint = footprints[index]!;
      const floor = buildings.floorAt({ x: actor.position.x, y: actor.position.y + characterFootOffset, z: actor.position.z });
      const y = floor ?? compiled.heightAt([actor.position.x, actor.position.z]);
      footprint.position.set(actor.position.x, y + (floor === undefined ? 0.077 : 0.072), actor.position.z);
      footprint.visible = !renderer.shadowMap.enabled && actor.position.y - y < 0.21;
    }
    if (renderer.shadowMap.enabled) {
      sun.target.position.set(subject.x, 0, subject.z);
      sun.position.set(subject.x - 26, 38, subject.z + 17);
    }
    renderer.render(scene, camera.view);
    if (now - lastSample < 125) return;
    lastSample = now;
    const street = society.sample();
    onSample({ ...sample, cameraHeading: camera.yaw, building: building.info, society: street });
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
    society.end();
    party.toggle();
    lastSample = -Infinity;
  }
  function interact() {
    buildings.interact(party.sample());
    lastSample = -Infinity;
  }
  function talk() {
    const sample = party.sample();
    const at = sample.actors[sample.active];
    society.talk({ actor: sample.active, at: [at.x, at.z], indoors: !!buildings.sample(sample).indoors });
    lastSample = -Infinity;
  }
  canvas.addEventListener("keydown", (event) => {
    if ((event.code !== "KeyQ" && event.code !== "KeyE" && event.code !== "KeyT") || event.repeat) return;
    event.preventDefault();
    if (event.code === "KeyQ") switchProtagonist();
    else if (event.code === "KeyE") interact();
    else talk();
  }, { signal: listeners.signal });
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
