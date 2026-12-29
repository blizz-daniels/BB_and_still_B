// Fixed input review using the mounted West Island controller. The fixture
// stages the starting encounter and injects a pursuing unit. The world owns
// all movement, contacts, vaults, chase decisions and contest outcomes.
// Capture at 15 fps with the simulation still running at its normal step.
import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import {
  initializePhysics,
  characterFootOffset,
} from "../src/engine/physics/physics-world";
import { elevation } from "../src/gameplay/kalos/roads";
window.start = async (mode) => {
  await initializePhysics();
  let advance;
  window.requestAnimationFrame = (fn) => {
    advance = fn;
    return 1;
  };
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:704px;height:396px";
  document.body.append(canvas);
  const input = {
    keys: new Set(),
    look: 0,
    pitch: 0.09,
    paused: false,
    density: "normal",
    highGraphics: false,
    struggle: { held: false, assist: false, taps: 0, active: false },
  };
  let hud;
  const end = play(canvas, input, (data) => (hud = data));
  let time = performance.now(),
    i = 0;
  const tick = (render) => {
    window.capture = render;
    advance((time += 1000 / 15));
  };
  tick(false);
  const f = window.refs,
    V = T.Vector3;
  const x = 924.75,
    z = 4123.6,
    y = elevation(928, 4088) + 0.03;
  const point = (dx, dz) =>
    new V(x + dx, y + characterFootOffset + 0.035, z + dz);
  const out = document.createElement("canvas");
  out.width = 704;
  out.height = 396;
  const ctx = out.getContext("2d"),
    trace = [];
  let zoom = 1,
    turn = 0,
    label = "";
  window.camera = (cam) => {
    const center = f.root.position.clone();
    center.y += f.custody.paired ? 0.52 : 0.98;
    const offset = new V(2.95, 1.85, 1.94).applyAxisAngle(new V(0, 1, 0), turn);
    cam.position.copy(center).addScaledVector(offset, zoom);
    cam.far = 44;
    cam.fov = 49;
    cam.lookAt(center);
    cam.updateProjectionMatrix();
  };
  const shot = async (render) => {
    tick(render);
    const stage = f.custody.hold?.stage ?? f.custody.stage;
    const line = [
      i,
      label,
      stage,
      f.fight.rivals.size,
      f.fight.label,
      f.vault.label,
      f.balance.state,
      +(f.foot().x - x).toFixed(2),
      +(f.foot().z - z).toFixed(2),
      f.wanted.level,
      Math.round(f.custody.hold?.effort.progress ?? 0),
      f.fight.opponent?.id,
    ];
    if (i % 3 === 0 || stage !== trace.at(-1)?.[2])
      console.log(JSON.stringify(line));
    trace.push(line);
    if (render) {
      ctx.drawImage(canvas, 0, 0, out.width, out.height);
      const hudText =
        stage === "Free" ? f.vault.label || f.fight.label || label : stage;
      ctx.fillStyle = "#0d2328eb";
      ctx.beginPath();
      ctx.roundRect(14, 14, 225, 53, 10);
      ctx.fill();
      ctx.font = "bold 11px sans-serif";
      ctx.fillStyle = "#fed68b";
      ctx.fillText("KINGS OF KALA    /    WEST ISLAND", 26, 34);
      ctx.fillStyle = "white";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText(hudText, 26, 55);
      if (hud.breakFree) {
        ctx.fillStyle = "#0d2328eb";
        ctx.beginPath();
        ctx.roundRect(446, 310, 240, 65, 12);
        ctx.fill();
        ctx.fillStyle = "#ffcc81";
        ctx.font = "bold 15px sans-serif";
        ctx.fillText(
          "BREAK FREE    /    " + hud.breakFree.seconds.toFixed(1) + " s",
          462,
          338,
        );
        ctx.fillStyle = "#506066";
        ctx.fillRect(462, 349, 205, 9);
        ctx.fillStyle = "#61eac7";
        ctx.fillRect(462, 349, 2.05 * hud.breakFree.progress, 9);
      }
      await fetch("http://local/" + String(i).padStart(4, "0") + ".jpg", {
        method: "POST",
        body: await new Promise((r) => out.toBlob(r, "image/jpeg", 0.92)),
      });
    }
    i++;
  };
  const key = (code, v) => (v ? input.keys.add(code) : input.keys.delete(code));
  const scenario = mode.split("-")[1],
    render = mode.endsWith("film");
  f.leave(point(0, 0));
  f.setYaw(0);
  for (let n = 0; n < 8; n++) tick(false);
  if (scenario === "arrest" || scenario === "lose" || scenario === "miss") {
    const u = f.staff(f.reserve("Patrol", x - 4, z + 3, 0));
    u.active = true;
    u.seen = true;
    const a = u.crew.officers[0];
    f.wanted.report("service", "", f.foot(), 720, [
      { name: "Witness", quality: 0.95 },
    ]);
    f.wanted.delay = 0;
    a.mode = "foot";
    f.world.attach(a.actor.root);
    a.motor.setSeated(false, point(0, 3.9));
    a.yaw = 0;
    let elapsed = 0;
    label = "Foot pursuit";
    turn = 0.4;
    zoom = 1.21;
    for (let n = 0; n < 122; n++) {
      const stage = f.custody.hold?.stage;
      if (stage === "Struggle") elapsed++;
      input.struggle.taps =
        scenario === "arrest" && stage === "Struggle" && elapsed % 3 === 0
          ? 1
          : 0;
      key("KeyQ", scenario === "miss" && stage === "Lunge");
      key("KeyW", n < 12 || f.custody.escapes > 0);
      key("ShiftLeft", f.custody.escapes > 0);
      if (f.custody.contest) zoom = Math.max(0.91, zoom - 0.023);
      else zoom = Math.min(1.23, zoom + 0.036);
      await shot(render || (mode.endsWith("sample") && n % 10 === 0));
      if (
        f.custody.stage === "Blackout" ||
        (scenario === "miss" && n > 37) ||
        (f.custody.escapes && f.custody.grace < 0.53)
      )
        break;
    }
  }
  if (scenario === "route") {
    const others = f.life.people.filter((p) => [1, 2, 5].includes(p.id));
    const start = 1.72;
    others.forEach((p, j) =>
      Object.assign(p, {
        x: x + [0, 1.36, -1.48][j],
        z: z + [-1.03, -0.4, -0.2][j] - start,
        enabled: true,
        alarm: 0,
        yaw: Math.PI,
        pause: 30,
        talk: 0,
        anger: 3,
      }),
    );
    zoom = 1.45;
    turn = -0.25;
    label = "Approach";
    let elapsed = 0,
      active;
    for (let n = 0; n < 344; n++) {
      const t = n - 19;
      if (t === 96) {
        const u = f.staff(f.reserve("Patrol", x - 6, z + 3, 0));
        u.active = true;
        u.seen = true;
        const a = u.crew.officers[0];
        a.mode = "foot";
        f.world.attach(a.actor.root);
        a.motor.setSeated(false, point(0, 3.8));
        a.yaw = 0;
        active = a;
      }
      key("KeyJ", [2, 8, 40, 45, 71].includes(t));
      key("KeyD", t >= 39 && t <= 42);
      const hot = [...f.fight.rivals.values()].find(
        (r) => r.beat > 0.24 && r.beat < 0.43,
      );
      key("KeyL", hot && !hot.heavy);
      key("KeyQ", hot?.heavy);
      const stage = f.custody.hold?.stage;
      if (stage === "Struggle") elapsed++;
      input.struggle.taps = stage === "Struggle" && elapsed % 3 === 0 ? 1 : 0;
      const dx = f.foot().x - x,
        dz = f.foot().z - z;
      const run = t > 90 && (dz > -11.21 || f.custody.escapes);
      key("AltLeft", t < 0);
      key("KeyW", t < 0 || run);
      key("ShiftLeft", run);
      if (t > 95 && dz > -7.3 && dx > 0.2) key("KeyA", true);
      else key("KeyA", false);
      if (run && !f.vault.active && f.vault.plan(0, 4.8)) input.jump = true;
      label =
        t < 0
          ? "Walk"
          : t < 92
            ? "Grand Court"
            : f.custody.escapes
              ? "Pursuit resumes"
              : "Foot pursuit";
      const held = f.custody.paired;
      zoom = T.MathUtils.lerp(zoom, held ? 1.09 : t > 84 ? 1.7 : 1.36, 0.13);
      turn = T.MathUtils.lerp(turn, t < 84 ? -0.51 : 0.45, 0.084);
      await shot(render);
      if (active && n % 12 === 0)
        console.log(
          "cop",
          n,
          (active.pos.x - x).toFixed(2),
          (active.pos.z - z).toFixed(2),
          active.vault.label,
        );
      if (f.custody.booking || (f.custody.escapes && f.custody.grace < 0.17))
        break;
    }
  }
  end();
  const stages = trace.map((row) => row[2]);
  if (scenario === "route") {
    const counters = new Set(
      trace
        .filter((row) => row[4] === "Counter · contact")
        .map((row) => row[11]),
    );
    if (
      counters.size < 2 ||
      !trace.some((row) => row[3] >= 3) ||
      !trace.some((row) => row[5] === "Speed vault")
    )
      throw Error("Incomplete group or vault sequence");
  }
  const required = {
    route: ["Lunge", "Tackle", "Struggle", "Escape", "Free"],
    arrest: ["Lunge", "Tackle", "Struggle", "Escape", "Free"],
    lose: ["Tackle", "Struggle", "Restrain", "Busted", "Blackout"],
    miss: ["Lunge", "Miss"],
  }[scenario];
  if (!required)
    throw Error(
      "Choose review-route, review-arrest, review-lose or review-miss",
    );
  let after = -1;
  for (const stage of required) {
    after = stages.indexOf(stage, after + 1);
    if (after < 0) throw Error("Missing stage " + stage);
  }
  if (scenario === "miss" && stages.includes("Tackle"))
    throw Error("Dodged tackle made contact");
  if (
    required.includes("Escape") &&
    (!trace.at(-1)[9] || stages.includes("Busted"))
  )
    throw Error("Pursuit lost after escape");
  return trace;
};
