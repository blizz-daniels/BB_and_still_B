// Bake the in-place CC0 UAL tracks in the owner's Tyron GLBs to the Kala bind pose.
// Offline conversion. No Tyron character mesh or animation library installation ships.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { AnimationMixer, Quaternion, Vector3, LoopOnce } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { createHumanoidRig, humanoidJoints } from "../src/gameplay/characters/humanoid-rig.ts";

const donor = process.argv[2];
if (!donor) throw Error("Supply the path to the Tyron checkout.");
const joints = humanoidJoints.map(([name]) => name);
const roles = {
  pelvis: "pelvis",
  spine: "spine_01",
  chest: "spine_03",
  neck: "neck_01",
  head: "Head",
  shoulderL: "upperarm_l",
  elbowL: "lowerarm_l",
  handL: "hand_l",
  hipL: "thigh_l",
  kneeL: "calf_l",
  footL: "foot_l",
  shoulderR: "upperarm_r",
  elbowR: "lowerarm_r",
  handR: "hand_r",
  hipR: "thigh_r",
  kneeR: "calf_r",
  footR: "foot_r",
};
const requests = {
  martheous: { Idle: "idle", Jog: "jog", Sprint: "sprint", Jump: "airborne", Sit: "ride", Reach: "interact" },
  worker: { Walk: "walk", Talk: "talk" },
  villager: { Carry: "walk" },
  mechanic: { Fold: "idle" },
  guard: { Formal: "walk", Nod: "talk" },
};
const v = (o) => o.getWorldPosition(new Vector3());
const q = (o) => o.getWorldQuaternion(new Quaternion());
const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
// The source carry is a heavy load. Pitch the upper body forward for a light parcel.
const lightParcel = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.26);
const result = { joints, clips: {} };
const ledger = {
  repository: "blizz-daniels/tyron_myths_and_mythologies",
  revision: execFileSync("git", ["-C", donor, "rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  licence: "Quaternius Universal Animation Library 1 and 2 Standard, CC0 1.0",
  bones: roles,
  sources: {},
};
for (const [role, clips] of Object.entries(requests)) {
  // Each donor must use the same neutral target pose, independent of the last sampled clip.
  const rig = createHumanoidRig(1);
  const file = "public/assets/nexus-characters/" + role + ".glb";
  const bytes = readFileSync(join(donor, file));
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer, "");
  ledger.sources[file] = { sha256: createHash("sha256").update(bytes).digest("hex"), clips };
  scene.updateMatrixWorld(true);
  const bones = Object.fromEntries(
    joints.map((j) => {
      const b = scene.getObjectByName(roles[j]);
      if (!b?.isBone) throw Error(file + " missing bone " + roles[j]);
      return [j, b];
    }),
  );
  const origin = v(bones.pelvis);
  const scale = rig.position("pelvis").y / origin.y;
  // Transform a Kala hanging arm into Tyron's T bind before applying its world-space delta.
  // Bake in world space so unrepresented clavicles and spine links still affect the limbs.
  const offsets = {};
  for (const j of joints) {
    offsets[j] = turn.clone().multiply(q(bones[j])).invert();
    const side = j.slice(-1);
    if (/^(shoulder|elbow|hand)/.test(j)) {
      const from = j.startsWith("shoulder") ? j : "elbow" + side;
      const to = from === j && j.startsWith("shoulder") ? "elbow" + side : "hand" + side;
      const targetAxis = rig.position(to).sub(rig.position(from)).normalize();
      const sourceAxis = v(bones[to]).sub(v(bones[from])).applyQuaternion(turn).normalize();
      offsets[j].multiply(new Quaternion().setFromUnitVectors(targetAxis, sourceAxis));
    }
  }
  for (const [name, source] of Object.entries(clips)) {
    const clip = animations.find((a) => a.name === source);
    if (
      !clip ||
      clip.tracks.some(
        (t) => t.name.endsWith(".scale") || (t.name.endsWith(".position") && t.name !== "pelvis.position"),
      )
    )
      throw Error(file + " invalid in-place clip " + source);
    const mixer = new AnimationMixer(scene);
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1).play();
    action.clampWhenFinished = true;
    const frames = Math.round(clip.duration * 30);
    const data = [],
      previous = {};
    const standing = ["Idle", "Talk", "Nod", "Fold", "Reach"].includes(name);
    for (let f = 0; f <= frames; f++) {
      mixer.setTime((f * clip.duration) / frames);
      scene.updateMatrixWorld(true);
      const delta = v(bones.pelvis).sub(origin).applyQuaternion(turn).multiplyScalar(scale);
      const world = {};
      for (const [j, parent] of humanoidJoints) {
        world[j] = turn.clone().multiply(q(bones[j])).multiply(offsets[j]).normalize();
        if (name === "Carry" && /^(spine|chest|neck|head|shoulder|elbow|hand)/.test(j))
          world[j].premultiply(lightParcel);
        // Lock standing feet to the neutral stance under shift/talk gestures.
        if (standing && (j === "pelvis" || /^(hip|knee|foot)/.test(j))) world[j].identity();
        const rot = parent ? world[parent].clone().invert().multiply(world[j]) : world[j].clone();
        if (previous[j] && previous[j].dot(rot) < 0) rot.set(-rot.x, -rot.y, -rot.z, -rot.w);
        previous[j] = rot;
        rig.joint(j).quaternion.copy(rot);
      }
      rig.root.position.set(0, 0.91, 0);
      rig.root.updateMatrixWorld(true);
      let floor = Infinity;
      for (const side of ["L", "R"]) {
        const shoe = rig.joint("foot" + side);
        for (const z of [-0.151, 0.077]) floor = Math.min(floor, shoe.localToWorld(new Vector3(0, -0.13, z)).y);
      }
      // Rapier owns jump altitude and world translation. Keep the sitting pelvis at the seat.
      // A running stride has an aerial interval. Preserve the donor's vertical arc then,
      // and use the sole constraint during support to prevent a second dip in each step.
      const stride = name === "Jog" || name === "Sprint" ? Math.max(0.91 - floor, 0.885 + delta.y) : 0.91 - floor;
      const hip =
        name === "Sit" ? [0, 0.91, 0] : standing ? [0, 0.91, 0] : [delta.x, name === "Jump" ? 0.91 : stride, delta.z];
      for (const n of [...hip, ...joints.flatMap((j) => previous[j].toArray())]) {
        if (!Number.isFinite(n) || Math.abs(n) > 1.5) throw Error("Bad pose " + name);
        data.push(Math.round(n * 20000));
      }
    }
    mixer.stopAllAction();
    mixer.uncacheRoot(scene);
    const packed = Buffer.alloc(data.length * 2);
    data.forEach((n, i) => packed.writeInt16LE(n, 2 * i));
    result.clips[name] = { duration: +clip.duration.toFixed(5), frames, data: packed.toString("base64") };
  }
}
const licence = "Quaternius-Universal-Animation-Library-LICENSE.txt";
writeFileSync("src/gameplay/characters/tyron-motion.json", JSON.stringify(result) + "\n");
writeFileSync("docs/tyron-motion.json", JSON.stringify(ledger, null, 2) + "\n");
writeFileSync("public/" + licence, readFileSync(join(donor, "third-party-licenses", licence)));
console.log("Retargeted", Object.keys(result.clips).join(", "));
