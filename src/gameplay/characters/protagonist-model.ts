import {
  BoxGeometry, BufferGeometry, CatmullRomCurve3, DataTexture, Euler, Float32BufferAttribute, Group, LatheGeometry,
  LinearFilter, LinearMipmapLinearFilter, Matrix4, MeshStandardMaterial, Quaternion, SkinnedMesh, SphereGeometry,
  SRGBColorSpace, TubeGeometry, Vector2, Vector3,
} from "three";
import type { Material } from "three";
import { createHumanoidRig } from "./humanoid-rig";
import type { HumanoidRig, Joint } from "./humanoid-rig";
import { protagonists } from "./protagonist-definitions";
import type { Appearance, ProtagonistId } from "./protagonist-definitions";
import { handDigits, protagonistHandJoints } from "./protagonist-hands";
import { tailor, torsoWeights } from "./tailoring";
import { SkinBuilder } from "./skin-builder";
import type { SkinWeights } from "./skin-builder";

type XYZ = readonly [number, number, number];
const zero = new Quaternion();
const one = new Vector3(1, 1, 1);
const identityMatrix = new Matrix4();

function paint(color: number, roughness = 0.78, metalness = 0, name = "") {
  return new MeshStandardMaterial({ color, roughness, metalness, name });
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

function tube(skin: SkinBuilder, surface: Material, joint: SkinWeights, points: readonly XYZ[], radius: number, segments = 8) {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  skin.append(new TubeGeometry(curve, segments, radius, 5, false), surface, identityMatrix, joint);
}

function shapedSurface(rows: number, sides: number, point: (height: number, angle: number) => XYZ) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let ring = 0; ring <= rows; ring++) {
    for (let side = 0; side < sides; side++) {
      positions.push(...point(ring / rows, side / sides * Math.PI * 2));
      uvs.push(side / sides, ring / rows);
      if (ring === rows) continue;
      const lower = ring * sides + side;
      const next = ring * sides + (side + 1) % sides;
      indices.push(lower, next, lower + sides, next, next + sides, lower + sides);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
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
      const ink = id === "charles" && ((motif >= 5 && motif <= 6) || motif < 2 ||
        (cell === 0 && yCell % 3 !== 0) || (cell === 8 && yCell % 8 === 0));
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
  const look = protagonists[id];
  const broad = id === "charles";
  const shade = paint(look.shadowSkin, 0.82, 0, "Skin creases");
  const cheek = paint(look.cheek, 0.78, 0, "Ear cartilage");
  const hair = paint(look.hair, 0.93, 0, broad ? "Twists and chin beard" : "Close crop");
  const fade = paint(broad ? 0x2b1e17 : 0x28221f, 0.94, 0, "Tapered hairline");
  const dark = paint(0x211711, 0.48, 0, "Iris");
  const whites = paint(0xf3e4cc, 0.54, 0, "Eye whites");
  const lips = paint(look.lip, 0.73, 0, "Lips");
  const w = look.headWidth * 0.91;
  const bottom = 1.494;
  const crown = 1.846;
  const contours = [
    [0, 0, 0.002], [0.42, 0.071, -0.028], [broad ? 0.73 : 0.67, 0.106, -0.015],
    [0.87, 0.112, -0.004], [0.95, 0.117, 0.004], [1, 0.120, 0.010], [0.98, 0.121, 0.014],
    [0.95, 0.120, 0.017], [0.85, 0.110, 0.021], [0.64, 0.088, 0.022], [0, 0, 0.023],
  ] as const;
  function headAt(y: number, angle: number): XYZ {
    const row = (y - bottom) / (crown - bottom) * (contours.length - 1);
    const index = Math.max(0, Math.min(contours.length - 2, Math.floor(row)));
    const t = Math.max(0, Math.min(1, row - index));
    const a = contours[index]!, b = contours[index + 1]!;
    const curve = index === 0 ? Math.sqrt(t) : index === contours.length - 2 ? 1 - Math.sqrt(1 - t) : t;
    const x = (a[0] + (b[0] - a[0]) * curve) * w * Math.sin(angle);
    const facing = Math.cos(angle);
    const bridge = 0.020 * Math.exp(-((x / (broad ? 0.028 : 0.022)) ** 2) - (((y - 1.650) / 0.037) ** 2));
    const tip = 0.031 * Math.exp(-((x / (broad ? 0.035 : 0.030)) ** 2) - (((y - 1.618) / 0.016) ** 2));
    const nose = facing < 0 ? bridge + tip : 0;
    const cheekbone = facing < 0 ? 0.008 * Math.exp(-(((Math.abs(x) - 0.088) / 0.032) ** 2) -
      (((y - 1.634) / 0.036) ** 2)) : 0;
    return [x, y, a[2] + (b[2] - a[2]) * t +
      (a[1] + (b[1] - a[1]) * curve) * facing - (nose + cheekbone) * Math.abs(facing)];
  }
  skin.append(shapedSurface(46, 48, (height, angle) => headAt(bottom + (crown - bottom) * height, angle)),
    surface, identityMatrix, "head");

  tube(skin, lips, "head", [[-0.038, 1.564, -0.108], [-0.020, 1.558, -0.118],
    [0.006, 1.557, -0.124], [0.027, 1.562, -0.117], [0.038, 1.568, -0.107]], 0.0048);
  tube(skin, shade, "head", [[-0.040, 1.566, -0.109], [-0.019, 1.563, -0.122],
    [0.005, 1.562, -0.128], [0.027, 1.566, -0.121], [0.039, 1.569, -0.111]], 0.0026);
  if (broad) {
    // A fitted chin beard follows the face contour at both temples and under the jaw.
    skin.append(shapedSurface(9, 36, (t,angle)=>{
      const front = Math.max(0,-Math.cos(angle));
      const start = 1.495;
      const end = 1.536 + .077 * (1-front)**2 + .008 * Math.cos(3*angle);
      const [x,y,z] = headAt(start+(end-start)*t,angle);
      const depth=.008*(1-.36*t);
      return [x + Math.sin(angle)*depth, y - .006*(1-t), z+Math.cos(angle)*depth];
    }),hair,identityMatrix,"head");
    const beard: XYZ[] = [-0.40, -0.23, 0, 0.23, 0.40].map((angle) => {
      const [x, y, z] = headAt(1.528 + Math.abs(angle) * 0.023, Math.PI - angle);
      return [x, y, z - 0.0015];
    });
    tube(skin, hair, "head", beard, 0.008, 12);
    const chin: XYZ[] = [-0.25, -0.12, 0, 0.12, 0.25].map((angle) => {
      const [x, y, z] = headAt(1.518 + Math.abs(angle) * 0.014, Math.PI - angle);
      return [x, y, z - 0.002];
    });
    tube(skin, hair, "head", chin, 0.007, 12);
  }
  for (const sign of [-1, 1]) {
    const eyeX = sign * (broad ? 0.060 : 0.058);
    const eyeY = broad ? 1.680 : 1.677;
    const eyeWidth = broad ? 0.029 : 0.027;
    ellipsoid(skin, surface, "head", [sign * (w - 0.008), 1.636, 0.016], [0.023, 0.043, 0.026]);
    ellipsoid(skin, cheek, "head", [sign * (w + 0.004), 1.637, -0.004], [0.010, 0.024, 0.009]);
    ellipsoid(skin, surface, "head", [sign * (w + 0.003), 1.625, -0.009], [0.010, 0.012, 0.010], 8);
    const nostril = headAt(1.610, Math.PI - sign * 0.145);
    ellipsoid(skin, shade, "head", [nostril[0], nostril[1], nostril[2] - 0.0006], [0.0058, 0.0022, 0.0018], 8);
    ellipsoid(skin, whites, "head", [eyeX, eyeY, -0.100], [eyeWidth, 0.0135, 0.015], 16);
    ellipsoid(skin, dark, "head", [eyeX + 0.002, eyeY - 0.001, -0.114], [0.0108, 0.0104, 0.005], 12);
    ellipsoid(skin, whites, "head", [eyeX + 0.005, eyeY + 0.003, -0.119], [0.0027, 0.0027, 0.0016], 8);
    tube(skin, shade, "head", [[eyeX - eyeWidth, eyeY - 0.001, -0.104],
      [eyeX - 0.014, eyeY + 0.010, -0.109], [eyeX + 0.005, eyeY + 0.013, -0.109],
      [eyeX + eyeWidth, eyeY, -0.103]], 0.0028);
    tube(skin, hair, "head", [[sign * 0.034, 1.707, -0.112], [sign * 0.055, 1.716 + (broad && sign > 0 ? 0.005 : 0), -0.105],
      [sign * 0.075, 1.715, -0.098], [sign * 0.092, 1.707, -0.087]], broad ? 0.0055 : 0.0047);
  }

  const cap = (upper: boolean) => shapedSurface(14, 40, (height, angle) => {
    const front = Math.cos(angle);
    const edge = 1.676 - front * 0.048 + Math.max(0, -front) * 0.036;
    const start = edge + (upper ? 0.014 : -0.009);
    const [x, y, z] = headAt(start + (crown - start) * height, angle);
    const lift = (upper ? 0.0065 : 0.003) + (upper ? Math.sin(angle * 27 + height * 23) * 0.0016 : 0);
    return [x + lift * Math.sin(angle) * (1 - height), y + lift * height, z + lift * front * (1 - height)];
  });
  skin.append(cap(false), fade, identityMatrix, "head");
  skin.append(cap(true), hair, identityMatrix, "head");
  if (broad) {
    const twists = [
      [-0.096, -0.063, 1.789], [-0.051, -0.087, 1.820], [0.009, -0.087, 1.825], [0.064, -0.073, 1.811],
      [0.102, -0.041, 1.789], [-0.097, -0.006, 1.820], [-0.040, -0.018, 1.853], [0.017, -0.011, 1.856],
      [0.074, 0.001, 1.839], [-0.071, 0.055, 1.836], [-0.010, 0.060, 1.856], [0.051, 0.059, 1.841],
      [-0.062, 0.095, 1.812], [0.004, 0.105, 1.821], [0.070, 0.088, 1.816],
    ] as const;
    const strand = paint(0x30221a, 0.94, 0, "Twist ridges");
    for (const [index, [x, z, y]] of twists.entries()) {
      const sway = x * 0.16 + 0.014 * Math.sin(index * 1.6);
      for (const phase of [0, Math.PI]) {
        const points = Array.from({ length: 8 }, (_, point): XYZ => {
          const t = point / 7;
          const turn = phase + t * Math.PI * 3;
          const radius = 0.011 * (1 - t * 0.48);
          return [x + sway * t + Math.sin(turn) * radius, y - 0.029 + t * (0.056 + 0.008 * Math.sin(index)), z - t * 0.019 + Math.cos(turn) * radius];
        });
        const material = phase ? strand : hair;
        tube(skin, material, "head", points, 0.014, 14);
        ellipsoid(skin, material, "head", points.at(-1)!, [0.012, 0.011, 0.012], 8);
      }
    }
  }
}

function buildHand(skin: SkinBuilder, rig: HumanoidRig, side: "L" | "R", flesh: Material, nails: Material) {
  const hand = `hand${side}` as const;
  const wrist = rig.position(hand);
  ellipsoid(skin, flesh, hand, [wrist.x, wrist.y - 0.039, wrist.z + 0.002], [0.023, 0.049, 0.039]);
  for (const { joints, points, radius } of handDigits(rig, side)) {
    const start = points[0]!;
    const end = points[3]!;
    const length = start.distanceTo(end);
    const axis = end.clone().sub(start).normalize();
    const basis = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis);
    const a = start.distanceTo(points[1]!) / length;
    const b = start.distanceTo(points[2]!) / length;
    skin.append(shapedSurface(12, 10, (t, angle) => {
      const width = radius * (1 - 0.28 * t) * Math.sqrt(Math.min(1, (1 - t) * 9));
      return new Vector3(Math.sin(angle) * width * 0.87, length * (t * 1.10 - 0.1), Math.cos(angle) * width)
        .applyQuaternion(basis).add(start).toArray();
    }), flesh, identityMatrix, (point) => {
      const t = point.clone().sub(start).dot(axis) / length;
      const [split, lower, upper] = t < a * 0.5 ? [0, hand, joints[0]] as const :
        t < (a + b) * 0.5 ? [a, joints[0], joints[1]] as const : [b, joints[1], joints[2]] as const;
      const weight = Math.max(0, Math.min(1, 0.5 + (t - split) / 0.24));
      return [[upper, weight], [lower, 1 - weight]];
    });
    const tip = points[2]!.clone().lerp(points[3]!, 0.65);
    tip.x += (side === "L" ? -1 : 1) * radius * 0.59;
    ellipsoid(skin, nails, joints[2], tip.toArray(), [radius * 0.22, radius * 0.65, radius * 0.53], 8);
  }
}

function buildAccessory(skin: SkinBuilder, id: ProtagonistId, rig: HumanoidRig) {
  const frame = paint(id === "charles" ? 0xb7934a : 0x252826, 0.38, 0.35,
    id === "charles" ? "Watch case and links" : "Glasses frame");
  if (id === "charles") {
    const wrist = rig.position("handL");
    ellipsoid(skin, frame, "handL", [wrist.x, wrist.y + 0.007, wrist.z], [0.034, 0.013, 0.033]);
    ellipsoid(skin, frame, "handL", [wrist.x - 0.024, wrist.y + 0.006, wrist.z - 0.018], [0.014, 0.022, 0.020]);
    ellipsoid(skin, paint(0x282c26, 0.36, 0.2, "Watch dial"), "handL",
      [wrist.x - 0.034, wrist.y + 0.006, wrist.z - 0.019], [0.008, 0.017, 0.016]);
    slab(skin, paint(0xe7d6ab, 0.5, 0.1, "Watch hands"), "handL",
      [wrist.x - 0.042, wrist.y + 0.008, wrist.z - 0.020], [0.0014, 0.012, 0.0018]);
  } else {
    for (const side of [-1, 1]) {
      const x = side * 0.061;
      const rim: XYZ[] = [
        [x - 0.035, 1.693, -0.133], [x - 0.027, 1.699, -0.136], [x + 0.028, 1.699, -0.136],
        [x + 0.036, 1.691, -0.132], [x + 0.035, 1.661, -0.132], [x + 0.028, 1.655, -0.135],
        [x - 0.027, 1.655, -0.135], [x - 0.035, 1.662, -0.132], [x - 0.035, 1.693, -0.133],
      ];
      tube(skin, frame, "head", rim, 0.0038, 27);
      tube(skin, frame, "head", [[side * 0.098, 1.693, -0.134], [side * 0.128, 1.686, -0.093],
        [side * 0.135, 1.676, -0.040], [side * 0.133, 1.656, 0.023]], 0.0038);
    }
    tube(skin, frame, "head", [[-0.027, 1.685, -0.136], [0, 1.691, -0.140], [0.027, 1.685, -0.136]], 0.004);
  }
}

export function createProtagonistModel(id: ProtagonistId, appearance: Appearance) {
  const definition = protagonists[id];
  const rig = createHumanoidRig(definition.shoulderWidth, protagonistHandJoints);
  const skin = new SkinBuilder(rig);
  const accessories = new SkinBuilder(rig);
  const flesh = paint(definition.skin, 0.76, 0, "Skin");
  const nails = paint(definition.cheek, 0.61, 0, "Nails");
  const shirtMap = fabric();
  shirtMap.name = `${definition.name} shirt fabric`;
  const shirt = new MeshStandardMaterial({ name: "Shirt fabric", map: shirtMap, roughness: 0.89 });
  const trim = paint(0xffffff, 0.86, 0, "Shirt trim");
  const pants = paint(0xffffff, 0.94, 0, "Trousers");
  const shoe = paint(0xffffff, 0.75, 0, "Sneaker upper");
  const sole = paint(0xdbd0ac, 0.86, 0, "Sneaker midsole");
  const tread = paint(0x3b372c, 0.91, 0, "Sneaker outsole");
  const stitch = paint(0xd9c9a5, 0.81, 0, "Sneaker laces");
  const buttons = paint(0x392d26, 0.56, 0, "Shirt buttons");
  const seam = paint(0xffffff, 0.94, 0, "Shirt seams");
  const shoulder = definition.shoulderWidth;

  profile(skin, pants, "pelvis", [[0, 0.824], [0.101, 0.839], [0.161, 0.879], [0.173, 0.930],
    [0.149, 0.974], [0, 0.995]], 0, 0.003, 0.58);
  const { loft, cloth, piping } = tailor(skin, shirt);
  const charles = id === "charles";
  const fit = charles ? 1.06 : 0.98;
  const chestWeights = torsoWeights;
  const torso = [
    [0.877, 0.184 * fit, 0.119, 0.004], [0.906, 0.187 * fit, 0.118],
    [0.991, 0.167 * fit, 0.110], [1.094, 0.158 * fit, 0.106],
    [1.186, 0.177 * shoulder, 0.125, 0.004], [1.289, 0.204 * shoulder, 0.139],
    [1.362, 0.222 * shoulder, 0.122, 0.009], [1.407, 0.190 * shoulder, 0.105, 0.012],
    [1.447, 0.092, 0.082], [1.46, 0.062, 0.069],
  ] as const;
  if (!charles) {
    loft(torso.map(([h,x,z])=>[h, x*0.948, z*0.94]),trim,chestWeights,20);
  }
  loft(torso, shirt, chestWeights,24,charles?0:0.445);
  loft([[1.398,.069,.064,.006],[1.508,.061,.066,.005],[1.549,.064,.065]],flesh,"neck");
  // Turned collar, contrasting underlay, hem tape and a welt pocket.
  loft([[1.403,.101,.092],[1.459,.081,.084],[1.477,.079,.079]],seam,"chest",18,.65);
  loft([[.88,.186*fit,.12,.004],[.894,.189*fit,.121,.001]],seam,"pelvis",24,charles?0:.445);
  for (const s of [-1,1]) {
    cloth([[s*.034,1.451,-.076],[s*.089,1.466,-.038],[s*.134,1.403,-.095],
      [s*.091,1.345,-.125],[s*.042,1.384,-.117]],charles?seam:shirt,"chest");
    piping([[s*.034,1.451,-.08],[s*.042,1.386,-.12],[s*.091,1.345,-.127],[s*.134,1.403,-.096]],.004,trim,"chest");
  }
  cloth([[-.162,1.286,-.089],[-.081,1.286,-.135],[-.082,1.198,-.122],
    [-.116,1.175,-.105],[-.154,1.199,-.083]],charles?shirt:seam,chestWeights);
  piping([[-.162,1.28,-.092],[-.125,1.28,-.117],[-.081,1.28,-.137]],.006,trim,chestWeights);
  const plackets = id === "charles" ? [0.008] : [-1, 1].map((side) => side * 0.083);
  for (const edge of plackets) {
    const anchors = torso.slice(0,-2).map(([y,x,z,d]) =>
      [charles ? edge : Math.sign(edge)*x*Math.sin(.445),y,(d??0)-z*(charles ? 1 : .905)-.003] as XYZ);
    piping(anchors, .0042, seam, chestWeights);
    if (edge >= 0) {
      for (const point of anchors.slice(1,-1)) ellipsoid(skin, buttons, chestWeights, point, [.0065,.0065,.005],8);
    }
  }
  for (const side of [-1, 1]) {
    tube(skin, seam, "chest", [[side * 0.037, 1.450, -0.038], [side * 0.066, 1.426, -0.067],
      [side * 0.084, 1.392, -0.083], [side * 0.073, 1.365, -0.102]], 0.0072);
    const arm = side < 0 ? "L" : "R";
    const upper = `shoulder${arm}` as const;
    const elbow = `elbow${arm}` as const;
    const hand = `hand${arm}` as const;
    const wrist = rig.position(hand);
    const joint = rig.position(elbow);
    const top = rig.position(upper);
    const armX = (joint.x + top.x) / 2;
    const cuff = joint.y + (charles ? 0.10 : 0.045);
    loft([[cuff,.069,.071,0,armX],[cuff+.028,.075,.075,0,armX],
      [top.y-.024,.083,.089,0,top.x],[top.y+.035,.071,.074,.003,top.x],
      [top.y+.062,.039,.049,.005,top.x-side*.015]],shirt,upper,14);
    loft([[cuff-.009,.071,.073,0,armX],[cuff+.012,.075,.078,0,armX]],seam,upper,14);
    loft([[cuff+.015,.075,.078,0,armX],[cuff+.021,.076,.079,0,armX]],trim,upper,14);
    profile(skin, flesh, blend(elbow, upper, joint.y, 0.079), [
      [0.028, wrist.y - 0.010], [0.036, wrist.y + 0.022], [0.045, joint.y - 0.062],
      [0.050, joint.y + 0.032], [0.054, joint.y + 0.137],
    ], wrist.x, 0, 0.93, -side * 0.11);
    buildHand(skin, rig, arm, flesh, nails);

    const hip = `hip${arm}` as const;
    const knee = `knee${arm}` as const;
    const foot = `foot${arm}` as const;
    const kneeAt = rig.position(knee);
    profile(skin, pants, blend(knee, hip, kneeAt.y, 0.092), [
      [0, 0.113], [0.055, 0.119], [0.062, 0.169], [0.068, 0.424], [0.077, 0.555],
      [0.093, 0.723], [0.095, 0.86], [0.080, 0.910], [0.026, 0.941], [0, 0.942],
    ], kneeAt.x, 0.004, id === "charles" ? 0.92 : 1.01);
    ellipsoid(skin, tread, foot, [kneeAt.x, 0.016, -0.038], [0.073, 0.014, 0.130], 16);
    ellipsoid(skin, sole, foot, [kneeAt.x, 0.033, -0.038], [0.072, 0.017, 0.128], 16);
    ellipsoid(skin, shoe, foot, [kneeAt.x, 0.068, -0.036], [0.067, 0.052, 0.122], 16);
    ellipsoid(skin, shoe, foot, [kneeAt.x, 0.092, 0.017], [0.057, 0.049, 0.066]);
    for (const [y, z] of [[0.118, -0.032], [0.116, -0.051], [0.110, -0.070]] as const) {
      tube(skin, stitch, foot, [[kneeAt.x - 0.022, y - 0.003, z],
        [kneeAt.x, y, z - 0.004], [kneeAt.x + 0.022, y - 0.003, z]], 0.0027, 5);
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
  body.name = `${definition.name} body and outfit`;
  accessory.name = definition.accessory;
  root.userData.assetId = definition.assetId;
  root.add(body, accessory);
  body.add(rig.root);
  body.castShadow = true;
  // The compact rest-pose bounds need a little clearance for a running stride.
  if (body.geometry.boundingSphere) body.geometry.boundingSphere.radius += 0.37;
  root.updateMatrixWorld(true);
  body.bind(rig.skeleton);
  accessory.bind(rig.skeleton);
  root.scale.y = definition.height * 0.952;

  function dress(next: Appearance) {
    const outfit = definition.outfits[next.outfit];
    updateFabric(shirtMap, id, outfit.shirt, outfit.trim);
    trim.color.set(outfit.trim);
    seam.color.set(id === "charles" ? outfit.trim : outfit.shirt).multiplyScalar(id === "charles" ? 0.73 : 0.69);
    pants.color.setHex(outfit.pants);
    shoe.color.setHex(outfit.shoes);
    accessory.visible = next.accessory;
  }
  dress(appearance);
  return { root, rig, body, accessory, dress };
}
