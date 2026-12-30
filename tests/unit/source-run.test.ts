import {expect,it} from "vitest";
import {Quaternion,Vector3,Scene} from "three";
import {boneNames,createLead} from "../../src/gameplay/kalagun/cast/model";
import {defaultWardrobe} from "../../src/gameplay/characters/wardrobe-schema";
import {perform,bodyTake} from "../../src/gameplay/kalagun/cast/performance";
import {westActive,runRoots} from "../../src/gameplay/kalagun/cast/kalos-rig";
import {venueLife} from "../../src/gameplay/kalos/explore/venueLife";
import {grandX,grandY,grandZ} from "../../src/gameplay/kalos/explore/grand";
import {places} from "../../src/gameplay/kalos/explore/places";

it.runIf(westActive).each(["charles","reggie"] as const)("plays every captured joint on %s at source speed",lead=>{
  const {root}=createLead(lead,defaultWardrobe[lead],true);
  const anim=perform(root,0);
  for(const speed of [1.4,2.35,4.35,5.3]){
    anim.reset();
    const name=speed<2?(lead==="charles"?"Stroll":"QuickWalk"):speed<3?"Walk":speed>5?"Dash":lead==="charles"?"Run":"StreetRun";
    const clip=bodyTake(name), frames=runRoots[name]!.length-1;
    const dt=clip.duration/frames;
    for(let i=0;i<frames*3;i++){
      root.position.z-=speed*dt;
      anim.update(dt,speed,true,undefined,(i%frames)/frames,false,
        {x:0,z:-speed,control:{x:0,z:-speed,gaze:0,aim:0},terrain:()=>0});
      if(i<frames*2)continue;
      expect(root.userData.sourceRun).toBe(true);
      expect(root.userData.motionTake).toBe(name);
      const j=i%frames;
      for(const [k,bone] of boneNames.entries()){
        const expected=new Quaternion().fromArray(clip.tracks[k+1]!.values,j*4).normalize();
        expect(root.getObjectByName(bone)!.quaternion.clone().normalize().angleTo(expected),bone).toBeLessThan(.0001);
      }
      expect(root.getObjectByName("sway")!.position.distanceTo(new Vector3().fromArray(runRoots[name]![j]!))).toBeLessThan(.00001);
    }
  }
  anim.dispose();
});

it("keeps seated guests and diners' hands resting through a full idle cycle",()=>{
  const scene=new Scene(), life=venueLife(scene);
  for(const room of [undefined,places.find(p=>p.category==="Food")!]){
    const pos=new Vector3(room?.x??grandX,room?.floor??grandY,room?.z??grandZ);
    for(let i=0;i<80;i++){
      life.update(.1,pos,room,true,780,true,false);
      const guests=scene.children[0]!.children.filter(g=>g.userData.motion==="Sit");
      expect(guests.length).toBeGreaterThan(0);
      for(const g of guests)for(const side of ["L","R"]){
        const point=(part:string)=>g.worldToLocal(g.getObjectByName(part+side)!.getWorldPosition(new Vector3()));
        const hand=point("hand");
        expect(hand.y-point("hip").y).toBeLessThan(.22);
        expect(hand.distanceTo(point("hip").lerp(point("knee"),.61))).toBeLessThan(.2);
      }
    }
  }
  life.reset();
});
