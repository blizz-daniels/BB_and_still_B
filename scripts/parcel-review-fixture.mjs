import * as T from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { elevation } from "../src/gameplay/kalos/roads";
import {
  initializePhysics,
  characterFootOffset,
} from "../src/engine/physics/physics-world";
window.startReview = async ({ touch, film, before }) => {
  await initializePhysics();
  let step;
  window.requestAnimationFrame = (f) => {
    step = f;
    return 1;
  };
  const canvas = document.createElement("canvas");
  canvas.style.cssText = `width:${film ? 640 : touch ? 820 : 960}px;height:${film ? 360 : touch ? 460 : 540}px;display:block`;
  document.body.append(canvas);
  const input = {
    keys: new Set(),
    look: 0,
    pitch: 0,
    paused: false,
    highGraphics: false,
    density: "normal",
    weather: "day",
  };
  let hud;
  const stop = play(canvas, input, (h) => (hud = h));
  let t = performance.now();
  function tick(capture = false, n = 1) {
    for (let i = 0; i < n; i++) {
      window.capture = capture && i === n - 1;
      step((t += 1000 / 60));
    }
  }
  const out = document.createElement("canvas");
  out.width = 960;
  out.height = 540;
  const ctx = out.getContext("2d");
  async function shot(name, caption) {
    ctx.drawImage(canvas, 0, 0, 960, 540);
    if (caption && film) {
      ctx.fillStyle = "#122327dd";
      ctx.fillRect(15, 486, 930, 40);
      ctx.fillStyle = "#e9d7aa";
      ctx.font = "bold 16px sans-serif";
      ctx.fillText("KINGS OF KALA  /  WEST ISLAND", 28, 503);
      ctx.fillStyle = "white";
      ctx.font = "14px sans-serif";
      ctx.fillText(caption, 28, 519);
    }
    await fetch("http://local/" + name + ".jpg", {
      method: "POST",
      body: await new Promise((r) => out.toBlob(r, "image/jpeg", 0.93)),
    });
  }
  tick(false, 25);
  const f = window.refs;
  const V = T.Vector3;
  function setView(x, y, z, tx, ty, tz) {
    window.reviewCamera = (cam) => {
      cam.position.set(x, y, z);
      cam.lookAt(tx, ty, tz);
      cam.far = 295;
      cam.updateProjectionMatrix();
    };
  }
  const grandY = elevation(928, 4088);
  setView(887, grandY + 64, 4178, 929, grandY + 5, 4105);
  tick(true, 5);
  await shot(
    "grand-aerial",
    before
      ? "Before · original hotel forecourt"
      : "After · enclosed Grand estate, new guest parking and dedicated entry",
  );
  setView(930, grandY + 3.3, 4153, 928, grandY + 3.2, 4099);
  tick(true, 5);
  await shot(
    "grand-entry",
    before
      ? "Before · approach from Grand Court"
      : "After · entrance from Grand Court",
  );
  window.reviewCamera = undefined;
  const ret = {
    before,
    touch,
    drive: false,
    start: f.foot().toArray(),
    frames: 0,
    vehicles: f.vehicles.length,
  };
  if (!before) {
    // Enter the existing red sedan normally, then drive through the redesigned entrance with normal controls.
    input.action = true;
    tick(false, 280);
    ret.drive = canvas.dataset.mode === "drive";
    console.log("entry", canvas.dataset.mode, hud?.action, f.current?.id);
    if (!ret.drive) throw Error("Existing car entry failed");
    if (film) {
      for (let i = 0; i < 32; i++) {
        input.keys.clear();
        if (i < 14) input.keys.add("KeyW");
        else input.keys.add("Space");
        tick(true, 15);
        await shot(
          "frame-" + String(i).padStart(4, "0"),
          "Gameplay · drive out of Kalos Grand through the new gate",
        );
        ret.frames++;
      }
    } else {
      input.keys.add("KeyW");
      tick(false, 200);
      input.keys.clear();
      input.keys.add("Space");
      tick(false, 100);
      input.keys.clear();
    }
    ret.car = f.current.frame.position.toArray();
    ret.passedGate = ret.car[2] > 4132;
    console.log("after drive", ret.car, ret.passedGate);
    if (!ret.passedGate) throw Error("Grand gate/driveway obstructed");
  }
  const go = (x, z) => {
    f.leave(new V(x, elevation(x, z) + characterFootOffset + 0.05, z));
    f.setYaw(0);
    tick(false, 35);
  };
  go(1045, 4108);
  const v = f.places.find((p) => p.kind === "hospital");
  const y = elevation(v.x, v.z);
  setView(v.x + 18, y + 30, v.z + 36, v.x, y + 2, v.z);
  tick(true, 2);
  await shot(
    "hospital",
    before
      ? "Before · West Island Hospital"
      : "After · fenced hospital grounds, unobstructed ambulance frontage",
  );
  const near =
    f.places.find((p) => p.code === "WI-977-3406") ??
    f.places.find((p) => p.category === "Hospitality");
  go(near.x + Math.sin(near.r) * 32, near.z + Math.cos(near.r) * 32);
  const z = elevation(near.x, near.z);
  const p = (a, b) => ({
    x: near.x + Math.cos(near.r) * a + Math.sin(near.r) * b,
    z: near.z - Math.sin(near.r) * a + Math.cos(near.r) * b,
  });
  const c = p(25, 48);
  setView(c.x, z + 46, c.z, near.x, z + 3, near.z);
  tick(true, 3);
  await shot(
    "north-neighbourhood",
    "North West Island · differentiated compounds, visitor forecourts and roadside parking",
  );
  if (film && !before) {
    for (let i = 0; i < 12; i++) {
      const a = i / 11;
      const c = p(25 - 50 * a, 48);
      setView(c.x, z + 44, c.z, near.x, z + 3, near.z);
      tick(true, 15);
      await shot(
        "frame-" + String(32 + i).padStart(4, "0"),
        "Aerial review · north West Island, actual game renderer",
      );
      ret.frames++;
    }
  }
  ret.near = near.code;
  ret.nearCars = f.vehicles.filter((v) => v.id.startsWith("WI-Y")).length;
  ret.graphics = canvas.dataset.graphics;
  ret.triangles = f.renderer.info.render.triangles;
  if (!before) {
    const candidate = f.vehicles.find(
      (v) =>
        v.id.startsWith("WI-Y") &&
        Math.hypot(
          v.frame.position.x - f.foot().x,
          v.frame.position.z - f.foot().z,
        ) < 60,
    );
    if (candidate) {
      const body = candidate.motor.body,
        position = new V().copy(body.translation());
      const impulse = body.mass() * 3.8;
      body.applyImpulse({ x: impulse, y: 0, z: 0 }, true);
      tick(false, 40);
      ret.parkedMoved = position.distanceTo(new V().copy(body.translation()));
      console.log("parked impulse", ret.parkedMoved);
      if (ret.parkedMoved < 0.1)
        throw Error("Parked vehicle did not physically move");
    }
  }
  stop();
  return ret;
};
