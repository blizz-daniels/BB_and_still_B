import * as T from "three";
import type { Appearance, ProtagonistId } from "../../characters/wardrobe-schema";
import type { Neighbour } from "../neighbours";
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
export function neighbourRecipe(n: Neighbour) {
  const a = n.appearance,
    p = Kala.npc(n.assetId);
  const wrapped = a.style === "headwrap" || a.style === "twists";
  const office = n.kit === "office",
    work = n.kit === "site" || n.kit === "tools";
  Object.assign(p, {
    height: Math.round(a.height * 177),
    frame: Number(wrapped),
    stance: 18,
    legLength: 1,
    fabric: hex(a.shirt),
    trim: hex(a.trim),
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
  return p;
}

// One material and one draw per detailed actor. Indexed positions stay shared within a panel.
// Rotate the entire bind pose through pi about Y, preserving triangle winding and left/right.
export function createSkin(p: Recipe, name: string) {
  const model = Kala.build(p);
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    ids: number[] = [],
    weights: number[] = [];
  const tint = new T.Color();
  for (const part of model.parts) {
    const base = vertices.length / 3;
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
    b.name = boneNames[i]!;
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
  body.boundingSphere = geometry.boundingSphere!.clone();
  body.boundingSphere.radius += 0.8;
  body.castShadow = true;
  root.userData.rig = "KoK-22";
  return { root, rig: { root: bones[0]!, joint: (key: string) => byName.get(key)! }, body };
}
export function createLead(id: ProtagonistId, look: Appearance) {
  const model = createSkin(signature(id, look), protagonists[id].name);
  model.root.userData.assetId = protagonists[id].assetId;
  let current = { ...look };
  function dress(next: Appearance) {
    if (next.accessory === current.accessory && next.outfit === current.outfit) return;
    const replacement = createSkin(signature(id, next), model.root.name);
    model.body.geometry.dispose();
    model.body.geometry = replacement.body.geometry;
    replacement.body.material.dispose();
    replacement.body.skeleton.dispose();
    current = { ...next };
  }
  return { ...model, dress };
}
