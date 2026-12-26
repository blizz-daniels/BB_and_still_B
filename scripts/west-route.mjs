import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { vehicleYaw } from "../src/gameplay/vehicles/vehicle-physics";
import { networks } from "../src/gameplay/kalos/roads";
// Development build only. No position writes or changes to world state.
// Each frame samples input at 15 Hz. Look ahead along the Marina road
// polyline and use the normal wheel, throttle and brake controls.
window.captureRoute = async (draw, trafficOnly) => {
  const width = 832;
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
    pitch: 0,
    paused: false,
    highGraphics: true,
    density: "busy",
  };
  let hud;
  const stop = play(canvas, input, (h) => (hud = h));
  let t = performance.now(),
    start = t;
  function tick(capture = false, dt = 1000 / 60) {
    window.capture = capture;
    step((t += dt));
  }
  async function snap(take) {
    const data = canvas.toDataURL("image/jpeg", 0.965);
    console.log(
      [
        take,
        canvas.dataset.x,
        canvas.dataset.y,
        canvas.dataset.z,
        hud.action,
        Math.round(performance.now() - start),
        window.refs.renderer.info.render.triangles,
      ].join(" "),
    );
    await fetch("http://capture.invalid/" + take + ".jpg", {
      method: "POST",
      body: await (await fetch(data)).blob(),
    });
  }
  tick();

  const route = [
    [930.67, 4121],
    [930.67, 4133],
    [930, 4136],
    [927.8, 4139],
    [924, 4141],
    [919, 4141.4],
    ...networks
      .find((x) => x.name === "Marina Drive")
      .v.slice()
      .reverse()
      .slice(2)
      .map(([x, z]) => [x, z - 2.12]),
  ];
  let way = [];
  for (let i = 1; i < route.length; i++) {
    let [a, b] = route[i - 1],
      [x, z] = route[i],
      n = Math.ceil(Math.hypot(x - a, z - b));
    for (let j = 0; j < n; j++)
      way.push([a + ((x - a) * j) / n, b + ((z - b) * j) / n]);
  }
  let next = 0,
    turn = 0,
    data = [],
    park = 0;
  const keys = input.keys;
  const end = 1043;
  let second = 0,
    unload = 0,
    pick = 0,
    leave = 0,
    greeted = 0,
    enter = 0;
  for (let i = 0; i <= end; i++) {
    const j = i - 274;
    const f = window.refs,
      car = f.current;
    const capture = trafficOnly
      ? i >= 427 && i <= 451
      : draw &&
        ((i >= 27 && i <= 84) ||
          (i >= 116 && i <= 166) ||
          (i >= 181 && i <= 224) ||
          (i >= 240 && i <= 295) ||
          (i >= 353 && i <= 380) ||
          (i >= 427 && i <= 451) ||
          (i >= 815 && i <= 842) ||
          (i >= 861 && i <= 974) ||
          (i >= 988 && i <= 1043));
    keys.clear();
    const walk = (x, z) => {
      const p = f.foot(),
        dx = x - p.x,
        dz = z - p.z,
        q = Math.atan2(-dx, -dz) - f.yaw;
      if (Math.hypot(dx, dz) > 0.22) {
        input.look = Math.atan2(Math.sin(q), Math.cos(q));
        keys.add("KeyW");
        return true;
      }
    };
    if (i < 59) walk(935.58, 4114.64);
    else if (i < 84) {
      if (!greeted && hud.action === "Greet") {
        input.action = true;
        greeted = i;
      }
    } else if (i < 136) walk(928.65, 4120);
    else if (!enter && hud.action === "Enter") {
      input.action = true;
      enter = i;
    }
    if (enter && !pick && hud.passenger === "Pick up") {
      input.passenger = true;
      pick = i;
    }
    if (
      pick &&
      !second &&
      hud.rearPassenger === "Rear pickup" &&
      canvas.dataset.passenger === "seated"
    ) {
      second = i;
      input.rearPassenger = true;
    }
    if (
      park &&
      !unload &&
      i > park + 35 &&
      canvas.dataset.passenger === "none"
    ) {
      unload = i;
      input.rearPassenger = true;
    }
    if (
      park &&
      i > park + 78 &&
      !leave &&
      canvas.dataset.passenger === "none"
    ) {
      input.action = true;
      leave = i;
    }
    let s = 0;
    if (j >= 0 && car && canvas.dataset.mode === "drive") {
      const m = car.motor,
        b = m.body,
        pos = b.translation();
      s = m.speed();
      let best = 999;
      for (let k = next; k < Math.min(way.length, next + 34); k++) {
        let [x, z] = way[k],
          d = Math.hypot(x - pos.x, z - pos.z);
        if (d < best) {
          best = d;
          next = k;
        }
      }
      let aim = way[Math.min(way.length - 1, next + Math.round(4 + s * 0.53))];
      aim = [
        aim[0],
        aim[1] - 2.6 * Math.min(1, Math.max(0, (812 - aim[0]) / 15)),
      ];
      let q = Math.atan2(pos.x - aim[0], pos.z - aim[1]) - vehicleYaw(b);
      let error = Math.atan2(Math.sin(q), Math.cos(q)),
        angular = b.angvel().y;
      let u = (error - angular * (0.19 + s * 0.004)) * (s < 10 ? 3 : 2.65);
      turn += Math.min(1, Math.max(-1, u));
      if (Math.abs(turn) > 0.5) {
        keys.add(turn > 0 ? "KeyA" : "KeyD");
        turn -= Math.sign(turn);
      }
      let goal =
        next < 35
          ? 6.15
          : pos.x > 820
            ? 9
            : Math.min(7, Math.sqrt(Math.max(0, pos.x - 786.7) * 5));
      // Ease off after the turn to leave room for the moving queue.
      if (j < 421 && next >= 35) goal = Math.min(goal, 5.2);
      if (j < 421 && pos.x < 882)
        goal = Math.min(goal, Math.sqrt(Math.max(0, pos.x - 859.4) * 4.5));
      if (s < goal) keys.add("KeyW");
      if ((pos.x < 860 && j < 421) || s > goal + 0.7 || pos.x < 787.7)
        keys.add("Space");
      if (pos.x < 788.7 && s < 0.25 && !park) {
        park = i;
        input.passenger = true;
      }
    }
    if (park && !car) {
      let pos = f.foot(),
        dx = 786.64 - pos.x,
        dz = 4128.62 - pos.z;
      const q = Math.atan2(-dx, -dz) - f.yaw;
      if (Math.hypot(dx, dz) > 0.25) {
        input.look = Math.atan2(Math.sin(q), Math.cos(q));
        keys.add("KeyW");
      }
      if (
        !keys.has("KeyW") &&
        hud.action === "Buy" &&
        +canvas.dataset.items === 0 &&
        Math.hypot(dx, dz) < 0.26
      )
        input.action = true;
    }
    // camera
    window.camera = (cam) => {
      const char = f.root.getWorldPosition(new T.Vector3());
      if (i >= 49 && i < 85) {
        cam.position.set(933.65, 1.83, 4112.86);
        cam.lookAt(935.7, 1.45, 4114.45);
        return;
      }
      if (i < 136) {
        cam.position.set(char.x - 2.3, 2.1, char.z - 2.4);
        if (i >= 44 && i <= 48) cam.position.set(934.7, 1.85, 4118.4);
        cam.lookAt(char.x + (i >= 44 && i <= 48 ? 0.9 : 0), 1.18, char.z);
        return;
      }
      if (i < 169) {
        cam.position.set(926.7, 1.8, 4123.7);
        cam.lookAt(929.55, 1.15, 4121);
        return;
      }
      if (i >= 230 && j < 25) {
        cam.position.set(936.38, 2.08, 4117.41);
        cam.lookAt(932.46, 1.1, 4119.95);
        return;
      }
      if (j < 25) {
        cam.position.set(935.9, 1.94, 4123.1);
        cam.lookAt(932.6, 1.18, 4121);
        return;
      }
      if (j <= 46) return;
      let p = window.refs.current?.motor.body.translation() ?? f.foot();
      const shot = (x, y, z, a, b, c) => {
        cam.position.set(x, y, z);
        cam.lookAt(a, b, c);
      };
      if (j >= 73 && j <= 125)
        shot(
          918 + (j - 73) * 0.088,
          5.4 + (j - 73) * 0.033,
          4149,
          p.x,
          1.4,
          p.z,
        );
      if (j >= 151 && j <= 191)
        shot(p.x + 6, 3.35, p.z + 4.2, p.x - 3, 1.2, p.z);

      if (j > 500 && j < 583)
        shot(p.x + 5, 3.6, p.z + 6.6, p.x - 1, 1.25, p.z - 2);
      if (park && i < park + 79)
        shot(p.x - 2.8, 3.85, p.z + 4.2, p.x + 0.5, 0.99, p.z + 1.3);
      if (park && i >= park + 79 && i < park + 120)
        shot(p.x - 3.4, 2.05, p.z - 4.1, p.x, 1.16, p.z - 1.05);
      if (park && i >= park + 114)
        shot(783.9 + (i - 999) * 0.007, 1.64, 4129.45, 786.84, 1.28, 4128.03);
    };
    tick(capture, 1000 / 15);
    const g = window.refs,
      pt = g.current ? g.current.motor.body.translation() : g.foot();
    const v = [
      i,
      pt.x,
      pt.z,
      pt.y,
      s,
      next,
      canvas.dataset.mode,
      hud.action,
      hud.hint,
      canvas.dataset.passenger,
      hud.passenger,
      canvas.dataset.motion,
      canvas.dataset.rearPassenger,
      hud.rearPassenger,
      canvas.dataset.gesture,
      canvas.dataset.items,
    ];
    if (j % 15 === 0)
      console.log(
        v.map((k) => (typeof k === "number" ? +k.toFixed(2) : k)).join(" "),
      );
    data.push(v);
    if (capture) await snap("v" + String(i).padStart(4, "0"));
  }
  console.log(
    JSON.stringify({ enter, greeted, pick, second, park, unload, leave }),
  );
  stop();
  return data;
};
