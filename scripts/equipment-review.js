import * as T from "three";
import {createLead} from "../src/gameplay/kalagun/cast/model";
import {perform} from "../src/gameplay/kalagun/cast/performance";
import {defaultWardrobe} from "../src/gameplay/characters/wardrobe-schema";
import {Arsenal} from "../src/gameplay/kalos/explore/arsenal";
import {armView,sight} from "../src/gameplay/kalos/explore/perspective";
import {palmPoint} from "../src/gameplay/kalos/explore/weapon-grip";

const V=T.Vector3;
const dt=1/60;
export function rig(id){
  const scene=new T.Scene();
  const actor=createLead(id,defaultWardrobe[id]);
  const {root,body}=actor;
  const motion=perform(root,0),showArms=armView(body);
  const physics={world:{castRay:()=>undefined},primary:{}};
  const gear=new Arsenal(scene,physics,{combo:{t:0,evade:0},life:{people:[]}},[],()=>{},()=>{});
  const cam=new T.PerspectiveCamera(56,16/9,.04,70);
  scene.add(root);
  function step(keys,first=false,x=0,z=0,pitch=-.12,yaw=0) {
    gear.layer.restore();
    const speed=Math.hypot(x,z);
    gear.tick(dt,new Set(keys),true);
    gear.moving=T.MathUtils.damp(gear.moving,T.MathUtils.smoothstep(speed,.06,.68),14,dt);
    gear.update(dt);
    root.rotation.y=yaw;
    const v=new V(x,0,z).applyQuaternion(root.quaternion);
    root.position.addScaledVector(v,dt);
    const travel={x:v.x,z:v.z,terrain:()=>0,control:{x:v.x,z:v.z,aim:gear.aim,gaze:0}};
    gear.fire(root.position,yaw,pitch,speed,first,yaw,root);
    motion.update(dt,speed,true,undefined,undefined,false,travel);
    const {eye,look}=sight(root.position,yaw,pitch,first,gear.aim,gear.drop,()=>false);
    cam.position.copy(eye).addScaledVector(look,first?0:-2.2);
    cam.lookAt(eye.add(look));
    cam.fov=first ? 74-18*gear.aim:52;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    showArms(first);
    gear.draw(dt,root,cam,true,speed,travel,first,true);
    const a=gear.models.get(gear.selected), d=gear.item;
    const primary=a?.g.visible && gear.ready>=.24 ? palmPoint(root,"R").distanceTo(a.g.position):0;
    let left=0,ring;
    if(a && d && !d.melee && gear.ready>=.76){
      const p=(d.support?.clone()??new V(-.061,-.022,-.061)).lerp(a.cell.position,gear.cellReach);
      left=palmPoint(root,"L").distanceTo(a.g.localToWorld(p));
      if(d.kind==="photon" && first && gear.aim>.999 && gear.kick<.001) {
        const pt=a.g.localToWorld(new V(0,.234,-.11)).project(cam);
        ring=Math.hypot(pt.x,pt.y);
      }
    }
    return {id,device:d?.name,state:gear.status,time:gear.time,ready:gear.ready,energy:gear.energy,
      cell:gear.cellReach,primary,left,ring,first,take:root.userData.motionTake,source:root.userData.motionSource,
      seconds:root.userData.takeSeconds,hand:palmPoint(root,"R").toArray(),body:root.position.toArray(),
      muzzle:a && a.g.localToWorld(d.muzzle.clone()).toArray()};
  }
  return {scene,body,root,cam,gear,step};
}

export function drills(id){
  const r=rig(id),runs=[];
  for(let slot=0;slot<10;slot++){
    const frames=[],gun=slot>=3;
    for(let i=0;i<249;i++){
      const keys=[];
      if(i===0)keys.push("Digit"+((slot+1)%10));
      if(i>=36 && i<154 && gun)keys.push("KeyZ");
      if(i>=96 && i<145 && gun)keys.push("KeyJ");
      if(i===155 && gun)keys.push("KeyN");
      if(i>=59 && i<77 && gun)keys.push("KeyC");
      if(i===220)keys.push("KeyX");
      const x=i>=38 && i<57 ? -1.4:i>=59&&i<77 ? 1.25:0;
      const z=i>=26 && i<38 ? -1.6:0;
      frames.push(r.step(keys,i>=78 && i<216,x,z,-.12+.12*Math.sin(i/19),Math.sin(i*.026)*1.52));
    }
    runs.push({slot,frames});
  }
  return runs;
}
