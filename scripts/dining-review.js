import { Group, Vector3 as V, Matrix4, Color } from "three";
import { createLead,boneNames } from "../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../src/gameplay/characters/wardrobe-schema";
import { Dining, tableOne } from "../src/gameplay/kalos/explore/dining";
import { meals } from "../src/gameplay/kalos/explore/meal-setting";
import { places } from "../src/gameplay/kalos/explore/places";
import { furnish } from "../src/gameplay/kalos/explore/furnishing";

export {meals};
export function fixture(id,kind) {
  const root=createLead(id,defaultWardrobe[id]).root;
  const anchor=new Group();
  const meal=new Dining(kind,anchor,new V(.91,.018,.075),0);
  const room=places.find(v=>v.kind===kind);
  if(!room)throw Error("Missing venue "+kind);
  const seat=tableOne(room);
  const bone=name=>root.getObjectByName(name);
  const pos=name=>bone(name).getWorldPosition(new V()).toArray();
  const body=bone("sway"), joints=["sway",...boneNames].map(bone);
  function step(t) {
    meal.restore();
    meal.time=t;
    meal.pose(root);
    root.updateMatrixWorld(true);
    anchor.updateMatrixWorld(true);
    body.skeleton.update();
    const f=root.userData;
    return {t,label:meal.label,take:f.motionTake,seconds:f.takeSeconds,grip:meal.gripError,
      lip:meal.lipError,contact:meal.contact,shift:meal.chairShift,seat:(pos("hipR")[1]+pos("hipL")[1])/2,
      head:pos("head"),left:pos("handL"),right:pos("handR"),foot:pos("footL"),
      cup:meal.tray.cup.position.toArray(),spoon:meal.tray.spoon.position.toArray(),
      finite:joints.every(j=>j.quaternion.toArray().every(Number.isFinite))};
  }
  function furniture(){
    const group=new Group();
    furnish(group,room,()=>{});
    const parts=[];
    group.traverse(o=>{
      if(!o.isInstancedMesh)return;
      for(let i=0;i<o.count;i++){
        const m=new Matrix4(),c=new Color();
        o.getMatrixAt(i,m);o.getColorAt(i,c);
        m.elements[12]-=seat.x;m.elements[14]-=seat.z;
        const p=new V().setFromMatrixPosition(m);
        if(p.x>1.48||p.z<-1.55||p.y>2.65||p.z>3.7)continue;
        parts.push({m,c,g:o.geometry,chair:o.parent.name==="Dining chair"});
      }
    });
    return parts;
  }
  return {root,meal,anchor,body,step,furniture,room:room.code,seat};
}
