import * as T from "three";
import specs from "./fittings.json" with { type: "json" };
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const V = T.Vector3;
type Fitting = Omit<(typeof specs)[2], "handles"> & {
  handles: Record<string, number[]>;
};
export function cabinFit(
  n: number,
  seat: number[],
  rear: number[] | undefined,
  packed: { origin: number[]; r: number }[],
) {
  const spec = (specs as Record<number, Fitting>)[n];
  if (!spec) return;
  // All interaction targets use the physics frame (-Z forward). Creator
  // meshes face +Z. Convert only at the boundary with the graphics rig.
  const hip = new V(-seat[0]!, seat[1]! + 0.036, -seat[2]! + 0.085);
  // Put the rear cushion behind the B pillar even on the long front doors.
  const pillar = -spec.handles.door_front_left![2]! + 0.128;
  const back =
    rear &&
    new V(-rear[0]!, hip.y, Math.max(-rear[2]! + 0.085, pillar + 0.267));
  const wheel = hip.clone().add(new V(0, 0.265, -0.435));
  const floor = hip.y - 0.504;
  const lift = Math.max(0, hip.y + 0.984 - spec.liner);
  const axles = packed.filter((p) => p.r && p.origin[0]! < 0);
  const rise = (y: number) =>
    T.MathUtils.lerp(
      handleLift * T.MathUtils.smoothstep(y, 0.38, 0.6),
      lift,
      T.MathUtils.smoothstep(y, 0.85, spec.liner),
    );
  const handleLift = Math.max(0, 0.733 - spec.handles.door_front_left![1]!);
  return { n, spec, axles, hip, back, wheel, floor, lift, rise, pillar };
}
export type Cabin = NonNullable<ReturnType<typeof cabinFit>>;

const pullBar = new T.BoxGeometry(0.081, 0.044, 0.236);
const pullMaterial = new T.MeshStandardMaterial({ color: 0x3e3330 });
const interiors = new Map<string, T.BufferGeometry>();
// The front quarter panels stop at the wheel wells. The opening between
// them stays clear from the rocker all the way to the roof rail.
export function fitInterior(
  shell: T.Group,
  c: Cabin,
  paint: string,
  material: T.Material,
  doors: { door: T.Mesh }[],
) {
  const { spec, hip, back, floor, wheel } = c;
  const pieces: T.BufferGeometry[] = [];
  const trim = 0x342926,
    leather = 0x804b34,
    insert = 0xa46a47,
    steel = 0x84817e;
  function add(
    g: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    tint: number | string,
    a = 0,
  ) {
    g.rotateX(a).translate(-x, y, -z);
    const color = new T.Color(tint),
      v = g.getAttribute("position");
    const colors = new Float32Array(v.count * 3);
    for (let i = 0; i < v.count; i++) color.toArray(colors, 3 * i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(g);
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    tint: number | string,
    a = 0,
  ) => add(new T.BoxGeometry(w, h, l), x, y, z, tint, a);
  function build(name: string, key: string) {
    const g = mergeGeometries(pieces);
    pieces.forEach((p) => p.dispose());
    pieces.length = 0;
    interiors.set(key, g);
    return mount(name, g);
  }
  function mount(name: string, g: T.BufferGeometry) {
    const m = new T.Mesh(g, material);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    shell.add(m);
    return m;
  }
  const key = c.n + paint;
  if (interiors.has(key)) mount("cabin_trim", interiors.get(key)!);
  else {
    const w = Math.abs(spec.sides[0]![3]!);
    const front = hip.z - 0.49,
      tail = back ? back.z + 0.45 : hip.z + 0.45;
    const end = back ? back.z + 0.73 : hip.z + 1.55;
    box(
      0,
      floor - 0.038,
      (end + front - 0.42) / 2,
      w * 2,
      0.076,
      end - front + 0.42,
      0x292728,
    );
    for (const side of spec.sides) {
      const [x0, y0, z0, x1, y1, z1] = side as [
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      const x = -(x0 + x1) / 2;
      const last = x > 0 || !back ? hip.z + 0.45 : tail;
      for (const [lo, hi] of [
        [-z1, front],
        [last, -z0],
      ] as const) {
        // Inset each fender around the actual wheel, including the
        // different axle spacing and tyre radii of the tall platforms.
        const axle = c.axles.find(
          (a) => -a.origin[2]! > lo && -a.origin[2]! < hi,
        );
        // A cab-over minibus has the front axle underneath its seat.
        // The panel wholly ahead of the tyre has no wheel arch to cut.
        if (!axle) {
          const high = y1 + c.rise(y1);
          box(
            x,
            (high + y0) / 2,
            (lo + hi) / 2,
            x1 - x0,
            high - y0,
            hi - lo,
            paint,
          );
          continue;
        }
        const z = -axle.origin[2]!,
          r = axle.r + 0.036;
        const path = new T.Shape();
        path.moveTo(lo, y1 + c.rise(y1));
        path.lineTo(lo, y0);
        path.lineTo(Math.max(lo, z - r), y0);
        for (let k = 0; k <= 24; k++) {
          const dz = -r * Math.cos((k * Math.PI) / 24);
          if (z + dz >= lo && z + dz <= hi)
            path.lineTo(
              z + dz,
              axle.origin[1]! + r * Math.sin((k * Math.PI) / 24),
            );
        }
        path.lineTo(Math.min(hi, z + r), y0);
        path.lineTo(hi, y0);
        path.lineTo(hi, y1 + c.rise(y1));
        const panel = new T.ExtrudeGeometry(path, {
          depth: x1 - x0,
          bevelEnabled: false,
        });
        panel.rotateY(Math.PI / 2).translate(x0, 0, 0);
        panel.setIndex(
          Array.from({ length: panel.attributes.position!.count }, (_, i) => i),
        );
        add(panel, 0, 0, 0, paint);
      }
      const top = Math.max(spec.floor - 0.01, spec.sill + 0.017);
      box(
        x,
        (y0 + top) / 2,
        (front + last) / 2,
        x1 - x0,
        top - y0,
        last - front,
        paint,
      );
      box(x, top, (front + last) / 2, 0.095, 0.015, last - front, steel);
      box(
        x,
        (top + floor) / 2,
        (front + last) / 2,
        0.033,
        Math.abs(top - floor),
        last - front,
        trim,
      );
      // Door jamb and lower B pillar between the two rows.
      if (last > hip.z + 0.55)
        box(x, (y1 + top) / 2, c.pillar, 0.079, y1 - top, 0.062, trim);
    }
    const chair = (x: number, z: number, width: number) => {
      const y = hip.y;
      box(
        x,
        (floor + y - 0.19) / 2,
        z - 0.063,
        width * 0.79,
        y - 0.19 - floor,
        0.32,
        trim,
      );
      box(x, y - 0.158, z - 0.074, width, 0.115, 0.406, leather);
      box(x, y - 0.097, z - 0.085, width * 0.74, 0.024, 0.35, insert);
      box(x, y + 0.148, z + 0.172, width, 0.565, 0.105, leather, 0.12);
      box(x, y + 0.155, z + 0.112, width * 0.74, 0.47, 0.026, insert, 0.12);
      for (const s of [-1, 1]) {
        box(
          x + s * width * 0.425,
          y - 0.097,
          z - 0.08,
          0.052,
          0.052,
          0.34,
          leather,
        );
        box(x + s * 0.076, y + 0.457, z + 0.21, 0.015, 0.118, 0.015, steel);
        box(
          x + s * width * 0.42,
          y + 0.17,
          z + 0.11,
          0.055,
          0.45,
          0.073,
          leather,
          0.12,
        );
      }
      box(x, y + 0.55, z + 0.204, width * 0.62, 0.173, 0.105, leather, 0.1);
    };
    chair(hip.x, hip.z, 0.455);
    chair(-hip.x, hip.z, 0.455);
    if (back) for (const s of [-1, 0, 1]) chair(s * back.x, back.z, 0.404);
    box(
      hip.x,
      wheel.y - 0.065,
      wheel.z - 0.107,
      0.061,
      0.065,
      0.205,
      trim,
      -0.52,
    );
    for (const s of [-1, 1])
      box(
        hip.x + s * 0.095,
        floor + 0.099,
        hip.z - 0.694,
        0.073,
        0.105,
        0.022,
        trim,
        -0.31,
      );
    build("cabin_trim", key);
  }
  let rim: T.Mesh;
  if (interiors.has("rim")) rim = mount("steering_rim", interiors.get("rim")!);
  else {
    add(new T.TorusGeometry(0.174, 0.017, 8, 32), 0, 0, 0, 0x211e1b);
    box(0, 0, 0, 0.324, 0.024, 0.024, steel);
    box(0, -0.085, 0, 0.039, 0.16, 0.023, trim);
    box(0, 0, 0, 0.125, 0.084, 0.055, trim);
    box(0, 0, 0.03, 0.048, 0.019, 0.006, steel);
    rim = build("steering_rim", "rim");
  }
  rim.position.set(-wheel.x, wheel.y, -wheel.z);
  for (const { door } of doors) {
    const grip = spec.handles[door.name];
    if (!grip) continue;
    const point = new V().fromArray(grip).sub(door.position);
    point.y += c.rise(grip[1]!);
    door.userData.grip = point;
    // A recessed pull nearer the hinge stays in reach from the cushion.
    const pull = point.clone().multiply(new V(-2.85, 1, 0.395));
    door.userData.pull = pull;
    const bar = new T.Mesh(pullBar, pullMaterial);
    bar.position.copy(pull);
    bar.name = "inside_pull";
    door.add(bar);
  }
  return rim;
}
