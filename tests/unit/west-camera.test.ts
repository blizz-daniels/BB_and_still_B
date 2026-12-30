import R from "@dimforge/rapier3d-compat";
import { beforeAll, it, expect } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { initializePhysics, PhysicsWorld } from "../../src/engine/physics/physics-world";
import { cameraBoom, doorClear, nearRadius } from "../../src/gameplay/kalos/explore/camera-clearance";
beforeAll(initializePhysics);
const q = {x:0,y:0,z:0,w:1};
it("pulls in for a corner missed by the centre ray and eases back after clearing it", () => {
  const p = new Vector3(0,1,0), dir = new Vector3(0,0,1);
  const physics = new PhysicsWorld(p);
  const camera = new PerspectiveCamera(65,2,0.09,200);
  const boom = cameraBoom(physics,camera);
  const box = physics.addBox({x:0.19,y:1,z:1.5},{x:0.18,y:3,z:0.2},q);
  physics.world.step();
  expect(physics.firstFixedHit(p,dir,4)).toBeUndefined();
  const blocked = boom.reach(p,dir,4,1/60,false);
  expect(blocked).toBeLessThan(1.4);
  expect(blocked).toBeGreaterThan(1);
  box.setTranslation({x:8,y:1,z:1.5},true);
  physics.world.step();
  const next = boom.reach(p,dir,4,1/60,false);
  expect(next).toBeGreaterThan(blocked);
  expect(next).toBeLessThan(blocked+0.3);
  physics.dispose();
});
it("clears every near-plane corner for two orbits inside a small room",()=>{
  const p = new Vector3(0,1,0);
  const physics = new PhysicsWorld(p);
  const camera = new PerspectiveCamera(57,2,0.09,185);
  const boom = cameraBoom(physics,camera);
  for (const side of [-1,1]) {
    physics.addBox({x:side*1.55,y:1,z:0},{x:0.1,y:4,z:4},q);
    physics.addBox({x:0,y:1,z:side*1.55},{x:4,y:4,z:0.1},q);
  }
  physics.world.step();
  for (let i=0;i<720;i++) {
    const a = Math.PI*i/180;
    const dir = new Vector3(Math.sin(a),0,Math.cos(a));
    const d = boom.reach(p,dir,4,1/60,true);
    expect(d).toBeGreaterThan(1);
    expect(Math.max(Math.abs(dir.x),Math.abs(dir.z))*d+nearRadius(camera)).toBeLessThan(1.5);
  }
  physics.dispose();
});
it("rejects an exit across a narrow wall even when the destination is clear",()=>{
  const p = new Vector3(0,1,0), exit = new Vector3(1.75,1,0);
  const physics = new PhysicsWorld(p);
  expect(doorClear(physics,p,exit)).toBe(true);
  physics.addBox({x:1.1,y:1,z:0},{x:0.08,y:2,z:1},q);
  physics.world.step();
  expect(physics.canPlaceCharacter(exit,physics.primary)).toBe(true);
  expect(doorClear(physics,p,exit)).toBe(false);
  physics.dispose();
});

it("looks above following traffic without colliding with its own vehicle",()=>{
  const p = new Vector3(0,1.2,0);
  const physics = new PhysicsWorld(p);
  const own = physics.addBox(p,{x:2,y:2,z:4},q,true);
  const follower = physics.world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,1.5,5));
  physics.world.createCollider(R.ColliderDesc.cuboid(1,1.5,2),follower);
  physics.world.step();
  const camera = new PerspectiveCamera(57,2,0.09,185);
  const boom = cameraBoom(physics,camera);
  const direction = new Vector3();
  const distance = () => boom.reach(p,direction.set(0,0.25,1).normalize(),7.7,1/60,false,own);
  expect(distance()*direction.z + nearRadius(camera)).toBeLessThan(3);
  for (let i=0;i<60;i++) distance();
  expect(distance()).toBeGreaterThan(7);
  expect(direction.y).toBeGreaterThan(0.62);
  physics.dispose();
});
it("keeps the lead visible past a pursuing officer while respecting the wall behind them", () => {
  const eye = new Vector3(0,1,0), dir = new Vector3(0,0,1);
  const physics = new PhysicsWorld(eye);
  const boom = cameraBoom(physics,new PerspectiveCamera(57,2,.09,185));
  const officer = physics.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0,1,.72));
  physics.world.createCollider(R.ColliderDesc.capsule(.6,.29),officer);
  physics.addBox({x:0,y:1,z:2.5},{x:4,y:4,z:.2},q);
  physics.world.step();
  expect(boom.reach(eye,dir,4,1/60,false)).toBeLessThan(.69);
  boom.reset();
  const reach = boom.reach(eye,dir,4,1/60,false,undefined,h=>h===officer.handle);
  expect(reach).toBeGreaterThan(2);
  expect(reach).toBeLessThan(2.5);
  physics.dispose();
});
