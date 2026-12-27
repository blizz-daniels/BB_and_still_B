import * as T from 'three'
import {play} from '../src/gameplay/kalos/explore/island'
import {initializePhysics} from '../src/engine/physics/physics-world'
import {elevation} from '../src/gameplay/kalos/roads'
import {points} from '../src/gameplay/kalos/trip'
window.start=async mode=>{
 await initializePhysics()
 let step;window.requestAnimationFrame=fn=>{step=fn;return 1}
 const canvas=document.createElement('canvas')
 canvas.style.cssText="width:576px;height:324px";document.body.appendChild(canvas);
 const input={keys:new Set(),look:0,pitch:.15,paused:false,density:'normal',highGraphics:false}
 let hud;const stop=play(canvas,input,d=>hud=d);let time=performance.now(),out=[]
 function tick(c=false){window.capture=c;step(time+=100)}
 tick();let f=window.refs,V=T.Vector3
 const output=document.createElement("canvas"); output.width=canvas.clientWidth;output.height=canvas.clientHeight;
 const ctx=output.getContext("2d");let index=0,shotCamera;
 let label="",angle=0,range=1
 window.camera=cam=>{
 cam.far=53;cam.updateProjectionMatrix()
 const p=f.root.getWorldPosition(new V());p.y+=.95
 const offset=new V(3.25,1.04,2.35).applyAxisAngle(new V(0,1,0),angle).multiplyScalar(range)
 cam.position.copy(p).add(offset);cam.lookAt(p)
 }
 async function shot(i){
   ctx.drawImage(canvas,0,0,output.width,output.height);
   const title=label||hud.field||hud.law.phase,info=hud.law.level?"WANTED   "+hud.law.level+"/5":hud.law.files[0]?.status??hud.road;
   ctx.fillStyle="#0c2029e6";ctx.beginPath();ctx.roundRect(13,13,205,45,8);ctx.fill();
   ctx.fillStyle="#ffd389";ctx.font="600 11px sans-serif";ctx.fillText('WEST ISLAND    /    '+info,24,30);
   ctx.fillStyle="white";ctx.font="bold 15px sans-serif";ctx.fillText(title,24,49);
   const blob=await (await fetch(output.toDataURL("image/jpeg",.925))).blob()
   await fetch("http://local/"+String(i).padStart(4,"0")+".jpg",{method:"POST",body:blob})
 }
 const x=912.5,z=4133,ground=elevation(928,4088)+.03
 const point=(d=0,u=0)=>new V(x+u,ground,z-d);
 f.leave(point().add(new V(0,1,0)));f.setYaw(0)
 const held=(key,on)=>on?input.keys.add(key):input.keys.delete(key)
 const art=(p,w,h,d,color,solid=true)=>{
 const obj=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}))
 obj.position.copy(p);obj.castShadow=obj.receiveShadow=true;f.world.add(obj)
 if(solid)f.physics.addBox(p,{x:w,y:h,z:d},obj.quaternion)
 }
 const hurdle=(dist,h,d,tint,width=4,base=0)=>{
 const put=(y,w,height,depth,color,u=0,solid=false)=>art(point(dist,u).add(new V(0,y+base,0)),w,height,depth,color,solid)
 put(h*.5,width,h,d,tint,0,true)
 put(h-.075,width+.03,.12,d+.03,0xffbf44)
 for(let i=-width/2+.18;i<width/2;i+=.47)put(h*.5,.048,h+.03,d+.05,0x26373c,i)
 put(h*.28,width+.05,.095,d+.04,0xe5ded1)
 }
 const scenario=mode.split("-")[1],film=mode.endsWith("film")
 async function save(i,info){
 const data=[i,label,...info]
 out.push(data);if(i%5===0||out.at(-2)?.[1]!==label)console.log(JSON.stringify(data))
 if(window.capture)await shot(i)
 }
 if(scenario==="vault"){
 hurdle(4,.88,.27,0xd56636);hurdle(9,1.65,.18,0x477b79);hurdle(14.7,2.04,4,0x405572);hurdle(21.3,2.04,5.4,0x405572)
 for(let j=0;j<10;j++)tick()
 f.wanted.report("service","",f.foot(),720,[{name:"Witness",quality:.92}])
 let unit
 for(let j=0;j<150;j++){
 tick()
 if(f.patrols[0]&&!unit){unit=f.patrols[0];unit.v.motor.parkAt(point(-2.6,-1.94).add(new V(0,.68,0)),0)}
 if(unit?.crew.officers.some(a=>a.mode==="out"&&a.time>=2.65))break
 }
 let hang=0,leapt=false,air=0
 for(let i=0;i<136;i++){
 let dist=z-f.foot().z,a=unit?.crew.officers.find(a=>a.mode==="foot")
 held("KeyW",dist<26);held("ShiftLeft",true)
 if(f.vault.hanging){hang++;held("KeyD",hang>3&&hang<10);input.jump=hang===12}
 else if(!f.vault.active){
 if(dist<13&&f.vault.plan(0,5))input.jump=true
 if(dist>15.97&&dist<17&&!leapt){input.jump=leapt=true}
 }
 range=dist<12?1.48:1.10;angle=dist<10?.56:-1.98
 tick(film||i%6===0)
 label=f.vault.label||(!f.physics.primary.isGrounded?"Leap":dist<26?"Sprint":"Stand")
 if(a?.vault.active&&!f.vault.active)label="Patrol · "+a.vault.label
 await save(i,[+dist.toFixed(2),+(f.foot().y-ground).toFixed(2),a&&+(z-a.pos.z).toFixed(1),a?.vault.label,f.custody.stage])
 if(dist>25.9&&++air>13)break
 }
 }
 stop();return out
}
