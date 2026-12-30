import {Vector3 as V,Quaternion} from "three";
import {play} from "../src/gameplay/kalos/explore/island";
import {initializePhysics,characterFootOffset as offset} from "../src/engine/physics/physics-world";
import {elevation} from "../src/gameplay/kalos/roads";
import {places,address,counterZ} from "../src/gameplay/kalos/explore/places";
import {tableOne} from "../src/gameplay/kalos/explore/dining";
import {markets} from "../src/gameplay/kalos/explore/economy";
import {routes,stops} from "../src/gameplay/kalos/explore/flow";
import {reviewView} from "./review-view";
import {captureSound} from "./review-sound";
window.start=async mode=>{
 await initializePhysics();
 const [,id,,part,style]=mode.split("-");
 let advance,time=performance.now(),hud;
 window.requestAnimationFrame=fn=>{advance=fn;return 1};
 const canvas=document.createElement("canvas");
 canvas.style.cssText="width:800px;height:450px";
 document.body.appendChild(canvas);
 const input={lead:id,keys:new Set(),look:0,pitch:.09,paused:false,density:"normal",highGraphics:false};
 const sound=captureSound(input);
 const end=play(canvas,input,h=>hud=h);
 const fps=30;
 const tick=(draw=false,dt=1/fps)=>{window.capture=draw;advance(time+=1000*dt)};
 tick();
 const f=window.refs,g=f.root,{life}=f;
 const view=reviewView(canvas,part!=="car");
 let center,eye,shot,actors,fov;
 const camera=(name,aim,from,items=[],lens=39)=>{
   center=aim;eye=from;actors=[g,...items].filter(Boolean);shot=name;fov=lens;
 };
 window.camera=(cam,renderer)=>{
   renderer.shadowMap.enabled=false;
   cam.position.copy(eye);cam.fov=fov;cam.far=45;cam.lookAt(center);cam.updateProjectionMatrix();
   view.render(f.world,cam,renderer,shot,actors);
 };
 const stand=(at,yaw)=>{
   f.setYaw(yaw);f.leave(at.clone().add(new V(0,offset+.045,0)));
   for(let i=0;i<16;i++)tick();
 };
 const rows=[];
 const at=(o,name)=>o.getObjectByName(name).getWorldPosition(new V());
 const frame=async(i,probe,values,show=true)=>{
   const draw=show && i>=Number(mode.split("-")[5]??0) && (style==="film"||style==="probe"&&probe.includes(i));
   sound.frame(i/fps);tick(draw);
   const data={i,shot,take:g.userData.motionTake,visible:g.visible,pos:g.getWorldPosition(new V()).toArray(),...values()};
   rows.push(data);
   if(probe.includes(i))console.log(i,shot,data.take,hud?.action,JSON.stringify(data).slice(105,250));
   if(draw)await fetch("http://local/"+String(i).padStart(4,"0")+".jpg",{method:"POST",body:await new Promise(r=>canvas.toBlob(r,"image/jpeg",.95))});
 };
 if(part==="route"){
   stand(new V(912.5,elevation(928,4088),4129),0);
   // One continuous input stream. Keep the cameras inside the parking strip.
   for(let i=0;i<186;i++){
     const [segment,z,x,d,lens]=i<65 ? ["Walk",4127.56,3.85,-.96,38]
       : i<103 ? ["Jog",4124.09,3.25,.6,48]
       : i<130 ? ["Sprint",4119.82,3.29,-.26,52]
       : ["Brake",4114.83,5.5,-1.02,38];
     camera(segment,new V(912.5,1.48,z),new V(912.5+x,1.81,z+d),[],lens);
     input.keys.clear();
     if(i>=9 && i<155)input.keys.add("KeyW");
     if(i<51)input.keys.add("AltLeft");
     if(i>=93)input.keys.add("ShiftLeft");
     await frame(i,[1,27,49,71,92,107,119,136,151,169,185],()=>({
       seconds:g.userData.takeSeconds,phase:g.userData.stridePhase,source:g.userData.motionSource,
       feet:["L","R"].map(side=>at(g,"foot"+side).toArray())}));
   }
 }
 if(part==="food"||part==="extra"||part==="all"){
   const v=places.find(p=>p.kind==="Restaurant"),seat=tableOne(v);
   const place=(x,z)=>{
      const p=address(v,x,z);stand(new V(p.x,v.floor,p.z),v.r);
   };
   place(0,counterZ(v)+1.28);
   input.action=true;tick();
   if(f.locals.dialogue){input.choice=0;tick();input.choice=0;tick()}
   place(seat.x+.91,seat.z+.075);
   input.action=true;tick();
   const meal=f.meal;
   if(!meal)throw Error("No dining seat");
   const a=meal.anchor;
   const local=(...args)=>a.localToWorld(new V(...args));
   const near=id==="charles";
   camera(near?"rice":"zobo",local(0,1.04,-.23),local(near?1.48:-1.48,1.48,-1.53),[a,meal.chair],39);
   // Advance omitted portions at the same simulation rate as the review.
   const start=near?97:282, finish=start+71;
   for(let i=0;i<finish+1;i++){
     if(i<start){const n=Math.min(2,start-i);tick(false,n/30);i+=n-1;continue}
     const j=i-start+400;
     await frame(j,[400,430,446,468],()=>({label:meal.label,lip:meal.lipError,grip:meal.gripError,contact:meal.contact}));
   }
   input.action=true;tick();
   if(f.meal)throw Error("meal did not finish");
 }
 if(part==="car"||part==="rider"||part==="extra"){
   const car=f.vehicles[0],r=car.frame,rig=car.rig;
   for(let i=0;i<15;i++)tick();
   const local=(x,y,z)=>r.localToWorld(new V(x,y,z));
   stand(local(1.68,.01,.17),Math.atan2(r.position.x-local(1,0,0).x,r.position.z-local(1,0,0).z)+Math.PI);
   const door=name=>rig.doors.find(a=>a.door.name===name).door;
   const outside=()=>camera("outside",local(.93,.91,.08),local(4.72,1.86,2.28),[r],40);
   outside();
   const markers=[0,12,31,48,62,77,93,106,118,134,150,169,185,207];
   const rider=part!=="car";
   for(let i=0;i<(rider?235:204);i++){
     input.keys.clear();
     if(i===4||(!rider&&i===119))input.action=true;
     if(i===84){
       if(rider){input.passenger=true;camera("passenger",local(-1.36,.9,.01),local(-5.41,2.07,2.07),[r]);}
       else camera("wheel",local(.41,1.09,-.39),local(2.52,1.39,.31),[r],34);
     }
     if(!rider&&i>=86&&i<115)input.keys.add(i<100?"KeyA":"KeyD");
     if(!rider&&i===118)outside();
     await frame(i,markers,()=>({
       driver:!!f.current,angle:door("door_front_left").rotation.y,rider:f.passenger?.state,
       other:door("door_front_right").rotation.y,turn:rig.rim.rotation.z,
       grip:["R","L"].map((side,j)=>{
         const h=g.getObjectByName("hand"+side);
         const tip=h.position.clone().normalize().applyQuaternion(h.getWorldQuaternion(new Quaternion())).multiplyScalar(.078).add(at(g,"hand"+side));
         return tip.distanceTo(rig.rim.localToWorld(new V(j?.174:-.174,0,0)));
       })
     }), !rider||i>=84);
     if(i===9&&!f.current)throw Error("entry failed "+hud?.hint);
   }
 }
 if(part==="street"||part==="test"||part==="all"){
   const street=new V(924.75,elevation(928,4088)+.03,4123.6);
   stand(street,0);
   const phone=g.getObjectByName("West Island phone");
   camera("call",street.clone().add(new V(0,1.18,0)),street.clone().add(new V(2.13,1.5,-1.93)),[phone],34);
   for(let i=0;i<108;i++){
     if(i===3) input.keys.add("KeyN");
     if(i===64)input.keys.delete("KeyN");
     await frame(i,[0,15,37,61,80,106],()=>({phone:phone.visible,layer:g.userData.motionLayer,
       ear:phone.getWorldPosition(new V()).distanceTo(at(g,"head"))}));
   }
   for(let i=0;i<20;i++)tick();
   const npc=life.people.find(a=>a.enabled&&a.role==="chat"&&a.aboard<0);
   Object.assign(npc,{x:g.position.x,z:g.position.z-.89,yaw:Math.PI,pause:4,pace:0,talk:0,walking:false});
   for(let i=0;i<6;i++)tick();
   const friend=life.actorFor(npc);
   camera("greet",street.clone().add(new V(0,.91,-.45)),street.clone().add(new V(2.94,1.42,.24)),[friend],36);
   for(let i=108;i<165;i++){
     if(i===111)input.action=true;
     await frame(i,[112,133,158],()=>({state:f.meeting.state,hand:at(g,"handR").distanceTo(at(friend,"handR"))}));
   }
   const m=markets[0],customer=m.customer;
   const seller=life.seller(m.id);
   const angle=Math.atan2(customer.x-m.x,customer.z-m.z);
   stand(new V(customer.x,elevation(customer.x,customer.z)+.04,customer.z),angle);
   const shop=life.actorFor(seller);
   const note=f.world.getObjectByName("Market payment"),bag=f.world.getObjectByName("Market parcel");
   const cen=g.position.clone().lerp(shop.position,.5).add(new V(0,.94,0));
   const side=new V(-2.81,1.07,1.92).applyAxisAngle(new V(0,1,0),angle);
   camera("shop",cen,cen.clone().add(side),[shop,note,bag,...life.props.pieces.filter(p=>p.node.position.distanceTo(cen)<3).map(p=>p.node)],36);
   console.log("market",g.position.toArray(),shop.position.toArray(),hud?.action);
   for(let i=165;i<252;i++){
     if(i===170)input.action=true;
     await frame(i,[165,182,191,209,228,248],()=>({state:f.meeting.state,cash:life.wallet.balance,note:note.visible,bag:bag.visible}));
   }
 }
 if(part==="bus"||part==="test"||part==="all"){
   const stop=stops[0],r=routes[stop.route],at=r.pose(stop.s+.55,1,-stop.curb-1.02);
   const bus=life.trafficList().find(a=>a.enabled && a.model===8 && a.dir===-1 && a.route===stop.route);
   const position=r.pose(stop.s,-1,stop.curb-2.38);
   Object.assign(bus,position,{speed:0,s:stop.s,served:false,stopId:stop.id,dwell:2.82,shift:stop.curb-4.5});
   stand(new V(at.x,elevation(at.x,at.z)+.045,at.z),Math.atan2(at.x-bus.x,at.z-bus.z));
   const rig=life.shuttle(bus.id);
   if(!rig)throw Error("missing service "+bus.id);
   const local=(x,y,z)=>rig.root.localToWorld(new V(x,y,z));
   console.log("stop",bus.id,rig.root.worldToLocal(g.position.clone()).toArray(),hud?.action,bus.dwell);
   camera("danfo",local(1.48,.99,.21),local(4.86,2.12,-2.09),[rig.root],36);
   const off=part==="bus"?0:252;
   for(let i=0;i<146;i++){
     if(i===5)input.action=true;
     await frame(i+off,[0,8,26,44,61,79,92,112,136].map(n=>n+off),()=>({
       bus:life.wallet.ride?.id,dwell:bus.dwell,motion:g.userData.motion,
       angle:rig.doors.find(d=>d.door.name==="door_rear_right").door.userData.open,cash:life.wallet.balance}));
     if(i===12&&!life.wallet.ride)throw Error("missed bus "+hud?.hint);
   }
 }
 view.dispose();end();
 return {id,part,fps,rows,audio:sound.events};
};
