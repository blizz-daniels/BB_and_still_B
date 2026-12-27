import { ACESFilmicToneMapping, DirectionalLight, Fog, MathUtils, Object3D, PCFShadowMap, Quaternion, Vector3, WebGLRenderer } from "three";
import type { RigidBody } from "@dimforge/rapier3d-compat";
import { FixedStep } from "../../engine/core/fixed-step";
import { TimingWindow } from "../../engine/core/performance";
import { cameraRelativeMovement, SceneInput } from "../../engine/input/scene-input";
import { FollowCamera } from "../../engine/rendering/follow-camera";
import { graphicsPresets } from "../../engine/rendering/graphics-presets";
import type { GraphicsPresetName } from "../../engine/rendering/graphics-presets";
import { characterFootOffset } from "../../engine/physics/physics-world";
import { createLead } from "../../gameplay/kalagun/cast/model";
import { perform } from "../../gameplay/kalagun/cast/performance";
import { createTestYard } from "./test-yard";
import type { createProtagonistParty, ProtagonistParty, ProtagonistSample } from "../../gameplay/characters/protagonist-party";
import type { ProtagonistId, Wardrobe } from "../../gameplay/characters/protagonist-definitions";

export interface YardOptions {
  preset: GraphicsPresetName;
  fieldOfView: number;
  sensitivity: number;
  shoulder: "Left" | "Right";
  reducedMotion: boolean;
}

export interface YardSample {
  fps: number;
  averageMs: number;
  worstMs: number;
  draws: number;
  triangles: number;
  bodies: number;
  width: number;
  height: number;
  geometries: number;
  textures: number;
  heapMiB?: number;
  probe: { x: number; y: number; z: number };
  loadHeight: number;
  cameraObstructed: boolean;
  protagonists?: ProtagonistSample;
}

interface CharacterScenario {
  create: typeof createProtagonistParty;
  wardrobe: Wardrobe;
}

function bindPose(body: RigidBody, view: Object3D) {
  const position = new Vector3();
  const rotation = new Quaternion();
  const previousPosition = new Vector3();
  const previousRotation = new Quaternion();

  function read() {
    const translation = body.translation();
    const orientation = body.rotation();
    position.set(translation.x, translation.y, translation.z);
    rotation.set(orientation.x, orientation.y, orientation.z, orientation.w);
  }

  function advance() {
    previousPosition.copy(position);
    previousRotation.copy(rotation);
    read();
  }

  function snap() {
    read();
    advance();
  }

  snap();
  return {
    advance, snap,
    draw(alpha: number) {
      view.position.lerpVectors(previousPosition, position, alpha);
      view.quaternion.slerpQuaternions(previousRotation, rotation, alpha);
    },
  };
}

export function createYardRuntime(
  canvas: HTMLCanvasElement,
  initial: YardOptions,
  onSample: (sample: YardSample) => void,
  onContextLoss: () => void,
  characters?: CharacterScenario,
) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "default" });
  if (!context) throw new Error("WebGL 2 is unavailable. Enable browser graphics acceleration or try a compatible desktop browser.");
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.type = PCFShadowMap;

  let yard: ReturnType<typeof createTestYard>;
  let party: ProtagonistParty | undefined;
  let trial: ReturnType<typeof perform> | undefined;
  try {
    yard = createTestYard();
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }
  try {
    if (characters) {
      party = characters.create(yard.physics, yard.spawn, characters.wardrobe);
      yard.probe.visible = false;
      const fill = new DirectionalLight(0xffecd6, 1.32);
      fill.position.set(-2, 5, -9);
      yard.scene.add(fill, ...party.roots);
    } else {
      // Keep the single-body physics trial. Only the visible model moves down to foot level.
      const { root } = createLead("charles", { outfit: "signature", accessory: true });
      root.position.y = -characterFootOffset;
      yard.probe.add(root);
      trial = perform(root, 0);
      trial.reset();
    }
  } catch (error) {
    yard.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }

  const input = new SceneInput(canvas);
  const camera = new FollowCamera();
  if (party) camera.reset(4.65);
  const simulation = new FixedStep();
  const listeners = new AbortController();
  const step = (seconds: number) => {
    const movement = cameraRelativeMovement(input.movement(), camera.yaw, party ? 2.7 : 4.1, party ? 5.3 : 6.75);
    if (movement.x || movement.z) heading = Math.atan2(-movement.x, -movement.z);
    if (party) party.step(seconds, movement, camera.yaw);
    else {
      const from = yard.physics.probe.translation();
      yard.physics.step(seconds, movement);
      const to = yard.physics.probe.translation();
      const speed = Math.hypot(to.x - from.x, to.z - from.z) / seconds;
      trial?.update(seconds, speed, yard.physics.primary.isGrounded);
    }
    for (const pose of poses) pose.advance();
  };
  const bindProbe = new Object3D();
  const probePose = bindPose(yard.physics.probe, bindProbe);
  const cratePoses = yard.crates.map(({ body, view }) => bindPose(body, view));
  const poses = [probePose, ...cratePoses];
  const closeupTarget = new Vector3();
  const partnerMarker = party ? yard.marker.clone() : undefined;
  if (partnerMarker) yard.scene.add(partnerMarker);
  const obstruct = yard.physics.firstFixedHit.bind(yard.physics);
  let options = initial;
  let heading = 0;
  let lastFrame: number | undefined;
  let lastSample = -Infinity;
  let timings = new TimingWindow();
  let disposed = false;
  let inspectFace = false;
  function refreshSample() { lastSample = -Infinity; }

  function updateFieldOfView() {
    camera.view.fov = inspectFace ? Math.min(40, options.fieldOfView * 0.67) : options.fieldOfView;
    camera.view.updateProjectionMatrix();
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const preset = graphicsPresets[options.preset];
    const scale = Math.min(preset.scale, preset.maxHeight / height);
    renderer.setDrawingBufferSize(width, height, scale);
    camera.view.aspect = width / height;
    camera.view.updateProjectionMatrix();
  }

  function configure(next: YardOptions) {
    if (next.preset !== options.preset) {
      timings = new TimingWindow();
      lastFrame = undefined;
      lastSample = -Infinity;
    }
    options = next;
    const preset = graphicsPresets[next.preset];
    camera.view.far = preset.viewDistance;
    updateFieldOfView();
    if (yard.scene.fog instanceof Fog) yard.scene.fog.far = preset.viewDistance;
    yard.extraFoliage.visible = preset.foliage;
    renderer.shadowMap.enabled = preset.shadowSize !== 0;
    if (preset.shadowSize !== 0 && yard.sun.shadow.mapSize.x !== preset.shadowSize) {
      yard.sun.shadow.map?.dispose();
      yard.sun.shadow.map = null;
      yard.sun.shadow.mapSize.setScalar(preset.shadowSize);
    } else if (preset.shadowSize === 0 && yard.sun.shadow.map) {
      yard.sun.shadow.map.dispose();
      yard.sun.shadow.map = null;
    }
    resize();
  }

  function render(now: number) {
    if (document.hidden) return;
    const elapsed = lastFrame === undefined ? 0 : Math.max(0, now - lastFrame);
    lastFrame = now;
    if (elapsed > 0) timings.add(elapsed);
    const seconds = Math.min(elapsed / 1000, 0.1);
    camera.orbit(input.orbit(seconds), options.sensitivity);
    const alpha = simulation.advance(elapsed / 1000, step);
    for (const pose of poses) pose.draw(alpha);
    yard.probe.position.copy(bindProbe.position);
    const current = yard.probe.rotation.y;
    const turn = MathUtils.euclideanModulo(heading - current + Math.PI, 2 * Math.PI) - Math.PI;
    yard.probe.rotation.y = options.reducedMotion ? heading : current + turn * (1 - Math.exp(-15 * seconds));
    const subject = party?.draw(alpha, seconds, options.reducedMotion) ?? yard.probe.position;
    if (party && partnerMarker) {
      const placeMarker = (marker: typeof yard.marker, root: Object3D) => {
        marker.position.set(root.position.x, 0.016, root.position.z);
        marker.visible = !renderer.shadowMap.enabled && root.position.y < 0.19;
      };
      placeMarker(yard.marker, party.roots[0]!);
      placeMarker(partnerMarker, party.roots[1]!);
    } else {
      yard.marker.position.set(yard.probe.position.x, 0.016, yard.probe.position.z);
      yard.marker.visible = !renderer.shadowMap.enabled && yard.probe.position.y < 1.05;
    }
    if (inspectFace) closeupTarget.copy(subject).y += 0.13;
    const shoulderOffset = inspectFace ? 0.05 : 0.65;
    const cameraObstructed = camera.place(inspectFace ? closeupTarget : subject, seconds,
      options.shoulder === "Right" ? shoulderOffset : -shoulderOffset, options.reducedMotion, obstruct);
    renderer.render(yard.scene, camera.view);

    if (now - lastSample < (party ? 160 : 500)) return;
    const timing = timings.summarize();
    if (!timing) return;
    lastSample = now;
    const { render, memory } = renderer.info;
    const heap = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;
    onSample({
      fps: 1000 / timing.averageMs,
      averageMs: timing.averageMs,
      worstMs: timing.worstMs,
      draws: render.calls,
      triangles: render.triangles,
      bodies: yard.physics.world.bodies.len(),
      width: canvas.width,
      height: canvas.height,
      geometries: memory.geometries,
      textures: memory.textures,
      heapMiB: heap === undefined ? undefined : heap / 1024 ** 2,
      probe: { x: yard.probe.position.x, y: yard.probe.position.y, z: yard.probe.position.z },
      loadHeight: Math.max(...yard.crates.map(({ view }) => view.position.y)),
      cameraObstructed,
      protagonists: party?.sample(),
    });
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  document.addEventListener("visibilitychange", () => {
    lastFrame = undefined;
    simulation.reset();
    timings = new TimingWindow();
  }, { signal: listeners.signal });
  canvas.addEventListener("webglcontextlost", () => {
    renderer.setAnimationLoop(null);
    onContextLoss();
  }, { signal: listeners.signal });
  if (party) canvas.addEventListener("keydown", (event) => {
    if (event.code !== "KeyQ" || event.repeat) return;
    event.preventDefault();
    party.toggle();
    refreshSample();
  }, { signal: listeners.signal });

  configure(initial);
  renderer.setAnimationLoop(render);
  return {
    configure,
    setWardrobe(wardrobe: Wardrobe) { party?.configure(wardrobe); },
    selectProtagonist(id: ProtagonistId) {
      party?.select(id);
      refreshSample();
    },
    frameProtagonist(front: boolean) {
      if (!party) return;
      inspectFace = front;
      camera.frame(party.activeRoot.rotation.y + (front ? Math.PI : 0), front ? 0.1 : 0.24, front ? 2.65 : 4.65);
      updateFieldOfView();
    },
    dropLoad() {
      yard.resetCrates(true);
      for (const pose of cratePoses) pose.snap();
    },
    reset() {
      if (party) party.reset();
      else {
        yard.physics.moveProbe(yard.spawn);
        trial?.reset();
      }
      yard.resetCrates(false);
      for (const pose of poses) pose.snap();
      heading = 0;
      yard.probe.rotation.y = 0;
      inspectFace = false;
      camera.reset(party ? 4.65 : 5.2);
      updateFieldOfView();
      simulation.reset();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      listeners.abort();
      resizeObserver.disconnect();
      input.dispose();
      trial?.dispose();
      party?.dispose();
      yard.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}
