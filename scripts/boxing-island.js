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
  const {life,fight}=window.refs;
  const target=life.people.find(a=>a.enabled && a.role==="chat" && a.aboard<0);
  Object.assign(target,{x:root.position.x,z:root.position.z-1.02,yaw:Math.PI,pause:3,talk:0,pace:0,walking:false});
  const trace=[],events=[];
  let i;
  const strike=life.crowd.strike.bind(life.crowd);
  life.crowd.strike=(id,h)=>{events.push({i,move:fight.combo.move,id,force:h.strength});strike(id,h);};
  const sample=g=>{
    const nodes=["sway",...boneNames].map(n=>g.getObjectByName(n));
    const point=name=>g.getObjectByName(name).getWorldPosition(new Vector3()).toArray();
    const knuckle=side=>{
      const palm=g.getObjectByName("hand"+side);
      return palm.localToWorld(palm.position.clone().setZ(0).normalize().multiplyScalar(.135)).toArray();
    };
    return {fists:{L:knuckle("L"),R:knuckle("R")},pose:nodes.flatMap(b=>b.quaternion.toArray()),offset:nodes[0].position.toArray(),
      orient:g.quaternion.toArray(),pos:g.position.toArray(),take:g.userData.motionTake,
      joints:Object.fromEntries(["head","chest","pelvis","handL","handR","footL","footR","shoulderL","shoulderR"].map(n=>[n,point(n)]))};
  };
  for(i=0;i<152;i++){
    input.keys.clear();
    if(i>6&&i<31)input.keys.add("KeyL");
    if([44,63,87].includes(i))input.keys.add("KeyJ");
    const draw=[56,78,103].includes(i);
    tick(draw);
    if(draw)await fetch("http://local/strike-"+i+".jpg",{
      method:"POST",body:await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.94)),
    });
    const b=life.actorFor(target);
    trace.push({i,move:fight.combo.move,t:fight.combo.t,a:sample(root),b:b&&sample(b),label:fight.label});
    if(i%15===0)console.log(i,fight.label,Math.hypot(target.x-root.position.x,target.z-root.position.z));
  }
  console.log(JSON.stringify(events));
  stop();
  return {trace,events};
};
