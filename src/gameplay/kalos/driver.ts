import * as T from 'three';
import type { CarSpec } from './fleet';

// Coordinates are in the cabin frame. Solve both elbows with fixed bone lengths.
export function gripWheel(root:T.Object3D, spec:CarSpec) {
  const pos=(bone:T.Object3D)=>bone.getWorldPosition(new T.Vector3());
  const point=(joint:T.Object3D, child:T.Object3D, target:T.Vector3)=>{
    const from=pos(child).sub(pos(joint)).normalize();
    const to=target.clone().sub(pos(joint)).normalize();
    const turn=new T.Quaternion().setFromUnitVectors(from,to);
    const frame=joint.parent!.getWorldQuaternion(new T.Quaternion());
    joint.quaternion.premultiply(frame.clone().invert().multiply(turn).multiply(frame));
  };
  const [x,,z]=spec.seats[0]!;
  for(const side of [-1,1]){
    const key=side===1?'L':'R';
    const shoulder=root.getObjectByName('shoulder'+key)!;
    const elbow=root.getObjectByName('elbow'+key)!;
    const wrist=root.getObjectByName('hand'+key)!;
    const goal=new T.Vector3(x+side*.17,spec.height*.59,z+.39);
    const start=pos(shoulder);
    const a=start.distanceTo(pos(elbow)),b=pos(elbow).distanceTo(pos(wrist));
    const axis=goal.clone().sub(start);
    const d=Math.min(axis.length(),a+b-.001);
    axis.normalize();
    const reach=(d*d+a*a-b*b)/(2*d);
    const pole=new T.Vector3(side*.35,-1,0);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    const bend=start.clone().addScaledVector(axis,reach).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-reach*reach)));
    point(shoulder,elbow,bend);
    point(elbow,wrist,goal);
  }
}
