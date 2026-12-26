// KoK marine platform. Right handed, +Z bow, +Y up. Root at design waterline.
import * as T from "three";
export const vessels = [
  {
    id: "creek",
    name: "Creek fishing canoe",
    length: 6.4,
    beam: 1.44,
    draft: 0.28,
    paint: "#14766d",
    trim: "#ffd450",
    knots: 9,
  },
  {
    id: "pilot",
    name: "Kalos pilot launch",
    length: 8.8,
    beam: 2.25,
    draft: 0.45,
    paint: "#ce4c26",
    trim: "#fff4cb",
    knots: 28,
  },
  {
    id: "ferry",
    name: "Lagoon water taxi",
    length: 12.6,
    beam: 3.54,
    draft: 0.61,
    paint: "#087168",
    trim: "#fcc435",
    knots: 22,
  },
  {
    id: "cutter",
    name: "Alero day sailer",
    length: 6.6,
    beam: 2.42,
    draft: 0.57,
    paint: "#123e54",
    trim: "#f2b950",
    knots: 7,
  },
  {
    id: "marina",
    name: "Island cabin cruiser",
    length: 13.2,
    beam: 4.06,
    draft: 0.73,
    paint: "#f0e5ce",
    trim: "#1b4e66",
    knots: 26,
  },
  {
    id: "cargo",
    name: "Kala Atlantic",
    length: 182,
    beam: 28.8,
    draft: 7,
    paint: "#172f4b",
    trim: "#dc492a",
    knots: 16,
  },
];
export type Vessel = (typeof vessels)[number];
export function boatData(recipe: Vessel) {
  const { length: l, beam: w, draft: d, id } = recipe;
  return {
    format: "kok-marine",
    version: 1,
    recipe: { ...recipe },
    units: "m",
    up: "+Y",
    forward: "+Z",
    root: "kok_vessel",
    helm: [0, d + 0.8, id === "cargo" ? -l * 0.35 : l * 0.1],
    waterline: 0,
    berths: [
      [-w * 0.52, 0.15, 0],
      [w * 0.52, 0.15, 0],
    ],
    colliders: [
      { size: [w, d * 2, l * 0.68], position: [0, 0, -0.08 * l] },
      { size: [w * 0.6, d * 1.72, l * 0.22], position: [0, 0, 0.37 * l] },
    ],
  };
}
export function buildBoat(r: Vessel): T.Group {
  const design = vessels.find((v) => v.id === r.id)!;
  if (r.length !== design.length || r.beam !== design.beam) {
    const vessel = buildBoat({
      ...r,
      length: design.length,
      beam: design.beam,
    });
    vessel.scale.set(r.beam / design.beam, 1, r.length / design.length);
    vessel.userData = boatData(r);
    return vessel;
  }
  const root = new T.Group();
  root.name = "kok_vessel";
  root.userData = boatData(r);
  const { length: l, beam: w, draft: d, paint, trim, id } = r;
  const cargo = id === "cargo",
    fish = id === "creek",
    sail = id === "cutter",
    ferry = id === "ferry";
  const h = cargo ? 6.75 : fish ? 0.48 : sail ? 0.63 : Math.min(1.5, w * 0.42),
    timber = "#a75932",
    cream = "#fff0d2",
    dark = "#14242d",
    glass = "#214e61";
  const pts: number[] = [],
    colors: number[] = [],
    col = new T.Color();
  type P = [number, number, number];
  function tri(a: P, b: P, c: P, t: string) {
    pts.push(...a, ...b, ...c);
    col.set(t);
    for (let i = 0; i < 3; i++) colors.push(col.r, col.g, col.b);
  }
  function quad(a: P, b: P, c: P, e: P, t: string) {
    tri(a, b, c, t);
    tri(c, e, a, t);
  }
  function box(
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    t: string,
  ) {
    const v = Array.from(
      { length: 8 },
      (_, i): P => [
        x + (i & 1 ? 0.5 : -0.5) * a,
        y + (i & 2 ? 0.5 : -0.5) * b,
        z + (i & 4 ? 0.5 : -0.5) * c,
      ],
    );
    for (const [j, k] of [
      [1, 2],
      [2, 4],
      [4, 1],
    ] as const) {
      const other = 7 - j - k;
      quad(v[0]!, v[k]!, v[k + j]!, v[j]!, t);
      quad(v[other]!, v[other + j]!, v[7]!, v[other + k]!, t);
    }
  }
  const spans = [
    [-0.5, 0.69],
    [-0.42, 0.92],
    [-0.23, 1],
    [0.12, 1],
    [0.28, 0.89],
    [0.39, 0.67],
    [0.465, 0.31],
    [0.5, 0.012],
  ] as const;
  for (const side of [-1, 1]) {
    let prev: P[] = [];
    for (const [z, b] of spans) {
      const x = w * 0.5 * b * side,
        lip = h * (1 + Math.max(0, z - 0.27) * (cargo ? 0 : 1.48));
      const ring: P[] = [
        [0, -d, z * l],
        [x * 0.72, -0.54 * d, z * l],
        [x * 0.94, h * 0.18, z * l],
        [x * 0.98, h * 0.36, z * l],
        [x, lip * 0.88, z * l],
        [x, lip, z * l],
        [x * 0.88, lip, z * l],
        [x * 0.77, h * 0.48, z * l],
        [0, h * 0.48, z * l],
      ];
      const t = [
        dark,
        cargo ? "#a73826" : paint,
        trim,
        paint,
        trim,
        cream,
        paint,
        timber,
      ];
      for (let j = 0; j < 8; j++)
        if (prev.length)
          quad(prev[j]!, prev[j + 1]!, ring[j + 1]!, ring[j]!, t[j]!);
      if (z === -0.5 || z === 0.5)
        for (let j = 1; j < ring.length - 1; j++)
          tri(ring[0]!, ring[j]!, ring[j + 1]!, paint);
      prev = ring;
    }
  }
  if (cargo) {
    for (let i = 0; i < 5; i++) {
      box(0, 8.1 + i * 3, -64, 21, 3, 13, cream);
      box(0, 8.55 + i * 3, -64, 21.2, 1.12, 13.2, glass);
      box(0, 9.66 + i * 3, -64, 23, 0.31, 15, cream);
    }
    box(0, 23, -64, 27, 3.2, 12, cream);
    box(0, 23.4, -64, 27.3, 1.56, 12.3, glass);
    box(0, 29, -64, 0.36, 10, 0.36, cream);
    box(0, 32, -64, 8, 0.38, 0.38, cream);
    box(0, 15, -77, 6, 18, 6, trim);
    box(0, 23, -77, 6.1, 2, 6.1, dark);
    box(0, 5.6, 0, w * 0.91, 2.18, 112, paint);
    for (let a = -4; a <= 4; a++)
      for (let j = 0; j < 10; j++)
        for (let k = 0; k < 2 + ((j + Math.abs(a) * 3) % 3); k++) {
          const x = a * 2.62,
            z = -44 + j * 11.77,
            y = 8.1 + k * 2.65;
          box(
            x,
            y,
            z,
            2.5,
            2.6,
            11.52,
            ["#ae482b", "#147574", "#eca53c", "#295981", "#9c3e35", "#deb576"][
              (j * 5 + k + Math.abs(a)) % 6
            ]!,
          );
          box(x, y + 1.28, z, 2.42, 0.1, 11.43, "#a6a9a3");
        }
  } else {
    for (const s of [-1, 1]) {
      for (let k = -3; k <= 2; k++)
        box(s * w * 0.42, h + 0.1, l * k * 0.11, 0.044, 0.27, 0.045, cream);
      box(s * w * 0.42, h + 0.23, -l * 0.055, 0.055, 0.044, l * 0.56, cream);
      box(
        s * w * 0.42,
        h + 0.31,
        0,
        0.12,
        0.1,
        0.13,
        s < 0 ? "#fc4939" : "#41da72",
      );
    }
    if (fish || sail) {
      for (let a = -1; a <= 1; a++)
        box(0, h * 0.75, a * l * 0.225, w * 0.84, 0.11, 0.29, cream);
      if (fish) {
        box(0, 0.53, -2.1, 0.63, 0.5, 0.58, "#477e9f");
        box(0, 0.79, -2.1, 0.65, 0.07, 0.6, cream);
      }
    } else {
      const len = l * (ferry ? 0.64 : 0.48);
      box(0, h + 0.12, 0, w * 0.77, 0.8, len, cream);
      box(0, h + 1.01, 0, w * 0.76, 1.06, len * 0.98, glass);
      for (let j = 0; j < 7; j++)
        box(0, h + 1.05, (j - 3) * len * 0.162, w * 0.776, 1.13, 0.095, cream);
      box(0, h + 1.62, 0, w * 0.84, 0.19, len * 1.1, cream);
      box(0, h + 1.72, 0, w * 0.75, 0.1, len, trim);
      box(0, h + 2.07, 0, 0.05, 0.81, 0.05, dark);
      box(0, h + 2.36, 0, 0.62, 0.16, 0.17, cream);
      for (let k = -2; k <= 2; k++)
        box(0, h * 0.62, k * 0.085 * l, w * 0.976, 0.157, 0.27, glass);
    }
    if (sail || id === "marina") {
      const top = sail ? 7.86 : 8.95;
      box(0, top * 0.5, 0, 0.075, top, 0.075, cream);
      if (sail) {
        tri([0, 1.41, 0], [0, top - 0.24, 0], [0.68, 1.41, -2.57], cream);
        tri([0, 1.18, 0.22], [0, top - 1, 0.16], [0.33, 1.18, 2.66], trim);
        tri([0, top - 1, 0], [0, top - 0.24, 0], [0.68, 1.41, -2.57], paint);
      }
    }
    if (!sail) {
      box(0, 0.36, -0.5 * l, 0.46, 0.63, 0.42, dark);
      box(0, -0.12, -0.51 * l, 0.12, 0.63, 0.14, dark);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const skin = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.54,
      metalness: 0.1,
    }),
  );
  skin.castShadow = skin.receiveShadow = true;
  skin.name = "hull_and_deck";
  root.add(skin);
  const rudder = new T.Group();
  rudder.name = "rudder";
  rudder.position.set(0, -d * 0.51, -l * 0.47);
  root.add(rudder);
  const blade = new T.Mesh(
    new T.BoxGeometry(d * 0.16, d * 0.84, d * 0.65),
    new T.MeshStandardMaterial({ color: dark }),
  );
  rudder.add(blade);
  for (const [label, p] of [
    ["helm", root.userData.helm],
    ["port", root.userData.berths[0]],
    ["starboard", root.userData.berths[1]],
  ] as [string, P][]) {
    const marker = new T.Object3D();
    marker.name = label;
    marker.position.set(...p);
    root.add(marker);
  }
  return root;
}
export function pilot(
  v: Vessel,
  state: { speed: number; yaw: number; x: number; z: number },
  throttle: number,
  steer: number,
  dt: number,
) {
  const a = T.MathUtils.clamp(throttle, -0.32, 1),
    b = T.MathUtils.clamp(steer, -1, 1);
  state.speed = T.MathUtils.damp(
    state.speed,
    a * v.knots * 0.514444,
    4 / Math.sqrt(v.length),
    dt,
  );
  state.yaw += (b * state.speed * dt * 1.04) / v.length;
  state.x += Math.sin(state.yaw) * state.speed * dt;
  state.z += Math.cos(state.yaw) * state.speed * dt;
}

// Moorings are fixed in plan. Vary tide phase and amplitude by hull length.
export function tide(scene: T.Scene) {
  const moored: { node: T.Object3D; y: number; amplitude: number }[] = [];
  scene.traverse((node) => {
    if (node.name === "kok_vessel")
      moored.push({
        node,
        y: node.position.y,
        amplitude: Math.min(0.066, 0.9 / node.userData.recipe.length),
      });
  });
  return (t: number) => {
    for (const [i, { node, y, amplitude }] of moored.entries()) {
      node.position.y = y + amplitude * Math.sin(t * 1.32 + 1.7 * i);
      node.rotation.z = amplitude * 0.22 * Math.sin(t * 0.97 + 2.1 * i);
    }
  };
}
