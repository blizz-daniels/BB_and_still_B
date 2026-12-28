import {expect,it} from "vitest";
import {destinations,navigation,onIsland} from "../../src/gameplay/kalos/explore/accessRoute";
import {distance} from "../../src/gameplay/kalos/explore/patrol";

it("guides from the Grand to services and stops without crossing the shore",()=>{
  const start={x:928.65,z:4120};
  const plan = navigation(()=>true);
  for(const category of ["Emergency","Bus stops","Food"]) {
    const target=destinations.filter(p=>p.category===category).sort((a,b)=>distance(start,a.door)-distance(start,b.door))[0]!;
    const road=plan(start,target.code,true)!;
    const walk=plan(start,target.code,false)!;
    expect(walk.points.at(-1)).toEqual(target.door);
    expect(road.points.every(onIsland)).toBe(true);
    expect(road.metres).toBeLessThanOrEqual(walk.metres);
  }
});
it("rejects closed links and unknown destinations",()=>{
  const plan=navigation(()=>false);
  expect(plan({x:928,z:4120},"stop-0",false)).toBeUndefined();
  expect(plan({x:928,z:4120},"missing",true)).toBeUndefined();
  expect(plan({x:2288,z:4120},"stop-0",true)).toBeUndefined();
});

import {controller} from "../../src/gameplay/kalos/explore/controller";
import {HeldKeys} from "../../src/engine/input/held-keys";
it("switches input ownership, navigates pause and releases a disconnected pad",()=>{
  const keys = new HeldKeys(), sample=controller(keys);
  const pad={axes:[0.8,-0.7],buttons:Array.from({length:16},()=>({pressed:false}))};
  keys.press("KeyW","KeyW");
  pad.buttons[0]!.pressed=true;
  expect(sample(pad,false).confirm).toBe(true);
  expect(sample(pad,false).confirm).toBe(false);
  expect(keys.has("KeyD")).toBe(true);
  pad.buttons[13]!.pressed=true;
  expect(sample(pad,true).focus).toBe(1);
  sample(undefined,false);
  expect(keys.has("KeyD")).toBe(false);
  expect(keys.has("KeyW")).toBe(true);
});
