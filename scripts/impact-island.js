import {Vector3 as V} from "three";
import {play} from "../src/gameplay/kalos/explore/island";
import {initializePhysics,characterFootOffset} from "../src/engine/physics/physics-world";
import {elevation} from "../src/gameplay/kalos/roads";
import {reviewView} from "./review-view";
import {captureSound} from "./review-sound";

window.start=async mode=>{
  await initializePhysics();
  const [,id,,style]=mode.split("-");
  let advance,time=performance.now();
  window.requestAnimationFrame=fn=>{advance=fn;return 1};
  const canvas=document.createElement("canvas");
  canvas.style.cssText="width:864px;height:486px";
  document.body.appendChild(canvas);
  const input={lead:id,keys:new Set(),look:0,pitch:.09,paused:false,density:"normal",highGraphics:false};
  const audio=captureSound(input);
  const end=play(canvas,input,()=>{});
  const tick=draw=>{window.capture=draw;advance(time+=1000/60)};
  tick(false);
  const f=window.refs,g=f.root,{life,fight}=f;
  const x=924.75,z=4123.6;
  f.leave(new V(x,elevation(928,4088)+.03+characterFootOffset+.035,z));f.setYaw(0);
  for(let i=0;i<50;i++)tick(false);
  const target=life.people.find(a=>a.enabled && a.role==="chat" && a.aboard<0);
  Object.assign(target,{x:g.position.x,z:g.position.z-1.02,yaw:Math.PI,pause:3,talk:0,pace:0,walking:false});
  const trace=[],events=[];
  let i;
  const strike=life.crowd.strike.bind(life.crowd);
  life.crowd.strike=(who,h,delay)=>{
    events.push({i,move:fight.combo.move,who,force:h.strength,delay});
    console.log(i,fight.combo.move,"impact",delay);
    strike(who,h,delay);
  };
  const view=reviewView(canvas);
  const focus=new V(x,g.position.y+.92,z-.84);
  window.camera=(cam,renderer)=>{
    renderer.shadowMap.enabled=false;
    cam.position.copy(focus).add(new V(3.08,.59,id==="charles"?.46:-.66));
    cam.fov=39;cam.far=40;cam.lookAt(focus);cam.updateProjectionMatrix();
    const enemy=life.actorFor(target);
    view.render(f.world,cam,renderer,1,enemy?[g,enemy]:[g]);
  };
  for(i=0;i<156;i++){
    input.keys.clear();
    if(i>5&&i<31)input.keys.add("KeyL");
    if([44,63,87].includes(i))input.keys.add("KeyJ");
    const draw=style==="film" && i>=24 || style==="probe" &&
      [25,46,53,56,57,60,69,76,80,87,99,104,108,112,119,126,136,150].includes(i);
    audio.frame(i/60);
    tick(draw);
    const b=life.actorFor(target);
    const at=(r,name)=>r?.getObjectByName(name)?.getWorldPosition(new V()).toArray();
    trace.push({i,move:fight.combo.move,t:fight.combo.t,stop:fight.hitstop,visible:g.visible,
      other:b?.visible,base:g.position.toArray(),chest:at(g,"chest"),arms:["L","R"].map(side=>["shoulder","elbow","hand"].map(n=>at(g,n+side))),head:at(g,"head"),face:at(b,"head"),left:at(g,"handL"),right:at(g,"handR")});
    if(draw)await fetch("http://local/"+String(i).padStart(4,"0")+".jpg",{
      method:"POST",body:await new Promise(r=>canvas.toBlob(r,"image/jpeg",.95))
    });
  }
  view.dispose();end();
  return {id,trace,events,audio:audio.events};
};
