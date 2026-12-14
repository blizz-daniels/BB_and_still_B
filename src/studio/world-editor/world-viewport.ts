import {
  ACESFilmicToneMapping, ConeGeometry, DirectionalLight, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial,
  OrthographicCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { Point, WorldBlueprint } from "../../world/world-blueprint";
import type { CompiledWorld } from "../../world/compile-world";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";
import { makeWorldScene } from "./world-scene";

export interface WorldView {
  plan: boolean;
  districts: boolean;
  planning: boolean;
  selected?: Point;
  pending?: Point;
}

export interface ViewportPick {
  at: Point;
  id?: string;
}

export function createWorldViewport(
  canvas: HTMLCanvasElement,
  onPick: (pick: ViewportPick) => void,
  onContextLoss: () => void,
) {
  const context = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (!context) throw new Error("WebGL 2 is unavailable. Use the feature list and coordinates to edit the blueprint.");
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new Scene();
  const camera = new OrthographicCamera(-70, 70, 56, -56, 0.3, 690);
  const orbit = new OrbitControls(camera, canvas);
  orbit.minZoom = 0.5;
  orbit.maxZoom = 5;
  orbit.listenToKeyEvents(canvas);
  orbit.maxPolarAngle = Math.PI * 0.48;
  const sun = new DirectionalLight(0xffecd0, 2.45);
  sun.position.set(-42, 75, 32);
  const sky = new HemisphereLight(0xe5f6ec, 0x7e7153, 1.72);
  const gizmos = new Group();
  const selection = new Mesh(new ConeGeometry(1.05, 2.3, 12), new MeshBasicMaterial({ color: 0xd8f19b, depthTest: false }));
  const pending = new Mesh(new ConeGeometry(0.76, 1.6, 10), new MeshBasicMaterial({ color: 0xffcc72, depthTest: false }));
  selection.rotation.z = pending.rotation.z = Math.PI;
  selection.renderOrder = pending.renderOrder = 10;
  selection.visible = pending.visible = false;
  gizmos.add(selection, pending);
  scene.add(sky, sun, gizmos);
  const ray = new Raycaster();
  const ndc = new Vector2();
  let active: ReturnType<typeof makeWorldScene> | undefined;
  let blueprint: WorldBlueprint | undefined;
  let world: CompiledWorld | undefined;
  let options: WorldView = { plan: false, districts: true, planning: false };
  let pointer: { x: number; y: number; id: number } | undefined;
  let frame: number | undefined;
  let closed = false;

  function draw() {
    if (closed || frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      renderer.render(scene, camera);
    });
  }

  function resize() {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setDrawingBufferSize(w, h, Math.min(1.35, devicePixelRatio));
    const width = blueprint?.terrain.width ?? 120;
    const depth = blueprint?.terrain.depth ?? 96;
    const aspect = w / h;
    const horizontal = options.plan ? width : Math.hypot(width, depth * 0.78);
    const vertical = options.plan ? depth : Math.max(width, depth) * 0.84;
    const extent = Math.max(vertical, horizontal / aspect) * 0.57;
    camera.left = -extent * aspect;
    camera.right = extent * aspect;
    camera.top = extent;
    camera.bottom = -extent;
    camera.updateProjectionMatrix();
    draw();
  }

  function home() {
    orbit.target.set(0, 0, 0);
    camera.zoom = 1;
    camera.position.copy(options.plan ? new Vector3(0, 220, 0.001) : new Vector3(96, 118, 91));
    orbit.enableRotate = !options.plan;
    orbit.update();
    resize();
  }

  function configure(next: WorldView) {
    const changedPlan = options.plan !== next.plan;
    options = next;
    if (active) {
      active.districts.visible = options.districts;
      active.planning.visible = options.planning;
    }
    const selectedAt = options.selected;
    const pendingAt = options.pending;
    selection.visible = Boolean(selectedAt);
    pending.visible = Boolean(pendingAt);
    if (selectedAt) selection.position.set(selectedAt[0], (world?.heightAt(selectedAt) ?? 0) + 6.8, selectedAt[1]);
    if (pendingAt) pending.position.set(pendingAt[0], (world?.heightAt(pendingAt) ?? 0) + 2.55, pendingAt[1]);
    if (changedPlan) home();
    draw();
  }

  function release() {
    if (!active) return;
    scene.remove(active.root);
    active.dispose();
    active = undefined;
  }

  function show(next: WorldBlueprint, compiled: CompiledWorld) {
    const nextScene = makeWorldScene(next, compiled);
    release();
    const extentChanged = !blueprint || blueprint.terrain.width !== next.terrain.width || blueprint.terrain.depth !== next.terrain.depth;
    world = compiled;
    blueprint = next;
    active = nextScene;
    scene.add(active.root);
    const mode = blueprint.lighting;
    sun.color.setHex(mode === "Golden hour" ? 0xffbf7c : mode === "Overcast" ? 0xe5edf8 : 0xffecd0);
    sun.intensity = mode === "Overcast" ? 0.84 : 2.45;
    sky.intensity = mode === "Overcast" ? 2.35 : 1.72;
    configure(options);
    if (extentChanged) resize();
  }

  function pointerDown(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    canvas.focus({ preventScroll: true });
    pointer = { x: event.clientX, y: event.clientY, id: event.pointerId };
  }

  function pointerUp(event: PointerEvent) {
    const previous = pointer;
    pointer = undefined;
    if (!previous || previous.id !== event.pointerId || !active ||
        Math.hypot(event.clientX - previous.x, event.clientY - previous.y) > 5) return;
    const box = canvas.getBoundingClientRect();
    ndc.set((event.clientX - box.x) / box.width * 2 - 1, -((event.clientY - box.y) / box.height * 2 - 1));
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    const ground = ray.intersectObject(active.terrain)[0];
    if (!ground) return;
    const target = ray.intersectObjects([...active.picks.keys()], false)[0];
    const id = target?.object instanceof InstancedMesh && target.instanceId !== undefined
      ? active.picks.get(target.object)?.[target.instanceId] : undefined;
    onPick({ at: [ground.point.x, ground.point.z], id });
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  orbit.addEventListener("change", draw);
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointerup", pointerUp);
  canvas.addEventListener("webglcontextlost", onContextLoss);
  home();

  return {
    show, configure, home,
    dispose() {
      if (closed) return;
      closed = true;
      if (frame !== undefined) cancelAnimationFrame(frame);
      observer.disconnect();
      orbit.dispose();
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointerup", pointerUp);
      canvas.removeEventListener("webglcontextlost", onContextLoss);
      release();
      disposeMeshScene(gizmos);
      renderer.dispose();
      if (!context.isContextLost()) renderer.forceContextLoss();
    },
  };
}
