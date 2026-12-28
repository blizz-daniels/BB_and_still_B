import { observedChase } from "./pursuit-setup";
// Stage the starting grid and reports, then use driving and movement inputs only.
// The replay camera and status overlay live exclusively in this test bundle.
import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";

import { elevation } from "../src/gameplay/kalos/roads";
window.start = async (mode) => {
  const width = 864;
  await initializePhysics();
  let step;
  window.requestAnimationFrame = (fn) => {
    step = fn;
    return 1;
  };
  const canvas = document.createElement("canvas");
  canvas.style.cssText =
    "width:" + width + "px;height:" + Math.round((width * 9) / 16) + "px";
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
  const results = [];
  function run(n) {
    for (let i = 0; i < n; i++) tick(false, 1000 / 20);
  }
  run(6);
  input.action = true;
  run(107);
  const car = f.current;
  function grid(v, x, z) {
    if (!v.motor.parkAt({ x, z, y: elevation(x, z) + 0.65 }, Math.PI))
      throw Error("grid " + v.id);
  }
  grid(car, 1479, 4197);
  grid(f.posts.at(-1), 1478.4, 4186);

  run(14);
  for (const offence of ["hijack", "serious", "assault"])
    f.wanted.report(offence, car.id, car.motor.body.translation(), 900, [
      { name: "Witness", quality: 0.9 },
    ]);
  const levels = observedChase(f.wanted, car, 6);
  f.wanted.delay = 2;
  const fps = 15;
  let i = 0,
    exit = 0;
  const point = (p) => [+(p.x - 1480).toFixed(1), +(p.z - 4200).toFixed(1)];
  const pos = (v) => point(v.frame.position);
  const output = document.createElement("canvas");
  output.width = width;
  output.height = (width * 9) / 16;
  const ctx = output.getContext("2d");
  window.camera = (cam) => {
    cam.far = 120;
    cam.fov = 47;
    cam.updateProjectionMatrix();
    const tank = f.block?.cars.find((v) => v.cannon);
    const center = car.frame.position.clone(),
      offset = new V();
    center.y += 0.88;
    if (i < 61 || !tank) {
      center.z -= 3.5;
      offset.set(5, 4.45, -9);
    } else if (i < 94) {
      center.copy(tank.frame.position);
      center.y += 1.55;
      center.x -= 1.9;
      offset.set(-7 + (i - 61) * 0.14, 3.65, -12.6);
    } else if (i < 106) {
      center.z += 6;
      offset.set(-5, 3.6, -11.5);
    } else if (i < 134) {
      offset.set(-6, 2.72, 4.45);
    } else {
      center.x -= 1.25;
      offset.set(-5.65, 1.7, 2.5);
    }
    cam.position.copy(center).add(offset);
    cam.lookAt(center);
  };
  async function shot(r) {
    ctx.drawImage(canvas, 0, 0, width, output.height);
    const label = (x, y, str, size, color = "white") => {
      ctx.font = "bold " + size + "px Arial,sans-serif";
      ctx.fillStyle = color;
      ctx.fillText(str, x, y);
    };
    const gradient = ctx.createLinearGradient(0, 0, 0, 486);
    for (const [stop, color] of [
      [0, "#03101acb"],
      [0.2, "#07132200"],
      [0.75, "#07132200"],
      [1, "#03101aef"],
    ])
      gradient.addColorStop(stop, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, 486);
    label(23, 34, "KINGS OF KALA", 17, "#ffce77");
    label(23, 52, "WEST ISLAND   /   BRIDGE APPROACH", 10);
    const badge = new Path2D("M2 5 12 1l10 4-2 11-8 7-8-7Z"),
      detail = new Path2D("m6 8 6-3 6 3-2 2-4-2-4 2Zm1 4 5-2 5 2-5 7Z");
    for (let j = 0; j < 6; j++) {
      ctx.save();
      ctx.translate(666 + j * 23, 20);
      ctx.scale(0.83, 0.83);
      ctx.fillStyle = j < r.level ? "#ffcb69" : "#798593";
      ctx.fill(badge);
      ctx.fillStyle = "#102329";
      ctx.fill(detail);
      ctx.restore();
    }
    label(810, 36, r.level + "/6", 15);
    const cyan = "#7cfaff",
      accent = r.wreck ? "#ff996d" : cyan;
    ctx.fillStyle = accent;
    ctx.fillRect(24, 421, 4, 41);
    label(38, 432, r.wreck ? "POWER LOST" : "SIX-STAR RESPONSE", 11, accent);
    label(
      38,
      459,
      r.exit
        ? "Leaving the wreck"
        : r.wreck
          ? "Vehicle destroyed"
          : f.pulse.warning || "Armoured roadblock",
      23,
    );
    if (!r.exit) {
      label(750, 460, String(Math.round(r.v * 3.6)).padStart(2, "0"), 32);
      label(792, 460, "KM/H", 14, accent);
    }
    const blob = await new Promise((ok) =>
      output.toBlob(ok, "image/jpeg", 0.94),
    );
    await fetch("http://local/" + String(i).padStart(4, "0") + ".jpg", {
      method: "POST",
      body: blob,
    });
  }

  console.log("levels", levels.join());
  let wreck = 0;
  for (; i < 270; i++) {
    const v = car.motor.speed();
    input.keys.clear();
    if (f.current) {
      if (i > 32 && v < 8.4) input.keys.add("KeyW");
      if (mode === "emp-dodge" && i >= 90 && i < 101) input.keys.add("KeyD");
      if (mode === "emp-stop" && i > 68) {
        input.keys.clear();
        input.keys.add("Space");
      }
      if (wreck && i - wreck > 27 && v < 0.55 && !exit) {
        input.action = true;
        exit = i;
      }
    }
    const capture =
      (mode === "emp-film" && i >= 38) ||
      (mode === "emp-review" &&
        [
          50, 63, 74, 84, 90, 93, 97, 102, 106, 108, 113, 122, 132, 147, 161,
        ].includes(i));
    tick(capture, 1000 / fps);
    const tank = f.block?.cars.find((v) => v.cannon);
    if (car.wrecked) wreck ||= i;
    const r = {
      i,
      v: +v.toFixed(1),
      car: pos(car),
      tank: tank && pos(tank),
      flying: f.pulse.flying,
      charge: +f.pulse.charge.toFixed(1),
      shots: f.pulse.shots,
      contacts: f.interventions,
      level: f.wanted.level,
      wreck,
      exit,
      foot: !f.current,
    };
    if (i % 15 === 0 || i === wreck || (r.flying && !results.at(-1)?.flying))
      console.log(JSON.stringify(r));
    if (capture) await shot(r);
    results.push(r);
    if (!f.current) break;
    if ((mode === "emp-dodge" || mode === "emp-stop") && i === 136) break;
  }
  if (!results.some((r) => r.charge > 0.4)) throw Error("No acquisition");
  if (mode === "emp-dodge") {
    if (!f.pulse.shots || wreck || f.pulse.flying) throw Error("Failed dodge");
  } else if (mode === "emp-stop") {
    if (f.pulse.shots || wreck || f.pulse.charge)
      throw Error("Lock on stopped car");
  } else if (
    !wreck ||
    !exit ||
    f.current ||
    car.condition.parts.engine !== 1 ||
    car.motor.speed() > 0.65
  )
    throw Error("Failed EMP stop or exit");
  input.reset = true;
  run(12);
  if (f.block || f.pulse.shots || car.wrecked || car.condition.parts.engine)
    throw Error("Reset");
  stop();
  return results;
};
