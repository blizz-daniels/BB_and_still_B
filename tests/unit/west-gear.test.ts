import {palmPoint} from "../../src/gameplay/kalos/explore/weapon-grip";
import { it, expect, beforeAll } from "vitest";
import { catalogue, model } from "../../src/gameplay/kalos/explore/equipment";
import * as T from "three";
import { Arsenal } from "../../src/gameplay/kalos/explore/arsenal";
import { Fight } from "../../src/gameplay/kalos/explore/combat";
import {
  initializePhysics,
  PhysicsWorld,
} from "../../src/engine/physics/physics-world";
import { createLead } from "../../src/gameplay/kalagun/cast/model";
import { perform } from "../../src/gameplay/kalagun/cast/performance";
import { defaultWardrobe } from "../../src/gameplay/characters/wardrobe-schema";
import { uniformed } from "../../src/gameplay/kalos/explore/custody";
import type { streets } from "../../src/gameplay/kalos/explore/streets";
beforeAll(initializePhysics);
it("provides ten unique devices with reachable sockets, positive speed and finite geometry", () => {
  expect(new Set(catalogue.map((d) => d.name)).size).toBe(10);
  for (const d of catalogue) {
    const b = new T.Box3().setFromObject(model(d).g);
    expect(b.isEmpty()).toBe(false);
    expect(b.min.z).toBeLessThanOrEqual(d.muzzle.z + 0.015);
    expect(d.support?.length() ?? 0).toBeLessThan(0.4);
    expect(d.speed).toBeGreaterThan(0.6);
    if (!d.melee) expect(d.energy).toBeGreaterThan(0);
  }
});
function setup() {
  const p = new PhysicsWorld({ x: 0, y: 0.9, z: 0 });
  const car = { frame: new T.Group() };
  car.frame.position.z = -4;
  const fight = new Fight(
    { people: [] } as unknown as ReturnType<typeof streets>,
    () => {},
    () => true,
    () => {},
  );
  const g = new Arsenal(
    new T.Scene(),
    p,
    fight,
    [car],
    () => {},
    () => {},
  );
  return { p, car, g };
}
it("interrupts a charge, stows for a climb and accepts a fresh press after release", () => {
  const { p, g } = setup();
  g.choose(8);
  const keys = new Set(["KeyJ"]);
  for (let i = 0; i < 28; i++) g.tick(1 / 60, keys, true);
  expect(g.charge).toBeGreaterThan(0);
  g.tick(0.1, keys, false);
  expect(g.shot).toBe(false);
  expect(g.charge).toBe(0);
  for (let i = 0; i < 40; i++) g.tick(1 / 60, keys, true);
  expect(g.energy).toBe(75);
  g.tick(0.1, new Set(["KeyN"]), true);
  g.tick(1, new Set(), true);
  expect(g.energy).toBe(100);
  g.dispose();
  p.dispose();
});
it("clips bolts at a wall, clears smoke and restores vehicle controls after EMP", () => {
  const { p, g, car } = setup();
  p.addBox({ x: 0, y: 1, z: -2 }, { x: 4, y: 2, z: 0.2 }, new T.Quaternion());
  p.world.step();
  const fire = (slot: number) => {
    g.bolts.push({
      d: catalogue[slot]!,
      pos: new T.Vector3(0, 1, 0),
      dir: new T.Vector3(0, 0, -1),
      left: 25,
    });
    g.update(0.12);
  };
  fire(7);
  expect(g.mist[0]?.p.z).toBeCloseTo(-1.9);
  fire(8);
  expect(g.emp.has(car)).toBe(true);
  g.tick(5, new Set(), true);
  g.update(5);
  expect(g.emp.size + g.mist.length + g.fx.length).toBe(0);
  g.dispose();
  p.dispose();
});
it.each([1, 3])(
  "keeps arm lengths stable across all ten grips on rig %i",
  (i) => {
    const { p, g } = setup(),
      a = uniformed(i);
    const cam = new T.PerspectiveCamera();
    cam.position.set(0.55, 1.56, 3);
    const bones = ["handL", "handR", "elbowL", "elbowR"].map((n) =>
      a.root.getObjectByName(n)!,
    );
    const original = bones.map((b) => b.position.clone());
    for (let slot = 0; slot < 10; slot++) {
      g.choose(slot);
      for (let j = 0; j < 8; j++) {
        g.layer.restore();
        g.tick(0.09, new Set(["KeyZ"]), true);
        g.draw(0.09, a.root, cam, true, 3);
        expect(
          bones.every(
            (b, k) =>
              b.position.equals(original[k]!) &&
              Number.isFinite(b.quaternion.w),
          ),
        ).toBe(true);
      }
    }
    g.dispose();
    a.anim.dispose();
    p.dispose();
  },
);

it("renders a queued shot twice without firing, then fires once on the simulation tick", () => {
  const { p, g } = setup();
  const { root } = uniformed(1);
  const camera = new T.PerspectiveCamera();
  camera.position.set(0, 1.6, 3);
  g.choose(3);
  for (let i = 0; i < 30; i++) g.tick(1 / 60, new Set(), true);
  g.tick(1 / 60, new Set(["KeyJ"]), true);
  expect(g.shot).toBe(true);
  const energy = g.energy;
  for (let i = 0; i < 2; i++) {
    g.layer.restore();
    g.draw(1 / 30, root, camera, true, 0);
  }
  expect(g.bolts).toHaveLength(0);
  for (let i = 0; i < 2; i++) g.fire(new T.Vector3(), 0, 0, 0);
  expect(g.bolts).toHaveLength(1);
  expect(g.energy).toBe(energy);
  expect(g.shot).toBe(false);
  g.dispose();
  p.dispose();
});

it("holds the grip in Charles's right hand without replacing the planted legs during a strafe", () => {
  const { p, g } = setup();
  const lead = createLead("charles", defaultWardrobe.charles, true);
  const { root } = lead;
  const anim = perform(root, 0);
  const cam = new T.PerspectiveCamera();
  const keys = new Set(["KeyZ"]);
  const legs = ["hipL", "kneeL", "footL", "hipR", "kneeR", "footR"].map(
    (name) => root.getObjectByName(name)!,
  );
  expect(root.getObjectByName("handR")!.userData.palm.length()).toBeGreaterThan(.03);
  let checks = 0;
  try {
    for (const slot of [0, 3, 7]) {
      g.choose(slot);
      for (let frame = 0; frame < 80; frame++) {
        const dt = 1 / 60,
          x = frame < 55 ? 1.25 : -1.25;
        g.layer.restore();
        g.tick(dt, keys, true);
        root.position.x += dt * x;
        cam.position.set(root.position.x + 0.55, 1.56, 3);
        anim.update(dt, Math.abs(x), true, undefined, undefined, false, {
          x,
          z: 0,
          terrain: () => 0,
          control: { x, z: 0, gaze: 0, aim: g.aim },
        });
        const before = legs.map((b) => b.quaternion.clone());
        g.draw(dt, root, cam, true, Math.abs(x));
        if (g.ready < 1 || g.selected !== slot || g.secured) continue;
        const item = g.models.get(slot)!.g;
        expect(
          item.position.distanceTo(palmPoint(root,"R")),
        ).toBeLessThan(0.001);
        expect(legs.every((b, i) => b.quaternion.equals(before[i]!))).toBe(
          true,
        );
        checks++;
      }
    }
    expect(checks).toBeGreaterThan(75);
  } finally {
    g.layer.restore();
    anim.dispose();
    lead.body.geometry.dispose();
    lead.body.skeleton.dispose();
    lead.body.material.dispose();
    g.dispose();
    p.dispose();
  }
});

it("keeps both weapon sockets attached during aim, crouch, strafing and recoil", () => {
  const { g, p } = setup();
  const lead = createLead("charles", defaultWardrobe.charles, true);
  const { root } = lead;
  const actor = perform(root, 0);
  const cam = new T.PerspectiveCamera(60, 2, 0.09, 250);
  const hand = (side: "R"|"L") => palmPoint(root,side);
  const keys = new Set(["KeyZ"]);
  let largest = 0;
  try {
    for (let i = 3; i < catalogue.length; i++) {
      g.choose(i);
      for (let n = 0; n < 70; n++) {
        const dt = 1 / 60;
        const first = n >= 45;
        const travel = { x: n < 44 ? 1.32 : 0, z: 0 };
        if (n === 33) keys.add("KeyC");
        if (n === 0) keys.delete("KeyC");
        g.layer.restore();
        g.tick(dt, keys, true);
        if (n === 60) g.kick = 1;
        g.moving = travel.x ? 1 : 0;
        actor.update(dt, travel.x, true, undefined, undefined, false, travel);
        cam.position.set(first ? 0 : 0.59, 1.53 - g.drop, first ? 0.025 : 2.1);
        cam.rotation.x = -0.19;
        g.draw(dt, root, cam, true, travel.x, travel, first);
        if (g.ready < 0.999 || g.selected !== i) continue;
        const item = g.models.get(i)!.g;
        expect(item.position.distanceTo(hand("R"))).toBeLessThan(0.001);
        const socket = g.item!.support;
        if (socket)
          largest = Math.max(
            largest,
            item.localToWorld(socket.clone()).distanceTo(hand("L")),
          );
      }
    }
    expect(largest).toBeLessThan(0.022);
  } finally {
    g.layer.restore();
    actor.dispose();
    g.dispose();
    p.dispose();
    lead.body.geometry.dispose();
    lead.body.skeleton.dispose();
    lead.body.material.dispose();
  }
});

it.each([false, true])(
  "converges on the reticle and respects muzzle cover in first person = %s",
  (first) => {
    const { g, p } = setup();
    const origin = new T.Vector3();
    const fire = () => {
      g.shot = true;
      g.fire(origin, 0, -0.12, 0, first);
    };
    g.selected = g.pending = 4;
    g.ready = g.aim = 1;
    g.secured = false;
    fire();
    const bolt = g.bolts[0]!;
    const t = (-bolt.d.range + (first ? 0.025 : 0) - bolt.pos.z) / bolt.dir.z;
    const aim = bolt.pos.clone().addScaledVector(bolt.dir, t);
    expect(aim.x).toBeCloseTo(first ? 0 : 0.59, 3);
    expect(aim.y).toBeCloseTo(first ? 1.535 : 1.53, 3);
    p.addBox(
      new T.Vector3(0, 1, -0.43),
      new T.Vector3(2, 2, 0.1),
      new T.Quaternion(),
    );
    p.world.step();
    fire();
    expect(g.bolts).toHaveLength(1);
    g.dispose();
    p.dispose();
  },
);

it.each([7, 8])(
  "keeps launcher %i in front during a full free orbit",
  (slot) => {
    const { p, g } = setup();
    const a = uniformed(1),
      cam = new T.PerspectiveCamera();
    g.choose(slot);
    for (let n = 0; n < 30; n++) g.tick(1 / 60, new Set(), true);
    for (let n = 0; n < 24; n++) {
      g.layer.restore();
      const theta = (n * Math.PI) / 12;
      cam.position.set(Math.sin(theta) * 4, 1.6, Math.cos(theta) * 4);
      cam.lookAt(0, 1.26, 0);
      g.draw(1 / 60, a.root, cam, true, 0);
      const model = g.models.get(slot)!.g;
      const palm = (side: "R"|"L") => palmPoint(a.root,side);
      expect(palm("R").z).toBeLessThan(-0.1);
      expect(model.position.distanceTo(palm("R"))).toBeLessThan(0.001);
      expect(
        model.localToWorld(g.item!.support!.clone()).distanceTo(palm("L")),
      ).toBeLessThan(0.025);
      expect(model.localToWorld(g.item!.muzzle.clone()).z).toBeLessThan(-0.55);
    }
    g.layer.restore();
    a.anim.dispose();
    p.dispose();
    g.dispose();
  },
);

it("queues one hip shot until the body has turned to meet the sight line", () => {
  const { p, g } = setup();
  g.choose(4);
  for (let n = 0; n < 32; n++) g.tick(1 / 60, new Set(), true);
  g.tick(1 / 60, new Set(["KeyJ"]), true);
  const cost = g.energy;
  for (let n = 0; n < 24; n++) {
    g.tick(1 / 60, new Set(["KeyJ"]), true);
    g.fire(new T.Vector3(), Math.PI, 0, 0, false, 0);
  }
  expect(g.bolts).toHaveLength(0);
  expect(g.shot).toBe(true);
  expect(g.energy).toBe(cost);
  g.fire(new T.Vector3(), Math.PI, 0, 0, false, Math.PI);
  expect(g.bolts).toHaveLength(1);
  expect(g.shot).toBe(false);
  g.dispose();
  p.dispose();
});

it.each(["charles", "reggie"] as const)("keeps both %s shoes on their pre-crouch targets through a full stride", (lead) => {
  const {p, g} = setup();
  const actor = createLead(lead, defaultWardrobe[lead]);
  const root = actor.root, camera = new T.PerspectiveCamera();
  const motion = perform(root, 0);
  const feet = ["footL","footR"].map(name => root.getObjectByName(name)!);
  const velocity = {x: 0, z: -1.4, terrain: (_x:number,z:number) => -z*0.06,
    control: {x: 0, z: -1.4, aim: 0, gaze: 0}};
  const dt = 1/60;
  let peak = 0;
  for (let i = 0; i < 105; i++) {
    g.layer.restore();
    g.tick(dt, new Set(), true, i < 78);
    g.moving = 1;
    root.position.z -= 1.4*dt;
    root.position.y = -0.06*root.position.z;
    motion.update(dt, 1.4, true, undefined, undefined, false, velocity);
    const shoe = (b:T.Object3D) => b.localToWorld(new T.Vector3(0, -0.094, -0.06));
    const targets = feet.map(shoe);
    g.draw(dt, root, camera, true, 1.4, velocity);
    if (i === 55) expect(root.userData.motionTake).toBe("Sneak");
    feet.forEach((foot,index) => {
      peak = Math.max(peak, shoe(foot).distanceTo(targets[index]!));
    });
  }
  expect(peak).toBeLessThan(0.003);
  g.layer.restore();
  motion.dispose();
  g.dispose();
  p.dispose();
});

it.each(["charles","reggie"] as const)("keeps the %s sight, shoulder, cell and palms aligned",id=>{
  const {p,g}=setup();
  const {root}=createLead(id,defaultWardrobe[id]);
  const cam=new T.PerspectiveCamera(56,16/9,.04,80);
  const point=(n:string)=>root.getObjectByName(n)!.getWorldPosition(new T.Vector3());
  const dt=1/60;
  let lifted=false;
  try {
    for(const slot of [4,8]){
      g.choose(slot);
      for(let i=0;i<245;i++){
        const keys=new Set(["KeyZ"]);
        if(i===168){g.energy=67;keys.add("KeyN");}
        g.layer.restore();
        g.tick(dt,keys,true);
        cam.position.set(0,1.535,.025);
        cam.rotation.x=i>=92 && i<161 ? .22*Math.sin(i/11) : 0;
        cam.updateMatrixWorld(true);
        const first=i>=92;
        g.draw(dt,root,cam,true,0,{x:0,z:0},first);
        if(g.selected!==slot)continue;
        const {g:obj,cell,dock}=g.models.get(slot)!;
        if(g.ready>=.24)expect(palmPoint(root,"R").distanceTo(obj.position)).toBeLessThan(.002);
        if(g.ready>=.76){
          const hand=g.item!.support!.clone().lerp(cell.position,g.cellReach);
          expect(obj.localToWorld(hand).distanceTo(palmPoint(root,"L"))).toBeLessThan(.002);
        }
        if(i===91){
          const stock=obj.localToWorld(g.item!.stock.clone());
          expect(stock.distanceTo(point("head"))).toBeGreaterThan(.18);
          expect(stock.distanceTo(point("shoulderR"))).toBeLessThan(.23);
        }
        if(slot===4 && i>=92 && i<161){
          const reticle=obj.localToWorld(new T.Vector3(0,.234,-.11)).project(cam);
          expect(Math.hypot(reticle.x,reticle.y)).toBeLessThan(.002);
        }
        if(cell.position.distanceTo(dock)>.15)lifted=true;
        if(i===243)expect(cell.position.distanceTo(dock)).toBeLessThan(.0001);
      }
      expect(g.energy).toBe(100);
    }
    expect(lifted).toBe(true);
  }finally{g.layer.restore();g.dispose();p.dispose();}
});

it("cancels an incomplete cell cycle on stow, climb or switch and lets pulse gear recharge",()=>{
  const {p,g}=setup();
  try{
    for(const cancel of ["stow","climb","switch","finish"]){
      g.choose(cancel==="finish"?2:4);
      for(let i=0;i<60;i++)g.tick(1/60,new Set(),true);
      g.energy=55;
      g.tick(.02,new Set(["KeyN"]),true);
      expect(g.reload).toBeGreaterThan(.8);
      if(cancel==="stow")g.choose(-1);
      if(cancel==="switch")g.choose(5);
      g.tick(.1,new Set(),cancel!=="climb");
      g.tick(.9,new Set(),true);
      expect(g.energy).toBe(cancel==="finish"?100:55);
    }
  }finally{g.dispose();p.dispose();}
});

it.each(["charles","reggie"] as const)("carries the last %s crouched stride through a lateral stop",id=>{
  const {p,g}=setup(),{root}=createLead(id,defaultWardrobe[id]);
  const cam=new T.PerspectiveCamera();
  cam.position.set(.59,1.29,2.1);
  g.choose(4);
  const dt=1/60;
  let last=new T.Vector3();
  try{
    for(let i=0;i<=90;i++){
      const x=i<90 ? 1.25 : 0;
      g.layer.restore();
      g.tick(dt,new Set(["KeyZ"]),true,i<90);
      g.moving=T.MathUtils.damp(g.moving,x?1:0,14,dt);
      g.draw(dt,root,cam,true,x,{x,z:0});
      const point=palmPoint(root,"R");
      if(i===90)expect(last.distanceTo(point)).toBeLessThan(.125);
      last=point;
    }
  }finally{g.layer.restore();g.dispose();p.dispose();}
});

it.each(["charles", "reggie"] as const)("keeps both of %s's palms on the bat through a directed swing", id => {
  const { p, g } = setup();
  const { root } = createLead(id, defaultWardrobe[id], true);
  const cam = new T.PerspectiveCamera();
  cam.position.set(0, 1.54, 3);
  const dt = 1/60;
  g.choose(0);
  try {
    for (let i=0; i<60; i++) g.tick(dt, new Set(), true);
    let contacts = 0;
    for (let i=0; i<47; i++) {
      g.layer.restore();
      g.fight.restore();
      const keys = new Set(i ? [] : ["KeyJ"]);
      g.tick(dt, keys, true);
      g.fight.tick(dt, keys, root.position, 0, 0, {x:i===4 ? 1 : 0, z:0}, g.tool);
      root.rotation.y = g.fight.turnStrike(root.rotation.y, dt);
      g.fight.draw(root, () => g.draw(dt, root, cam, true, 0));
      expect(root.getObjectByName("index2R")!.rotation.z).toBeLessThan(-1);
      expect(root.getObjectByName("middle2L")!.rotation.z).toBeGreaterThan(1);
      const bat = g.models.get(0)!.g;
      const support = bat.localToWorld(g.item!.support!.clone());
      expect(palmPoint(root,"R").distanceTo(bat.position)).toBeLessThan(.002);
      expect(palmPoint(root,"L").distanceTo(support)).toBeLessThan(.002);
      const shaft=support.clone().sub(bat.position).normalize();
      for(const side of ["R","L"]){
        const knuckles=new T.Vector3(0,0,1).applyQuaternion(
          root.getObjectByName("hand"+side)!.getWorldQuaternion(new T.Quaternion()));
        expect(knuckles.dot(shaft)).toBeGreaterThan(.999);
      }
      if (g.fight.combo.active) {
        contacts++;
        expect(bat.localToWorld(g.item!.muzzle.clone()).x).toBeGreaterThan(.58);
        expect(root.userData.motionTake).not.toBe("Straight");
      }
    }
    expect(contacts).toBeGreaterThan(0);
  } finally {
    g.layer.restore();
    g.fight.restore();
    g.dispose();
    p.dispose();
  }
});

it.each(["charles","reggie"] as const)("keeps %s's moving bat on the wrist and leaves the opposite arm free", id=>{
  const {p,g}=setup();
  const {root}=createLead(id,defaultWardrobe[id],true);
  const actor=perform(root,0), cam=new T.PerspectiveCamera(), dt=1/60;
  g.choose(0);
  try {
    for(const speed of [1.4,2.35,4.35]){
      const reach:number[]=[];
      for(let i=0;i<90;i++){
        g.layer.restore();
        g.tick(dt,new Set(),true);
        g.fight.combo.tick(dt,new Set(),speed,g.tool);
        actor.update(dt,speed,true,undefined,undefined,false,{
          x:0,z:-speed,control:{x:0,z:-speed,aim:0,gaze:0},terrain:()=>0,
        });
        const left=root.getObjectByName("shoulderL")!;
        const natural=left.quaternion.clone();
        g.draw(dt,root,cam,true,speed,{x:0,z:-speed});
        if(i<35)continue;
        const bat=g.models.get(0)!.g;
        expect(left.quaternion.equals(natural)).toBe(true);
        expect(bat.position.distanceTo(palmPoint(root,"R"))).toBeLessThan(.001);
        const wrist=root.getObjectByName("handR")!.getWorldQuaternion(new T.Quaternion());
        const local=wrist.invert().multiply(bat.quaternion);
        expect(local.angleTo(new T.Quaternion(0,1,0,0))).toBeLessThan(.0001);
        reach.push(bat.position.z);
      }
      expect(Math.max(...reach)-Math.min(...reach)).toBeGreaterThan(.05);
    }
  }finally{g.layer.restore();actor.dispose();g.dispose();p.dispose();}
});

it("refreshes the visible wrist after a cached shadow pose",()=>{
  const {root,body,rig}=createLead("charles",defaultWardrobe.charles,true);
  const wrist=rig.joint("handR"), i=rig.index.get("handR")!;
  root.updateMatrixWorld(true);
  body.skeleton.update();
  rig.joint("elbowR").rotateX(.8);
  root.updateMatrixWorld(true);
  const expected=wrist.matrixWorld.clone().multiply(body.skeleton.boneInverses[i]!);
  const matrix=()=>new T.Matrix4().fromArray(body.skeleton.boneMatrices!,16*i);
  expect(matrix().equals(expected)).toBe(false);
  body.onBeforeRender({} as T.WebGLRenderer,new T.Scene(),new T.PerspectiveCamera(),
    body.geometry,body.material,root);
  matrix().elements.forEach((value,k)=>expect(value).toBeCloseTo(expected.elements[k]!,5));
  body.geometry.dispose();
  body.material.dispose();
  body.skeleton.dispose();
});
