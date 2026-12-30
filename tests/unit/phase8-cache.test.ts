import {expect,it} from "vitest";
import {defaultWardrobe} from "../../src/gameplay/characters/wardrobe-schema";
import {createLead} from "../../src/gameplay/kalagun/cast/model";
import {bodyTake,perform} from "../../src/gameplay/kalagun/cast/performance";
import {kalaMotion} from "../../src/gameplay/kalagun/cast/kalos-rig";

it("loads every body take once with its original length, track data and joint order",()=>{
  for(const [name,take] of Object.entries(kalaMotion.body.clips)){
    const a=bodyTake(name);
    expect(bodyTake(name)).toBe(a);
    expect(a.duration).toBe(take.length);
    expect(a.tracks).toHaveLength(23);
    expect(a.validate()).toBe(true);
    expect(a.tracks.every(t=>t.times.length===take.frames+1)).toBe(true);
  }
  expect(()=>bodyTake("toString")).toThrow("Unknown body take");
});
for(const id of ["charles","reggie"] as const){
  it(id+" reuses matched travel without mutating the source clip on reset",()=>{
    const root=createLead(id,defaultWardrobe[id]).root;
    const actor=perform(root,0,.46);
    const original=bodyTake("Dash");
    const values=original.tracks[1]!.values.slice();
    for(let lap=0;lap<2;lap++){
      for(const [x,z] of [[0,-1.4],[0,-2.35],[0,-5.3],[1,0],[0,0]] as const){
        for(let i=0;i<24;i++){
          actor.update(1/60,Math.hypot(x,z),true,undefined,undefined,false,
            {x,z,control:{x,z,gaze:0,aim:0}},z< -4);
          actor.layer(1/60,i<12?"Call":undefined,.5);
          root.updateMatrixWorld(true);
          expect(root.getObjectByName("head")!.matrixWorld.elements.every(Number.isFinite)).toBe(true);
        }
      }
      actor.reset();
    }
    actor.dispose();
    expect(bodyTake("Dash")).toBe(original);
    expect(original.name).toBe("Dash");
    expect(original.tracks[1]!.values).toEqual(values);
  });
}
