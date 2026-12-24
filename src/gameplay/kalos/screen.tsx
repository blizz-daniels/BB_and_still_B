import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createStreet } from './street';
import { Trip, pose, total, district } from './trip';
import { createLead } from '../kalagun/cast/model';
import { perform } from '../kalagun/cast/performance';
import { defaultWardrobe } from '../characters/wardrobe-schema';
import { disposeMeshScene } from '../../engine/rendering/dispose-scene';
import './west.css';
async function ride(canvas: HTMLCanvasElement, info: HTMLElement, controls: {
  pause: boolean;
  view: number;
  restart: boolean;
}, signal: AbortSignal) {
  const { scene: car } = await new GLTFLoader().loadAsync('/kalagun/fleet/fleet-03-luxury-sedan.glb');
  if (signal.aborted) {
    disposeMeshScene(car);
    return;
  }
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const world = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, .15, 1250);
  world.background = new T.Color('#a3d6ec');
  world.fog = new T.FogExp2('#d0e0e0', .0044);
  const sky = new T.Mesh(new T.SphereGeometry(940, 32, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v; void main(){float k=smoothstep(-.1,.52,normalize(v).y);gl_FragColor=vec4(mix(vec3(.98,.88,.68),vec3(.12,.53,.93),k),1.);\n#include <colorspace_fragment>\n}' }));
  world.add(sky);
  const sun = new T.DirectionalLight(0xffe2b5, 2.38);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 249 });
  sun.shadow.normalBias = .044;
  sun.shadow.bias = -.00012;
  world.add(new T.HemisphereLight(0xe2edff, 0xf3cfa3, 1.64), sun, sun.target, car);
  const wheels: T.Object3D[] = [];
  car.traverse(o => { if (o instanceof T.Mesh) {
    o.castShadow = true;
    o.receiveShadow = true;
  } if (/^wheel_(front|rear)_(left|right)$/.test(o.name))
    wheels.push(o); });
  const riders = (['charles', 'reggie', 'charles'] as const).map((id, i) => {
    const actor = createLead(id, i === 2 ? { outfit: 'alternate', accessory: false } : defaultWardrobe[id]);
    const a = perform(actor.root, 0);
    a.reset();
    a.update(.25, 0, true, 'Sit');
    actor.root.rotation.y = Math.PI;
    actor.root.scale.setScalar(.84);
    actor.root.position.set(i === 2 ? -.45 : i ? .48 : -.48, -.012, i === 2 ? .56 : -.37);
    car.add(actor.root);
    return a;
  });
  const street = createStreet(world), trip = new Trip();
  function render() {
    const s = trip.s, { x, z, yaw } = pose(s), a = Math.sin(yaw), c = Math.cos(yaw);
    car.position.set(x, .054, z);
    car.rotation.y = yaw;
    for (const wheel of wheels)
      wheel.rotation.x = s / .35;
    street.update(s);
    sun.target.position.set(x, 0, z);
    sun.position.set(x - 56, 75, z + 39);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const spot = (ahead: number, up: number, left: number) => new T.Vector3(x + a * ahead + c * left, up, z + c * ahead - a * left);
    const view = controls.view;
    let eye = spot(-8.7, 3.65, 1.15), aim = spot(6, .99, 0);
    if (view === 1) {
      eye = spot(1.78, 1.53, .23);
      aim = spot(20, 1.32, .23);
    }
    if (view === 2) {
      eye = spot(6, 1.82, -4.9);
      aim = spot(.3, .99, 0);
    }
    if (view === 3) {
      eye = spot(-13, 13, 6);
      aim = spot(12, .5, 0);
    }
    if (view === 0 && s < 28) {
      const f = T.MathUtils.smoothstep(s, 4, 28);
      eye.lerp(spot(10, 7, -16), 1 - f);
      aim.lerp(spot(0, 3.2, 5), 1 - f);
    }
    if (view === 0 && total - s < 50) {
      const f = T.MathUtils.smoothstep(total - s, 0, 50);
      eye.lerp(spot(-11, 7, -16), 1 - f);
      aim.lerp(spot(1, 3.3, 6), 1 - f);
    }
    camera.position.copy(eye);
    camera.lookAt(aim);
    sky.position.copy(eye);
    renderer.render(world, camera);
    const time = Math.floor(trip.elapsed + 1e-6);
    const label = trip.s >= total ? 'Arrived · Mega Park' : s < 27 ? 'Kalos Grand Hotel' : district(s);
    info.textContent = label + '   /   ' + String(Math.floor(time / 60)).padStart(2, '0') + ':' + String(time % 60).padStart(2, '0') + '   /   ' + Math.round(trip.speed * 3.6) + ' km/h   /   ' + ((total - s) / 1000).toFixed(2) + ' km left';
    canvas.dataset.meters = s.toFixed(2);
    canvas.dataset.seconds = trip.elapsed.toFixed(3);
  }
  // Avoid submitting new WebGL frames when paused or parked.
  let lastView = controls.view;
  let raf = 0, prev = performance.now(), acc = 0;
  function tick(now: number) {
    raf = requestAnimationFrame(tick);
    const previousDistance = trip.s;
    if (controls.restart) {
      Object.assign(trip, new Trip());
      controls.restart = false;
      acc = 0;
    }
    if (!controls.pause && !document.hidden)
      acc += Math.min(.5, (now - prev) / 1000);
    prev = now;
    while (acc >= 1 / 60) {
      trip.advance(1 / 60);
      acc -= 1 / 60;
    }
    if (previousDistance !== trip.s || controls.view !== lastView ||
      canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      lastView = controls.view;
      render();
    }
  }
  render();
  raf = requestAnimationFrame(tick);
  signal.addEventListener('abort', () => { cancelAnimationFrame(raf); street.dispose(); riders.forEach(a => a.dispose()); disposeMeshScene(car); sky.geometry.dispose(); sky.material.dispose(); sun.shadow.dispose(); renderer.dispose(); }, { once: true });
}
export default function WestIsland() {
  const canvas = useRef<HTMLCanvasElement>(null), info = useRef<HTMLDivElement>(null);
  const control = useRef({ pause: true, view: 0, restart: false }), [paused, setPaused] = useState(true);
  useEffect(() => {
    const ac = new AbortController();
    ride(canvas.current!, info.current!, control.current, ac.signal).catch(() => { if (info.current)
      info.current.textContent = 'Ride unavailable. Return to the menu and retry.'; });
    return () => ac.abort();
  }, []);
  return <main className="westRide"><canvas ref={canvas} aria-label="Kalos chauffeur drive"/><div ref={info}>Preparing West Island…</div>
<nav><a href="#">Menu</a><button onClick={() => { control.current.pause = !paused; setPaused(!paused); }}>{paused ? 'Ride' : 'Pause'}</button>
<button onClick={() => { control.current.view = (control.current.view + 1) % 4; }}>Camera</button>
<button onClick={() => { control.current.restart = true; }}>Restart</button></nav></main>;
}
