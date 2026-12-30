// Capture both lead rigs through the actual West Island movement, physics,
// footfall and pose controllers. Only the review harness swaps in Reggie.
import { boneNames } from "../src/gameplay/kalagun/cast/model";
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
  const path = mode.endsWith("pace") ? [
    ["Idle",36,0],["Jog",144,1],["Run",144,0.81,"ShiftLeft"],
    ["Sprint",144,1,"ShiftLeft"],["Brake",48,0],
  ] : [
    ["Idle", 42, 0], ["Short steps", 144, 0.22], ["Walk", 144, 1, "AltLeft"],
    ["Jog", 132, 1], ["Run", 96, 0.81, "ShiftLeft"], ["Sprint", 108, 1, "ShiftLeft"],
    ["Brake", 72, 0], ["Restart", 57, 1], ["45", 72, 1, "", 1],
    ["90", 78, 1, "", -1], ["180", 96, -1, "", 1], ["Settle", 50, 0],
    ["Crouch", 42, 0, "KeyC"], ["Sneak", 148, -1, "KeyC", 1],
    ["Rise", 56, 0], ["Hit", 69, 0], ["Limp", 99, -1, "AltLeft", 1],
    ["Recover", 117, 1], ["Stop", 60, 0],
  ];
  const joints = ["sway", ...boneNames].map(name=>root.getObjectByName(name));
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
    if (mode.endsWith("walk") && label==="Jog") break;
    if (label==="Restart") {
      // Move away from the kerb for the free-turn test. Warm up the new stance.
      leave(new Vector3(912.5, elevation(928, 4088) + 1.03, 4126));
      for (let n = 0; n < 48; n++) tick();
    }
    if (label==="Hit") window.refs.impactActor({x:0,z:1,strength:2.25});
    input.keys.clear();
    if (modifier) input.keys.add(modifier);
    input.stick.forward = forward;
    input.stick.right = right;
    for (let i = 0; i < length; i++) {
      const frame = trace.length;
      const draw = mode.endsWith("film") || (mode.endsWith("sample") && i === Math.floor(length / 2));
      tick(draw);
      const d = root.userData;
      trace.push({frame, label, lead:d.assetId, take:d.motionTake, source:d.motionSource,
        seconds:d.takeSeconds, phase:d.stridePhase, pos:root.position.toArray(), left:foot("L"), right:foot("R"),
        heading:root.rotation.y, support:d.support, turn:d.turnStep, low:window.refs.gear.crouch,
        orient:root.quaternion.toArray(), offset:joints[0].position.toArray(),
        pelvis:joints[1].position.toArray(), pose:joints.flatMap(j=>j.quaternion.toArray()),
        sole:["L","R"].map(side=>root.getObjectByName("foot"+side).localToWorld(pos.set(0,-root.userData.fit.ankle,-0.06)).toArray())});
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
