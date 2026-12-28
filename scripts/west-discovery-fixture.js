import { observedChase } from "./pursuit-setup";
import { places } from "../src/gameplay/kalos/explore/places";
import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";

import { elevation } from "../src/gameplay/kalos/roads";
window.start = async (mode, fps) => {
  const width = mode === "takeover" ? 768 : 640;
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
  let hud;
  const stop = play(canvas, input, (d) => (hud = d));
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
  function place(p, x, z) {
    const dx = p.x + x * Math.cos(p.r) + z * Math.sin(p.r),
      dz = p.z - x * Math.sin(p.r) + z * Math.cos(p.r);
    f.leave(new V(dx, p.floor + 1, dz));
    f.setYaw(p.r);
    run(12);
  }
  run(6);
  if (mode === "pursuit") {
    // Set the starting grid only. The nearest roadside car has to spot
    // the reported vehicle, dispatch, steer, close and make physical contact.
    input.action = true;
    run(107);
    const car = f.current;
    if (!car) throw Error("Didn't board personal car");
    const post = f.posts.at(-1);
    const pos = post.motor.body.translation();
    const start = { x: pos.x + 4, z: pos.z + 8 };
    if (
      !car.motor.parkAt(
        { ...start, y: elevation(start.x, start.z) + 0.65 },
        Math.PI,
      )
    )
      throw Error("Blocked starting grid");
    run(14);
    const log = (offence) =>
      f.wanted.report(offence, car.id, car.motor.body.translation(), 900, [
        { name: "Witness", quality: 0.9 },
      ]);
    log("hijack");
    observedChase(f.wanted, car, 3);
    f.wanted.delay = 2;
    for (let i = 0; i < 165; i++) {
      if (i > 24 && car.motor.speed() < 6.35 && i < 102) input.keys.add("KeyW");
      else input.keys.clear();
      if (i === 91) {
        log("serious");
        log("assault");
        observedChase(f.wanted, car, 6);
      }
      tick(false, 100);
      const p = car.motor.body.translation(),
        q = post.motor.body.translation();
      results.push({
        i,
        level: hud.law.level,
        units: hud.law.units.length,
        contacts: +canvas.dataset.contacts,
        tactic: hud.law.tactic,
        watch: f.patrols.some((u) => u.v === post && u.active && u.seen),
        d: Math.hypot(p.x - q.x, p.z - q.z),
      });
    }
    input.reset = true;
    run(15);
    const call = { x: 1025, z: 4136 };
    f.callMedic(call);
    for (let i = 0; i < 170; i++) {
      tick(false, 100);
      const a = hud.law.medical;
      if (i % 30 === 0) console.log("medic", i, a, canvas.dataset.medical);
      results.push({
        medical: canvas.dataset.medical,
        d: a ? Math.hypot(a.x - call.x, a.z - call.z) : null,
      });
      if (canvas.dataset.medical === "On scene") break;
    }
    input.reset = true;
    run(16);
    input.action = true;
    run(107);
    const testCar = f.current;
    if (
      !testCar?.motor.parkAt(
        { ...start, y: elevation(start.x, start.z) + 0.65 },
        Math.PI,
      )
    )
      throw Error("Couldn't stage lookout pass");
    run(12);
    testCar.motor.body.setLinvel({ x: 0, y: 0, z: 25 }, true);
    run(23);
    if (hud.law.files[0]?.offence !== "speeding" || hud.law.level !== 1)
      throw Error("Lookout missed speed violation");
    stop();
    return results;
  }

  if (mode === "takeover" || mode === "wanted" || mode === "timing") {
    input.reset = true;
    run(50);
    for (const c of f.life
      .trafficList()
      .filter(
        (c) => c.enabled && c.speed < 0.12 && [1, 2, 3, 4, 5].includes(c.model),
      )) {
      const dx = c.x - c.dz * 1.95 + c.dx * 0.46,
        dz = c.z + c.dx * 1.95 + c.dz * 0.46;
      f.leave(new V(dx, elevation(dx, dz) + 1, dz));
      f.setYaw(c.yaw - Math.PI / 2 - 0.4);
      run(7);
      if (hud.action !== "Hijack") continue;
      input.action = true;
      tick(false);
      const d = window.refs.displacement;
      if (!d?.pair) continue;
      if (mode === "timing") {
        const start = f.clock;
        // Equal simulated duration, including one capped stall at 0.5 s.
        for (let i = 0; i < 7 * fps; i++) {
          if (i === fps / 2) tick(false, 250);
          tick(false, 1000 / fps);
        }
        const result = {
          vehicle: c.id,
          ticks: Math.round((f.clock - start) * 60),
          transferred: f.current === d.v && !f.displacement,
          released: d.person.view.root.parent !== d.v.frame,
          cases: f.wanted.cases.length,
          custody: f.custody.stage,
        };
        input.reset = true;
        run(3);
        results.push({ ...result, reset: !f.current && !f.vehicles.includes(d.v) });
        break;
      }
      if (mode === "wanted") {
        // The only setup is the starting position above. The reported driver,
        // dispatch, road choice and stop all run in the production controller.
        for (let i = 0; i < 320; i++) {
          tick(false, 100);
          const { level, phase, units, files } = hud.law;
          results.push({
            time: i / 10,
            phase,
            level,
            units: units.length,
            status: files[0]?.status,
          });
          if (i === 35) {
            input.paused = true;
            run(20);
            input.paused = false;
            if (files.length !== 1 || hud.law.phase !== phase)
              throw Error("Paused response advanced");
          }
        }
        input.reset = true;
        run(4);
        if (
          hud.law.units.length ||
          hud.law.level ||
          hud.law.files[0]?.status !== "Questioned" ||
          f.vehicles.includes(d.v)
        )
          throw Error("Reset lost the report or retained the pursuit");
        break;
      }
      const { frame, rig } = d.v;
      const hinge = rig.doors.find(
        ({ door }) => door.name === "door_front_left",
      );
      const world = (actor, name) =>
        actor.getObjectByName(name).getWorldPosition(new V());
      for (let i = 0; i < 135; i++) {
        if (i === 111) input.keys.add("KeyW");
        tick(true, 1000 / 15);
        const driver = d.person.view.root,
          hand = world(f.root, "handR");
        const grip = hinge.door.localToWorld(hinge.door.userData.grip.clone());
        const arm = world(driver, "shoulderR").lerp(
          world(driver, "elbowR"),
          0.32,
        );
        const blob = await (
          await fetch(canvas.toDataURL("image/jpeg", 0.95))
        ).blob();
        await fetch("http://local/" + String(i).padStart(4, "0") + ".jpg", {
          method: "POST",
          body: blob,
        });
        results.push({
          time: d.time,
          model: c.model,
          control: canvas.dataset.control,
          speed: hud.speed,
          position: frame
            .worldToLocal(f.root.getWorldPosition(new V()))
            .toArray(),
          open: hinge.door.rotation.y / T.MathUtils.degToRad(hinge.angle),
          handleGap: hand.distanceTo(grip),
          armGap: hand.distanceTo(arm),
        });
        if (i % 15 === 0) console.log(i, hud.action, hud.speed);
      }
      input.keys.clear();
      input.reset = true;
      run(3);
      if (
        window.refs.current ||
        window.refs.displacement ||
        window.refs.vehicles.includes(d.v)
      )
        throw Error("Stale takeover on reset");
      break;
    }
  }
  if (mode === "reel") {
    let index = 0;
    async function frame(section) {
      tick(true, 100);
      const blob = await (
        await fetch(canvas.toDataURL("image/jpeg", 0.93))
      ).blob();
      await fetch("http://local/" + String(index++).padStart(4, "0") + ".jpg", {
        method: "POST",
        body: blob,
      });
      results.push({
        section,
        act: hud.action,
        place: hud.road,
        speed: hud.speed,
        clock: hud.time,
        control: canvas.dataset.control,
      });
      if (index % 10 === 0)
        console.log(index, section, hud.road, hud.action, hud.time);
    }
    const poi = (k) => places.find((p) => p.kind === k);
    const clinic = poi("hospital");
    place(clinic, 0, clinic.l / 2 + 5.6);
    input.keys.add("KeyW");
    for (let j = 0; j < 45; j++) await frame("West Island Hospital");
    input.keys.clear();
    for (let j = 0; j < 14; j++) {
      input.look = -0.064;
      await frame("Triage and care");
    }
    for (const [k, title] of [
      ["police", "Lagoon Marine Police"],
      ["fire", "Lagoon Fire & Rescue"],
      ["Restaurant", "Saffron Restaurant"],
    ]) {
      const p = poi(k);
      place(p, 0, 4.4);
      f.setYaw(p.r + 0.52);
      run(5);
      for (let j = 0; j < 18; j++) {
        input.look = -0.055;
        await frame(title);
      }
    }
    input.reset = true;
    run(50);
    for (const c of f.life
      .trafficList()
      .filter(
        (c) => c.enabled && c.speed < 0.12 && [1, 2, 3, 4, 5].includes(c.model),
      )) {
      const dx = c.x - c.dz * 1.95 + c.dx * 0.46,
        dz = c.z + c.dx * 1.95 + c.dz * 0.46;
      f.leave(new V(dx, elevation(dx, dz) + 1, dz));
      f.setYaw(c.yaw - Math.PI / 2 - 0.4);
      run(7);
      if (hud.action !== "Hijack") continue;
      input.action = true;
      run(2);
      if (!c.claimed) continue;
      for (let j = 0; j < 94; j++) await frame("Driver handoff");
      if (!window.refs.current) throw Error("handoff failed");
      break;
    }
    input.reset = true;
    run(10);
    f.setYaw(Math.PI);
    input.action = true;
    run(112);
    for (let j = 0; j < 38; j++) {
      input.setMinute = 1010 + j * 4.5;
      await frame("Grand Court at dusk");
    }
    input.setMinute = 1330;
    input.keys.add("KeyW");
    for (let j = 0; j < 21; j++) await frame("Night drive");
    input.keys.clear();
  }
  if (mode === "stride") {
    for (const [view,angle] of [["front", Math.PI], ["side",Math.PI/2], ["rear",0]]) {
      input.reset = true;
      run(18);
      window.testAngle = () => {
        const target = f.root.position.clone().add(new V(0,0.94,0));
        const yaw = f.root.rotation.y + angle;
        f.cam.position.copy(target).add(new V(2.6*Math.sin(yaw),0.24,2.6*Math.cos(yaw)));
        f.cam.lookAt(target);
      };
      for (let i=0;i<60;i++) {
        input.keys.clear();
        if (i<20) input.keys.add("KeyW");
        else if (i<38) input.keys.add("KeyS");
        tick(true, 1000/20);
        const body = await (await fetch(canvas.toDataURL("image/jpeg",0.9))).blob();
        await fetch("http://local/"+view+String(i).padStart(3,"0")+".jpg",{method:"POST", body});
        results.push({view,i,z:f.foot().z,motion:f.root.userData.motion});
      }
    }
    delete window.testAngle;
  }
  if (mode === "paths") {
    const { physics, rooms, foot } = f;
    const move = (p, dir, n) => {
      const step = {
        x: Math.sin(p.r) * dir,
        z: Math.cos(p.r) * dir,
        jump: false,
      };
      for (let j = 0; j < n; j++) {
        const pos = foot();
        if (j % 2 === 0) rooms.update(pos, 0.16, 0);
        physics.step(0.08, step);
      }
    };
    for (const [index, p] of places.entries()) {
      const offset = p.l / 2 + 5.65;
      const x = p.x + Math.sin(p.r) * offset,
        z = p.z + Math.cos(p.r) * offset;
      physics.primary.move(new V(x, elevation(x, z) + 1, z));
      move(p, 0, 4);
      const d = () => {
        const pos = foot();
        return (pos.x - p.x) * Math.sin(p.r) + (pos.z - p.z) * Math.cos(p.r);
      };
      move(p, -3, Math.ceil((offset + p.l * 0.22 + 1) / 0.24));
      const desk = d() + p.l * 0.22;
      move(p, 3, Math.ceil((offset + p.l * 0.22 + 2) / 0.24));
      const out = d() - p.l / 2;
      results.push({ code: p.code, desk, out });
      if (index % 50 === 0 || desk > 1.95 || out < 1)
        console.log(index, p.code, desk, out);
    }
  }
  stop();
  return results;
};
