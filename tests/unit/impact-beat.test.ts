import { expect, it } from "vitest";
import { Vector3 } from "three";
import { crowdPhysics } from "../../src/gameplay/kalos/explore/crowdPhysics";
import { Fight } from "../../src/gameplay/kalos/explore/combat";
import { impactSamples } from "../../src/engine/tyron/impact-sound";

function trial(blocked=false) {
  const cues: string[] = [], hits: number[] = [];
  const resident = {id:7,enabled:true,aboard:-1,x:0,z:-1,yaw:Math.PI};
  const life = {
    people:[resident],
    crowd:{states:new Map(),held:new Set(),adjust(){},
      strike(id:number, _h:unknown, delay:number){expect(id).toBe(7);hits.push(delay)}},
  } as unknown as ConstructorParameters<typeof Fight>[0];
  const fight = new Fight(life,()=>{},()=>!blocked,()=>{},()=>0,c=>cues.push(c));
  const tick=(key=false)=>fight.tick(1/60,new Set(key?["KeyJ"]:[]),new Vector3(),0,0,{x:0,z:0});
  return {fight,tick,cues,hits};
}

it("slows the confirmed contact without freezing, queues the cross and hits only once",()=>{
  const {fight,tick,cues,hits}=trial();
  tick(true);
  for(let i=0;i<24 && !fight.hitstop;i++) tick();
  expect(cues).toEqual(["jab"]);
  const t = fight.combo.time;
  tick(true);
  expect(fight.combo.time-t).toBeCloseTo(.13/60,6);
  tick();
  expect(fight.hitstop).toBe(0);
  const released=fight.combo.time;
  tick();
  expect(fight.combo.time-released).toBeCloseTo(1/60,6);
  for(let i=0;i<36;i++)tick();
  expect(cues).toEqual(["jab","cross"]);
  expect(hits).toEqual([.033,.043]);
  fight.reset();
  expect(fight.hitstop).toBe(0);
});
it("does not add contact audio or a beat on a missed swing",()=>{
  const {fight,tick,cues,hits}=trial(true);
  for(let i=0;i<32;i++){
    tick(!i);
    expect(fight.hitstop).toBe(0);
  }
  expect(hits).toEqual([]);
  expect(cues).toEqual([]);
});
it("separates guards and body hits with short, bounded transients",()=>{
  const energy = (name: Parameters<typeof impactSamples>[0])=>{
    const wave=impactSamples(name);
    expect(wave[0]).toBeCloseTo(0);
    expect(wave.at(-1)).toBeCloseTo(0,3);
    expect(Math.max(...wave.map(Math.abs))).toBeLessThan(1);
    return wave.reduce((e,x)=>e+x*x,0);
  };
  expect(energy("guard")).toBeLessThan(energy("jab"));
  expect(energy("jab")).toBeLessThan(energy("cross"));
  expect(energy("cross")).toBeLessThan(energy("heavy"));
});

it("keeps the defender in reach for the contact beat, then releases one impulse",()=>{
  const physics={ firstFixedHit(){ return undefined; } } as unknown as Parameters<typeof crowdPhysics>[0];
  const crowd=crowdPhysics(physics,new Map());
  const resident={id:5,enabled:true,aboard:-1,x:924,z:4123,pace:0,yaw:0} as Parameters<typeof crowd.step>[1][number];
  const tick=()=>crowd.step(1/60,[resident],{x:924,z:4123},[]);
  crowd.strike(5,{strength:1,x:1,z:0},.033);
  tick(); tick();
  expect(resident.x).toBe(924);
  tick();
  expect(resident.x).toBeGreaterThan(924);
  const v=crowd.states.get(5)!.v.x;
  tick();
  expect(crowd.states.get(5)!.v.x).toBeLessThan(v);
  crowd.strike(5,{strength:1,x:-1,z:0},.033);
  crowd.reset();
  tick(); tick(); tick();
  expect(crowd.states.get(5)!.v.x).toBe(0);
});
