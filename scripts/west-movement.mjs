import * as T from "three";
import { travelSeconds } from "../src/gameplay/kalos/explore/carTake";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
// Scripted controls at 20 Hz. The inspection camera never changes the input yaw.
// Keep one continuous trip so displacements, collisions and the first step after
// exiting are all evaluated on the same character and physics body.
window.captureRoute = async (draw) => {
  const width = 768;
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
  const end = 879,
    data = [];
  const { root } = window.refs,
    V = T.Vector3;
  const feet = ["footL", "footR", "toeL", "toeR", "handL", "handR", "head"].map(
    (k) => root.getObjectByName(k),
  );
  const keys = input.keys;
  const exitAt = 112;
  const departAt = exitAt + Math.round(travelSeconds * 20) - 1;
  let enter = -1;
  for (let i = 0; i <= end; i++) {
    const f = window.refs;
    const p = f.foot();
    keys.clear();
    input.stick = undefined;
    const hold = (...codes) =>
      codes.forEach((k) => keys.add(k.length === 1 ? "Key" + k : k));
    if (i < 10) {
      /* Let the capsule settle. */
    } else if (i < 32) hold("W", "C");
    else if (i < 52) hold("W");
    else if (i < 72) hold("W", "ShiftLeft");
    else if (i < 90) hold("W", "C");
    else if (i < 101) {
    } else if (i < 127) hold("A", "ShiftLeft");
    else if (i < 167) hold("D", "ShiftLeft");
    else if (i < 191) hold("A", "ShiftLeft");
    else if (i < 208) hold("D", "C");
    else if (i < 225) hold("A", "C");
    else if (i < 248) hold("S", "A");
    else if (i < 271) hold("S", "D");
    else if (i < 295) hold("W", "D");
    else if (i < 319) hold("W", "A");
    else if (i < 343) hold("S");
    else if (i < 356) {
    } else if (i < 436) {
      hold("W", "ShiftLeft");
      input.look = (Math.PI * 2) / 80;
    } else if (i < 466) {
      input.stick = { forward: 0, right: i % 14 < 7 ? 1 : -1 };
    } else if (i < 478) {
    } else if (enter < 0) {
      const dx = 928.67 - p.x,
        dz = 4120.21 - p.z,
        d = Math.hypot(dx, dz);
      if (d > 0.23) {
        input.look = Math.atan2(
          Math.sin(Math.atan2(-dx, -dz) - f.yaw),
          Math.cos(Math.atan2(-dx, -dz) - f.yaw),
        );
        hold("W");
        if (d > 3) hold("ShiftLeft");
        if (d < 1.2) hold("C");
      } else if (hud.action === "Enter") {
        input.action = true;
        enter = i;
      }
    } else if (i === enter + exitAt) input.action = true;
    else if (i >= 789) {
      // Interrupt starts and braking, then change from forward to reverse.
      if (i < 834) {
        if (i % 15 < 7) hold("W", "ShiftLeft");
      } else if (i < 850) hold("W");
      else if (i < 870) hold("S");
    } else if (i >= enter + departAt) hold("W", "D");
    const capture = draw;
    window.camera = (cam) => {
      const point = root.getWorldPosition(new V());
      const shot = (yaw, r, y, h = 1) => {
        cam.position
          .copy(point)
          .add(new V(Math.sin(yaw) * r, y, Math.cos(yaw) * r));
        cam.lookAt(point.clone().add(new V(0, h, 0)));
      };
      if (i < 98) shot(-0.83 - i * 0.017, 3.08, 1.16);
      else if (i < 225) shot(3.14, 3.07, 0.94, 0.89);
      else if (i < 346) shot(0.55 - (i - 225) * 0.009, 3.88, 1.84, 0.93);
      else if (i < 436) shot(f.yaw - 1, 3.6, 1.45);
      else if (i < 478) shot(-2.85, 3.2, 1.35);
      else if (enter < 0) shot(f.yaw, 4.13, 1.92);
      else if (i < enter + departAt) {
        cam.position.set(926.6, 1.87, 4118.15);
        cam.lookAt(929.7, 1.38, 4121);
      } else if (i >= 789) shot(-1.35, 3.6, 1.18);
      else shot(-1.97 + (i - enter - departAt) * 0.012, 3.84, 1.36);
    };
    tick(capture, 50);
    let tuple = (o) =>
      o
        .getWorldPosition(new V())
        .toArray()
        .map((x) => +x.toFixed(4));
    let state = [
      i,
      hud.action,
      ...tuple(root),
      root.userData.motion,
      root.userData.direction,
      +root.rotation.y.toFixed(2),
      +root.userData.stridePhase?.toFixed(3),
      ...feet.map(tuple),
    ];
    if (i % 20 === 0 || input.action) console.log(state.slice(0, 9).join(" "));
    data.push(state);
    if (capture) await snap("v" + String(i).padStart(4, "0"));
  }
  console.log("Entered at " + enter);
  stop();
  return data;
};
