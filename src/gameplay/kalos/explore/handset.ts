import { BoxGeometry, Group, Quaternion, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { seconds } from "../../kalagun/cast/source-time";
import { closeHand, gripBones } from "./weapon-grip";
import { solve } from "./contact";
import { PoseLayer } from "./pose";

// The two one-shots retain their source durations even on a short press.
export class Handset {
  readonly prop = new Group();
  private pose = new PoseLayer();
  private inTime=seconds("PhoneIn");
  private outTime=seconds("PhoneOut");
  private age=0;
  private out=-1;
  private latched=false;
  constructor(private root: Group) {
    this.prop.name="West Island phone";
    this.prop.visible=false;
    for(const [w,h,d,x,y,z,color] of [
      [.079,.155,.017,0,0,0,0x172430],
      [.069,.134,.003,0,0,-.01,0x4999ad],
      [.018,.018,.004,-.021,.051,.009,0x657785],
    ] as number[][]) {
      const m=new Mesh(new BoxGeometry(w,h,d),new MeshStandardMaterial({color,roughness:.47}));
      m.position.set(x!,y!,z!);
      this.prop.add(m);
    }
    const hand=root.getObjectByName("handR")!;
    hand.add(this.prop);
    // Centre the phone on the inside face of the palm for the whole take.
    this.prop.position.copy(hand.userData.palm ?? new Vector3(-.038,-.069,0));
    this.prop.position.x-=.01;
    this.prop.rotation.set(Math.PI,Math.PI/2,0);
  }
  restore(){this.pose.restore()}
  reset(){this.age=0;this.out=-1;this.prop.visible=false;this.restore()}
  step(dt:number,held:boolean,available:boolean) {
    const start=held&&!this.latched;
    this.latched=held;
    if(!available){this.reset();return}
    if(this.age===0&&!start)return;
    this.age+=dt;
    if(this.age>=this.inTime+.65 && (!held||this.age>9) && this.out<0)this.out=0;
    if(this.out>=0)this.out+=dt;
    if(this.out>=this.outTime){this.reset();return}
    return this.out>=0 ? .81 : this.age<this.inTime ? .1 : .5;
  }
  draw(){
    if(!this.age)return;
    const s=MathUtils.smoothstep;
    const w=s(this.age,0,this.inTime)*(1-s(Math.max(this.out,0),0,this.outTime));
    const head=this.root.getObjectByName("head")!;
    const ear=head.localToWorld(new Vector3(.145,.054,-.062));
    const joint=(n:string)=>this.root.getObjectByName(n+"R")!;
    const hand=joint("hand"), elbow=joint("elbow");
    this.pose.arms(this.root);
    this.pose.save(this.root,["handR"]);
    if(hand.getObjectByName("index1R"))this.pose.save(this.root,gripBones);
    const frame=this.root.getWorldQuaternion(new Quaternion());
    const upright=frame.clone().multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),Math.PI-.14));
    const wrist=ear.sub(this.prop.position.clone().applyQuaternion(upright));
    solve(joint("shoulder"),elbow,hand,wrist,
      new Vector3(.4,-1,-.59).applyQuaternion(frame),w);
    hand.quaternion.slerp(elbow.getWorldQuaternion(new Quaternion()).invert().multiply(upright),w);
    closeHand(hand,"R",.52*s(this.age,0,.16)*(1-s(this.out,this.outTime-.16,this.outTime)),false);
    this.prop.visible=this.age>.065 && this.out<this.outTime-.05;
  }
  dispose(){
    this.reset();
    this.prop.removeFromParent();
    for(const m of this.prop.children as Mesh<BoxGeometry,MeshStandardMaterial>[]){
      m.geometry.dispose();m.material.dispose();
    }
  }
}
