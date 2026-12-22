import { AdaptiveScale } from "../engine/rendering/adaptive-scale";
import { ACESFilmicToneMapping, PCFShadowMap, Vector3, WebGLRenderer } from "three";
import { FixedStep } from "../engine/core/fixed-step";
import { SceneInput } from "../engine/input/scene-input";
import { PhysicsWorld } from "../engine/physics/physics-world";
import { FollowCamera } from "../engine/rendering/follow-camera";
import { graphicsPresets, type GraphicsPresetName } from "../engine/rendering/graphics-presets";
import { createProtagonistParty } from "./characters/protagonist-party";
import type { Wardrobe } from "./characters/protagonist-definitions";

export interface DistrictDefinition {
  id: string;
  spawn: { charles: Vector3; reggie: Vector3; yaw: number };
}
export interface DistrictOptions {
  preset: GraphicsPresetName;
  reducedMotion: boolean;
}

// Both playable districts use this owner. A district only supplies its content and tick callbacks.
export function createDistrictRuntime(
  canvas: HTMLCanvasElement,
  definition: DistrictDefinition,
  wardrobe: Wardrobe,
  initial: DistrictOptions,
  onContextLoss: () => void,
) {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "default" });
  if (!context)
    throw new Error("WebGL 2 is unavailable. Enable graphics acceleration in a compatible desktop browser.");
  const renderer = new WebGLRenderer({ canvas, context, antialias: false });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = PCFShadowMap;

  const { spawn } = definition;
  const physics = new PhysicsWorld(spawn.charles);
  const party = createProtagonistParty(physics, spawn.charles, wardrobe, {
    secondSpawn: spawn.reggie,
    heading: spawn.yaw,
    momentum: ['kalagun','drive','proving-ground'].includes(definition.id),
  });
  const input = new SceneInput(canvas);
  const camera = new FollowCamera();
  camera.view.fov = 65;
  camera.frame(spawn.yaw, 0.22, 4.75);
  const simulation = new FixedStep();
  const listeners = new AbortController();
  let options = initial;
  let disposed = false;
  canvas.dataset.district = definition.id;
  const adaptive = new AdaptiveScale(initial.preset === "High" || initial.preset === "Ultra" ? 60 : 30);
  function adapt(seconds: number) {
    if (adaptive.sample(seconds)) resize();
  }
  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const preset = graphicsPresets[options.preset];
    const scale = Math.min(preset.scale, preset.maxHeight / height) * adaptive.scale;
    renderer.setSize(Math.round(width * scale), Math.round(height * scale), false);
    camera.view.aspect = width / height;
    camera.view.updateProjectionMatrix();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      onContextLoss();
    },
    { signal: listeners.signal },
  );
  function configure(next: DistrictOptions) {
    options = next;
    renderer.shadowMap.enabled = graphicsPresets[next.preset].shadowSize > 0;
    resize();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    renderer.setAnimationLoop(null);
    listeners.abort();
    observer.disconnect();
    input.dispose();
    party.dispose();
    physics.dispose();
    renderer.dispose();
    // All scene resources are released above. Shrink the detached drawing buffer
    // and let the browser reclaim its context. Forcing WEBGL_lose_context here
    // synchronously blocked the menu for over five seconds on software WebGL.
    if (!canvas.isConnected) {
      canvas.width = 1;
      canvas.height = 1;
    }
  }
  configure(initial);
  return { physics, party, input, camera, renderer, listeners, simulation, configure, adapt, dispose };
}
