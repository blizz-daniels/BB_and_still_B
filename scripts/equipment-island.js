import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { palmPoint } from "../src/gameplay/kalos/explore/weapon-grip";
import { Vector3 } from "three";

// Mounted scene, real input path. Capture only selected frames under software GL.
window.start = async (mode) => {
  await initializePhysics();
  const canvas=document.createElement("canvas");
  canvas.style.cssText="width:840px;height:498px";
  document.body.appendChild(canvas);
  let step,time=performance.now();
  window.requestAnimationFrame=fn=>{step=fn;return 1;};
  const input={keys:new Set(),look:0,pitch:-.12,paused:false,highGraphics:false,
    density:"normal",stick:{forward:0,right:0}};
  const stop=play(canvas,input,()=>{});
  const trace=[];
  async function run(frames,keys,photo=""){
    input.keys.clear(); for(const key of keys)input.keys.add(key);
    for(let i=0;i<frames;i++){
      window.capture=!!photo && i===frames-1;
      step(time+=1000/60);
      const {root,gear,cam}=window.refs;
      const obj=gear.models.get(gear.selected);
      const primary=obj?.g.visible && gear.ready>=.24 ? palmPoint(root,"R").distanceTo(obj.g.position):0;
      let left=0,centre;
      if(obj && gear.item?.support && gear.ready>.76){
        const point=gear.item.support.clone().lerp(obj.cell.position,gear.cellReach);
        left=palmPoint(root,"L").distanceTo(obj.g.localToWorld(point));
        if(input.firstPerson && gear.aim>.995 && gear.kick<.01){
          const sight=obj.g.localToWorld(new Vector3(0,.234,-.11)).project(cam);
          centre=Math.hypot(sight.x,sight.y);
        }
      }
      trace.push({slot:gear.selected,state:gear.status,energy:gear.energy,take:root.userData.motionTake,
        primary,left,centre,view:canvas.dataset.view,low:gear.low,draw:gear.ready,service:gear.cellReach});
      if(window.capture){
        await fetch("http://local/"+photo+".jpg",{method:"POST",body:await new Promise(r=>canvas.toBlob(r,"image/jpeg",.95))});
        console.log(mode,photo,JSON.stringify(trace.at(-1)));
      }
    }
  }
  await run(26,[]);
  await run(32,["Digit5"]);
  await run(37,["KeyZ"],"shoulder");
  input.firstPerson=true;
  await run(14,["KeyZ"],"sight");
  await run(2,["KeyZ","KeyJ"]);
  await run(15,["KeyZ"]);
  await run(25,["KeyN"],"cell");
  await run(32,[]);
  await run(26,["KeyC","KeyA","KeyZ"]);
  input.firstPerson=false;
  await run(48,["Digit4"]);
  await run(28,["KeyZ","KeyD"]);
  await run(26,["KeyX"]);
  const max=k=>Math.max(...trace.map(f=>f[k]??0));
  console.log("Palm errors",max("primary"),max("left"),"ring NDC",max("centre"),"energy",Math.min(...trace.map(f=>f.energy)),trace.at(-1).energy);
  stop();
  return {mode,trace};
};
