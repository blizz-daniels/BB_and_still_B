import { expect, it } from "vitest";
import { Group, Vector3 } from "three";
import { RingStep } from "../../src/gameplay/kalos/explore/ring-step";

it.each([30,60,120])("plants one support while circling at %i Hz", hz => {
  const step=new RingStep(), root=new Group();
  let prev:Vector3[]=[];
  let high=0;
  for(let i=0;i<hz*2;i++) {
    const t=i/hz;
    root.position.x=.52*Math.sin(2*t);
    root.rotation.y=.7*Math.cos(2.5*t);
    const marks=step.sample(root,t,.09,0,true).map(v=>root.localToWorld(v));
    if(prev.length) expect(Math.min(...marks.map((p,j)=>p.distanceTo(prev[j]!)))).toBeLessThan(1e-6);
    high=Math.max(high,...marks.map(p=>p.y));
    expect(Math.min(...marks.map(p=>p.y))).toBeCloseTo(.09);
    prev=marks;
  }
  expect(high).toBeGreaterThan(.13);
});
it("releases the old marks when control returns to travel or the rig teleports",()=>{
  const step=new RingStep(), g=new Group();
  step.sample(g,0,.09,0,true);
  g.position.set(100,0,32);
  expect(step.sample(g,.016,.09,0,true)[0]!.z).toBeCloseTo(-.20);
  step.sample(g,.03,.09,0,false);
  g.position.z+=.2;
  expect(step.sample(g,.04,.09,0,true)[1]!.z).toBeCloseTo(.22);
});
