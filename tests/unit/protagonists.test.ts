import { AnimationMixer, Vector3 } from "three";
import { beforeAll, expect, it } from "vitest";
import { physicsStep } from "../../src/engine/core/fixed-step";
import { initializePhysics, PhysicsWorld } from "../../src/engine/physics/physics-world";
import { disposeMeshScene } from "../../src/engine/rendering/dispose-scene";
import { boneNames } from "../../src/gameplay/kalagun/cast/model";
import { animateProtagonist, sharedLocomotion } from "../../src/gameplay/characters/locomotion";
import { defaultWardrobe } from "../../src/gameplay/characters/protagonist-definitions";
import { createProtagonistModel } from "../../src/gameplay/characters/protagonist-model";
import { handArticulation, protagonistHandJoints, protagonistLocomotion } from "../../src/gameplay/characters/protagonist-hands";
import { createProtagonistParty } from "../../src/gameplay/characters/protagonist-party";
import { readWardrobe, WardrobeStore } from "../../src/gameplay/characters/wardrobe-store";

const idle = { x: 0, z: 0, jump: false };
beforeAll(initializePhysics);

it("binds both models to matching, independent skeletons with normalized skin weights", () => {
  const charles = createProtagonistModel("charles", defaultWardrobe.charles);
  const reggie = createProtagonistModel("reggie", defaultWardrobe.reggie);
  try {
    const names = [...boneNames,...protagonistHandJoints.map(([joint])=>joint)];
    expect(names).toHaveLength(52);
    expect(charles.root.userData.characterSource).toBe("KoK Character Creator");
    expect(charles.rig.skeleton.bones.map((bone) => bone.name).sort()).toEqual([...names].sort());
    expect(reggie.rig.skeleton.bones.map((bone) => bone.name).sort()).toEqual([...names].sort());
    expect(charles.rig.joint("head")).not.toBe(reggie.rig.joint("head"));
    expect(charles.body.geometry.getIndex()?.count).not.toBe(reggie.body.geometry.getIndex()?.count);
    for (const actor of [charles, reggie]) {
      expect(actor.body.skeleton).toBe(actor.rig.skeleton);
      const geometry = actor.body.geometry;
      const weights = geometry.getAttribute("skinWeight");
      const indices = geometry.getAttribute("skinIndex");
      expect(weights.count).toBe(geometry.getAttribute("position").count);
      expect(indices.itemSize).toBe(4);
      let weightError = 0;
      for (let vertex = 0; vertex < weights.count; vertex++) {
        weightError = Math.max(weightError,
          Math.abs(weights.getX(vertex) + weights.getY(vertex) + weights.getZ(vertex) + weights.getW(vertex) - 1));
      }
      expect(weightError).toBeLessThan(0.00001);
    }
  } finally {
    disposeMeshScene(charles.root);
    disposeMeshScene(reggie.root);
  }
});

it("deforms both hands with the articulation clip while keeping independent rigs", () => {
  for (const id of ["charles", "reggie"] as const) {
    const model = createProtagonistModel(id, defaultWardrobe[id]);
    const mixer = new AnimationMixer(model.root);
    try {
      mixer.clipAction(handArticulation).play();
      const skinIndices = model.body.geometry.getAttribute("skinIndex");
      for (const joint of ["index3L", "index3R"] as const) {
        let vertex = 0;
        while (vertex < skinIndices.count && skinIndices.getX(vertex) !== model.rig.index.get(joint)) vertex++;
        expect(vertex).toBeLessThan(skinIndices.count);
        mixer.setTime(0.3);
        model.root.updateMatrixWorld(true);
        const extended = model.body.getVertexPosition(vertex, new Vector3());
        mixer.setTime(1.75);
        model.root.updateMatrixWorld(true);
        expect(model.body.getVertexPosition(vertex, new Vector3()).distanceTo(extended)).toBeGreaterThan(0.018);
      }
    } finally {
      mixer.uncacheRoot(model.root);
      disposeMeshScene(model.root);
    }
  }
});

it("plays the same locomotion clips independently and deforms a leg vertex", () => {
  const charles = createProtagonistModel("charles", defaultWardrobe.charles);
  const reggie = createProtagonistModel("reggie", defaultWardrobe.reggie);
  const first = animateProtagonist(charles.root, 0, protagonistLocomotion);
  const second = animateProtagonist(reggie.root, 1.54, protagonistLocomotion);
  try {
    expect(Object.keys(sharedLocomotion)).toEqual(["Idle", "Walk", "Run", "Jump"]);
    first.reset();
    second.reset();
    const idleHip=reggie.rig.joint("hipL").quaternion.clone();
    charles.root.updateMatrixWorld(true);
    const joints = charles.body.geometry.getAttribute("skinIndex");
    let vertex = 0;
    while (vertex < joints.count && joints.getX(vertex) !== charles.rig.index.get("footL")) vertex++;
    expect(vertex).toBeLessThan(joints.count);
    const standing = charles.body.getVertexPosition(vertex, new Vector3());
    for (let frame = 0; frame < 10; frame++) first.update(physicsStep, 2.7, true);
    charles.root.updateMatrixWorld(true);
    const walking = charles.body.getVertexPosition(vertex, new Vector3());
    expect(walking.distanceTo(standing)).toBeGreaterThan(0.05);
    expect(first.gait).toBe("Walk");
    expect(second.gait).toBe("Idle");
    expect(reggie.rig.joint("hipL").quaternion.equals(idleHip)).toBe(true);
    first.update(physicsStep, 5.3, true);
    expect(first.gait).toBe("Run");
    first.update(physicsStep, 1, false);
    expect(first.gait).toBe("Jump");
  } finally {
    first.dispose();
    second.dispose();
    disposeMeshScene(charles.root);
    disposeMeshScene(reggie.root);
  }
});

it("moves and switches actors in one physics world without moving the inactive actor along", () => {
  const spawn = new Vector3(0, 0.89, 3.7);
  const physics = new PhysicsWorld(spawn);
  physics.addBox({ x: 0, y: -0.2, z: 0 }, { x: 20, y: 0.4, z: 20 }, { x: 0, y: 0, z: 0, w: 1 });
  const party = createProtagonistParty(physics, spawn, defaultWardrobe);
  function tick(motion = idle) {
    party.step(physicsStep, motion);
    return party.draw(1, physicsStep, false).clone();
  }
  try {
    for (let frame = 0; frame < 60; frame++) tick({ ...idle, z: -2.7 });
    const moved = party.sample();
    expect(moved.actors.charles.z).toBeLessThan(2);
    expect(moved.actors.reggie.z).toBeCloseTo(3.28);
    party.select("reggie");
    const transitional = tick();
    expect(transitional.x).toBeGreaterThan(moved.actors.charles.x);
    expect(transitional.x).toBeLessThan(moved.actors.reggie.x);
    tick({ ...idle, jump: true });
    for (let frame = 0; frame < 16; frame++) tick({ ...idle, x: 2.7 });
    const jumped = party.sample();
    expect(jumped.actors.reggie.y).toBeGreaterThan(1.25);
    expect(jumped.actors.charles.z).toBeCloseTo(moved.actors.charles.z, 4);
    party.select("charles");
    const snapped = party.draw(1, physicsStep, true);
    expect(snapped.z).toBeCloseTo(moved.actors.charles.z, 4);
    for (let frame = 0; frame < 50; frame++) tick();
    expect(party.sample().actors.reggie.y).toBeCloseTo(0.85, 2);
    expect(party.sample().actors.reggie.x).toBeCloseTo(jumped.actors.reggie.x, 4);
  } finally {
    party.dispose();
    for (const root of party.roots) disposeMeshScene(root);
    physics.dispose();
  }
});

it("persists wardrobes per character and rejects invalid saved data", async () => {
  let stored: unknown;
  const wardrobe = new WardrobeStore({
    async read() { return structuredClone(stored); },
    async update(_key, change) {
      const next = change(structuredClone(stored));
      stored = structuredClone(next);
      return next;
    },
  });
  await wardrobe.save("charles", { outfit: "alternate", accessory: false });
  const first = await wardrobe.load();
  expect(first.charles).toEqual({ outfit: "alternate", accessory: false });
  expect(first.reggie).toEqual(defaultWardrobe.reggie);
  await wardrobe.save("reggie", { outfit: "signature", accessory: false });
  expect((await wardrobe.load()).charles).toEqual(first.charles);
  expect(() => readWardrobe({ version: 2, wardrobe: first })).toThrow("unsupported");
});

it("clears the seat pose when a passenger alights and stays idle",()=>{
  const at=new Vector3(0,.85,0);
  const physics=new PhysicsWorld(at);
  const party=createProtagonistParty(physics,at,defaultWardrobe);
  try{
    const leg=party.activeRoot.getObjectByName("hipL")!;
    // Capture the actual relaxed idle. The current mocap take shifts its weight to one leg.
    party.draw(1,physicsStep,false);
    const idle=leg.quaternion.clone();
    party.seat("charles",true,at,0);
    party.draw(1,physicsStep,false);
    expect(party.activeRoot.userData.motion).toBe("Sit");
    leg.rotation.x=1.42;
    party.seat("charles",false,at,0);
    party.draw(1,physicsStep,false);
    expect(party.activeRoot.userData.motion).toBe("Idle");
    expect(leg.quaternion.angleTo(idle)).toBeLessThan(0.001);
  }finally{
    party.dispose();for(const root of party.roots)disposeMeshScene(root);physics.dispose();
  }
});

it.each([false, true])("both leads turn into travel and retain facing at rest (momentum %s)", (momentum) => {
  const spawn = new Vector3(0, 0.89, 0);
  const physics = new PhysicsWorld(spawn);
  physics.addBox({ x: 0, y: -0.2, z: 0 }, { x: 30, y: 0.4, z: 30 }, { x: 0, y: 0, z: 0, w: 1 });
  const party = createProtagonistParty(physics, spawn, defaultWardrobe,
    { secondSpawn: new Vector3(5, 0.89, 0), heading: 0, momentum });
  try {
    for (const lead of ["charles", "reggie"] as const) {
      party.select(lead);
      for (const command of [idle, { ...idle, z: 1.5 }, idle, { ...idle, x: -2.7 }, idle]) {
        for (let i = 0; i < 60; i++) {
          party.step(physicsStep, command);
          party.draw(1, physicsStep, false);
          const data = party.activeRoot.userData;
          expect(data.match || data.motion).not.toMatch(/Strafe|Backstep|Reverse|Pivot|Turn|Bank/);
        }
        const sample = party.sample().actors[lead];
        if (command.z) expect(Math.cos(sample.heading)).toBeCloseTo(-1, 4);
        if (command.x) expect(Math.sin(sample.heading)).toBeCloseTo(1, 4);
      }
      expect(Math.sin(party.sample().actors[lead].heading)).toBeCloseTo(1, 4);
    }
  } finally {
    party.dispose();
    party.roots.forEach(disposeMeshScene);
    physics.dispose();
  }
});
