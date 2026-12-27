import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { vehicleYaw } from "../src/gameplay/vehicles/vehicle-physics";
import { points } from "../src/gameplay/kalos/trip";
import { networks, elevation } from "../src/gameplay/kalos/roads";
window.start = async (mode) => {
  const width = 640,
    args =
      mode === "turn"
        ? [891.5, 3519.5, -3.1, 60, -133, 0, 39, 0, 186, 3]
        : [884.5, 3428, -2.99, 100, 24, 24, 0, 0, 108, 3];
  await initializePhysics();
  let step;
  window.requestAnimationFrame = (fn) => {
    step = fn;
    return 1;
  };
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:" + width + "px;height:" + Math.round((width * 9) / 16) + "px";
  document.body.appendChild(canvas);
  const input = {
    keys: new Set(),
    look: 0,
    pitch: 0.084,
    paused: false,
    highGraphics: false,
    density: "normal",
  };
  const stop = play(canvas, input, () => {});
  let t = performance.now();
  function tick(capture = false, dt = 1000 / 60) {
    window.capture = capture;
    step((t += dt));
  }
  tick();
  const f = window.refs,
    V = T.Vector3;
  const car = f.vehicles[0],
    body = car.motor.body;
  function run(n) {
    for (let i = 0; i < n; i++) tick(false, 1000 / 30);
  }
  run(15);
  input.action = true;
  if (mode === "turn") for (let j = 0; j < 62; j++) tick(false, 100);
  else run(184);
  if (window.refs.current !== car) throw Error("no car");
  const [x, z, angle, kph, first, second, braking, slide, length] = args.slice(0, 9).map(Number);
  let yaw = angle;
  input.weather = mode === "wet" ? "rain" : "day";
  const h = car.motor.telemetry;
  if (mode === "survey") {
    // Wheel contact test only. Sample each road with the actual sedan raycasts.
    const samples = [];
    const probe = (name, x, z, heading, weather = "day", y = elevation(x, z) + 0.53) => {
      input.weather = weather;
      body.setTranslation(new V(x, y, z), true);
      body.setRotation(new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), heading), true);
      body.setAngvel(new V(), true);
      body.setLinvel(new V(), true);
      car.motor.prepare(1 / 60, { strafe: 0, brake: false, forward: 0 }, car.condition, 1);
      samples.push({ name, x, z, weather, contacts: h.wheels.map((w) => (w.ground ? w.surface : "air")) });
    };
    for (const road of networks.filter((n) => n.district === "west")) {
      for (let j = 1; j < road.v.length; j += 7) {
        const [x, z] = road.v[j],
          a = road.v[j - 1];
        if (x > 1638 || z < 3030 || z > 4950) continue;
        probe(road.name, x, z, Math.atan2(a[0] - x, a[1] - z));
      }
    }
    probe("Court", 930.67, 4121, Math.PI, "day", elevation(928, 4088) + 0.54);
    probe("Junction", 893, 3540, 0);
    probe("Wet", 884.5, 3428, -2.99, "rain");
    for (const p of points.filter((v) => v.x > 1600 && v.x < 1650).filter((_, i) => i % 4 === 0))
      probe("Bridge", p.x, p.z, -Math.PI / 2);
    // Place the chassis below full road height over the lower verge.
    for (const x of [890, 892, 894, 898, 900])
      probe("Edge", x, 3428, -2.99, "day", elevation(x, 3428) + 0.42);
    stop();
    return samples;
  }
  const ground = elevation(x, z);
  const point = (x, y, z) => new V(x, y, z);
  body.setTranslation(point(x, ground + 0.53, z), true);
  body.setRotation(new T.Quaternion().setFromAxisAngle(point(0, 1, 0), yaw), true);
  body.setAngvel(point(0, 0, 0), true);
  body.setLinvel(point(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(kph / 3.6), true);
  for (const w of h.wheels) w.omega = kph / 3.6 / w.radius;
  h.gear = Math.max(1, Math.round(kph / 27));
  f.setYaw(yaw);
  const trace = [];
  const period = +args[9];
  for (let i = 0; i < length; i++) {
    input.keys.clear();
    if (i < Math.abs(first)) input.keys.add(first < 0 ? "KeyA" : "KeyD");
    else if (i < Math.abs(first) + second) input.keys.add(first < 0 ? "KeyD" : "KeyA");
    if (i < braking) input.keys.add("Space");
    if (i < slide) input.keys.add("ShiftLeft");
    const film = period > 0 && i % period === 0,
      stamp = performance.now();
    tick(film);
    const pos = body.translation();
    let jpg;
    if (film) jpg = canvas.toDataURL("image/jpeg", 0.95);
    trace.push({
      i,
      x: pos.x,
      z: pos.z,
      y: pos.y,
      speed: car.motor.speed() * 3.6,
      yaw: vehicleYaw(body),
      steer: h.steer * 57.3,
      slip: h.slip * 57.3,
      rate: body.angvel().y,
      road: h.wheels.map((w) => w.surface),
      hit: h.impact,
      pressure: h.pressure,
      ms: performance.now() - stamp,
    });
    if (film)
      await fetch("http://local/" + mode + "-" + String(i / period).padStart(4, "0") + ".jpg", {
        method: "POST",
        body: await (await fetch(jpg)).blob(),
      });
  }
  stop();
  return trace;
};
