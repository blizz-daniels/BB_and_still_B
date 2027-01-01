import {weaponSockets} from "../../kalagun/cast/kalos-rig";
import {Group, Matrix4, MathUtils, Object3D, Quaternion, Vector3} from "three";
import {solve} from "./contact";
import type {Device} from "./equipment";

type Side="L"|"R";
const V=Vector3, Q=Quaternion;
const at=(b:Object3D)=>b.getWorldPosition(new V());
const marker=(b:Object3D):Vector3=>b.userData.palm ?? b.position.clone().normalize().multiplyScalar(.075);

export function palmPoint(root:Group, side:Side) {
  const b=root.getObjectByName("hand"+side)!;
  return b.localToWorld(marker(b).clone());
}

function arm(root:Group,side:Side) {
  const shoulder=root.getObjectByName("shoulder"+side)!;
  const elbow=root.getObjectByName("elbow"+side)!;
  const wrist=root.getObjectByName("hand"+side)!;
  const upper=elbow.position.length(), fore=wrist.position.length(), palm=marker(wrist);
  const lower=fore+palm.length();
  return {shoulder,elbow,wrist,upper,fore,palm,lower,span:upper+lower-.004};
}

// Solve to the centre of the hand. The elbow triangle includes the palm
// extension but only the original bones are rotated. No scale or translation.
function hold(root:Group,side:Side,chain:ReturnType<typeof arm>,goal:Vector3,w:number){
  if(w<=0)return;
  const {shoulder,elbow,wrist,upper,fore,palm,lower,span}=chain;
  const start=at(shoulder),axis=goal.clone().sub(start);
  const d=MathUtils.clamp(axis.length(),Math.abs(upper-lower)+.006,span);
  axis.normalize();
  const pole=new V(side==="R"?.56:-.56,-1,.24).applyQuaternion(root.getWorldQuaternion(new Q()));
  const normal=pole.clone().addScaledVector(axis,-axis.dot(pole)).normalize();
  const along=(upper*upper-lower*lower+d*d)/(2*d);
  const bend=start.clone().addScaledVector(axis,along)
    .addScaledVector(normal,Math.sqrt(Math.max(0,upper*upper-along*along)));
  const wristGoal=bend.lerp(start.clone().addScaledVector(axis,d),fore/lower);
  solve(shoulder,elbow,wrist,wristGoal,pole,w);
  const direction=goal.clone().sub(at(wrist)).normalize()
    .applyQuaternion(elbow.getWorldQuaternion(new Q()).invert());
  wrist.quaternion.slerp(new Q().setFromUnitVectors(palm.clone().normalize(),direction),w);
}

export const gripBones = ["L","R"].flatMap(side =>
  ["thumb","index","middle","ring","pinky"].flatMap(name =>
    [1,2,3].map(i=>name+i+side)));

export function closeHand(wrist:Object3D, side:Side, w:number, melee:boolean) {
  const sign=side==="R"?-1:1;
  for(const joint of wrist.children){
    if(!joint.name.endsWith("1"+side))continue;
    const thumb=joint.name.startsWith("thumb");
    const weight=w*(!melee && joint.name.startsWith("index")?.45:1);
    let link:Object3D|undefined=joint;
    for(const angle of thumb?[.34,.48,.32]:[.94,1.34,.87]){
      if(!link)break;
      link.rotation.z=sign*angle*weight;
      if(thumb)link.rotation.x=-.54*weight;
      link=link.children[0];
    }
  }
}

// Find a single reachable transform for both palms before solving either arm.
// During recharge the left palm follows the moving power cell in device space.
export function gripDevice(root:Group,obj:Group,d:Device,ready:number,cell:Vector3,service:number){
  const r=arm(root,"R"),l=arm(root,"L");
  const right=MathUtils.smoothstep(ready,0,.24);
  const left=MathUtils.smoothstep(ready,.32,.76);
  const support=d.support?.clone() ?? (d.kind==="spark" ? new V(-.061,-.022,-.061) : undefined);
  if(support) support.lerp(cell,service);
  const delta=support?.applyQuaternion(obj.quaternion);
  const a=at(r.shoulder), b=at(l.shoulder);
  if(delta)b.sub(delta);
  const base=obj.position.clone();
  for(let pass=0;pass<4;pass++){
    if(delta && left>0)obj.position.sub(b).clampLength(0,l.span).add(b);
    obj.position.sub(a).clampLength(0,r.span).add(a);
  }
  obj.position.lerp(base,1-left);
  if((d.kind==="swing" && support && delta) || d.kind==="baton"){
    // Solve the wrists behind the grip, aligning the row of knuckles
    // with the bat. A point-only solve leaves the shaft free to swivel.
    const shaft=delta?.clone().normalize() ?? new V(0,0,-1).applyQuaternion(obj.quaternion);
    const orient=(chain:ReturnType<typeof arm>,target:Vector3)=>{
      const reach=target.clone().sub(at(chain.shoulder)).normalize();
      const across=new V().crossVectors(shaft,reach).normalize();
      if(across.lengthSq()<1e-6)return obj.quaternion.clone();
      const along=new V().crossVectors(across,shaft);
      return new Q().setFromRotationMatrix(new Matrix4().makeBasis(across,along.negate(),shaft));
    };
    const qr=orient(r,obj.position), ql=delta ? orient(l,obj.position.clone().add(delta)) : qr;
    const dr=r.palm.clone().applyQuaternion(qr), dl=l.palm.clone().applyQuaternion(ql);
    const cr=a.clone().add(dr), cl=b.clone().add(dl);
    for(let pass=0;pass<8;pass++){
      if(delta && left>0)obj.position.sub(cl).clampLength(0,l.upper+l.fore-.002).add(cl);
      obj.position.sub(cr).clampLength(0,r.upper+r.fore-.002).add(cr);
    }
    const seat=(chain:ReturnType<typeof arm>,q:Quaternion,goal:Vector3,w:number,sign:number)=>{
      solve(chain.shoulder,chain.elbow,chain.wrist,goal,
        new V(sign*.56,-1,.24).applyQuaternion(root.getWorldQuaternion(new Q())),w);
      chain.wrist.quaternion.slerp(chain.elbow.getWorldQuaternion(new Q()).invert().multiply(q),w);
    };
    seat(r,qr,obj.position.clone().sub(dr),right,1);
    obj.position.lerp(palmPoint(root,"R"),right);
    if(delta)seat(l,ql,obj.position.clone().add(delta).sub(dl),left,-1);
    closeHand(r.wrist,"R",right,true);
    if(delta)closeHand(l.wrist,"L",left,true);
    return;
  }
  hold(root,"R",r,obj.position,right);
  obj.position.lerp(palmPoint(root,"R"),right);
  if(delta)hold(root,"L",l,delta.add(obj.position),left);
  closeHand(r.wrist,"R",right,d.melee);
  if(delta)closeHand(l.wrist,"L",left,d.melee);
}

// Shared Creator hand contact, independent of equipment state.
export function placePalm(root:Group, side:Side, goal:Vector3, weight:number) {
  hold(root,side,arm(root,side),goal,weight);
}

// Sample only the weapon side of the sword takes. Keep the free arm and
// lower body on the lead's locomotion clock, including when changing speed.
function armKey(track:number[][],phase:number,index:number){
  const frame=(phase%1)*(track.length-1), i=Math.floor(frame);
  const key=(n:number)=>new Q().fromArray(track[n]!,index*4).normalize();
  return key(i).slerp(key(i+1),frame-i);
}

export function carryMelee(root:Group,obj:Group,d:Device,ready:number,cell:Vector3,service:number,speed:number,w:number){
  const right=["clavicleR","shoulderR","elbowR","handR"].map(n=>root.getObjectByName(n)!);
  const walk=weaponSockets.CarryWalk,run=weaponSockets.CarryRun;
  const phase=root.userData.stridePhase ?? 0;
  const blend=MathUtils.smoothstep(speed,1.45,2.35);
  const target=right.map((bone,i)=>walk && run && d.kind!=="pulse"
    ? armKey(walk,phase,i).slerp(armKey(run,phase,i),blend)
    : bone.quaternion.clone());
  if(w<1){
    const left=arm(root,"L");
    const free=[left.shoulder,left.elbow,left.wrist];
    const gait=free.map(b=>b.quaternion.clone());
    gripDevice(root,obj,d,ready,cell,service);
    free.forEach((b,i)=>b.quaternion.slerp(gait[i]!,w));
    if(d.support)closeHand(left.wrist,"L",1-w,true);
  }
  right.forEach((b,i)=>b.quaternion.slerp(target[i]!,w));
  const wrist=right[3]!;
  closeHand(wrist,"R",1,true);
  // Quantised clips can accumulate non-unit rotations through the shoulder chain.
  // Renormalise before decomposing the world transform for the held prop.
  for(let joint:Object3D|null=wrist;joint;joint=joint.parent){
    joint.quaternion.normalize();
    if(joint===root)break;
  }
  const socket=wrist.getWorldQuaternion(new Q()).normalize();
  if(d.kind!=="pulse")socket.multiply(new Q().setFromAxisAngle(new V(0,1,0),Math.PI));
  obj.quaternion.slerp(socket,w).normalize();
  obj.position.copy(palmPoint(root,"R"));
}

export function mountPhone(root:Group,phone:Object3D){
  const wrist=root.getObjectByName("handR")!;
  wrist.add(phone);
  phone.position.copy(marker(wrist));
  phone.position.x-=.01;
  phone.rotation.set(Math.PI,Math.PI/2,0);
}
