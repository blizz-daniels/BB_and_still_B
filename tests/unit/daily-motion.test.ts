import {expect,it} from "vitest";
import {Group,Quaternion,Vector3 as V} from "three";
import {createLead} from "../../src/gameplay/kalagun/cast/model";
import {defaultWardrobe} from "../../src/gameplay/characters/wardrobe-schema";
import {perform} from "../../src/gameplay/kalagun/cast/performance";
import {creatorRig} from "../../src/gameplay/kalos/models/creator";
import {DanfoRide} from "../../src/gameplay/kalos/explore/danfo";
import {carTake,travelSeconds} from "../../src/gameplay/kalos/explore/carTake";
import {Handset} from "../../src/gameplay/kalos/explore/handset";
import {finishPunch} from "../../src/gameplay/kalos/explore/boxing";
import {seconds} from "../../src/gameplay/kalagun/cast/source-time";

const ids=["charles","reggie"] as const;
const at=(g:Group,n:string)=>g.getObjectByName(n)!.getWorldPosition(new V());
for(const id of ids){
  it(id+" keeps the steering hands on the moving rim in both directions",()=>{
    const frame=new Group();
    frame.rotation.y=.59;
    frame.position.set(912,.56,4101);
    const rig=creatorRig(2,"#b5422a",true,undefined,true);
    rig.root.rotation.y=Math.PI;
    const g=createLead(id,defaultWardrobe[id]).root;
    frame.add(rig.root,g);
    const anim=perform(g,0,.46),pose=carTake(g);
    const cabin=rig.cabin!,rim=rig.rim!;
    for(let i=0;i<120;i++){
      pose.restore();
      const steer=.46*Math.sin(i*.082);
      anim.update(1/60,0,true,"Sit");
      anim.layer(1/60,"Steer",steer/.5);
      rim.rotation.z=-Math.max(-.68,Math.min(.68,steer*1.55));
      pose.apply(frame,cabin,cabin.hip,undefined,travelSeconds,false,new V(),0,1/60,true,steer,false,false,rim);
      if(i<24)continue;
      for(const side of ["L","R"]){
        const hand=g.getObjectByName("hand"+side)!;
        const tip=hand.position.clone().normalize().applyQuaternion(hand.getWorldQuaternion(new Quaternion()))
          .multiplyScalar(.078).add(at(g,"hand"+side));
        const goal=rim.localToWorld(new V(side==="R"?-.174:.174,0,0));
        expect(tip.distanceTo(goal)).toBeLessThan(.045);
      }
    }
    anim.dispose();
  });
  it(id+" opens the route door, sits, alights and relinquishes the seat",()=>{
    const rig=creatorRig(8,"#ffb412",true,undefined,true);
    rig.root.position.set(905,.37,4114);
    rig.root.rotation.y=-1.37;
    rig.root.scale.x=-1;
    const g=createLead(id,defaultWardrobe[id]).root;
    const world=new Group();world.add(g,rig.root);
    const outside=rig.root.localToWorld(new V(3.15,0,.77));
    g.position.copy(outside);
    const anim=perform(g,0,.46),ride=new DanfoRide(g);
    const door=rig.doors.find(d=>d.door.name==="door_rear_right")!;
    for(const leaving of [false,true]){
      ride.begin(rig,outside,leaving?outside:undefined);
      let open=0,max=0,clicks=0;
      const prev=g.position.clone();
      for(let i=0;i<170 && ride.busy;i++){
        ride.restore();
        const latch=ride.stepTime(1/30);
        ride.pose(1/30,rig,anim);
        if(latch){
          clicks++;
          expect(door.door.userData.open).toBe(0);
        }
        open=Math.max(open,door.door.userData.open);
        max=Math.max(max,prev.distanceTo(g.position));prev.copy(g.position);
        expect(g.parent).toBe(world);
      }
      expect(clicks).toBe(1);
      expect(max).toBeLessThan(.28);
      expect(open).toBeGreaterThan(.95);
      expect(door.door.position.distanceTo(door.door.userData.track)).toBeCloseTo(0);
      expect(ride.busy).toBe(false);
      expect(ride.done).toBe(leaving);
      if(!leaving)expect(g.userData.motionTake).toBe("Passenger");
    }
    expect(g.position.distanceTo(outside)).toBeLessThan(.02);
    ride.clear();anim.dispose();
  });
  it(id+" puts the phone at the ear, stows it on release and cancels on conflict",()=>{
    const g=createLead(id,defaultWardrobe[id],true).root;
    const phone=new Handset(g),anim=perform(g,0,.46);
    const phases=new Set();
    for(let i=0;i<300;i++){
      phone.restore();const t=phone.step(1/60,i<129,true);
      anim.update(1/60,0,true);anim.layer(1/60,t===undefined?undefined:"Call",t);phone.draw();
      phases.add(g.userData.motionLayer);
      if(phone.prop.visible){
        const hand=g.getObjectByName("handR")!;
        expect(phone.prop.parent).toBe(hand);
        expect(hand.worldToLocal(phone.prop.getWorldPosition(new V())).distanceTo(hand.userData.palm)).toBeLessThan(.025);
      }
      if(i===125){
        expect(phone.prop.visible).toBe(true);
        expect(phone.prop.getWorldPosition(new V()).distanceTo(at(g,"head"))).toBeLessThan(.19);
      }
    }
    expect(phases.has("PhoneIn")&&phases.has("Call")&&phases.has("PhoneOut")).toBe(true);
    expect(phone.prop.visible).toBe(false);
    phone.step(seconds("PhoneIn"),true,true);phone.draw();
    expect(phone.step(.02,true,false)).toBeUndefined();
    expect(phone.prop.visible).toBe(false);
    expect(phone.step(.02,true,true)).toBeUndefined();
    phone.dispose();anim.dispose();
  });
  it(id+" reaches through the shoulder without lengthening bones or snapping the elbow straight",()=>{
    const g=createLead(id,defaultWardrobe[id]).root;
    const b=createLead("reggie",defaultWardrobe.reggie).root;
    b.position.z=-1.22;
    const marks=[];
    for(const move of ["Jab","Cross","Hook"] as const){
      const side=move==="Cross"?"R":"L";
      const s=at(g,"shoulder"+side),e=at(g,"elbow"+side);
      const len=s.distanceTo(e)+e.distanceTo(at(g,"hand"+side));
      finishPunch(g,move,.46,false,b);
      const amount=at(g,"hand"+side).distanceTo(s)/len;
      expect(amount).toBeGreaterThan(.935);expect(amount).toBeLessThan(.996);
      marks.push(amount);
    }
    expect(marks[1]).toBeGreaterThan(marks[0]!);
    expect(marks[0]).toBeGreaterThan(marks[2]!);
  });
}
