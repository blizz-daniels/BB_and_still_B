// Run from the game root with a trusted checkout of KoK-Character-Creator.
// node scripts/check-creator-fit.mjs ../KoK-Character-Creator/kala.js
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { build } from "vite";

if (!process.argv[2]) throw Error("Pass the Creator's local kala.js path");
const creator = createRequire(import.meta.url)(resolve(process.argv[2]));
const entry = resolve("scripts/creator-fit-entry.js");
const [result] = await build({
  configFile: false,
  logLevel: "error",
  plugins: [{
    name: "creator-fit",
    resolveId(id) { if (id === entry) return entry; },
    load(id) {
      if (id === entry) return `
        export * from "../src/gameplay/kalagun/cast/model";
        export {default as local} from "../src/gameplay/kalagun/cast/creator.js";
        export {neighbours} from "../src/gameplay/kalagun/neighbours";
        export {defs, road8Driver, streetIdentity} from "../src/gameplay/kalagun/people";
        export {residents} from "../src/gameplay/kalagos/residents";
        export {defaultWardrobe} from "../src/gameplay/characters/wardrobe-schema";`;
    },
  }],
  build: {write: false, lib: {entry, formats: ["es"]}},
});
const code = result.output.find(o => o.isEntry).code;
const game = await import("data:text/javascript;base64," + Buffer.from(code).toString("base64"));
let checked = 0, error = 0;
function check(recipe, name) {
  const source = creator.build(recipe), model = game.local.build(recipe);
  assert.equal(source.joints.length, 22, name);
  assert.deepEqual(model.joints.slice(0, 22), source.joints, name);
  // Uniform headwear and the optional articulated fingers are game additions.
  const extras = /^(Uniform cap|Cap peak|Cap patch|Head tie|Wrap fold|Wrap knot)/;
  if (!recipe.fingerRig)
    assert.deepEqual(model.parts.filter(p => !extras.test(p.name)), source.parts, name);
  const {body, root} = game.createSkin(recipe, name);
  const bones = body.skeleton.bones;
  assert.equal(bones.length, recipe.fingerRig ? 52 : 22, name);
  for (const [i, {pos: [x,y,z], parent}] of source.joints.entries()) {
    const joint = bones[i], m = joint.matrixWorld.elements;
    assert.equal(joint.parent, parent < 0 ? body : bones[parent], name);
    const delta = Math.hypot(m[12] + x, m[13] - y, m[14] + z);
    assert(delta < 1e-6, name + " / " + joint.name);
    error = Math.max(error, delta);
  }
  const ankle = source.joints.find(j => j.name === "RightFoot").pos;
  assert.equal(root.userData.fit.ankle, ankle[1], name);
  assert.equal(root.userData.fit.stance, Math.abs(ankle[0]), name);
  const {position, skinIndex, skinWeight} = body.geometry.attributes;
  let v = 0;
  for (const part of model.parts) {
    for (let i = 0; i < part.vs.length; i++, v++) {
      const [x,y,z] = part.vs[i], [a,b,w] = part.weights[i];
      assert(Math.hypot(position.getX(v)+x, position.getY(v)-y, position.getZ(v)+z) < 1e-6, name);
      assert(a < bones.length && b < bones.length && a >= 0 && b >= 0, name);
      assert(skinIndex.getX(v) === a && skinIndex.getY(v) === b, name);
      assert(Math.abs(skinWeight.getX(v)-(1-w)) + Math.abs(skinWeight.getY(v)-w) < 1e-6, name);
    }
  }
  assert.equal(v, position.count, name);
  body.geometry.dispose();
  body.material.dispose();
  body.skeleton.dispose();
  checked++;
}
for (const [name, recipe] of Object.entries(creator.leads)) {
  const id = name.toLowerCase();
  const lead = game.signature(id, game.defaultWardrobe[id]);
  assert.deepEqual(creator.build(recipe).parts, game.local.build(lead).parts, name);
  check(lead, name);
  check({...lead, fingerRig: 1}, name + " / hands");
  check(game.signature(id, {outfit: "alternate", accessory: false}), name + " / alternate");
}
for (const row of creator.roster()) check(row.parameters, row.seed);
const street = game.defs.map(([id,,shirt,style]) => game.streetIdentity(id, shirt, style));
for (const person of [...game.neighbours, ...street, ...game.residents, game.road8Driver])
  check(game.citizenRecipe(person), person.name);
for (const person of game.neighbours) {
  const staff = {...person, kit: "office", appearance: {...person.appearance, height: 1.055}};
  check(game.citizenRecipe(staff), person.name + " / venue");
}
console.log({checked, maxCoreJointErrorMetres: error});
