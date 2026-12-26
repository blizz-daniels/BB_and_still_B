import { gripWheel } from '../../src/gameplay/kalos/driver';
import { expect, it } from "vitest";
import * as T from "three";
import { Trip, crossings } from "../../src/gameplay/kalos/trip";
import { Chassis } from "../../src/gameplay/kalos/motor";
import { fleet, classes } from "../../src/gameplay/kalos/fleet";
import { createLead, createSkin, neighbourRecipe } from "../../src/gameplay/kalagun/cast/model";
import { neighbours } from "../../src/gameplay/kalagun/neighbours";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";

it("gives all 100 variants stable identities and room for three full-scale seated rigs", () => {
  expect(new Set(fleet.map(v => v.id)).size).toBe(100);
  expect(new Set(fleet.map(v => v.name)).size).toBe(100);
  classes.forEach((_,i) => expect(fleet.filter(v=>v.group===i)).toHaveLength(20));
  const driver=neighbours.find(n=>n.number===127)!;
  const actors=[createSkin(neighbourRecipe(driver),driver.name),createLead("reggie",defaultWardrobe.reggie),createLead("charles",defaultWardrobe.charles)];
  const bounds=actors.map(({root},i)=>{
    const anim=perform(root,0);
    anim.reset();anim.update(.25,0,true,"Sit");

    root.rotation.y=Math.PI;
    root.updateMatrixWorld(true);
    const hip=root.getObjectByName("pelvis")!.getWorldPosition(new T.Vector3());
    if(i===0){
      for(const v of fleet){
        const [x,y,z]=v.seats[0]!;
        root.position.set(x,y,z).sub(hip);
        gripWheel(root,v);
        for(const side of [-1,1]){
          const wrist=root.getObjectByName(side===1?'handL':'handR')!.getWorldPosition(new T.Vector3());
          expect(wrist.distanceTo(new T.Vector3(x+side*.17,v.height*.59,z+.39)),v.id).toBeLessThan(.03);
        }
      }
      root.position.set(0,0,0); root.updateMatrixWorld(true);
    }
    const box=new T.Box3().setFromObject(root,true).translate(hip.negate());
    anim.dispose();
    return box;
  });
  for(const v of fleet){
    const occupied=bounds.map((box,i)=>box.clone().translate(new T.Vector3(...v.seats[i]!)));
    for(const b of occupied){
      expect(b.max.y,v.id+" roof").toBeLessThan(v.height-.12);
      expect(b.min.y,v.id+" road").toBeGreaterThan(.08);
      expect(Math.max(-b.min.x,b.max.x),v.id+" window").toBeLessThan(v.width/2-.055);
      expect(b.min.z).toBeGreaterThan(-v.length/2);
      expect(b.max.z).toBeLessThan(v.length/2);
    }
    expect(occupied[0]!.intersectsBox(occupied[1]!)).toBe(false);
    expect(occupied[1]!.intersectsBox(occupied[2]!)).toBe(false);
  }
});
it("brakes for raised crossings and settles the suspension",()=>{
  const t=new Trip(),chassis=new Chassis(fleet[21]!);
  let max=0,braked=false;
  while(t.s<90&&t.elapsed<30){
    const old=t.speed;
    t.advance(1/60);
    chassis.step(t.s,t.speed,(t.speed-old)*60,1/60);
    if(Math.abs(t.s-crossings[0]!)<1)expect(t.speed).toBeLessThan(3.7);
    braked ||= chassis.braking;
    max=Math.max(max,chassis.heave);
  }
  expect(braked).toBe(true);
  expect(max).toBeGreaterThan(.02);
  expect(Math.abs(chassis.heave)).toBeLessThan(.001);
});
