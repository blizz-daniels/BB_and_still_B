import { FullPose } from "../../kalagun/cast/full-pose";
import * as T from "three";
import { solve } from "./contact";
const V = T.Vector3;
const bone = (g: T.Group, name: string) => g.getObjectByName(name)!;
export function reach(g: T.Group, side: string, target: T.Vector3, w: number) {
  solve(
    bone(g, "shoulder" + side),
    bone(g, "elbow" + side),
    bone(g, "hand" + side),
    target,
    new V(side === "R" ? 0.55 : -0.55, -1, 0.35).applyQuaternion(
      g.getWorldQuaternion(new T.Quaternion()),
    ),
    w,
  );
}
// Keep the chair fixed under the pelvis. Solve the feet against the local
// floor instead of using a vehicle seat with raised knees and steering arms.
export function chairIdle(g: T.Group, cushion: number, time: number, speaking: boolean) {
  bone(g,"sway").position.setScalar(0);
  bone(g,"pelvis").quaternion.identity();
  bone(g,"lowerSpine").rotation.set(.085,0,0);
  bone(g,"spine").quaternion.identity();
  bone(g,"chest").rotation.set(.025+.012*Math.sin(time*1.7),0,0);
  bone(g,"neck").quaternion.identity();
  bone(g,"head").rotation.set(-.08+(speaking?.045*Math.sin(time*3):0),.06*Math.sin(time*.7),0);
  const rotation=g.getWorldQuaternion(new T.Quaternion());
  for(const side of ["L","R"]){
    const sign=side==="L"?-1:1;
    const hip=bone(g,"hip"+side), knee=bone(g,"knee"+side), foot=bone(g,"foot"+side);
    for(const b of [hip,knee,foot,bone(g,"toe"+side),bone(g,"clavicle"+side)]) b.quaternion.identity();
    const ankle=g.worldToLocal(hip.getWorldPosition(new V()));
    ankle.add(new V(sign*.036,g.userData.fit.ankle-cushion-.103,-knee.position.length()-.035));
    solve(hip,knee,foot,g.localToWorld(ankle),new V(sign*.08,1,-1).applyQuaternion(rotation),1);
    foot.quaternion.copy(knee.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation));
  }
  restHands(g);
}

// Use the seated thighs as anchors so cushion height and body scale
// cannot pull an idle guest's hands up towards the chest.
export function restHands(g: T.Group) {
  for (const side of ["L", "R"]) {
    const sign = side === "L" ? -1 : 1;
    const hip = g.worldToLocal(bone(g, "hip"+side).getWorldPosition(new V()));
    const knee = g.worldToLocal(bone(g, "knee"+side).getWorldPosition(new V()));
    const lap = hip.lerp(knee, .61).add(new V(sign*.035, .11, 0));
    bone(g, "shoulder"+side).quaternion.identity();
    bone(g, "elbow"+side).quaternion.identity();
    bone(g, "hand"+side).quaternion.identity();
    reach(g, side, g.localToWorld(lap), 1);
  }
}

// Save local rotations only. Remove the contact layer before the next mixer sample.
export class PoseLayer {
  body = new FullPose();
  saved = new Map<T.Object3D, T.Quaternion>();
  save(g: T.Group, names: string[]) {
    for (const n of names) {
      const b = bone(g, n);
      if (!this.saved.has(b)) this.saved.set(b, b.quaternion.clone());
    }
  }
  arms(g: T.Group) {
    this.save(g, ["shoulderL", "elbowL", "shoulderR", "elbowR", "chest"]);
  }
  restore() {
    for (const [b, q] of this.saved) b.quaternion.copy(q);
    this.saved.clear();
    this.body.restore();
  }
}
