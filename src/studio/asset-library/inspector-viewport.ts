import {
  ACESFilmicToneMapping, AnimationMixer, DirectionalLight, GridHelper, HemisphereLight, MathUtils,
  Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, Scene, SkeletonHelper,
  Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { loadModel } from "./model-io";

type Model = Awaited<ReturnType<typeof loadModel>>;

export interface ViewOptions {
  wireframe: boolean;
  collision: boolean;
  skeleton: boolean;
  light: "Daylight" | "Neutral" | "Warm";
  animation: string;
}

export const defaultView: ViewOptions = { wireframe: false, collision: false, skeleton: false, light: "Daylight", animation: "" };

export function createInspectorViewport(canvas: HTMLCanvasElement, lost: () => void) {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!context) throw new Error("WebGL 2 is unavailable. Asset data and editing remain available.");
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.01, 100);
  const controls = new OrbitControls(camera, canvas);
  controls.listenToKeyEvents(canvas);
  canvas.addEventListener("pointerdown", focusCanvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  const key = new DirectionalLight(0xffead0, 2.6);
  const rim = new DirectionalLight(0xc2e8de, 1.45);
  const ambient = new HemisphereLight(0xf1efd5, 0x5b6c58, 1.58);
  const grid = new GridHelper(12, 24, 0x738c71, 0x445e4f);
  scene.add(ambient, key, rim, grid);
  let model: Model | undefined;
  let mixer: AnimationMixer | undefined;
  let helper: SkeletonHelper | undefined;
  let animation = "";
  let frame: number | undefined;
  let previous = 0;
  let disposed = false;

  function focusCanvas() {
    canvas.focus({ preventScroll: true });
  }

  function invalidate() {
    if (!disposed && frame === undefined) frame = requestAnimationFrame(draw);
  }

  function draw(now: number) {
    frame = undefined;
    const elapsed = previous ? Math.min(0.1, (now - previous) / 1000) : 0;
    previous = now;
    controls.update();
    if (animation && mixer) {
      mixer.update(elapsed);
      invalidate();
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    renderer.setDrawingBufferSize(width, height, Math.min(1.5, devicePixelRatio));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    invalidate();
  }

  function fit(portrait = false) {
    if (!model || model.metrics.bounds.isEmpty()) return;
    const { bounds } = model.metrics;
    const center = portrait && model.character ? model.character.portrait : bounds.getCenter(new Vector3());
    const size = Math.max(0.08, bounds.getSize(new Vector3()).length());
    const direction = (model.character ? new Vector3(0.29, 0.10, -1) : new Vector3(0.84, 0.52, 1)).normalize();
    const vertical = MathUtils.degToRad(camera.fov * 0.5);
    const horizontal = Math.atan(Math.tan(vertical) * camera.aspect);
    const radius = portrait && model.character ? 0.31 : size * (model.character ? 0.47 : 0.54);
    const distance = radius / Math.sin(Math.min(vertical, horizontal));
    controls.target.copy(center);
    controls.minDistance = size * 0.24;
    controls.maxDistance = size * 8;
    camera.near = Math.max(0.002, size / 260);
    camera.far = Math.max(24, size * 24);
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.updateProjectionMatrix();
    controls.update();
    invalidate();
  }

  function removeSkeleton() {
    if (!helper) return;
    helper.removeFromParent();
    helper.dispose();
    helper = undefined;
  }

  function show(next: Model | undefined, reframe: boolean) {
    removeSkeleton();
    if (model) {
      mixer?.stopAllAction();
      mixer?.uncacheRoot(model.root);
      model.root.removeFromParent();
    }
    model = next;
    mixer = undefined;
    animation = "";
    if (next) {
      scene.add(next.root);
      mixer = new AnimationMixer(next.root);
      key.position.set(next.character ? 2 : 3, 5, next.character ? -4 : 4);
      rim.position.set(-4, 4, next.character ? 3 : -3);
      grid.position.y = next.metrics.bounds.min.y - 0.004;
      grid.position.x = 0;
      grid.position.z = 0;
      grid.scale.setScalar(Math.max(0.25, Math.max(...next.metrics.dimensions) / 4));
      if (reframe) fit();
    }
    invalidate();
  }

  function configure(options: ViewOptions) {
    key.color.setHex(options.light === "Warm" ? 0xffce8c : options.light === "Neutral" ? 0xffffff : 0xffead0);
    key.intensity = options.light === "Neutral" ? 1.74 : 2.6;
    rim.intensity = options.light === "Neutral" ? 0.8 : 1.45;
    if (model) {
      model.root.traverse((child) => {
        if (!(child instanceof Mesh) || child.userData.colliderOverlay) return;
        for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
          if (material instanceof MeshStandardMaterial || material instanceof MeshBasicMaterial) material.wireframe = options.wireframe;
        }
      });
      for (const box of model.colliders) box.visible = options.collision;
      if (options.skeleton && model.metrics.bones.length && !helper) {
        helper = new SkeletonHelper(model.root);
        (helper.material as import("three").LineBasicMaterial).depthTest = false;
        helper.renderOrder = 10;
        scene.add(helper);
      } else if (!options.skeleton) removeSkeleton();
      if (options.animation !== animation) {
        mixer?.stopAllAction();
        const clip = model.animations.find((entry) => entry.uuid === options.animation);
        animation = clip?.uuid ?? "";
        if (clip) mixer?.clipAction(clip).play();
        previous = 0;
      }
    }
    invalidate();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  controls.addEventListener("change", invalidate);
  canvas.addEventListener("webglcontextlost", lost);
  resize();
  return {
    show, configure, fit, invalidate,
    dispose() {
      disposed = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
      show(undefined, false);
      canvas.removeEventListener("pointerdown", focusCanvas);
      canvas.removeEventListener("webglcontextlost", lost);
      observer.disconnect();
      controls.dispose();
      grid.geometry.dispose();
      grid.material.dispose();
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}
