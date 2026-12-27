import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { elevation } from "../src/gameplay/kalos/roads";
import { points } from "../src/gameplay/kalos/trip";
window.start = async (mode) => {
  await initializePhysics();
  let step;
  window.requestAnimationFrame = (fn) => {
    step = fn;
    return 1;
  };
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:576px;height:324px";
  document.body.appendChild(canvas);
  const input = {
    keys: new Set(),
    look: 0,
    pitch: 0.15,
    paused: false,
    density: "normal",
    highGraphics: false,
  };
  let hud;
  const stop = play(canvas, input, (d) => (hud = d));
  let time = performance.now(),
    out = [];
  function tick(c = false) {
    window.capture = c;
    step((time += 100));
  }
  tick();
  let f = window.refs,
    V = T.Vector3;
  const output = document.createElement("canvas");
  output.width = canvas.clientWidth;
  output.height = canvas.clientHeight;
  const ctx = output.getContext("2d");
  let index = 0,
    shotCamera;
  const camera = (cam) => {
    cam.far = 80;
    cam.updateProjectionMatrix();
    const c = f.custody,
      g = f.root,
      stage = c.stage,
      unit = f.patrols[0];
    let p = g.getWorldPosition(new V()),
      offset;
    if (
      !unit ||
      stage === "Transport" ||
      stage === "Reception" ||
      stage === "Booking" ||
      stage === "Release"
    )
      return;
    const subject = unit.v.frame.position.clone();
    if (p.distanceTo(subject) > 20 && !c.onFoot && !c.locked) return;
    if (
      stage === "Free" &&
      unit.crew.officers.every((a) => a.mode === "ride") &&
      !f.current
    )
      return;
    const a = c.officer ?? unit.crew.officers.find((a) => a.mode !== "ride");
    let o = a?.actor.root.getWorldPosition(new V()) ?? subject;
    const center = p.clone().lerp(o, 0.43);
    center.y = p.y + 1.02;
    const radius = Math.max(3.1, Math.min(13, p.distanceTo(o) * 0.76 + 2));
    if (
      stage === "Board" ||
      stage === "Arrival" ||
      (a?.mode === "out" && p.distanceTo(o) < 6)
    ) {
      center.copy(subject).y += 1;
      offset = new V(-1, 0, 0)
        .applyQuaternion(unit.v.frame.quaternion)
        .multiplyScalar(5.7);
      offset.y = 1.9;
    } else {
      offset = new V(-0.5, 0.38, 0.87).multiplyScalar(radius);
    }
    if (stage === "Restrain" || stage === "Apprehend")
      offset.set(-2.3, 0.34, 1.5);
    cam.position.copy(center).add(offset);
    cam.lookAt(center);
  };
  window.camera = camera;
  async function shot(i) {
    ctx.drawImage(canvas, 0, 0, output.width, output.height);
    const title = hud.field || hud.law.phase,
      info = hud.law.level
        ? "WANTED   " + hud.law.level + "/5"
        : (hud.law.files[0]?.status ?? hud.road);
    ctx.fillStyle = "#0c2029e6";
    ctx.beginPath();
    ctx.roundRect(13, 13, 205, 45, 8);
    ctx.fill();
    ctx.fillStyle = "#ffd389";
    ctx.font = "600 11px sans-serif";
    ctx.fillText("WEST ISLAND    /    " + info, 24, 30);
    ctx.fillStyle = "white";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(title, 24, 49);
    const blob = await (
      await fetch(output.toDataURL("image/jpeg", 0.925))
    ).blob();
    await fetch("http://local/" + String(i).padStart(4, "0") + ".jpg", {
      method: "POST",
      body: blob,
    });
  }
  const road = points.findIndex((p) => p.x >= 1254),
    a = points[road],
    b = points[road + 1],
    r = Math.atan2(a.x - b.x, a.z - b.z);
  const x = a.x + Math.cos(r) * 3,
    z = a.z - Math.sin(r) * 3;
  const v = f.spawnVehicle(
    [2, x, z, "#174576", r, elevation(x, z)],
    "service",
    "FIELD",
  );
  f.vehicles.push(v);
  f.leave(
    new V(x + Math.cos(r) * 1.86, elevation(x, z) + 1, z - Math.sin(r) * 1.86),
  );
  f.setYaw(r);
  for (let j = 0; j < 10; j++) tick();
  console.log("start", hud.action, x, z, r);
  input.action = true;
  const pt = (p) => (p ? [+p.x.toFixed(1), +p.z.toFixed(1)] : null);
  let last,
    started = false;
  for (let i = 0; i < 1100; i++) {
    if (i === 49) input.keys.add("KeyW");
    if (i === 68) {
      input.keys.clear();
      input.keys.add("Space");
    }
    if (
      i >= 76 &&
      i < 96 &&
      canvas.dataset.mode === "drive" &&
      +canvas.dataset.speed < 2
    ) {
      input.action = true;
      input.keys.clear();
    }
    if (i === 135) {
      input.keys.add("KeyW");
      input.keys.add("ShiftLeft");
    }
    if (mode === "bond" && f.custody.locked) {
      f.wanted.level = 4;
      if (f.custody.stage === "Detention") input.bond = true;
    }
    if (i === 195) input.keys.clear();
    if (hud.yieldNear && i > 215) input.surrender = true;
    const capture =
      mode === "film" ||
      (mode === "review" &&
        (i % 50 === 0 ||
          [
            133, 144, 152, 165, 183, 215, 223, 235, 241, 253, 277, 293, 325,
          ].includes(i)));
    tick(capture);
    if (capture) await shot(i);
    const c = f.custody;
    const row = [
      i,
      hud.action,
      canvas.dataset.mode,
      c.stage,
      hud.law.phase,
      pt(f.foot()),
      f.patrols.map((u) => [
        pt(u.v.frame.position),
        Math.round(u.v.motor.speed() * 3.6),
        +u.v.frame.rotation.y.toFixed(1),
        u.crew.officers.map((a) => (a.mode === "foot" ? pt(a.pos) : a.mode)),
      ]),
      pt(c.target),
      pt(c.aim),
      c.leg,
      hud.law.files[0]?.status,
    ];
    out.push(row);
    if (i % 15 === 0 || last !== c.stage) console.log(JSON.stringify(row));
    last = c.stage;
    if (hud.law.level) started = true;
    if (i > 20 && (!started || !hud.law.level)) break;
  }
  stop();
  return out;
};
