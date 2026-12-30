import {BoxGeometry,Mesh,MeshStandardMaterial,Group,MathUtils,Vector3} from "three";
import {carTake, doorTravel, travelSeconds} from "./carTake";
import type {creatorRig} from "../models/creator";
import type {perform} from "../../kalagun/cast/performance";

type Bus = ReturnType<typeof creatorRig>;
const V=Vector3;
const turn=(a:number,b:number,t:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;

const bandGeometry=new BoxGeometry(.015,.054,1);
const trim=new MeshStandardMaterial({color:0x252326});
// Model 8 has a long rear panel covering two windows. On a route vehicle
// its forward half runs on the outside of the stationary rear section.
export function fitShuttle(rig:Bus){
  const door=rig.doors.find(d=>d.door.name==="door_rear_right")!.door;
  if(door.userData.track)return;
  rig.root.scale.x=-1;
  const fixed=door.clone();
  fixed.name="rear_window";
  const width=1.245;
  fixed.scale.z=door.scale.z=.5;
  fixed.position.z-=width;
  door.parent!.add(fixed);
  const stripe=(mesh:Mesh,size:number)=>{
    for(const h of [.81,.915]){
      const band=new Mesh(bandGeometry,trim);
      band.position.set(.029,h-mesh.position.y,-size*.5);
      band.scale.z=size-.025;
      mesh.add(band);
    }
  };
  stripe(fixed,width*2);
  stripe(door,width*2);
  stripe(rig.doors.find(d=>d.door.name==="door_front_right")!.door,1.36);
  door.userData.track=door.position.clone();
  door.userData.entryZ=.53;
}
export function slide(door:Mesh,t:number){
  const track=door.userData.track;
  if(!track)return;
  door.position.copy(track);
  door.position.x+=.067*MathUtils.smoothstep(t,0,.16);
  door.position.z-=1.13*t;
  door.userData.open=t;
}

// Match the curb-side rear opening on the route model. Keep the on-foot
// actor in world space so the camera, sensors and stop request see one root.
export class DanfoRide {
  private frame=new Group();
  private outside=new V();
  private step=new V();
  private take;
  private yaw=0;
  private approach=0;
  private clock=0;
  private door?:Bus["doors"][number];
  exit?:Vector3;
  constructor(private actor:Group){this.take=carTake(actor)}
  get busy(){return this.clock<this.approach+travelSeconds}
  get done(){return !!this.exit&&!this.busy}
  restore(){this.take.restore()}
  clear(){
    this.restore();
    if(this.door)slide(this.door.door,0);
    this.door=undefined;
    this.exit=undefined;
    this.clock=travelSeconds;
    this.approach=0;
  }
  private mount(rig:Bus){
    fitShuttle(rig);
    this.frame.position.copy(rig.root.position);
    this.frame.rotation.y=rig.root.rotation.y+Math.PI;
    this.door=rig.doors.find(d=>d.door.name==="door_rear_right")!;
    return this.door;
  }
  begin(rig:Bus,outside:Vector3,exit?:Vector3){
    const {door}=this.mount(rig);
    this.outside.copy(this.frame.worldToLocal(outside.clone()));
    this.step.set(Math.abs(door.position.x)+.72,this.outside.y,
      door.userData.entryZ+.17);
    this.approach=this.outside.distanceTo(this.step)/1.68;
    this.yaw=this.actor.rotation.y-this.frame.rotation.y;
    this.clock=0;
    this.exit=exit;
  }
  // Trigger the latch at the closed position, even if the vehicle rig
  // was recycled between frames. Paying and stepping off have separate clocks.
  stepTime(dt:number){
    const leaving=!!this.exit;
    const age=this.clock-(leaving?0:this.approach);
    this.clock+=dt;
    return age>=0 && age<travelSeconds &&
      doorTravel(age,leaving,true).door>0 && doorTravel(age+dt,leaving,true).door===0;
  }
  pose(dt:number,rig:Bus,anim:ReturnType<typeof perform>){
    const {door}=this.mount(rig);
    const leaving=!!this.exit;
    const cabin=rig.cabin!;
    const seat=cabin.back!.clone();seat.x=Math.abs(seat.x);
    const walk=leaving?this.clock-travelSeconds:this.clock;
    const age=Math.max(0,this.clock-(leaving?0:this.approach));
    const path=doorTravel(age,leaving,true);
    const entering=this.approach>.001 && (leaving?walk>0:walk<this.approach);
    const g=this.actor;
    const parent=g.parent!;
    this.frame.add(g);
    slide(door,path.door);
    if(entering){
      const t=Math.min(1,walk/this.approach);
      const dest=leaving?this.outside:this.step;
      const start=leaving?this.step:this.outside;
      const heading=Math.atan2(start.x-dest.x,start.z-dest.z);
      g.position.lerpVectors(start,dest,t);
      g.rotation.set(0,turn(turn(leaving?1.5:this.yaw,heading,MathUtils.smoothstep(t,0,.29)),
        leaving?heading:1.5,MathUtils.smoothstep(t,.72,1)),0);
      anim.update(dt,1.68,true,"Stroll");
      anim.layer(dt,undefined);
    }else{
      anim.update(dt,0,true,path.inside>.4?"Sit":undefined);
      anim.layer(dt,path.grip>.05?"Rider":undefined,undefined,true);
      // The bus shell is mirrored for curb service. Use the left limb
      // chains and door timing, but retain the passenger's relaxed arms.
      this.take.apply(this.frame,cabin,seat,door,age,leaving,this.step,1.5,dt,false,0,false,false,undefined,true);
    }
    parent.add(g);
    this.frame.localToWorld(g.position);
    g.rotation.y+=this.frame.rotation.y;
    g.userData.motion=entering?"Stroll":leaving?"Exit":this.busy?"Enter":"Sit";
  }
}
