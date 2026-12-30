import * as T from "three";
const V = T.Vector3;
// Local forward is -Z. Each socket is measured from the dominant palm.
function item(
  name: string,
  kind: string,
  mass: number,
  length: number,
  range: number,
  cooldown: number,
  energy: number,
  tint: number,
  coat: number,
  hz: number,
  support: number,
  charge = 0,
) {
  const melee = range < 3;
  return {
    name,
    kind,
    mass,
    length,
    range,
    cooldown,
    energy,
    tint,
    coat,
    hz,
    charge,
    melee,
    support: support ? new V(0, melee ? 0 : 0.025, kind === "swing" ? support : -support) : undefined,
    muzzle: new V(0, melee ? 0 : 0.106, -length + (kind === "swing" ? support : 0)),
    stock: new V(0, 0.1, mass > 4 ? 0.35 : 0.19),
    holster: mass < 1.5 ? new V(.305,.86,.015) : new V(.34,1.055,.135),
    ready: new V(mass > 4 ? 0.29 : 0.19, mass > 4 ? 1.38 : 1.14, -0.3),
    speed: 1 - 0.049 * mass,
  };
}
export const catalogue = [
  item(
    "Street Bat",
    "swing",
    1.55,
    0.82,
    1.65,
    0.76,
    0,
    0xffd08b,
    0x8e4020,
    125,
    0.115,
  ),
  item(
    "Training Baton",
    "baton",
    0.85,
    0.51,
    1.32,
    0.49,
    0,
    0xe7df3a,
    0x212e47,
    220,
    0,
  ),
  item(
    "Pulse Knuckles",
    "pulse",
    0.55,
    0.13,
    1.05,
    0.5,
    6,
    0x53ffc6,
    0x23695f,
    410,
    0,
  ),
  item(
    "Spark Pistol",
    "spark",
    0.94,
    0.29,
    30,
    0.32,
    8,
    0x5efaff,
    0xeae3c5,
    950,
    0,
  ),
  item(
    "Photon Carbine",
    "photon",
    2.6,
    0.62,
    48,
    0.115,
    4,
    0xff414f,
    0x303953,
    750,
    0.25,
  ),
  item(
    "Arc Blaster",
    "arc",
    3.1,
    0.52,
    29,
    0.53,
    18,
    0xc483ff,
    0x66457a,
    520,
    0.22,
    0.43,
  ),
  item(
    "Gravity Driver",
    "gravity",
    4.5,
    0.63,
    21,
    0.75,
    20,
    0xffaa24,
    0xb24c30,
    140,
    0.24,
  ),
  item(
    "Mist Launcher",
    "mist",
    3.5,
    0.52,
    18,
    0.72,
    12,
    0xb5fff7,
    0x209895,
    320,
    0.24,
  ),
  item(
    "EMP Bazooka",
    "emp",
    5.9,
    0.79,
    32,
    1,
    25,
    0x35bcff,
    0x294369,
    215,
    0.265,
    0.62,
  ),
  item(
    "Echo Cannon",
    "echo",
    5.2,
    0.69,
    23,
    0.91,
    21,
    0xff65df,
    0x6c254a,
    93,
    0.26,
  ),
];
export type Device = (typeof catalogue)[number];
export function model(d: Device) {
  const g = new T.Group();
  g.name = d.name;
  const glow = new T.MeshBasicMaterial({ color: d.tint }),
    coat = new T.MeshStandardMaterial({
      color: d.coat,
      metalness: 0.27,
      roughness: 0.44,
    }),
    black = new T.MeshStandardMaterial({ color: 0x17202b }),
    silver = new T.MeshStandardMaterial({ color: 0x96aeb9, metalness: 0.48 });
  function piece(
    geo: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    tilt = 0,
  ) {
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.position.set(x, y, z);
    mesh.rotation.x = tilt;
    g.add(mesh);
    return mesh;
  }
  function box(
    w: number,
    h: number,
    l: number,
    x: number,
    y: number,
    z: number,
    m: T.Material,
  ) {
    return piece(new T.BoxGeometry(w, h, l), m, x, y, z);
  }
  function tube(
    r: number,
    r2: number,
    l: number,
    z: number,
    m: T.Material,
    y = 0.105,
  ) {
    return piece(
      new T.CylinderGeometry(r, r2, l, 14),
      m,
      0,
      y,
      z,
      -Math.PI / 2,
    );
  }
  const k = d.kind,
    l = d.length;
  if (k === "swing" || k === "baton") {
    tube(0.034, 0.027, 0.235, -0.046, black, 0);
    tube(0.054, 0.054, 0.026, 0.073, silver, 0);
    tube(
      k === "swing" ? 0.063 : 0.038,
      0.029,
      l - 0.16,
      -(l + 0.16) / 2,
      coat,
      0,
    );
    for (let i = 0; i < 3; i++)
      tube(0.055, 0.055, 0.018, -l + 0.12 + i * 0.046, glow, 0);
    // Right hand above the left on the two-handed grip.
    if (k === "swing") for (const part of g.children) part.position.z += d.support!.z;
    if (k === "baton") box(0.042, 0.15, 0.043, 0, -0.08, -0.19, black);
  } else if (k === "pulse") {
    box(0.17, 0.11, 0.12, 0, 0, -0.04, coat);
    for (let i = 0; i < 4; i++)
      piece(
        new T.TorusGeometry(0.021, 0.009, 6, 10),
        glow,
        (i - 1.5) * 0.043,
        0,
        -0.11,
      );
  } else {
    box(0.065, 0.216, 0.076, 0, 0.01, 0, black).rotation.x = -0.17;
    box(0.114, 0.125, l * 0.76, 0, 0.105, -l * 0.24, coat);
    if (d.support) {
      box(0.07, 0.16, 0.09, 0, 0.036, d.support.z, black);
      tube(0.081, 0.105, d.stock.z, d.stock.z * 0.5, black);
    }
    if (k === "spark" || k === "photon") {
      tube(0.039, 0.043, l * 0.33, -l * 0.83, silver);
      box(0.128, 0.024, l * 0.67, 0, 0.126, -l * 0.23, glow);
      if (k === "photon") {
        box(0.075, 0.21, 0.12, 0, -0.011, -0.135, coat);
        // Open reflex ring. A solid tube occluded the reticle from eye level.
        box(.052,.045,.062,0,.172,-.11,black);
        piece(new T.TorusGeometry(.052,.007,6,18),black,0,.234,-.11);
        for(const x of [-.051,.051])box(.009,.012,.014,x,.234,-.095,glow);
      }
    } else {
      const r = k === "mist" ? 0.156 : k === "emp" ? 0.135 : 0.111;
      tube(k === "echo" ? 0.235 : r, r * 0.78, l * 0.67, -l * 0.65, coat);
      for (let i = 0; i < 4; i++)
        tube(
          r * (k === "echo" ? 1.82 - i * 0.27 : 1.04),
          r * (k === "echo" ? 1.82 - i * 0.27 : 1.04),
          0.028,
          -l + 0.05 + i * 0.078,
          i % 2 ? black : glow,
        );
      if (k === "gravity" || k === "arc")
        for (const i of [-1, 1]) {
          box(0.056, 0.115, 0.38, 0.139 * i, 0.1, -l + 0.11, black);
          box(0.059, 0.03, 0.34, 0.14 * i, 0.1, -l + 0.114, glow);
        }
      if (k === "emp") {
        tube(0.128, 0.16, 0.36, 0.19, coat);
        tube(0.167, 0.167, 0.036, 0.368, glow);
        box(0.125, 0.065, 0.39, 0, 0.256, -0.11, glow);
      }
      if (k === "mist") tube(0.108, 0.108, 0.305, -0.244, silver, 0.219);
    }
    tube(0.038, 0.038, 0.02, -l, glow);
  }
  // A sliding power cell on the left side stays clear of the main grip.
  const cell = new T.Group();
  const dock = new V(-.063, .048, k==="spark" ? -.078 : -.13);
  cell.position.copy(dock);
  cell.name="Power cell";
  if(!d.melee){
    g.add(cell);
    const pack=box(.057,.116,.076,0,0,0,black);
    cell.add(pack);
    for(let i=-1;i<2;i++)cell.add(box(.013,.017,.058,-.031,.027*i,0,glow));
  }
  return { g, glow, cell, dock };
}
