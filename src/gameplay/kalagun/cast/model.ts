import * as T from "three";
import { mouths, type MouthPart } from "./speech";
import type { Appearance, ProtagonistId } from "../../characters/wardrobe-schema";
import type { Neighbour } from "../neighbours";
import type { CitizenAppearance } from "../../kalagos/residents";
import { protagonists } from "../../characters/protagonist-definitions";
import Kala from "./creator.js";

type Recipe = Parameters<typeof Kala.build>[0];
export const boneNames = [
  "pelvis",
  "lowerSpine",
  "spine",
  "chest",
  "neck",
  "head",
  "hipR",
  "kneeR",
  "footR",
  "toeR",
  "clavicleR",
  "shoulderR",
  "elbowR",
  "handR",
  "hipL",
  "kneeL",
  "footL",
  "toeL",
  "clavicleL",
  "shoulderL",
  "elbowL",
  "handL",
];
export function signature(id: ProtagonistId, look: Appearance): Recipe {
  const p = { ...(id === "charles" ? Kala.leads.Charles : Kala.leads.Reggie) };
  if (id === "charles") {
    Kala.applyPalette(p, "top", 7); // Onyx, dark cuff and brass buttons
    Kala.applyPalette(p, "bottom", 8); // Bone
    if (!look.accessory) p.leftWrist = 0;
  } else if (!look.accessory) p.audio = 0;
  if (look.outfit === "alternate") {
    const alt = protagonists[id].outfits.alternate;
    Object.assign(p, {
      fabric: alt.shirt,
      collarDye: alt.shirt,
      trim: alt.trim,
      trouserDye: hex(alt.pants),
      shoeDye: hex(alt.shoes),
    });
  }
  return p;
}
const hex = (value: number) => "#" + value.toString(16).padStart(6, "0");
export type ResidentLook = {
  name: string;
  appearance: CitizenAppearance;
  number?: number;
  assetId?: string;
  id?: string;
  kit?: Neighbour["kit"];
};
export function citizenRecipe(person: ResidentLook) {
  const seed = person.assetId ?? person.id ?? "kalagun:" + person.name;
  const variant = [...seed].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7);
  const n = {
    number: person.number ?? variant,
    assetId: seed,
    kit: person.kit ?? person.appearance.kit,
    appearance: person.appearance,
  };

  const a = n.appearance,
    p = Kala.npc(n.assetId);
  const wrapped = a.style === "headwrap" || a.style === "twists";
  const office = n.kit === "office",
    work = n.kit === "site" || n.kit === "tools";
  Object.assign(p, {
    // Scheduled residents scale at the root so the capsule follows the same factor.
    height: person.number === undefined ? 178 : Math.round(a.height * 177),
    head: Math.min(1.14, Math.max(1.035, Number(p.head))),
    eyeSize: Math.max(0.99, Number(p.eyeSize ?? 1)),
    shoulders: a.build ?? Number(p.shoulders),
    arms: Math.min(1.14, Number(p.arms)),
    forearms: Math.min(1.1, Number(p.forearms)),
    smile: a.smile ?? p.smile,
    frame: Number(wrapped),
    stance: 18,
    legLength: 1,
    fabric: hex(a.shirt),
    trim: hex(a.trim),
    collarDye: hex(a.shirt),
    detail: hex(a.trim),
    shoeDye: hex(a.shoes ?? 0x402816),
    trouserDye: hex(a.trousers),
    skin: Kala.tones.reduce(
      (best, t, i) =>
        Math.abs(parseInt(t.slice(1), 16) - a.skin) < Math.abs(parseInt(Kala.tones[best]!.slice(1), 16) - a.skin)
          ? i
          : best,
      0,
    ),
    hairDye: n.kit === "elder" ? "#968d84" : "#291a17",
  });
  if (wrapped)
    Object.assign(p, {
      beard: 0,
      stache: 0,
      hair: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23][n.number % 13],
    });
  else p.hair = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 24, 25][n.number % 12]!;
  if (office) Object.assign(Kala.cut(p, 1), { shirt: 5, sleeve: 3, badge: 1, beltStyle: 1, shoeStyle: 2 });
  else if (n.kit === "sport") Object.assign(Kala.cut(p, 6), { shirt: 1, sleeve: 0, shoeStyle: 1 });
  else if (work) Object.assign(Kala.cut(p, 0), { shirt: 8, sleeve: 2, bag: 1 });
  else if (n.kit === "books") Object.assign(p, { bag: 2, shirt: 4, sleeve: 1 });
  else if (Number(p.shirt) >= 6) Object.assign(p, { shirt: n.number % 5, sleeve: n.number % 3 });
  if (a.style === "cap" || a.style === "headwrap") {
    Object.assign(p, { hair: 3, headwear: a.style, headwearDye: hex(a.hair), audio: 0 });
  }
  if (person.name === "mommy")
    Object.assign(Kala.cut(p, 3), {
      shirt: 4,
      sleeve: 1,
      waist: 1.19,
      belly: 1.16,
      chest: 1.1,
      hips: 1.18,
      earrings: 2,
      necklace: 1,
      trouserDye: "#185345",
      audio: 0,
      glasses: 0,
      bag: 0,
      badge: 0,
      smile: 0.05,
      eyeStyle: 1,
    });
  if (person.name === "sodiq")
    Object.assign(Kala.cut(p, 0), {
      shirt: 8,
      sleeve: 3,
      shoulders: 1.1,
      chest: 1.12,
      beard: 6,
      stache: 1,
      beardDye: "#261915",
      beltStyle: 1,
      lining: "#ffbb41",
      trouserDye: "#183c4b",
      glasses: 0,
      bag: 0,
      necklace: 0,
    });
  if (person.name === "dispatch")
    Object.assign(Kala.cut(p, 1), {
      shirt: 5,
      sleeve: 3,
      badge: 1,
      hair: 22,
      beard: 0,
      stache: 0,
      glasses: 1,
      bag: 0,
      audio: 0,
    });
  if (person.name === "Road 8 driver")
    Object.assign(Kala.cut(p, 0), {
      shirt: 4,
      sleeve: 0,
      bag: 0,
      glasses: 0,
      necklace: 0,
      badge: 0,
      beard: 2,
    });
  return p;
}
export function neighbourRecipe(n: Neighbour) {
  return citizenRecipe(n);
}

// One material and one draw per detailed actor. Indexed positions stay shared within a panel.
// Rotate the entire bind pose through pi about Y, preserving triangle winding and left/right.
export function createSkin(p: Recipe, name: string, build: typeof Kala.build = Kala.build) {
  const model = build(p);
  const mouth: MouthPart[] = [];
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    ids: number[] = [],
    weights: number[] = [];
  const tint = new T.Color();
  for (const part of model.parts) {
    const base = vertices.length / 3;
    if (/^(Lower lip|Mouth (seam|1|-1))$/.test(part.name))
      mouth.push({ name: part.name, first: base, count: part.vs.length });
    tint.set(part.color);
    for (let i = 0; i < part.vs.length; i++) {
      const [x, y, z] = part.vs[i]!,
        [a, b, w] = part.weights[i]!;
      vertices.push(-x, y, -z);
      colors.push(tint.r, tint.g, tint.b);
      ids.push(a, b, 0, 0);
      weights.push(1 - w, w, 0, 0);
    }
    for (const [a, b, c] of part.faces) indices.push(base + a, base + b, base + c);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
  geometry.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  geometry.setIndex(indices);
  if (mouth.length) mouths.set(geometry, mouth);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const body = new T.SkinnedMesh(
    geometry,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.83, flatShading: true, side: T.DoubleSide }),
  );
  // Soft bounce on the shaded side keeps deep skin tones and dark cloth readable against the sky.
  body.material.customProgramCacheKey = () => "kala-cast-bounce";
  body.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>
      reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.48,.44,.42)
        * clamp(length(ambientLightColor) + .86, .28, 1.);`,
    );
  };
  const bones: T.Bone[] = [];
  const byName = new Map<string, T.Bone>();
  for (const [i, j] of model.joints.entries()) {
    const [x, y, z] = j.pos;
    const [u, v, w] = model.joints[j.parent]?.pos ?? [0, 0, 0];
    const b = new T.Bone();
    b.name = boneNames[i] ?? j.name;
    b.position.set(u - x, y - v, w - z);
    (bones[j.parent] ?? body).add(b);
    bones.push(b);
    byName.set(b.name, b);
  }
  const root = new T.Group();
  root.name = name;
  body.name = "sway";
  root.add(body);
  root.updateMatrixWorld(true);
  body.bind(new T.Skeleton(bones));
  // A shadow pass can cache the skeleton under the next colour pass's
  // frame number. Upload the final pose before drawing the skin so it
  // always agrees with wrist children and world-space equipment.
  body.onBeforeRender = () => body.skeleton.update();
  body.boundingSphere = geometry.boundingSphere!.clone();
  body.boundingSphere.radius += 0.8;
  body.castShadow = true;
  root.userData.rig = p.fingerRig ? "KoK-22 + hands" : "KoK-22";
  // Creator joints are in metres above the sole plane. Cache these before
  // animation, with the same 180-degree yaw used for the mesh and skeleton.
  const ankle = model.joints.find(j => j.name === "RightFoot")!.pos;
  const hip = model.joints.find(j => j.name === "RightUpLeg")!.pos;
  root.userData.fit = {
    ankle: ankle[1], stance: Math.abs(ankle[0]), hip: Math.abs(hip[0]),
    leg: hip[1] - ankle[1],
  };
  // Bind-space attachment on the mouth seam. Respect face shape, height
  // and beard variations instead of assuming a fixed distance to the chin.
  const lips = model.parts.filter(part=>/^Mouth (seam|1|-1)$/.test(part.name)).flatMap(part=>part.vs);
  if (lips.length) {
    const [hx,hy,hz]=model.joints[5]!.pos;
    const y=lips.reduce((sum,v)=>sum+v[1],0)/lips.length;
    root.userData.lips = new T.Vector3(hx,y-hy,hz-Math.max(...lips.map(v=>v[2])));
  }
  // The Creator hand joint is the wrist. Bind the grip at the centre
  // of the actual palm mesh, including custom hand and forearm sizes.
  for (const [joint, side] of [[13, "Right"], [21, "Left"]] as const) {
    const palm = model.parts.find(part => part.name === "Palm / " + side);
    if (!palm?.vs.length) continue;
    const marker = new T.Vector3();
    for (const [x,y,z] of palm.vs) marker.add(new T.Vector3(-x,y,-z));
    marker.divideScalar(palm.vs.length);
    bones[joint]!.worldToLocal(marker);
    // Seat the handle on the inner face, just below the knuckles.
    if(p.fingerRig)marker.add(new T.Vector3(side==="Right"?-.031:.031,-.022,0));
    bones[joint]!.userData.palm = marker;
  }
  root.userData.characterSource = "KoK Character Creator";
  return {
    root,
    rig: {
      root: bones[0]!,
      skeleton: body.skeleton,
      index: new Map(bones.map((b, i) => [b.name, i])),
      joint: (key: string) => byName.get(key)!,
    },
    body,
  };
}
export function createLead(id: ProtagonistId, look: Appearance, fingerRig = false) {
  const recipe = (a: Appearance) => ({ ...signature(id, a), fingerRig: Number(fingerRig) });
  const model = createSkin(recipe(look), protagonists[id].name);
  model.root.userData.assetId = protagonists[id].assetId;
  let current = { ...look };
  function dress(next: Appearance) {
    if (next.accessory === current.accessory && next.outfit === current.outfit) return;
    const replacement = createSkin(recipe(next), model.root.name);
    model.body.geometry.dispose();
    model.body.geometry = replacement.body.geometry;
    replacement.body.material.dispose();
    replacement.body.skeleton.dispose();
    current = { ...next };
  }
  return { ...model, dress };
}
