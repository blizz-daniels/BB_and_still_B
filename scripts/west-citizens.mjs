import { elevation } from "../src/gameplay/kalos/roads";
import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";

window.start = async (mode, width = "960", ...args) => {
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
    highGraphics: false,
    density: "normal",
  };
  let hud;
  const stop = play(canvas, input, (h) => (hud = h));
  let t = performance.now(),
    start = t;
  function tick(capture = false, dt = 1000 / 60) {
    window.capture = capture;
    step((t += dt));
  }
  const output = document.createElement("canvas");
  output.width = 1280;
  output.height = 720;
  const ctx = output.getContext("2d");
  async function snap(take) {
    ctx.drawImage(canvas, 0, 0, 1280, 720);
    const i = Number(take.split("-")[1]);
    const active = [...f.life.people, ...f.life.drivers].filter(
      (p) => p.enabled && p.brain.remaining > 0,
    );
    const count = (action) =>
      active.filter((p) => p.brain.action === action).length;
    if (mode !== "junction" && !mode.startsWith("weather")) {
      ctx.fillStyle = "#071820e6";
      ctx.fillRect(24, 594, 795, 102);
      ctx.fillStyle = "#49e6b4";
      ctx.fillRect(24, 594, 5, 102);
      ctx.font = "bold 19px sans-serif";
      ctx.fillText(
        "WEST ISLAND    /    KALOS GRAND                                     KOK",
        48,
        625,
      );
      ctx.fillStyle = "white";
      ctx.font = "bold 25px sans-serif";
      ctx.fillText(
        mode === "ride"
          ? ({
              foot: "On foot",
              boarding: i < 70 ? "Getting in" : "Getting out",
              drive: "Driving",
            }[canvas.dataset.mode] ?? canvas.dataset.mode) +
              "    /    " +
              canvas.dataset.residents +
              " pedestrians    /    " +
              canvas.dataset.traffic +
              " vehicles"
          : i < 38
            ? "Grand Court  •  Afternoon traffic"
            : i < 43
              ? "Pulse fired  •  Grand Court"
              : "Escaping  " +
                count("escape") +
                "     Watching  " +
                count("watch") +
                "     Yielding  " +
                count("yield") +
                "     Recovering  " +
                count("recover"),
        48,
        669,
      );
    }
    const data = output.toDataURL("image/jpeg", 0.965);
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
    await fetch("http://local/" + take + ".jpg", {
      method: "POST",
      body: await (await fetch(data)).blob(),
    });
  }
  tick();
  const f = window.refs,
    { balance: b, root, impactActor, leave } = f;
  const V = T.Vector3;
  const props = f.life.props,
    world = f.physics.world,
    car = f.vehicles[0],
    body = car.motor.body;
  function run(n) {
    for (let i = 0; i < n; i++) tick(false, 1000 / 30);
  }
  run(15);
  if (mode === "junction") {
    const x = 1087, z = 3742, y = elevation(x,z);
    leave(new V(x+10,y+1.46,z+11));
    window.camera = (cam) => {
      cam.position.set(x+10,y+21,z+16);
      cam.lookAt(x,y,z);
      cam.far = 100;
      cam.updateProjectionMatrix();
    };
    const inTurn = () => f.life.drivers.find(c=>c.changingRoad && Math.hypot(c.x-x,c.z-z)<16);
    for(let i=0;i<900 && !inTurn();i++)run(1);
    const car = inTurn();
    if (!car) throw Error("No transfer observed");
    console.log("Entering",car.id,car.route);
    for(let i=0;i<60;i++){
      run(2);
      const show = !args.length || args.includes(String(i));
      tick(show);
      if(show) await snap("junction-"+i);
    }
    console.log("Leaving",car.id,car.route);
    stop();
    return;
  }
  if (mode.startsWith("weather")) {
    input.weather = "storm";
    input.action = true;
    run(275);
    if (canvas.dataset.mode !== "drive") throw Error("Not driving");
    const x = 884.5,
      z = 3428,
      yaw = -2.99,
      speed = 22;
    body.setTranslation(new V(x, elevation(x, z) + 0.53, z), true);
    body.setRotation(
      new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), yaw),
      true,
    );
    body.setAngvel(new V(), true);
    body.setLinvel(
      new V(-Math.sin(yaw) * speed, 0, -Math.cos(yaw) * speed),
      true,
    );
    const h = car.motor.telemetry;
    for (const w of h.wheels) w.omega = speed / w.radius;
    h.gear = 3;
    f.setYaw(yaw);
    window.camera = (cam) => {
      const v = car.frame.position,
        a = new T.Quaternion().copy(body.rotation());
      cam.position.copy(new V(2.45, 1.24, 5.35).applyQuaternion(a).add(v));
      cam.lookAt(new V(0, 0.64, -0.62).applyQuaternion(a).add(v));
      cam.far = 115;
      cam.updateProjectionMatrix();
    };
    for (let i = 0; i < 62; i++) {
      input.keys.clear();
      if (i >= 21 && i < 39) input.keys.add("Space");
      if (i >= 25 && i < 39) input.keys.add("KeyA");
      if (i < 21 || i >= 40) input.keys.add("KeyW");
      const show = mode === "weather" || [4, 25, 34, 45, 59].includes(i);
      for (let j = 0; j < 5; j++) tick(show && j === 4);
      if (show) {
        console.log(
          i,
          canvas.dataset.weather,
          Math.round(car.motor.speed() * 3.6),
          h.wheels.map((w) => w.surface).join(),
          Math.round(h.slip * 57.3),
        );
        await snap("weather-" + i);
      }
    }
    stop();
    return;
  }
  if (mode === "ride") {
    const phases = [];
    for (let i = 0; i < 144; i++) {
      input.keys.clear();
      if (i === 10 || i === 92) input.action = true;
      if (i >= 58 && i < 68) input.keys.add("KeyW");
      if (i >= 68 && i < 91) input.keys.add("Space");
      run(2);
      tick(true, 1000 / 60);
      const state = canvas.dataset.mode;
      if (phases.at(-1) !== state) {
        phases.push(state);
        console.log("phase", state, i);
      }
      await snap("ride-" + i);
    }
    stop();
    if (phases.join() !== "foot,boarding,drive,boarding,foot")
      throw Error(phases.join());
    return;
  }
  if (mode === "boarding") {
    const check = (mode) => {
      console.log("control", mode, canvas.dataset.mode, hud.action);
      if (canvas.dataset.mode !== mode) throw Error("Expected " + mode);
    };
    check("foot");
    input.action = true;
    run(150);
    check("drive");
    input.keys.add("KeyW");
    run(20);
    input.keys.clear();
    input.keys.add("Space");
    run(80);
    input.keys.clear();
    input.action = true;
    run(160);
    check("foot");
    stop();
    return;
  }
  const x = 927,
    z = 4132;
  leave(new V(x, 1.46, z));
  f.setYaw(0);
  run(28);
  console.log(
    "start",
    f.foot().toArray(),
    f.life.drivers
      .filter((c) => c.enabled && Math.hypot(c.x - x, c.z - z) < 28)
      .map((c) => [c.id, c.x, c.z]),
  );
  window.camera = (cam) => {
    cam.position.set(x - 7, 7, z + 13);
    cam.lookAt(x, 1, z);
    cam.far = 85;
    cam.updateProjectionMatrix();
  };
  for (let i = 0; i < 176; i++) {
    input.keys.clear();
    if (i === 8) input.keys.add("Digit4");
    if (i === 38) input.keys.add("KeyJ");
    if (i === 45) input.keys.add("KeyX");
    if (i >= 10 && i < 30) input.keys.add("KeyA");
    const show = mode === "film" || [0, 42, 60, 110, 175].includes(i);
    run(2);
    tick(show, 1000 / 60);
    if (i % 15 === 0)
      console.log(
        i,
        f.foot().toArray(),
        JSON.stringify(
          [...f.life.people, ...f.life.drivers]
            .filter((p) => p.brain.remaining)
            .map((p) => [p.id, p.brain.action]),
        ),
      );
    if (show) await snap("city-" + i);
  }
  stop();
};
