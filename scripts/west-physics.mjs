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
  const near = (k) =>
    props.pieces
      .filter((p) => p.kind === k)
      .sort(
        (a, b) => a.origin.distanceTo(f.foot()) - b.origin.distanceTo(f.foot()),
      );
  const tests = {
    place: 62,
    pair: 32,
    curb: 37,
    small: 50,
    bump: 30,
    sprint: 112,
    fall: 67,
    back: 70,
    side: 114,
    steps: 165,
    heights: 87,
    interrupt: 155,
    wall: 112,
    box: 58,
    throw: 52,
    chair: 32,
    table: 35,
    market: 38,
    lamp: 44,
    traffic: 62,
    crowd: 36,
    concrete: 44,
    slope: 130,
  };
  const frameRate = 15;
  function warp(x, z, y = 1.46, yaw = 0) {
    f.setYaw(yaw);
    leave(new V(x, y, z));
    run(6);
  }
  const point = (x, y, z) => new V(x, y, z);
  let selected = mode === "suite" ? Object.keys(tests) : mode.split(",");
  let snapshots = new Set(args.map(Number));
  const record = args[0] === "film";
  for (const key of selected) {
    let previous = "",
      npcs = new Set(),
      states = new Set(),
      peak = 0,
      minY = Infinity,
      ankle = 0;
    input.keys.clear();
    input.reset = true;
    run(8);
    let target, origin;
    const dayo = f.life.people.find((p) => p.id === 1);
    const stand = near("table")[0],
      post = near("lamp")[1],
      crate = near("box")[0];
    const normal = (yaw) => new V(-Math.sin(yaw), 0, -Math.cos(yaw));
    if (key === "sprint" || key === "bump") {
      warp(936, 4114 + (key === "bump" ? 1.62 : 4.5));
      target = new V(936, 1.36, 4114);
    } else if (key === "chair" || key === "table") {
      const a = key === "chair" ? near("chair")[0] : stand;
      warp(a.origin.x, a.origin.z + 3.5);
      target = a.origin.clone();
    } else if (key === "box" || key === "throw" || key === "place") {
      warp(crate.origin.x, crate.origin.z + 0.81);
      target = crate.origin.clone();
    } else if (["market", "lamp", "traffic", "concrete"].includes(key)) {
      input.action = true;
      run(179);
      if (window.refs.current !== car) throw Error("no car " + key);
      let yaw = 0,
        speed = 13;
      if (key === "market") {
        target = point(907.86, 1.41, 4129);
        origin = point(907.86, 1.16, 4135.25);
      }
      if (key === "lamp") {
        target = post.origin.clone();
        origin = target.clone().add(point(0, 0.56, 6.5));
        speed = 17;
      }
      if (key === "traffic") {
        target = point(936, 1.39, 4114);
        origin = point(936, 1.18, 4121);
        speed = 8.2;
      }
      if (key === "concrete") {
        target = point(925, 1.38, 4109);
        origin = point(925, 1.18, 4116);
        const mesh = new T.Mesh(
          new T.BoxGeometry(8, 3, 0.5),
          new T.MeshStandardMaterial({ color: 0xcac5bb }),
        );
        mesh.position.set(925, 2, 4109);
        f.exterior.add(mesh);
        const fixed = f.physics.addBox(
          mesh.position,
          point(8, 3, 0.5),
          mesh.quaternion,
        );
        window.clean = () => {
          world.removeRigidBody(fixed);
          mesh.removeFromParent();
          mesh.geometry.dispose();
          mesh.material.dispose();
        };
      }
      body.setTranslation(origin, true);
      body.setRotation(
        new T.Quaternion().setFromAxisAngle(point(0, 1, 0), yaw),
        true,
      );
      body.setAngvel(point(0, 0, 0), true);
      body.setLinvel(normal(yaw).multiplyScalar(speed), true);
    } else if (key === "crowd" || key === "pair") {
      warp(935.5, 4116);
      for (let j = 0; j < (key === "pair" ? 2 : 4); j++) {
        let p = f.life.people[j];
        p.x = 935 + (j % 2) * 0.31;
        p.z = 4114 + Math.floor(j / 2) * 0.29;
        p.pause = 1;
      }
    } else if (key === "steps" || key === "slope" || key === "wall") {
      warp(925, 4127, 1.51, Math.PI);
      const obstacles = [];
      function fixture(x, y, z, w, h, d, a = 0) {
        const q = new T.Quaternion().setFromAxisAngle(point(1, 0, 0), a);
        const mesh = new T.Mesh(
          new T.BoxGeometry(w, h, d),
          new T.MeshStandardMaterial({ color: 0xad9575 }),
        );
        mesh.position.set(x, y, z);
        mesh.quaternion.copy(q);
        f.exterior.add(mesh);
        obstacles.push([
          mesh,
          f.physics.addBox(mesh.position, point(w, h, d), q),
        ]);
      }
      if (key === "steps") {
        for (let j = 0; j < 7; j++) {
          let h = 1.4 - j * 0.2;
          fixture(925, 0.57 + h / 2, 4127 + j * 0.425, 4, h, 0.424);
        }
        warp(925, 4127, 2.9, Math.PI);
      }
      if (key === "slope") {
        fixture(925, 1, 4127, 5, 0.22, 7, 0.13);
        warp(925, 4127, 2.01, Math.PI);
      }
      if (key === "wall") fixture(925, 2, 4128.05, 5, 3, 0.3);
      window.clean = () => {
        for (const [mesh, item] of obstacles) {
          world.removeRigidBody(item);
          mesh.removeFromParent();
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
      };
    } else
      warp(
        925,
        4127,
        key === "heights"
          ? 6.2
          : key === "small"
            ? 2.83
            : key === "curb"
              ? 1.62
              : 1.51,
        Math.PI,
      );
    let retried = false;
    const frames = tests[key];
    if (!frames) throw Error("Unknown scenario " + key);
    for (let i = 0; i < frames; i++) {
      const draw = (record && i < +(args[1] || 200)) || snapshots.has(i);
      input.keys.clear();
      if (
        i === 5 &&
        [
          "fall",
          "side",
          "back",
          "steps",
          "interrupt",
          "wall",
          "slope",
        ].includes(key)
      ) {
        impactActor({
          x: key === "side" ? 1 : 0,
          z: key === "side" ? 0 : key === "back" ? -1 : 1,
          strength: key === "side" ? 6.35 : 4.65,
        });
      }
      if (key === "interrupt" && b.state === "recover" && !retried && i > 32) {
        impactActor({ x: -1, z: 0, strength: 4.5 });
        retried = true;
      }
      if (
        (key === "sprint" && i < 17) ||
        (key === "bump" && i < 19) ||
        (["chair", "table"].includes(key) && i < 17)
      ) {
        input.keys.add("KeyW");
        input.keys.add(key === "bump" ? "KeyC" : "ShiftLeft");
      }
      if (key === "box" || key === "throw" || key === "place") {
        if (i === 4) input.item = "pick";
        if (i >= 18 && i < 35) {
          input.keys.add("KeyA");
          input.keys.add("KeyC");
        }
        if (i === 36)
          input.item =
            key === "box" ? "drop" : key === "place" ? "pick" : "throw";
      }
      if (origin && i < 10) input.keys.add("KeyW");
      if (origin && i > 13) input.keys.add("Space");
      window.camera = (cam) => {
        const pos = b.active ? b.feet : root.position;
        let aim = pos.clone().add(point(0, 0.78, 0)),
          offset = point(3.55, 0.48, 1);
        if (key === "wall") offset = point(2.8, 1.35, -2.6);
        if (key === "back") offset = point(-3.4, 1.2, 1.3);
        if (key === "side") offset = point(1.4, 0.6, 3.4);
        if (key === "box" || key === "throw" || key === "place") {
          aim = point(904.4, 1.45, 4130);
          offset = point(-3.13, 0.75, -1.24);
        }
        if (key === "sprint" || key === "bump") {
          aim = point(936, 1.41, 4114.68 - i * 0.018);
          offset = point(-4.85, 1.14, -1.78);
        }
        if (["chair", "table"].includes(key)) {
          aim = target.clone().add(point(0, 0.3, 1));
          offset = point(3.75, 1.49, 2.2);
        }
        if (origin) {
          aim = target.clone();
          offset = point(6.95, 3.1, 4.14);
          if (key === "lamp") {
            aim.y += 2.1;
            offset = point(9.1, 2.45, 4.1);
          }
          if (key === "traffic") offset = point(-6.15, 2, 1.8);
        }
        cam.position.copy(aim).add(offset);
        cam.lookAt(aim);
      };
      tick(draw, 1000 / frameRate);
      if (!b.rig.check()) throw Error("Rig integrity " + key + " " + i);
      for (const [id, s] of f.life.crowd.states)
        if (s.fall?.active) {
          if (!s.fall.rig.check()) throw Error("NPC rig " + id);
          npcs.add(id);
        }
      if (previous !== b.state) {
        previous = b.state;
        states.add(i + "-" + previous + "-" + b.style);
      }
      if (props.held) states.add(props.held.kind);
      minY = Math.min(minY, root.position.y);
      if (b.active)
        ankle = Math.max(ankle, Math.abs(b.rig.get("footL").rotation.x));
      for (const p of props.active)
        if (p.body.isDynamic())
          peak = Math.max(peak, Math.hypot(...Object.values(p.body.linvel())));
      if (draw) await snap(key + "-" + String(i).padStart(3, "0"));
    }
    const required = (ok, msg) => {
      if (!ok) console.log("diagnostic",key,JSON.stringify([...states]),b.feet.toArray(),b.state);
      if (!ok) throw Error(key + " " + msg);
    };
    if (
      [
        "fall",
        "back",
        "side",
        "steps",
        "interrupt",
        "wall",
        "heights",
        "slope",
      ].includes(key)
    ) {
      required(
        [...states].some((s) => s.includes("recover")) && !b.active,
        "did not recover",
      );
    }
    if (key === "curb" || key === "small")
      required(
        !b.active && ![...states].some((s) => s.includes("recover")),
        "overreacted to small drop",
      );
    if (key === "interrupt") required(retried, "missed repeat strike");
    if (key === "lamp") required(post.broken, "no post released");
    if (key === "market")
      required(
        props.pieces.some((p) => p.kind === "roof" && p.broken),
        "roof did not release",
      );
    if (key === "box" || key === "throw" || key === "place")
      required(states.has("box") && !props.held, "box handoff failed");
    if (key === "concrete")
      required(body.translation().z > 4109, "passed through concrete");
    if (key === "sprint" || key === "traffic")
      required(npcs.size > 0, "no pedestrian struck");
    if (key === "bump")
      required(
        npcs.size === 0 && Math.hypot(dayo.x - 936, dayo.z - 4114) > 0.1,
        "expected gentle displacement",
      );
    if (key === "table")
      required(
        stand.node.position.distanceTo(stand.origin) > 0.15,
        "no table displacement",
      );
    if (key === "chair")
      required(
        near("chair")[0].node.position.distanceTo(near("chair")[0].origin) >
          0.15,
        "no chair displacement",
      );
    if (key === "pair" || key === "crowd")
      required(
        Math.hypot(dayo.x - f.life.people[0].x, dayo.z - f.life.people[0].z) >
          0.49,
        "crowd did not separate",
      );
    console.log(
      "RESULT",
      key,
      JSON.stringify({
        states: [...states],
        npcs: [...npcs],
        held: [...f.life.crowd.held],
        broken: props.pieces.filter((p) => p.broken).map((p) => p.kind),
        dayo: [dayo.x, dayo.z],
        root: root.position.toArray(),
        pos: body.translation(),
        peak,
        minY,
        ankle,
        box: crate.node.position.toArray(),
        chair: near("chair")[0].node.position.toArray(),
        lamp: post.node.position.toArray(),
        table: stand.node.position.toArray(),
      }),
    );
    window.clean?.();
    window.clean = undefined;
  }
  stop();
};
