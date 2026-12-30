import { expect, it } from "vitest";
import { Vector3 } from "three";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { kalaMotion, mixamoActive } from "../../src/gameplay/kalagun/cast/kalos-rig";
import { seconds } from "../../src/gameplay/kalagun/cast/source-time";
import { routeSamples, routeSeconds } from "../../src/gameplay/kalos/explore/parkour";
import { doorTravel } from "../../src/gameplay/kalos/explore/carTake";
import ticks from "../../motion/glb-ticks.json";

it("uses the original GLB timeline for every installed body, cabin and layer role", () => {
  for (const [name, ids] of Object.entries(kalaMotion.sources)) {
    if (ids[0]! > 330) continue;
    const sequential = name === "Jump" || name === "ClearEdge";
    const span = (sequential ? ids : ids.slice(0, 1)).reduce(
      (n, id) => n + (ticks as Record<string, number>)[id]!, 0);
    expect(seconds(name), name).toBeCloseTo(span / 60, 6);
  }
  expect(seconds("SoftLand")).toBeCloseTo(34/30);
  expect(seconds("Nod")).toBeCloseTo(2);
  expect(seconds("Jump")).toBeCloseTo(31/30);
});

it.each(["charles","reggie"] as const)("keeps %s upright on loaded steps and advances each take at 1x", lead => {
  const {root, body} = createLead(lead,defaultWardrobe[lead]);
  const anim = perform(root,0);
  const pos = (name: string) => root.getObjectByName(name)!.getWorldPosition(new Vector3());
  for (const speed of [2.35, 4.3, 5.3]) {
    let prior = 0;
    const bends: number[] = [];
    for (let n=0;n<120;n++) {
      root.position.z -= speed/60;
      anim.update(1/60,speed,true,undefined,undefined,false,{
        x:0,z:-speed,control:{x:0,z:-speed,aim:0,gaze:0},terrain:()=>0,
      });
      const {motionTake, takeSeconds, stridePhase} = root.userData;
      if (n>18) {
        const length = seconds(motionTake);
        expect((takeSeconds-prior+length)%length).toBeCloseTo(1/60,5);
        const phase = stridePhase % 0.5;
        if (phase>0.035 && phase<(speed<3 ? 0.22 : 0.135)) {
          const side = stridePhase%1 < 0.5 ? "L" : "R";
          const knee = pos("knee"+side);
          bends.push(knee.clone().sub(pos("hip"+side)).angleTo(pos("foot"+side).sub(knee))*180/Math.PI);
        }
      }
      prior = takeSeconds;
    }
    expect(bends.length).toBeGreaterThan(10);
    expect(bends.sort((a,b)=>a-b)[Math.floor(bends.length/2)]).toBeLessThan(41);
  }
  anim.dispose();
  body.geometry.dispose();
});

it.runIf(mixamoActive)("advances both sides of each traversal blend by elapsed source time", () => {
  for (const kind of ["Step over","Speed vault","Fence climb","Mantle","Slide","Roll"] as const)
    for (const reggie of [false,true])
      for (const hz of [24,30,60,120]) {
        const previous = new Map<string,number>();
        for (let i=0;i/hz<routeSeconds(kind,reggie);i++)
          for (const {name,phase} of routeSamples(kind,i/hz,reggie)) {
            const t = phase * seconds(name);
            if (previous.has(name)) expect(t-previous.get(name)!,name).toBeCloseTo(1/hz,5);
            previous.set(name,t);
          }
      }
});

it("preserves authored door take cadence on either side of the vehicle",()=>{
  for (const driver of [false,true]) for(const exit of [false,true]) {
    for(let i=1;i<156;i++) {
      const a=doorTravel((i-1)/60,exit,driver),b=doorTravel(i/60,exit,driver);
      if(a.clip===b.clip && a.u>0 && b.u<1) expect(b.tick-a.tick).toBeCloseTo(1,5);
    }
  }
});

it.runIf(mixamoActive)("plays the leap, climb and their recovery takes through the last key", () => {
  for (const [kind, start, end] of [
    ["Step over","RunningLeap","RunningLeap"],
    ["Speed vault","VaultLift","RunLanding"],
    ["Fence climb","WallDrive","RunLanding"],
    ["Mantle","WallDrive","TopOut"],
  ] as const) {
    const duration = routeSeconds(kind);
    expect(routeSamples(kind,0,false)[0]).toMatchObject({name:start,phase:0});
    const tail = routeSamples(kind,duration,false).at(-1)!;
    expect(tail.name).toBe(end);
    expect(tail.phase).toBeCloseTo(1,6);
    expect(routeSamples(kind,seconds(start)-1e-5,false)[0]!.phase).toBeCloseTo(1,4);
    expect(routeSamples(kind,duration-.08,false).at(-1)!.phase).toBeLessThan(1);
  }
});

it.runIf(mixamoActive).each(["charles","reggie"] as const)(
  "%s transfers weight, extends on push-off and reaches down off an edge", lead => {
    const {root, body} = createLead(lead,defaultWardrobe[lead]);
    const anim = perform(root,0);
    const pos = (n:string) => root.getObjectByName(n)!.getWorldPosition(new Vector3());
    const stride = {x:0,z:-5.3,control:{x:0,z:-5.3,aim:0,gaze:0},terrain:()=>0};
    const lean:number[] = [], height:number[] = [], knee:number[] = [];
    for (let i=0;i<100;i++) {
      root.position.z -= 5.3/60;
      anim.update(1/60,5.3,true,undefined,undefined,false,stride);
      if (i<32) continue;
      const axis = pos("head").sub(pos("pelvis"));
      lean.push(Math.atan2(-axis.z,axis.y)*180/Math.PI);
      height.push(pos("pelvis").y);
      const joint=pos("kneeL");
      knee.push(joint.clone().sub(pos("hipL")).angleTo(pos("footL").sub(joint))*180/Math.PI);
    }
    expect(lean.sort((a,b)=>a-b)[34]).toBeGreaterThan(24);
    expect(Math.max(...height)-Math.min(...height)).toBeGreaterThan(.04);
    expect(Math.min(...knee)).toBeLessThan(20);
    expect(Math.max(...knee)).toBeGreaterThan(80);
    const takes=new Set<string>();
    for (let n=30;n>0;n--) {
      anim.update(1/60,5.3,false,undefined,undefined,false,{...stride,dropETA:n/60});
      takes.add(root.userData.motionTake);
    }
    expect(takes.has("Jump")).toBe(false);
    expect(takes.has("FreeFall")).toBe(true);
    expect(root.userData.motionTake).toBe("RunLanding");
    expect(root.userData.takeSeconds).toBeCloseTo(10/30,1);
    anim.dispose();
    body.geometry.dispose();
  });
