// Capture both lead rigs through the actual West Island movement, physics,
// footfall and pose controllers. Only the review harness swaps in Reggie.
import { Vector3 } from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { elevation } from "../src/gameplay/kalos/roads";

window.start = async (mode) => {
  await initializePhysics();
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:640px;height:540px";
  document.body.appendChild(canvas);
  let step, time = performance.now();
  window.requestAnimationFrame = (fn) => { step = fn; return 1; };
  const input = {
    keys: new Set(), look: 0, pitch: 0.12, paused: false,
    highGraphics: false, density: "normal", stick: {forward:0,right:0},
  };
  const stop = play(canvas, input, () => {});
  function tick(draw = false) {
    window.capture = draw;
    step((time += 1000 / 60));
  }
  tick();
  const {root, leave, setYaw} = window.refs;
  setYaw(0);
  leave(new Vector3(912.5, elevation(928, 4088) + 1.03, 4129));
  for (let n = 0; n < 60; n++) tick();
  const path = mode.includes("-gear") ? [
    ["Equip", 14, 0, "Digit5"], ["Armed walk", 19, 1, "AltLeft"],
    ["Armed run", 21, 1], ["Armed sprint", 17, 1, "ShiftLeft"],
    ["Aim", 14, 0, "KeyZ"], ["Move left", 17, 0, "KeyZ", -1],
    ["Move right", 21, 0, "KeyZ", 1], ["Retreat", 20, -1, "KeyZ"],
    ["Advance", 20, 1, "KeyZ"], ["Crouch", 14, 0, "KeyC"],
    ["Swap", 18, 0, "Digit4"], ["Pistol run", 22, 1],
    ["Holster", 16, 0, "KeyX"],
  ] : [
    ["Idle", 16, 0], ["Short steps", 28, 0.22], ["Walk", 32, 1, "AltLeft"],
    ["Jog", 32, 1], ["Run", 20, 0.81, "ShiftLeft"], ["Sprint", 28, 1, "ShiftLeft"],
    ["Brake", 16, 0], ["Restart", 13, 1], ["Turn", 21, -1], ["Settle", 14, 0],
  ];
  const trace = [], pos = new Vector3();
  window.camera = cam => {
    const center = root.position.clone();
    center.y += 0.95;
    cam.position.copy(center).add(new Vector3(2.95, 0.64, -0.85));
    cam.far = 38;
    cam.fov = 46;
    cam.lookAt(center);
    cam.updateProjectionMatrix();
  };
  const foot = side => root.getObjectByName("foot" + side).getWorldPosition(pos).toArray();
  for (const [label, length, forward, modifier, right = 0] of path) {
    input.keys.clear();
    if (modifier) input.keys.add(modifier);
    input.stick.forward = forward;
    input.stick.right = right;
    for (let i = 0; i < length; i++) {
      const frame = trace.length;
      const draw = mode.endsWith("film") || (mode.endsWith("probe") && i === Math.floor(length / 2));
      tick(); tick(); tick(draw);
      const d = root.userData;
      trace.push({frame, label, lead:d.assetId, take:d.motionTake, source:d.motionSource,
        phase:d.stridePhase, pos:root.position.toArray(), left:foot("L"), right:foot("R"),
        heading:root.rotation.y, support:d.support});
      if (i === 10) console.log(JSON.stringify(trace.at(-1)));
      if (!draw) continue;
      await fetch("http://local/" + String(frame).padStart(4,"0") + ".jpg", {
        method:"POST", body:await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.94)),
      });
    }
  }
  stop();
  return trace;
};
