// Staged starting positions, then actual West Island input, AI and rendering.
import {Vector3 as V,CanvasTexture,SRGBColorSpace} from "three";
import {play} from "../src/gameplay/kalos/explore/island";
import {initializePhysics,characterFootOffset} from "../src/engine/physics/physics-world";
import {elevation} from "../src/gameplay/kalos/roads";
import {palmPoint} from "../src/gameplay/kalos/explore/weapon-grip";
window.start=async mode=>{
  await initializePhysics();
  const [,id,,route,style]=mode.split("-");
  let advance,time=performance.now(),hud;
  window.requestAnimationFrame=fn=>{advance=fn;return 1};
  const canvas=document.createElement("canvas");
  canvas.style.cssText="width:928px;height:522px";
  document.body.appendChild(canvas);
  const input={keys:new Set(),look:0,pitch:.09,paused:false,density:"normal",highGraphics:false,
    struggle:{held:false,assist:false,taps:0,active:false}};
  const end=play(canvas,input,d=>hud=d);
  const tick=draw=>{window.capture=draw;advance(time+=1000/30)};
  tick(false);
  const f=window.refs,g=f.root,c=f.custody;
  const x=924.75,z=4123.6,y=elevation(928,4088)+.03;
  const point=(dx,dz)=>new V(x+dx,y+characterFootOffset+.035,z+dz);
  f.leave(point(0,0));f.setYaw(0);
  for(let i=0;i<18;i++)tick(false);
  const u=f.staff(f.reserve("Patrol",x-4,z+3,0));
  u.active=true;u.seen=true;
  const a=u.crew.officers[0],o=a.actor.root;
  f.wanted.report("service","",f.foot(),720,[{name:"Witness",quality:.95}]);
  f.wanted.delay=0;
  a.mode="foot";f.world.attach(o);
  a.motor.setSeated(false,point(0,route==="yield"?4.6:3.9));
  a.yaw=0;
  const trace=[];
  const at=(r,b)=>r.getObjectByName(b).getWorldPosition(new V());
  // Locked cameras let the software renderer reuse the scenery between
  // frames. Every actor is drawn live from the mounted simulation.
  let index=0, previous, backdrop;
  const floor=g.position.y;
  window.camera=(cam,renderer)=>{
    renderer.shadowMap.enabled=false;
    const shot=route==="yield" ? index<32 ? "approach" : "upright"
      : index<19 ? "pursuit" : index<49 ? "impact"
      : route==="escape" && index>=117 ? index>=207 ? "run" : "rise"
      : route==="lose" && index>=153 ? "cuffs" : "ground";
    // Target height, offset down the street, camera position relative to target.
    const [h,d,dx,dy,dz]={
      approach:[.94,1.9,5.35,1.4,.22],
      upright:[1.12,.28,-1.83,.49,1.62],
      pursuit:[.93,.54,5.05,1.31,-.78],
      impact:[.94,-1.24,3.16,1.08,-.64],
      ground:[.37,-1.62,1.64,1.43,-.75],
      cuffs:[.40,-1.84,-.58,1.29,-1.33],
      rise:[.87,-1.39,3.14,1.06,-1.09],
      run:[.95,-2.44,4.04,1.1,-.66],
    }[shot];
    const target=new V(x,floor+h,z+d);
    cam.position.copy(target).add(new V(dx,dy,dz));
    cam.fov=42;cam.far=40;cam.lookAt(target);cam.updateProjectionMatrix();
    const world=f.world, bg=world.background;
    const live=new Set();
    for(const r of [g,o])r.traverse(m=>live.add(m));
    world.traverseVisible(m=>{if(m.isSkinnedMesh || m.isLight)live.add(m)});
    for(const m of live)m.layers.enable(23);
    if(previous!==shot) {
      const hidden=[...live].filter(m=>!m.isLight&&m.layers.isEnabled(0));
      for(const m of hidden)m.layers.disable(0);
      renderer.render(world,cam);
      for(const m of hidden)m.layers.enable(0);
      const plate=document.createElement("canvas");
      plate.width=canvas.width;plate.height=canvas.height;
      plate.getContext("2d").drawImage(canvas,0,0);
      backdrop?.dispose();
      backdrop=new CanvasTexture(plate);
      backdrop.colorSpace=SRGBColorSpace;
      previous=shot;
    }
    const mask=cam.layers.mask;
    cam.layers.set(23);
    world.background=backdrop;
    window.afterCapture=()=>{
      world.background=bg;
      cam.layers.mask=mask;
      for(const m of live)m.layers.disable(23);
    };
  };
  let elapsed=0,old="",free=0;
  const key=(k,v)=>v?input.keys.add(k):input.keys.delete(k);
  const start=performance.now();
  for(let i=0;i<370;i++){
    const stage=c.hold?.stage??c.stage;
    if(stage==="Struggle")elapsed++;
    input.struggle.taps=route==="escape"&&stage==="Struggle"&&elapsed%4===1?1:0;
    if(route==="yield" && i===4)input.surrender=true;
    key("KeyW",route!=="yield"&&i<24||c.escapes>0);
    key("ShiftLeft",c.escapes>0);
    key("KeyQ",route==="miss"&&stage==="Lunge");
    const capture=style==="film" || style==="approach"&&i<32 || style==="exit"&&i>=207 || style==="probe"&&[0,14,26,32,38,45,52,60,68,75,85,96,110,125,145,162,170,177,184,190,200,210,224].includes(i);
    index=i;
    tick(capture);
    const now=c.hold?.stage??c.stage;
    const pos=(r,b)=>g.worldToLocal(at(r,b)).toArray();
    const frame={i,visible:g.visible,stage:now,effort:c.hold?.effort.progress??0,level:f.wanted.level,
      lead:g.position.toArray(),officer:o.position.toArray(),yaw:g.rotation.y,
      head:pos(g,"head"),copHead:pos(o,"head"),hands:["L","R"].map(s=>({
        shoulder:pos(g,"shoulder"+s),wrist:pos(g,"hand"+s),
        palm:g.worldToLocal(palmPoint(o,s)).toArray(),copShoulder:pos(o,"shoulder"+s)})),
      rings:g.getObjectByName("Patrol cuffs")?.visible??false};
    trace.push(frame);
    if(now!==old){console.log(id,route,i,now,(performance.now()-start)/1000);old=now;}
    if(capture){
      await fetch("http://local/"+String(i).padStart(4,"0")+".jpg",{method:"POST",body:await new Promise(r=>canvas.toBlob(r,"image/jpeg",.95))});
      if(i%20===0)console.log("frame",i,(performance.now()-start)/1000);
    }
    if(now==="Blackout" || (route==="miss" && i>70) || (c.escapes && ++free>25))break;
  }
  backdrop?.dispose();
  end();
  return {id,route,trace};
};
