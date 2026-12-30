import { BoxGeometry, Group, Quaternion, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { seconds } from "../../kalagun/cast/source-time";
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
    this.root.add(this.prop);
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
    const ear=this.root.getObjectByName("head")!.localToWorld(new Vector3(.159,.063,-.08));
    const here=this.root.worldToLocal(ear);
    const grip=here.clone().add(new Vector3(.045,-.122,.014));
    this.pose.arms(this.root);
    const joint=(n:string)=>this.root.getObjectByName(n+"R")!;
    const hand=joint("hand");
    this.pose.save(this.root,["handR"]);
    solve(joint("shoulder"),joint("elbow"),hand,this.root.localToWorld(grip),
      new Vector3(.4,-1,-.59).applyQuaternion(this.root.getWorldQuaternion(new Quaternion())),w);
    const frame=joint("elbow").getWorldQuaternion(new Quaternion());
    const tip=hand.position.clone().normalize().applyQuaternion(hand.getWorldQuaternion(new Quaternion()));
    const up=new Vector3(-.15,1,-.12).normalize().applyQuaternion(this.root.getWorldQuaternion(new Quaternion()));
    const q=new Quaternion().setFromUnitVectors(tip,up);
    hand.quaternion.premultiply(frame.clone().invert().multiply(new Quaternion().slerp(q,w)).multiply(frame));
    const palm=this.root.worldToLocal(this.root.getObjectByName("handR")!.getWorldPosition(new Vector3()));
    this.prop.position.copy(palm).add(new Vector3(0,-.036,-.024)).lerp(here,w);
    this.prop.rotation.set(-.32*w,1.57*w,.06);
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
