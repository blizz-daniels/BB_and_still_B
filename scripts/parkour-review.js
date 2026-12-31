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
  const {root, leave, setYaw, physics, vault} = window.refs;
  const joints = ["sway", ...boneNames].map(name=>root.getObjectByName(name));
  const trace = [], x = 912.5, z = 4129;
  const course = [
    ["Step over",0.54,0.47,0,0.85],
    ["Speed vault",0.98,0.32,0,1],
    ["Fence climb",1.58,0.19,0,1],
    ["Mantle",1.78,4.2,0,0.93],
    ["Slide",0.46,0.24,1.16,1],
    ["Roll",1.78,5.4,0,1],
  ];
  for (const [label,h,d,base,gain] of course) {
    input.keys.clear();
    input.stick.forward = 0;
    vault.reset();
    setYaw(0);
    leave(new Vector3(x, elevation(928,4088)+1.03,z));
    for (let n=0;n<34;n++) tick();
    const ground = root.position.y, drop = label === "Roll";
    const front = z - 3.9;
    const barrier = physics.addBox(
      new Vector3(x,ground+base+h/2,front+(drop?1:-1)*d/2),
      new Vector3(2.8,h,d),root.quaternion.clone().identity());
    if (drop) leave(new Vector3(x,ground+h+0.93,z));
    for (let n=0;n<16;n++) tick();
    input.stick.forward=gain;
    input.keys.add("ShiftLeft");
    let entered=false, after=0;
    for(let i=0;i<240;i++){
      if (!drop && !entered && root.position.z-front < 1.08 && vault.plan(0,4)?.kind===label)
        input.jump=true;
      tick();
      const p=vault.route;
      if (p && !entered){
        entered=true;
        console.log(label,p.kind,i,JSON.stringify(p));
      }
      if(entered && !p) after++;
      if(i%40===0) console.log(label,i,root.position.toArray(),vault.hint,physics.primary.landingSpeed);
      trace.push({label,h,d,base,front,x,ground,i,after,active:vault.label,
        visible:root.visible, phase:p?p.time/p.duration:null, take:root.userData.motionTake, seconds:root.userData.takeSeconds,
        pos:root.position.toArray(),orient:root.quaternion.toArray(),
        offset:joints[0].position.toArray(),pose:joints.flatMap(j=>j.quaternion.toArray())});
      if (after>=(label==="Mantle"?31:41)) break;
      if (!entered && i>131) break;
    }
    physics.world.removeRigidBody(barrier);
  }
  // Optional directional review in the same mounted game. Let the lead
  // settle between attacks, then add stick input at onset or four ticks later.
  if (mode.endsWith("-aim-traversal")) {
    const {fight} = window.refs;
    for (let j = 0; j < 8; j++) {
      const heading = j * Math.PI / 4;
      const forward = new Vector3(-Math.sin(heading), 0, -Math.cos(heading));
      input.keys.clear();
      input.stick.right = input.stick.forward = 0;
      fight.reset();
      setYaw(0);
      leave(new Vector3(x, elevation(928, 4088) + 1.03, z));
      for (let i = 0; i < 22; i++) tick();
      let contacts = 0;
      for (let i = 0; i < 36; i++) {
        input.keys.clear();
        if (i === 0) input.keys.add("KeyJ");
        if (i === (j % 2 ? 4 : 0)) {
          input.stick.right = forward.x;
          input.stick.forward = -forward.z;
        }
        tick();
        if (!fight.combo.active) continue;
        contacts++;
        const facing = new Vector3(0, 0, -1).applyQuaternion(root.quaternion);
        const pos = name => root.getObjectByName(name).getWorldPosition(new Vector3());
        const hand = pos("handL").sub(root.position);
        const left = root.worldToLocal(pos("footL")), right = root.worldToLocal(pos("footR"));
        if (!(forward.dot(facing) > .999 && forward.dot(hand) > .6 && right.x-left.x > .1))
          throw Error("Punch facing, reach or foot placement at heading " + heading);
      }
      if (!contacts) throw Error("No contact window at heading " + heading);
    }
  }
  stop();
  return trace;
};
