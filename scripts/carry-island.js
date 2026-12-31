// Run with capture-west-action.mjs stride-charles-carry or stride-reggie-carry.
// Only inputs are scripted. Never override the gameplay camera or prop transforms.
import { Vector3 } from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { elevation } from "../src/gameplay/kalos/roads";

window.start = async (mode) => {
  await initializePhysics();
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:640px;height:360px";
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
  const { gear, fight } = window.refs;
  const trace = [];
  const hand = root.getObjectByName("handR");
  const free = root.getObjectByName("handL");
  const phone = root.getObjectByName("West Island phone");
  const samples = new Set([20,80,155,227,260,267,274,281,288,295,308,318,326,336,360,380]);
  for (let i = 0; i < 390; i++) {
    input.keys.clear();
    if (i < 110) input.keys.add("KeyN");
    if (i >= 185 && i < 190) input.keys.add("Digit1");
    if (i >= 215) input.keys.add("KeyW");
    if (i >= 245) input.keys.add("ShiftLeft");
    if (i === 303) input.keys.add("KeyJ");
    const draw = mode.includes("-film-") ? i % 4 === 0 :
      !mode.includes("-trace-") && samples.has(i);
    tick(draw);
    const obj = gear.models.get(0)?.g;
    const palm = hand.localToWorld(hand.userData.palm.clone());
    trace.push({
      i, held: phone.visible,
      phoneDist: phone.getWorldPosition(new Vector3()).distanceTo(palm),
      bat: obj?.visible, move: fight.combo.move,
      drift: obj?.position.distanceTo(palm),
      sep: free.getWorldPosition(new Vector3()).distanceTo(palm),
      pos: root.position.toArray(),
      arm: root.worldToLocal(palm).toArray(),
      take: root.userData.cadenceTake,
      tip: obj && gear.item && root.worldToLocal(obj.localToWorld(gear.item.muzzle.clone())).toArray(),
    });
    if (draw) {
      const body = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", .95));
      await fetch("http://local/f" + String(i).padStart(3,"0") + ".jpg", { method:"POST", body });
    }
  }
  stop();
  return trace;
};
