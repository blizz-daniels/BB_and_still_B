import {
  BoxGeometry, DataTexture, Euler, Group, LatheGeometry, LinearFilter, LinearMipmapLinearFilter,
  Matrix4, MeshStandardMaterial, Quaternion, SkinnedMesh, SphereGeometry, SRGBColorSpace, Vector2, Vector3,
} from "three";
import type { Material } from "three";
import { createHumanoidRig } from "./humanoid-rig";
import type { HumanoidRig, Joint } from "./humanoid-rig";
import { protagonists } from "./protagonist-definitions";
import type { Appearance, ProtagonistId } from "./protagonist-definitions";
import { SkinBuilder } from "./skin-builder";
import type { SkinWeights } from "./skin-builder";

type XYZ = readonly [number, number, number];
const zero = new Quaternion();
const one = new Vector3(1, 1, 1);

function paint(color: number, roughness = 0.78, metalness = 0) {
  return new MeshStandardMaterial({ color, roughness, metalness });
}

function ellipsoid(
  skin: SkinBuilder, surface: Material, joint: SkinWeights, at: XYZ, radius: XYZ, segments = 12,
) {
  skin.append(new SphereGeometry(1, segments, Math.ceil(segments * 0.58)), surface,
    new Matrix4().compose(new Vector3(...at), zero, new Vector3(...radius)), joint);
}

function slab(skin: SkinBuilder, surface: Material, joint: Joint, at: XYZ, size: XYZ, angle = 0) {
  skin.append(new BoxGeometry(...size), surface,
    new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(0, 0, angle)), one), joint);
}

function profile(
  skin: SkinBuilder, surface: Material, joint: SkinWeights, points: readonly (readonly [number, number])[],
  x: number, z: number, depth: number, lean = 0, openFront = false,
) {
  const opening = 0.48;
  const shape = new LatheGeometry(points.map(([radius, y]) => new Vector2(radius, y)), 16,
    openFront ? Math.PI + opening : 0, openFront ? Math.PI * 2 - opening * 2 : Math.PI * 2);
  if (lean) {
    const positions = shape.getAttribute("position");
    for (let index = 0; index < positions.count; index++) {
      positions.setX(index, positions.getX(index) + lean * (positions.getY(index) - points[0]![1]));
    }
    shape.computeVertexNormals();
  }
  skin.append(shape, surface, new Matrix4().compose(new Vector3(x, 0, z), zero, new Vector3(1, 1, depth)), joint);
}

function blend(lower: Joint, upper: Joint, height: number, span: number): SkinWeights {
  return ({ y }) => {
    const weight = Math.max(0, Math.min(1, (y - height + span) / (span * 2)));
    return [[lower, 1 - weight], [upper, weight]];
  };
}

function fabric() {
  const pixels = new Uint8Array(64 * 64 * 4);
  const map = new DataTexture(pixels, 64, 64);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  return map;
}

function updateFabric(map: DataTexture, id: ProtagonistId, shirt: string, trim: string) {
  const base = Number.parseInt(shirt.slice(1), 16);
  const accent = Number.parseInt(trim.slice(1), 16);
  const data = map.image.data as Uint8Array;
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const cell = x % 16;
      const yCell = (y + (Math.floor(x / 16) % 2) * 8) % 16;
      const motif = Math.abs(cell - 7.5) + Math.abs(yCell - 7.5);
      const ink = id === "charles" && ((motif > 4.7 && motif < 6.2) || (cell === 0 && yCell % 3 !== 0));
      const color = ink ? accent : base;
      const weave = id === "reggie" ? ((x + y) % 3 - 1) * 4 : (x % 2 === y % 2 ? 2 : -2);
      const offset = (y * 64 + x) * 4;
      data[offset] = Math.max(0, Math.min(255, (color >> 16) + weave));
      data[offset + 1] = Math.max(0, Math.min(255, ((color >> 8) & 0xff) + weave));
      data[offset + 2] = Math.max(0, Math.min(255, (color & 0xff) + weave));
      data[offset + 3] = 255;
    }
  }
  map.needsUpdate = true;
}

function buildFace(skin: SkinBuilder, id: ProtagonistId, surface: MeshStandardMaterial) {
  const identity = protagonists[id];
  const broad = id === "charles";
  const shade = paint(identity.shadowSkin);
  const cheek = paint(identity.cheek);
  const hair = paint(identity.hair, 0.93);
  const dark = paint(0x181914);
  const whites = paint(0xe7ddc0, 0.54);
  const lips = paint(identity.lip, 0.73);
  const w = identity.headWidth;
  ellipsoid(skin, surface, "head", [0, 1.660, 0.013], [w, broad ? 0.172 : 0.176, 0.131], 20);
  ellipsoid(skin, surface, "head", [0, 1.572, -0.009], [w * 0.76, 0.084, 0.107], 16);
  ellipsoid(skin, surface, "head", [0, 1.638, -0.112], [broad ? 0.021 : 0.018, 0.042, 0.024]);
  ellipsoid(skin, surface, "head", [0, 1.612, -0.133], [0.028, 0.020, 0.020]);
  ellipsoid(skin, shade, "head", [0, 1.567, -0.113], [broad ? 0.051 : 0.045, 0.009, 0.010]);
  ellipsoid(skin, lips, "head", [0, 1.561, -0.112], [0.035, 0.0065, 0.009]);
  if (broad) ellipsoid(skin, hair, "head", [0, 1.526, -0.083], [0.035, 0.020, 0.022]);

  for (const side of [-1, 1]) {
    ellipsoid(skin, surface, "head", [side * (w - 0.004), 1.635, 0.018], [0.025, 0.044, 0.025]);
    ellipsoid(skin, cheek, "head", [side * (w + 0.005), 1.635, -0.001], [0.012, 0.025, 0.008]);
    ellipsoid(skin, shade, "head", [side * 0.020, 1.604, -0.143], [0.007, 0.004, 0.006], 8);
    ellipsoid(skin, whites, "head", [side * 0.060, 1.676, -0.107], [broad ? 0.032 : 0.026, 0.020, 0.017]);
    ellipsoid(skin, dark, "head", [side * 0.056, 1.674, -0.122], [0.012, 0.015, 0.006]);
    ellipsoid(skin, whites, "head", [side * 0.056 - 0.003, 1.678, -0.128], [0.0036, 0.0036, 0.0025], 8);
    slab(skin, hair, "head", [side * 0.062, 1.710 + (broad && side > 0 ? 0.008 : 0), -0.112],
      [0.052, 0.008, 0.012], side * (broad ? 0.12 : -0.07));
  }

  skin.append(new SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hair,
    new Matrix4().compose(new Vector3(0, broad ? 1.727 : 1.716, 0.018), zero, new Vector3(w * 0.99, 0.117, 0.134)), "head");
  if (broad) {
    const twists = [
      [-0.096, -0.063, 1.789], [-0.051, -0.087, 1.820], [0.009, -0.087, 1.825], [0.064, -0.073, 1.811],
      [0.102, -0.041, 1.789], [-0.097, -0.006, 1.820], [-0.040, -0.018, 1.853], [0.017, -0.011, 1.856],
      [0.074, 0.001, 1.839], [-0.071, 0.055, 1.836], [-0.010, 0.060, 1.856], [0.051, 0.059, 1.841],
      [-0.062, 0.095, 1.812], [0.004, 0.105, 1.821], [0.070, 0.088, 1.816],
    ] as const;
    for (const [x, z, y] of twists) {
      skin.append(new SphereGeometry(1, 9, 7), hair,
        new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0.43, z, x * 2.8)),
          new Vector3(0.033, 0.044, 0.029)), "head");
    }
  } else {
    for (const row of [-1, 0, 1]) for (const col of [-2, -1, 0, 1, 2]) {
      ellipsoid(skin, hair, "head", [col * 0.042, 1.829 - Math.abs(col) * 0.006 - Math.abs(row) * 0.009, row * 0.058 + 0.012],
        [0.033, 0.023, 0.041], 9);
    }
  }
}

function buildAccessory(skin: SkinBuilder, id: ProtagonistId, rig: HumanoidRig) {
  const frame = paint(id === "charles" ? 0xb7934a : 0x252826, 0.38, 0.35);
  if (id === "charles") {
    const wrist = rig.position("handL");
    ellipsoid(skin, frame, "handL", [wrist.x, wrist.y + 0.006, wrist.z], [0.044, 0.025, 0.042]);
    slab(skin, paint(0x282c26, 0.36), "handL", [wrist.x - 0.033, wrist.y + 0.004, wrist.z - 0.025],
      [0.030, 0.036, 0.028]);
  } else {
    for (const side of [-1, 1]) {
      const x = side * 0.061;
      slab(skin, frame, "head", [x, 1.696, -0.135], [0.079, 0.007, 0.010]);
      slab(skin, frame, "head", [x, 1.653, -0.135], [0.077, 0.005, 0.010]);
      for (const edge of [-1, 1]) {
        slab(skin, frame, "head", [x + edge * 0.037, 1.674, -0.135], [0.006, 0.044, 0.010]);
      }
      slab(skin, frame, "head", [side * 0.105, 1.688, -0.073], [0.007, 0.009, 0.115], side * -0.18);
    }
    slab(skin, frame, "head", [0, 1.683, -0.146], [0.046, 0.009, 0.009]);
  }
}

export function createProtagonistModel(id: ProtagonistId, appearance: Appearance) {
  const definition = protagonists[id];
  const rig = createHumanoidRig(definition.shoulderWidth);
  const skin = new SkinBuilder(rig);
  const accessories = new SkinBuilder(rig);
  const flesh = paint(definition.skin);
  const shirtMap = fabric();
  const shirt = new MeshStandardMaterial({ map: shirtMap, roughness: 0.89 });
  const trim = paint(0xffffff);
  const pants = paint(0xffffff, 0.94);
  const shoe = paint(0xffffff, 0.75);
  const sole = paint(0xdbd0ac, 0.86);
  const stitch = paint(0x344138, 0.81);
  const shoulder = definition.shoulderWidth;

  profile(skin, pants, "pelvis", [[0, 0.841], [0.135, 0.856], [0.174, 0.913], [0.139, 0.975], [0, 1.01]], 0, 0.003, 0.60);
  const torso = [
    [0, 0.896], [0.151, 0.901], [0.159, 0.963], [0.171, 1.126], [0.198 * shoulder, 1.279],
    [0.207 * shoulder, 1.352], [0.171 * shoulder, 1.399], [0.103, 1.431], [0.054, 1.452], [0, 1.455],
  ] as const;
  const chestWeights = blend("spine", "chest", 1.177, 0.095);

  if (id === "reggie") {
    profile(skin, trim, chestWeights, torso.map(([radius, y]) => [radius * 0.93, y]), 0, 0, 0.57);
  }
  profile(skin, shirt, chestWeights, torso, 0, 0, 0.57, 0, id === "reggie");
  ellipsoid(skin, flesh, "neck", [0, 1.479, 0.014], [0.051, 0.092, 0.050]);
  for (const side of [-1, 1]) {
    slab(skin, trim, "chest", [side * 0.047, 1.410, -0.079],
      [0.037, 0.078, 0.021], side * (id === "charles" ? 0.53 : -0.47));
    const arm = side < 0 ? "L" : "R";
    const upper = `shoulder${arm}` as const;
    const elbow = `elbow${arm}` as const;
    const hand = `hand${arm}` as const;
    const wrist = rig.position(hand);
    const joint = rig.position(elbow);
    const top = rig.position(upper);
    const armX = (joint.x + top.x) / 2;
    profile(skin, shirt, upper, [[0.058, joint.y + 0.103], [0.065, joint.y + 0.142], [0.074, top.y - 0.05],
      [0.068, top.y + 0.017], [0.026, top.y + 0.076], [0, top.y + 0.078]], armX, 0.005, 0.93, -side * 0.10);
    profile(skin, flesh, blend(elbow, upper, joint.y, 0.079), [
      [0.028, wrist.y - 0.010], [0.036, wrist.y + 0.022], [0.045, joint.y - 0.062],
      [0.050, joint.y + 0.032], [0.054, joint.y + 0.137],
    ], wrist.x, 0, 0.93, -side * 0.11);
    ellipsoid(skin, flesh, hand, [wrist.x, wrist.y - 0.034, -0.007], [0.038, 0.059, 0.029]);
    ellipsoid(skin, flesh, hand, [wrist.x - side * 0.029, wrist.y - 0.032, -0.021], [0.016, 0.027, 0.018], 9);

    const hip = `hip${arm}` as const;
    const knee = `knee${arm}` as const;
    const foot = `foot${arm}` as const;
    const kneeAt = rig.position(knee);
    profile(skin, pants, blend(knee, hip, kneeAt.y, 0.092), [
      [0, 0.113], [0.055, 0.119], [0.062, 0.169], [0.068, 0.424], [0.077, 0.555],
      [0.093, 0.723], [0.095, 0.86], [0.080, 0.910], [0.026, 0.941], [0, 0.942],
    ], kneeAt.x, 0.004, id === "charles" ? 0.92 : 1.01);
    ellipsoid(skin, sole, foot, [kneeAt.x, 0.026, -0.038], [0.072, 0.023, 0.128], 16);
    ellipsoid(skin, shoe, foot, [kneeAt.x, 0.068, -0.036], [0.067, 0.052, 0.122], 16);
    ellipsoid(skin, shoe, foot, [kneeAt.x, 0.092, 0.017], [0.057, 0.049, 0.066]);
    for (const z of [-0.041, -0.065]) {
      slab(skin, stitch, foot, [kneeAt.x, 0.115, z], [0.054, 0.004, 0.007]);
    }
  }

  buildFace(skin, id, flesh);
  buildAccessory(accessories, id, rig);
  const root = new Group();
  const bodyData = skin.finish();
  const gear = accessories.finish();
  const body = new SkinnedMesh(bodyData.geometry, bodyData.materials);
  const accessory = new SkinnedMesh(gear.geometry, gear.materials);
  root.name = definition.name;
  root.userData.assetId = definition.assetId;
  root.add(body, accessory);
  body.add(rig.root);
  body.castShadow = true;
  // The compact rest-pose bounds need a little clearance for a running stride.
  if (body.geometry.boundingSphere) body.geometry.boundingSphere.radius += 0.37;
  root.updateMatrixWorld(true);
  body.bind(rig.skeleton);
  accessory.bind(rig.skeleton);
  root.scale.y = definition.height;

  function dress(next: Appearance) {
    const outfit = definition.outfits[next.outfit];
    updateFabric(shirtMap, id, outfit.shirt, outfit.trim);
    trim.color.set(outfit.trim);
    pants.color.setHex(outfit.pants);
    shoe.color.setHex(outfit.shoes);
    accessory.visible = next.accessory;
  }
  dress(appearance);
  return { root, rig, body, accessory, dress };
}
