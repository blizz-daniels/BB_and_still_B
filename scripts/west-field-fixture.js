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
  let label = "",
    angle = 0,
    range = 1;
  window.camera = (cam) => {
    cam.far = 53;
    cam.updateProjectionMatrix();
    if (angle === 42) {
      if (mode.includes("-mix")) {
        const a = f.patrols
          .flatMap((p) => p.crew.officers)
          .find((a) => a.mode === "foot" || a.mode === "out");
        if (a && !f.current && !f.displacement) {
          const p = f.root.position.clone(),
            o = a.actor.root.getWorldPosition(new V()),
            c = p.clone().lerp(o, 0.42);
          c.y += 1;
          const d = Math.min(14, 3 + p.distanceTo(o) * 0.72);
          cam.position.copy(c).add(new V(-0.49, 0.4, 0.87).multiplyScalar(d));
          cam.lookAt(c);
        }
      }
      return;
    }
    const p = f.root.getWorldPosition(new V());
    p.y += 0.95;
    const offset = new V(3.25, 1.04, 2.35)
      .applyAxisAngle(new V(0, 1, 0), angle)
      .multiplyScalar(range);
    cam.position.copy(p).add(offset);
    cam.lookAt(p);
  };
  async function shot(i) {
    ctx.drawImage(canvas, 0, 0, output.width, output.height);
    const title = label || hud.field || hud.law.phase,
      info = hud.law.level
        ? "WANTED   " + hud.law.level + "/5"
        : (hud.law.files[0]?.status ?? hud.road);
    ctx.fillStyle = "#0c2029e6";
    ctx.beginPath();
    ctx.roundRect(13, 13, mode.includes("-gear") ? 332 : 205, 45, 8);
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
  const x = 912.5,
    z = 4133,
    ground = elevation(928, 4088) + 0.03;
  const point = (d = 0, u = 0) => new V(x + u, ground, z - d);
  f.leave(point().add(new V(0, 1, 0)));
  f.setYaw(0);
  const held = (key, on) => (on ? input.keys.add(key) : input.keys.delete(key));
  const art = (p, w, h, d, color, solid = true) => {
    const obj = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color }),
    );
    obj.position.copy(p);
    obj.castShadow = obj.receiveShadow = true;
    f.world.add(obj);
    if (solid) f.physics.addBox(p, { x: w, y: h, z: d }, obj.quaternion);
  };
  const hurdle = (dist, h, d, tint, width = 4, base = 0) => {
    const put = (y, w, height, depth, color, u = 0, solid = false) =>
      art(
        point(dist, u).add(new V(0, y + base, 0)),
        w,
        height,
        depth,
        color,
        solid,
      );
    put(h * 0.5, width, h, d, tint, 0, true);
    put(h - 0.075, width + 0.03, 0.12, d + 0.03, 0xffbf44);
    for (let i = -width / 2 + 0.18; i < width / 2; i += 0.47)
      put(h * 0.5, 0.048, h + 0.03, d + 0.05, 0x26373c, i);
    put(h * 0.28, width + 0.05, 0.095, d + 0.04, 0xe5ded1);
  };
  const scenario = mode.split("-")[1],
    film = mode.endsWith("film");
  async function save(i, info) {
    const data = [i, label, ...info];
    out.push(data);
    if (i % 5 === 0 || out.at(-2)?.[1] !== label)
      console.log(JSON.stringify(data));
    if (window.capture) await shot(i);
  }
  if (scenario === "vault") {
    hurdle(4, 0.88, 0.27, 0xd56636);
    hurdle(9, 1.65, 0.18, 0x477b79);
    hurdle(14.7, 2.04, 4, 0x405572);
    hurdle(21.3, 2.04, 5.4, 0x405572);
    for (let j = 0; j < 10; j++) tick();
    f.wanted.report("service", "", f.foot(), 720, [
      { name: "Witness", quality: 0.92 },
    ]);
    let unit;
    for (let j = 0; j < 150; j++) {
      tick();
      if (f.patrols[0] && !unit) {
        unit = f.patrols[0];
        unit.v.motor.parkAt(point(-2.6, -1.94).add(new V(0, 0.68, 0)), 0);
      }
      if (unit?.crew.officers.some((a) => a.mode === "out" && a.time >= 2.65))
        break;
    }
    let hang = 0,
      leapt = false,
      air = 0;
    for (let i = 0; i < 136; i++) {
      let dist = z - f.foot().z,
        a = unit?.crew.officers.find((a) => a.mode === "foot");
      held("KeyW", dist < 26);
      held("ShiftLeft", true);
      if (f.vault.hanging) {
        hang++;
        held("KeyD", hang > 3 && hang < 10);
        input.jump = hang === 12;
      } else if (!f.vault.active) {
        if (dist < 13 && f.vault.plan(0, 5)) input.jump = true;
        if (dist > 15.97 && dist < 17 && !leapt) {
          input.jump = leapt = true;
        }
      }
      range = dist < 12 ? 1.48 : 1.1;
      angle = dist < 10 ? 0.56 : -1.98;
      tick(film || i % 6 === 0);
      label =
        f.vault.label ||
        (!f.physics.primary.isGrounded
          ? "Leap"
          : dist < 26
            ? "Sprint"
            : "Stand");
      if (a?.vault.active && !f.vault.active)
        label = "Patrol · " + a.vault.label;
      await save(i, [
        +dist.toFixed(2),
        +(f.foot().y - ground).toFixed(2),
        a && +(z - a.pos.z).toFixed(1),
        a?.vault.label,
        f.custody.stage,
      ]);
      if (dist > 25.9 && ++air > 13) break;
    }
  }
  if (scenario === "mix") {
    const n = points.findIndex((p) => p.x >= 1254),
      a = points[n],
      b = points[n + 1],
      r = Math.atan2(a.x - b.x, a.z - b.z);
    const fwd = new V(-Math.sin(r), 0, -Math.cos(r)),
      right = new V(Math.cos(r), 0, -Math.sin(r));
    const center = new V(a.x, 0, a.z).addScaledVector(right, 3);
    center.y = elevation(center.x, center.z);
    const mark = (d = 0, u = 0) =>
      center
        .clone()
        .addScaledVector(right, 1.86 + u)
        .addScaledVector(fwd, d);
    const parked = f.spawnVehicle(
      [2, center.x, center.z, "#946032", r, center.y],
      "service",
      "DEMO",
    );
    f.vehicles.push(parked);
    f.leave(mark(-7.7).add(new V(0, 1, 0)));
    f.setYaw(r);
    const barrier = mark(-3.65);
    const q = new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), r);
    function rail(y, w, h, d, tint, hit = false) {
      const m = new T.Mesh(
        new T.BoxGeometry(w, h, d),
        new T.MeshStandardMaterial({ color: tint }),
      );
      m.position.copy(barrier);
      m.position.y += y;
      m.quaternion.copy(q);
      m.castShadow = true;
      f.world.add(m);
      if (hit) f.physics.addBox(m.position, { x: w, y: h, z: d }, q);
    }
    rail(0.41, 2.45, 0.82, 0.25, 0xb65020, true);
    rail(0.7, 2.46, 0.12, 0.27, 0xffe6ae);
    rail(0.11, 2.46, 0.14, 0.26, 0x272d34);
    for (let i = 0; i < 10; i++) tick();
    const other = f.life.people.find(
      (p) => p.aboard < 0 && p.id % 4 === 1 && p.role === "walk",
    );
    const at = mark(-6.15, 0.27);
    Object.assign(other, {
      x: at.x,
      z: at.z,
      enabled: true,
      yaw: r + Math.PI,
      pause: 12,
      talk: 0,
      alarm: 0,
      tier: 0,
    });
    for (let i = 0; i < 3; i++) tick();
    let enter = -1,
      drive = -1,
      leave = -1,
      run = -1;
    for (let i = 0; i < 320; i++) {
      const here = f.foot(),
        dist = here.clone().sub(center).dot(fwd);
      const c = f.custody;
      input.keys.clear();
      if (enter < 0) {
        held("KeyW", i < 3 || (i >= 15 && dist < -0.73));
        held("KeyJ", i === 5);
        if (i >= 15 && dist < -3.4 && !f.vault.active && f.vault.plan(r, 3))
          input.jump = true;
        if (i > 15 && dist >= -0.73 && !f.vault.active) {
          input.action = true;
          enter = i;
        }
        if (i > 52 && dist < -1) break;
      } else if (drive < 0 && canvas.dataset.mode === "drive") {
        drive = i;
      }
      if (drive >= 0 && leave < 0) {
        held("KeyW", i - drive < 13);
        if (i - drive >= 13) {
          held("Space", true);
          if (+canvas.dataset.speed < 2) {
            input.action = true;
            leave = i;
          }
        }
      }
      if (leave > 0 && canvas.dataset.mode === "foot" && run < 0) run = i;
      if (run >= 0 && i - run < 22) {
        held("KeyW", true);
        held("ShiftLeft", true);
      }
      if (hud.yieldNear && run > 0 && i - run > 22) input.surrender = true;
      angle = enter < 0 ? r + 0.32 : 42;
      range = 1.1;
      if (c.locked) {
        angle = f.root.rotation.y + 0.7;
        range = 0.86;
      }
      tick(film || i % 14 === 0);
      label = c.locked
        ? c.stage
        : f.vault.label ||
          f.fight.label ||
          hud.field ||
          (canvas.dataset.mode === "drive"
            ? "Pursuit"
            : hud.action === "Greet"
              ? "On foot"
              : hud.action);
      await save(i, [
        dist.toFixed(1),
        canvas.dataset.mode,
        hud.law.level,
        hud.action,
        c.stage,
        enter,
        drive,
        leave,
        run,
      ]);
      if (c.stage === "Escort" && c.time > 1.15) break;
    }
  }
  if (scenario === "fight") {
    for (let i = 0; i < 8; i++) tick();
    const other = f.life.people.find(
      (p) => p.aboard < 0 && p.id % 4 === 1 && p.role === "walk",
    );
    Object.assign(other, {
      enabled: true,
      x,
      z: z - 1,
      yaw: Math.PI,
      pause: 18,
      talk: 0,
      alarm: 0,
    });
    for (let i = 0; i < 4; i++) tick();
    angle = 0.34;
    range = 0.84;
    for (let i = 0; i < 155; i++) {
      held("KeyJ", [4, 7, 11, 27, 43, 53, 57].includes(i));
      held("KeyL", i >= 15 && i < 27);
      held("KeyQ", i === 40);
      held("KeyA", i >= 45 && i < 47);
      held("KeyK", i >= 58 && i < 63);
      if (i > 61) {
        range = 1.24;
        angle = 0.8;
      }
      tick(film || i % 7 === 0);
      const down = f.life.crowd.states.get(other.id)?.fall;
      label = f.fight.label || down?.state || "Grand Court";
      await save(i, [
        +(other.x - f.foot().x).toFixed(2),
        +(f.foot().z - other.z).toFixed(2),
        f.fight.combo.move,
        f.fight.opponent?.id,
        down?.state,
        hud.law.level,
      ]);
      if (f.custody.locked || (i > 103 && !down && hud.law.level)) break;
    }
  }
  if (scenario === "gear") {
    const car = f.spawnVehicle(
      [2, x, 4124, "#2b6488", 0, ground],
      "service",
      "DEMO",
    );
    f.vehicles.push(car);
    input.pitch = 0.042;
    for (let j = 0; j < 9; j++) tick();
    let i = 0;
    for (const slot of [0, 1, 2, 3, 4, 5, 6, 8, 9, 7, -1]) {
      const frames =
        slot === -1
          ? 9
          : slot === 4
            ? 24
            : slot === 7
              ? 21
              : slot === 8
                ? 21
                : slot >= 5
                  ? 18
                  : 14;
      for (let j = 0; j < frames; j++) {
        input.keys.clear();
        if (j === 0)
          input.keys.add(slot < 0 ? "KeyX" : "Digit" + ((slot + 1) % 10));
        held("KeyZ", slot >= 3 && j >= 4 && j < frames - 2);
        held(
          "KeyJ",
          slot < 3 && slot >= 0
            ? j === 8
            : slot > 2 &&
                j >= 8 &&
                j < (slot === 4 ? 15 : slot === 8 ? 15 : slot === 5 ? 13 : 10),
        );
        held("KeyN", (slot === 4 && j === 17) || (slot === 8 && j === 19));
        held("KeyD", slot === 1 && j <= 5);
        held("KeyA", slot === 2 && j <= 5);
        held("KeyW", slot === 3 && j < 6);
        held("ShiftLeft", slot === 3 && j < 5);
        angle = slot >= 3 && j >= 8 && j < frames - 2 ? 42 : 0.13;
        range = slot < 0 ? 1 : 0.77;
        tick(film || i % 8 === 0);
        const gear = f.gear;
        label = f.custody.locked
          ? f.custody.stage
          : gear.item
            ? gear.item.name + " · " + gear.status + " · " + gear.energy + "%"
            : "Holstered";
        await save(i, [
          slot,
          gear.fx.length,
          gear.emp.size,
          gear.mist.length,
          f.custody.stage,
        ]);
        i++;
      }
    }
  }
  stop();
  return out;
};
