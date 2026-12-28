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
  grid(f.posts.at(-2), 1483, 4183);
  grid(f.posts.at(-3), 1475, 4178);
  run(14);
  for (const offence of ["hijack", "serious", "assault"])
    f.wanted.report(offence, car.id, car.motor.body.translation(), 900, [
      { name: "Witness", quality: 0.9 },
    ]);
  observedChase(f.wanted, car, 6);
  f.wanted.delay = 2;
  const fps = 15;
  let i = 0,
    exit = 0,
    onFoot = 0;
  const point = (p) => [+(p.x - 1480).toFixed(1), +(p.z - 4200).toFixed(1)];
  const pos = (v) => point(v.frame.position);
  const output = document.createElement("canvas");
  output.width = width;
  output.height = (width * 9) / 16;
  const ctx = output.getContext("2d");
  let lock = 0;
  window.camera = (cam) => {
    cam.far = 86;
    cam.fov = 48;
    cam.updateProjectionMatrix();
    const c = f.custody,
      g = car.frame.position.clone();
    const center = g.clone(),
      offset = new V();
    if (c.locked) {
      center
        .copy(f.root.getWorldPosition(new V()))
        .lerp(c.officer.actor.root.getWorldPosition(new V()), 0.4);
      center.y += 1;
      const t = (i - lock) / fps;
      offset.set(-2.9 + t * 0.59, 0.45, 0.2 + t * 0.95);
      if (c.stage === "Escort") offset.set(3.7, 1.05, 2.9);
    } else if (!f.current) {
      center.copy(f.root.getWorldPosition(new V()));
      center.y += 0.97;
      const t = i - onFoot;
      if (t < 48) {
        center.x += Math.min(t * 0.082, 3);
        offset.set(-5, 3.2, -6.9);
      } else if (t < 92) {
        center.x += 2;
        center.z += 5;
        offset.set(-6.8, 3.1, -10);
      } else {
        if (t < 112) {
          center.z += 4;
          offset.set(-4.9, 2.25, -10);
        } else {
          center.z += 1.65;
          offset.set(-5, 1.4, -3.2);
        }
      }
    } else {
      center.y += 0.77;
      if (i < 71) {
        center.z -= 5;
        offset.set(6, 7, 12);
      } else if (i < 110) {
        center.z -= 2.9;
        offset.set(-8.5, 3.25, -4.8);
      } else if (i < 156) {
        center.z += 0.6;
        offset.set(2.4, 10, -5.8);
      } else if (i < 185) {
        center.z += 5;
        offset.set(-5, 5.5, -9);
      } else if (!exit || i - exit < 12) {
        center.z += 0.4;
        offset.set(-2.5, 12.8, -4.8);
      } else {
        center.x -= 1.2;
        offset.set(-4.6, 2.45, -1.75);
      }
    }
    cam.position.copy(center).add(offset);
    cam.lookAt(center);
  };
  async function shot(r) {
    ctx.drawImage(canvas, 0, 0, width, output.height);
    const label = (x, y, text, size, color = "#fff") => {
      ctx.font = "bold " + size + "px Arial,sans-serif";
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };
    const gradient = ctx.createLinearGradient(0, 0, 0, 486);
    for (const [stop, color] of [
      [0, "#03101aba"],
      [0.18, "#07132200"],
      [0.77, "#07132200"],
      [1, "#03101ad9"],
    ])
      gradient.addColorStop(stop, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, 486);
    const gold = "#ffcb69";
    label(23, 33, "KINGS OF KALA", 16, gold);
    label(23, 50, "WEST ISLAND   /   BRIDGE APPROACH", 10);
    ctx.fillStyle = "#071822ba";
    ctx.beginPath();
    ctx.roundRect(651, 16, 193, 38, 9);
    ctx.fill();
    const badge = new Path2D("M2 5 12 1l10 4-2 11-8 7-8-7Z");
    const detail = new Path2D("m6 8 6-3 6 3-2 2-4-2-4 2Zm1 4 5-2 5 2-5 7Z");
    for (let j = 0; j < 6; j++) {
      ctx.save();
      ctx.translate(661 + j * 23, 24);
      ctx.scale(0.83, 0.83);
      ctx.fillStyle = j < r.level ? gold : "#798593";
      ctx.fill(badge);
      ctx.fillStyle = "#102329";
      ctx.fill(detail);
      ctx.restore();
    }
    label(807, 40, r.level + "/6", 15);
    const caught = r.stage !== "Free";
    const phase = caught
      ? ({
          Apprehend: "Apprehended",
          Restrain: "Handcuffing",
          Escort: "Under arrest",
        }[r.stage] ?? r.stage)
      : r.foot
        ? "Foot pursuit"
        : exit
          ? "Leaving the car"
          : i >= 156
            ? "Armoured roadblock"
            : i >= 110
              ? "Boxed in"
              : i >= 67
                ? "Ramming attempt"
                : "Vehicle pursuit";
    const accent = caught ? gold : i % 12 < 6 ? "#56d4ff" : "#ff635e";
    ctx.fillStyle = accent;
    ctx.fillRect(24, 427, 4, 37);
    label(
      38,
      438,
      caught
        ? "KALOS POLICE"
        : r.foot
          ? "CHARLES"
          : i >= 156
            ? "SWAT  /  TANK"
            : "SIX-STAR RESPONSE",
      10,
      accent,
    );
    label(38, 462, phase, 22);
    if (!r.foot) {
      label(750, 461, String(Math.round(3.6 * r.speed)).padStart(2, "0"), 32);
      label(792, 461, "KM/H", 14, gold);
    }
    const blob = await new Promise((ok) =>
      output.toBlob(ok, "image/jpeg", 0.94),
    );
    await fetch("http://local/" + String(i).padStart(4, "0") + ".jpg", {
      method: "POST",
      body: blob,
    });
  }
  for (; i < 574; i++) {
    const speed = car.motor.speed(),
      p = car.frame.position;
    input.keys.clear();
    if (f.current) {
      if (i > 32 && p.z < 4274 && i < 232 && speed < 7.7)
        input.keys.add("KeyW");
      if (p.z >= 4274 || i >= 232) {
        input.keys.add("Space");
        if (speed < 0.59 && !exit) {
          input.action = true;
          exit = i;
        }
      }
    } else if (!f.custody.locked) {
      onFoot ||= i;
      f.setYaw(i - onFoot < 34 ? 1.51 : 0);
      input.keys.add("KeyW");
      if (i - onFoot < 94) input.keys.add("ShiftLeft");
    }
    if (f.custody.locked) lock ||= i;
    const capture =
      (mode === "six-film" && i >= 25) ||
      (mode === "six-tail" && i >= 271) ||
      (mode.startsWith("six-review") &&
        [
          275, 294, 312, 329, 345, 360, 372, 385, 398, 415, 437, 458, 478, 495,
        ].includes(i));
    tick(capture, 1000 / fps);
    const a = f.patrols.filter((u) => u.active);
    const units = a.map((u) => [
      u.v.id,
      u.v.fleet,
      u.tactic,
      ...pos(u.v),
      u.crew.officers.map((o) => o.mode).join("/"),
    ]);
    const r = {
      i,
      car: pos(car),
      speed: +speed.toFixed(2),
      contacts: f.interventions,
      level: f.wanted.level,
      block: f.block?.cars.map((v) => [v.fleet, ...pos(v)]),
      units,
      foot: !f.current ? point(f.foot()) : null,
      stage: f.custody.stage,
      runners: a.flatMap((u) =>
        u.crew.officers
          .filter((o) => o.mode === "foot")
          .map((o) => point(o.actor.root.getWorldPosition(new V()))),
      ),
    };
    if (capture) await shot(r);
    results.push(r);
    if (i % 30 === 0)
      console.log(
        i,
        r.level,
        r.contacts,
        r.car.join(),
        r.speed,
        r.block?.flat().join(),
        r.stage,
        r.foot?.join(),
        units.length,
        exit,
      );
    if (lock && i > lock + 88) break;
  }
  const box = results.some(({ units, car: [x, z], contacts }) => {
    if (!contacts) return false;
    const close = units.filter((u) => Math.hypot(u[3] - x, u[4] - z) < 6);
    return (
      close.some((u) => u[4] > z + 3) &&
      close.some((u) => u[3] < x - 1.6) &&
      close.some((u) => u[3] > x + 1.6) &&
      close.some((u) => u[4] < z - 1)
    );
  });
  if (
    !box ||
    !results.some(
      (r) =>
        r.contacts >= 2 &&
        r.level === 6 &&
        r.units.length === 6 &&
        r.units.some((u) => u[1] === "Jeep") &&
        r.block?.map((v) => v[0]).join() === "SWAT,Tank",
    )
  )
    throw Error("Missing physical pursuit or containment");
  if (
    !results.some(
      (r) => r.foot && r.runners.length >= 3 && !r.block && r.stage === "Free",
    ) ||
    !["Apprehend", "Restrain", "Escort"].every((s) =>
      results.some((r) => r.stage === s),
    )
  )
    throw Error("Incomplete foot pursuit or arrest");
  input.reset = true;
  run(12);
  if (
    f.wanted.level ||
    f.block ||
    f.vehicles.some((v) => v.id.startsWith("WI-R"))
  )
    throw Error("Response survived reset");
  stop();
  return results;
};
