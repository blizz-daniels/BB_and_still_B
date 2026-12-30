import { Vector3 } from "three";
import { play } from "../src/gameplay/kalos/explore/island";
import { initializePhysics } from "../src/engine/physics/physics-world";
import { places,address,counterZ } from "../src/gameplay/kalos/explore/places";
import {tableOne} from "../src/gameplay/kalos/explore/dining";
import {characterFootOffset} from "../src/engine/physics/physics-world";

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
  function tick(draw = false, delta=1/60) {
    window.capture = draw;
    step((time += 1000 * delta));
  }
  tick();
  const {root,leave,setYaw,life,locals}=window.refs;
  const v=places.find(p=>p.kind==="Restaurant"), seat=tableOne(v);
  function place(x,z) {
    const at=address(v,x,z);
    setYaw(v.r);
    leave(new Vector3(at.x,v.floor+characterFootOffset+.05,at.z));
    for(let n=0;n<15;n++)tick();
  }
  const {wallet}=life, balance=wallet.balance;
  place(0,counterZ(v)+1.28);
  console.log(v.code,canvas.dataset.venue,locals.available,root.position.toArray());
  input.action=true;tick();
  if(locals.dialogue){
    input.choice=0;tick();
    input.choice=0;tick();
  }
  const paid=balance-wallet.balance;
  console.log("Order",paid,JSON.stringify(wallet.basket));
  if(paid!==350 || wallet.basket.length!==1)throw Error("Order failed");
  place(seat.x+.91,seat.z+.075);
  input.action=true;tick();
  if(!window.refs.meal)throw Error("Table unavailable");
  const rows=[];
  for(let n=0;n<205 && window.refs.meal;n++) {
    const draw=n===54 || n===131;
    tick(draw,.1);
    if(draw)await fetch("http://local/dining-"+n+".jpg",{method:"POST",body:await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",.94))});
    const m=window.refs.meal;
    if(!m)break;
    rows.push({chair:m.chair?.position.z,time:m.time,label:m.label,lip:m.lipError,grip:m.gripError,hit:m.contact,
      take:root.userData.motionTake,source:root.userData.motionSource,pos:root.position.toArray()});
  }
  if(!rows.some(f=>f.chair>.38))throw Error("Missing chair");
  console.log("Finished",rows.length,JSON.stringify([...new Set(rows.map(f=>f.label))]));
  if(window.refs.meal || wallet.basket.length || balance-wallet.balance!==350)throw Error("Meal did not close cleanly");
  input.action=true;tick();
  if(window.refs.meal || wallet.balance!==balance-350)throw Error("Duplicate meal");
  const p=root.position.clone();
  input.stick={right:1,forward:0};
  for(let i=0;i<26;i++)tick();
  const travel=root.position.distanceTo(p);
  console.log("Control returned",travel);
  if(travel<.14)throw Error("Movement failed");
  stop();
  return {id:mode,room:v.code,paid,travel,rows};
};
