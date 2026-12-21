import { Color, Group, MeshStandardMaterial, SkinnedMesh } from "three";
import { createHumanoidRig } from "../characters/humanoid-rig";
import { createGripSolver } from "../characters/grips";
import { animateProtagonist } from "../characters/locomotion";
import { SkinBuilder, type SkinWeights } from "../characters/skin-builder";
import { tailor, torsoWeights } from "../characters/tailoring";
import type { CitizenDefinition } from "./residents";

// Like Tyron's buildCharacter, each role has a palette, a width, fitted layers and
// a recognizable silhouette. Combine the parts into one vertex-coloured skin per citizen.
export function createCitizen(person: Pick<CitizenDefinition, "name" | "appearance">, phase: number) {
  const { appearance: a, name } = person;
  const mommy = name === "mommy",
    mechanic = name === "sodiq",
    dispatch = name === "dispatch";
  const driver = name === "Road 8 driver";
  const wrapped = a.style === "headwrap",
    cropped = a.style === "crop";
  const variant = [...name].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 997, 7);
  const width = a.build ?? (mommy ? 1.13 : mechanic ? 1.16 : dispatch ? 0.96 : wrapped ? 0.91 : 0.94 + (variant % 14) / 100);
  const rig = createHumanoidRig(width);
  const skin = new SkinBuilder(rig);
  const surface = new MeshStandardMaterial({ vertexColors: true, roughness: 0.83 });
  const { loft, oval, piping, cloth } = tailor(skin, surface);
  const shirt = a.shirt,
    trim = a.trim,
    hair = a.hair,
    face = a.skin,
    pants = a.trousers;
  const shadow = new Color(face).multiplyScalar(0.55).getHex(),
    ink = 0x211713;
  const apron = 0x185345,
    overalls = 0x183c4b,
    gold = 0xf2bb53;
  const yoke = mechanic ? overalls : shirt;
  const slacks = mechanic ? overalls : pants;
  const waist = (wrapped ? 0.145 : 0.162) * width;
  const hips = (wrapped ? 0.184 : 0.18) * width;

  loft(
    [
      [0.922, waist * 0.97, 0.105],
      [0.968, waist, 0.111],
      [1.094, waist, 0.115],
      [1.21, 0.18 * width, 0.137, -0.009],
      [1.335, 0.217 * width, 0.124],
      [1.404, 0.185 * width, 0.099],
      [1.445, 0.075, 0.074],
    ],
    shirt,
    torsoWeights,
  );
  loft(
    [
      [1.39, 0.068, 0.065],
      [1.54, 0.056, 0.054],
      [1.575, 0.061, 0.06],
    ],
    face,
    "neck",
    9,
  );
  loft(
    [
      [0.834, hips * 0.84, 0.092],
      [0.894, hips * 1.03, 0.116],
      [0.953, waist * 1.065, 0.122],
      [0.974, waist * 1.04, 0.119],
    ],
    slacks,
    "pelvis",
  );
  loft(
    [
      [0.947, waist * 1.082, 0.126],
      [0.992, waist * 1.065, 0.123],
    ],
    wrapped ? trim : ink,
    "pelvis",
  );
  loft(
    [
      [1.408, 0.19 * width, 0.105],
      [1.456, 0.078, 0.08],
    ],
    trim,
    "chest",
    12,
    wrapped ? 0.06 : 0.38,
  );

  const jaw = 0.079 + (variant % 5) * 0.005;
  const brow = mechanic ? 0.123 : 0.11 + (variant % 3) * 0.003;
  loft(
    [
      [1.509, 0.043, 0.049, -0.042],
      [1.545, jaw, 0.087, -0.023],
      [1.616, brow * 0.98, 0.109, -0.004],
      [1.692, brow, 0.118, 0.004],
      [1.758, brow * 0.83, 0.099, 0.012],
      [1.79, 0.042, 0.067, 0.014],
    ],
    face,
    "head",
    12,
  );
  oval([0, 1.617, -0.113], [0.021, 0.031, 0.025], face, "head");
  oval([0, 1.599, -0.125], [0.026, 0.011, 0.015], face, "head");
  piping(
    [
      [-0.031, 1.572 + (a.smile??0), -0.105],
      [0, 1.567, -0.116],
      [0.031, 1.573, -0.105],
    ],
    0.005,
    wrapped ? 0x85363a : shadow,
    "head",
  );
  if (mechanic || (a.kit==="elder" && cropped) || (cropped && variant % 2)) {
    loft(
      [
        [1.49, 0.042, 0.046, -0.052],
        [1.531, jaw, 0.081, -0.03],
        [1.56, jaw + 0.009, 0.095, -0.017],
      ],
      ink,
      "head",
      10,
    );
    oval([0, 1.582, -0.118], [0.036, 0.006, 0.008], ink, "head");
  }
  for (const sign of [-1, 1]) {
    const side = sign === -1 ? "L" : "R";
    oval([sign * brow, 1.622, 0.002], [0.021, 0.037, 0.022], face, "head", 7);
    if (wrapped || dispatch) oval([sign * brow, 1.586, -0.01], [0.011, 0.018, 0.011], gold, "head", 6);
    oval([sign * 0.046, 1.65, -0.102], [0.027, 0.012, 0.011], 0xffebcf, "head");
    oval([sign * 0.045, 1.65, -0.111], [0.0105, 0.011, 0.005], ink, "head");
    oval([sign * 0.045 + 0.003, 1.653, -0.116], [0.003, 0.003, 0.002], 0xfff8d5, "head", 5);
    piping(
      [
        [sign * 0.022, 1.675, -0.114],
        [sign * 0.05, 1.685, -0.11],
        [sign * 0.077, 1.681, -0.094],
      ],
      0.0058,
      ink,
      "head",
    );

    const shoulder = rig.position(`shoulder${side}`),
      elbow = rig.position(`elbow${side}`),
      hand = rig.position(`hand${side}`);
    const upper = `shoulder${side}` as const,
      lower = `elbow${side}` as const;
    const blend: SkinWeights = ({ y }) => {
      const t = Math.max(0, Math.min(1, (y - elbow.y + 0.062) / 0.124));
      return [
        [lower, 1 - t],
        [upper, t],
      ];
    };
    const h = mechanic ? 1.166 : wrapped ? 1.174 : 1.235;
    const x = (elbow.x + shoulder.x) / 2;
    loft(
      [
        [h, 0.074, 0.075, 0, x],
        [1.32, 0.081, 0.083, 0, x],
        [1.375, 0.077, 0.073, 0, shoulder.x],
        [1.421, 0.037, 0.046, 0, shoulder.x - 0.01 * sign],
      ],
      shirt,
      upper,
      9,
    );
    loft(
      [
        [h - 0.014, 0.076, 0.077, 0, x],
        [h + 0.014, 0.077, 0.078, 0, x],
      ],
      trim,
      upper,
      9,
    );
    loft(
      [
        [hand.y - 0.018, 0.032, 0.032, -0.01, hand.x],
        [elbow.y - 0.055, 0.044, 0.047, -0.005, elbow.x],
        [elbow.y + 0.031, 0.051, 0.05, 0, elbow.x],
        [h + 0.055, 0.055, 0.061, 0, x],
      ],
      face,
      blend,
      8,
    );
    oval([hand.x, hand.y - 0.053, -0.014], [0.029, 0.076, 0.042], face, `hand${side}`, 7);
    oval([hand.x - sign * 0.018, hand.y - 0.043, -0.041], [0.018, 0.041, 0.021], face, `hand${side}`, 6);
    if (wrapped || mechanic)
      loft(
        [
          [hand.y + 0.01, 0.036, 0.036, -0.01, hand.x],
          [hand.y + 0.033, 0.037, 0.037, -0.01, hand.x],
        ],
        mechanic ? ink : gold,
        lower,
        8,
      );

    const leg: SkinWeights = ({ y }) => {
      const t = Math.max(0, Math.min(1, (y - 0.432) / 0.145));
      return [
        [`hip${side}`, t],
        [`knee${side}`, 1 - t],
      ];
    };
    const dx = 0.101 * sign;
    loft(
      [
        [0.095, 0.054, 0.055, 0, dx],
        [0.162, 0.066, 0.062, 0, dx],
        [0.424, 0.068, 0.071, 0, dx],
        [0.54, 0.069, 0.075, -0.01, dx],
        [0.69, 0.077, 0.086, 0, dx],
        [wrapped ? 0.706 : 0.85, wrapped ? 0.057 : 0.091, 0.097, 0, dx],
        [wrapped ? 0.708 : 0.909, 0.063, 0.071, 0, dx],
      ],
      slacks,
      leg,
      9,
    );
    loft(
      [
        [0.003, 0.071, 0.127, -0.041, dx],
        [0.033, 0.074, 0.133, -0.04, dx],
      ],
      0xd7cdb3,
      `foot${side}`,
      9,
    );
    loft(
      [
        [0.032, 0.072, 0.131, -0.041, dx],
        [0.086, 0.068, 0.111, -0.035, dx],
        [0.14, 0.058, 0.074, 0.007, dx],
      ],
      a.shoes ?? (mechanic ? 0x5b3725 : 0x272932),
      `foot${side}`,
      9,
    );
    if (mechanic || mommy || driver) {
      const s = 0.115 * sign;
      piping(
        [
          [s, 1.419, -0.077],
          [s, 1.331, -0.116],
          [s, 1.236, -0.14],
          [s, 1.055, -0.096],
        ],
        0.021,
        driver ? trim : mechanic ? overalls : apron,
        torsoWeights,
      );
      oval([s, 1.239, -0.153], [0.011, 0.011, 0.006], gold, "chest", 6);
    }
  }

  // Merchant apron and mechanic's bib. The lower hem follows both thighs when walking.
  if (mommy || mechanic) {
    const tint = mommy ? apron : yoke;
    cloth(
      [
        [-0.124, 1.263, -0.143],
        [0.124, 1.263, -0.143],
        [0.144, 0.94, -0.15],
        [-0.144, 0.94, -0.15],
      ],
      tint,
      torsoWeights,
      0.011,
    );
    piping(
      [
        [-0.122, 1.263, -0.15],
        [0, 1.267, -0.152],
        [0.122, 1.263, -0.15],
      ],
      0.008,
      trim,
      "chest",
    );
    cloth(
      [
        [-0.066, 1.202, -0.167],
        [0.066, 1.202, -0.167],
        [0.061, 1.122, -0.166],
        [0, 1.106, -0.167],
        [-0.061, 1.122, -0.166],
      ],
      shirt,
      torsoWeights,
    );
  }
  if (wrapped) {
    const skirt: SkinWeights = ({ x, y }) => {
      const amount = Math.min(1, Math.max(0, (0.966 - y) / 0.248));
      const left = Math.max(0, Math.min(1, (0.09 - x) / 0.18));
      return [
        ["pelvis", 1 - amount],
        ["hipL", amount * left],
        ["hipR", amount * (1 - left)],
      ];
    };
    const tint = mommy ? apron : shirt;
    loft(
      [
        [0.64, 0.242, 0.203],
        [0.758, hips + 0.053, 0.18],
        [0.85, hips + 0.045, 0.165],
        [0.958, waist + 0.023, 0.148],
      ],
      tint,
      skirt,
    );
    loft(
      [
        [0.656, 0.245, 0.205],
        [0.681, 0.244, 0.202],
      ],
      trim,
      skirt,
    );
    loft(
      [
        [1.685, brow + 0.013, 0.123, 0.016],
        [1.742, 0.147, 0.145, 0.018],
        [1.819, 0.114, 0.114, 0.039],
        [1.846, 0.043, 0.048, 0.046],
      ],
      hair,
      "head",
    );
    for (const s of [-1, 1]) {
      oval([s * 0.088, 1.812, 0.026], [0.096, 0.06, 0.086], hair, "head");
      piping(
        [
          [s * 0.127, 1.731, 0.064],
          [s * 0.113, 1.749, -0.071],
          [s * 0.068, 1.749, -0.106],
          [-s * 0.055, 1.712, -0.127],
        ],
        0.012,
        trim,
        "head",
      );
    }
    oval([0.064, 1.79, -0.096], [0.056, 0.042, 0.044], hair, "head");
  } else {
    loft(
      [
        [1.693, brow + 0.002, 0.12, 0.006],
        [1.748, 0.109, 0.114, 0.014],
        [1.79, 0.083, 0.097, 0.021],
        [1.81, 0.036, 0.054, 0.023],
      ],
      hair,
      "head",
    );
    if (a.style === "twists") {
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5;
        const x = 0.098 * Math.sin(angle),
          z = 0.098 * Math.cos(angle);
        oval([x, 1.766 + 0.026 * Math.sin(2 * angle), z], [0.039, 0.061, 0.043], hair, "head", 6);
        if (dispatch && z > 0)
          piping(
            [
              [x, 1.781, z],
              [x * 1.15, 1.661, z + 0.039],
              [x * 1.13, 1.514, z + 0.057],
            ],
            0.021,
            hair,
            "head",
          );
      }
    } else if (a.style === "cap") {
      oval([0, 1.777, 0.011], [0.132, 0.072, 0.137], hair, "head");
      oval([0, 1.727, -0.119], [0.118, 0.013, 0.092], hair, "head");
      oval([0, 1.765, -0.122], [0.022, 0.021, 0.006], trim, "head");
    }
    if (!mechanic) {
      piping(
        [
          [0.052, 1.433, -0.074],
          [0.112, 1.365, -0.1],
          [0.048, 1.274, -0.144],
          [0, 1.233, -0.15],
          [-0.048, 1.274, -0.144],
          [-0.112, 1.365, -0.1],
          [-0.052, 1.433, -0.074],
        ],
        dispatch ? 0.009 : 0.006,
        trim,
        torsoWeights,
      );
      if (dispatch)
        cloth(
          [
            [-0.035, 1.231, -0.15],
            [0.035, 1.231, -0.15],
            [0.035, 1.144, -0.137],
            [-0.035, 1.144, -0.137],
          ],
          0xf2e7cb,
          torsoWeights,
        );
      else
        for (const y of [1.189, 1.13, 1.071])
          oval([0, y, -0.139 + (1.189 - y) * 0.16], [0.009, 0.009, 0.007], trim, torsoWeights, 6);
    }
  }

  if(a.kit){
    const k=a.kit;
    if(k==="office"||k==="elder"||k==="books"&&variant%2){
      for(const s of [-1,1]){
        const cx=s*.046;
        piping([[cx-.036,1.667,-.121],[cx+.035,1.667,-.121],[cx+.03,1.635,-.122],[cx-.029,1.635,-.122],[cx-.036,1.667,-.121]],.0037,ink,"head");
        piping([[s*.079,1.662,-.12],[s*.112,1.659,-.042],[s*.115,1.643,.001]],.003,ink,"head");
      }
      piping([[-.013,1.66,-.122],[.013,1.66,-.122]],.004,ink,"head");
    }
    if(k==="books"||k==="ride"){
      oval([0,1.19,.144],[.164,.196,.081],pants,"chest");
      oval([0,1.145,.201],[.121,.097,.05],trim,"chest");
      for (const s of [-1,1])piping([[s*.125,1.18,.17],[s*.124,1.409,.064],[s*.116,1.415,-.076],[s*.147,1.236,-.125],[s*.137,1.112,-.08]],.02,pants,torsoWeights);
    }
    if(k==="site"||k==="sport"||k==="tools"||k==="artist"){
      for(const y of [1.063,1.125,1.302]){
        const w=(y>1.25?.213: .168)*width;
        const z=y>1.25?.147:.128;
        loft([[y,w,z],[y+(k==="site"?.045:.021),w+.002,z]],k==="site"?0xffed73:trim,torsoWeights);
      }
      if(k==="site")oval([0,1.76,0],[.146,.106,.15],hair,"head");
      if(k==="tools")oval([.098,.966,-.111],[.075,.068,.046],0x934b30,"pelvis");
    }
    if(k==="basket"||k==="trade"){
      for(const y of [1.19,1.28,1.35]){
        if(!wrapped && y<1)continue;
        for(let j=-2;j<=2;j++){
          const z=(y<1?.191:.155)-.016*j*j;
          oval([j*.061,y,-z],[.014,.019,.008],trim,y<1?"pelvis":"chest",5);
        }
      }
    }
    if(k==="office"||k==="artist"){
      piping([[-.127,1.398,-.085],[0,1.203,-.164],[.148,1.003,-.09]],.016,pants,torsoWeights);
      oval([.163,.92,-.086],[.108,.105,.061],0x603727,"pelvis");
    }
  }
  const root = new Group();
  root.name = name;
  const { geometry } = skin.finish();
  const body = new SkinnedMesh(geometry, surface);
  body.name = name + " · street clothes";
  body.add(rig.root);
  root.add(body);
  root.updateMatrixWorld(true);
  body.bind(rig.skeleton);
  if (geometry.boundingSphere) {
    body.boundingSphere = geometry.boundingSphere.clone();
    body.boundingSphere.radius += 0.39;
  }
  root.scale.setScalar(a.height);
  body.castShadow = true;
  const hands = driver ? createGripSolver(rig) : undefined;
  const animation = animateProtagonist(root, phase);
  animation.reset();
  function animate(seconds: number, pace: number, speaking = false) {
    const pose = driver
      ? "Sit"
      : speaking
        ? "Talk"
        : pace > 0.11
          ? a.kit==="office" || a.kit==="elder" || name === "John" || name === "Fati Danladi"
            ? "Formal"
            : "Stroll"
          : mechanic || dispatch || a.kit==="tools" || a.kit==="site" || a.kit==="books"
            ? "Fold"
            : undefined;
    hands?.release();
    animation.update(seconds, pace, true, pose);
    hands?.apply("wheel");
  }
  animate(0.2, 0);
  return { root, animate, dispose: animation.dispose };
}
