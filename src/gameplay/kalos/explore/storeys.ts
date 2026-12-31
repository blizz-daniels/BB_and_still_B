import { coreZ, hallZ, hallDepth, unitCentre } from "./floorPlan";
import * as T from "three";
import { batch, cube, disc } from "../street";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { address, type Venue } from "./places";

export const stops = Array.from({ length: 10 }, (_, i) => i * 3.15);
export const names = [
  "Lobby",
  "Business lounge",
  "Restaurant",
  "Conferences",
  "Guest rooms",
  "Guest rooms",
  "Suites",
  "Executive",
  "Presidential",
  "Sky terrace",
];
// No offset is needed now that both skewed lots have indoor shafts.
export const rearOffset = (_p: Venue) => 0;
export function roomType(p: Venue) {
  if (p.category === "Housing" || p.code.startsWith("WI-H-")) return "Flat";
  if (p.category === "Hospitality") return "Guest suite";
  return p.kind;
}

export function upperLayout(p: Venue, floor: number, side: number) {
  if (p.kind === "hospital") return side < 0 ? "Care" : "Consultation";
  if (p.kind === "Pharmacy") return side < 0 ? "Stockroom" : "Consultation";
  if (p.kind === "Laboratory") return side < 0 ? "Lab" : "Archives";
  if (p.kind === "Dental practice") return side < 0 ? "Dental" : "Consultation";
  if (p.category === "Care") return side < 0 ? "Care" : "Consultation";
  if (p.category === "Food")
    return side < 0 ? "Food" : p.kind === "Bakery" ? "Stockroom" : "Restaurant";
  if (p.kind === "Clubhouse") return side < 0 ? "Conferences" : "Restaurant";
  if (p.kind === "Studio" || p.kind === "Design office")
    return side < 0 ? "Studio" : "Workplaces";
  if (p.kind === "Travel agency") return side < 0 ? "Archives" : "Workplaces";
  if (p.kind === "Salon" || p.kind === "Laundry")
    return side < 0 ? "Stockroom" : "Workshop";
  switch (p.category) {
    case "Leisure":
      return p.kind;
    case "Workplaces":
      if (p.kind === "Co-working hub" && side < 0) return "Training";
      if (p.kind === "Law office" && side < 0) return "Archives";
      return floor % 2 === 1 && side > 0 ? "Conferences" : "Workplaces";
    case "Emergency":
      return side < 0 ? "Equipment" : "Workplaces";
    case "Retail":
      return p.kind === "Bookshop"
        ? "Library"
        : side < 0
          ? "Stockroom"
          : "Retail";
    case "Services":
      return side < 0 ? "Workshop" : "Workplaces";
    default:
      return p.category;
  }
}
export function plan(p: Venue) {
  const count = Math.round(p.h / 3.3),
    home = p.category === "Housing" || p.code.startsWith("WI-H-"),
    sleep = home || p.category === "Hospitality";
  return Array.from({ length: count }, (_, i) => {
    const id = p.code + "/F" + i;
    const point = (x: number, z: number) => ({
      ...address(p, x, z),
      y: p.floor + i * 3.3,
    });
    const f = p.l / 2,
      core = coreZ(p);
    return {
      id,
      y: i * 3.3,
      home,
      sleep,
      hallway: point(0, hallZ(p)),
      rear: point(rearOffset(p), core),
      rearExit: i === 0 ? point(0, -f) : undefined,
      stairs: count > 1 ? point(rearOffset(p), core - 1.75) : undefined,
      lift: count >= 3 ? point(rearOffset(p) - 3.3, core - 1.75) : undefined,
      units: i
        ? [-1, 1].map((side, j) => ({
            id: id + "/U" + (j + 1),
            number: i * 100 + j + 1,
            side,
            use: roomType(p),
            layout: upperLayout(p, i, side),
            capacity: home ? 4 : sleep ? 2 : 0,
            rooms: sleep
              ? ["living", "bedroom", "bathroom", "kitchen", "balcony"]
              : [upperLayout(p, i, side)],
            door: point((side * p.w) / 4, core + hallDepth(p)),
            owner: null,
            locked: false,
            points: sleep
              ? {
                  bed: point((side * p.w) / 4 - p.w / 4 + 2.86, f - 1.8),
                  sink: point((side * p.w) / 4 + p.w / 4 - 1.35, f - 1.7),
                  balcony: point((side * p.w) / 4, f + 1.1),
                }
              : { table: point((side * p.w) / 4, unitCentre(p)) },
          }))
        : [],
    };
  });
}
type Body = ReturnType<PhysicsWorld["addBox"]>;
type Solid = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  q?: T.Quaternion,
) => Body | undefined;
const wood = "#804232",
  cream = "#ffe8bf",
  ink = "#183844",
  brass = "#d39443";
export function construction(
  root: T.Group,
  b: ReturnType<typeof batch>,
  solid: Solid,
  angle: number,
  tint?: { color: string; opacity: number },
) {
  const { add } = b,
    up = new T.Vector3(0, 1, 0),
    yaw = (a: number) => new T.Quaternion().setFromAxisAngle(up, a);
  const wall = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
  ) => {
    add(x, y, z, w, h, d, c);
    solid(x, y, z, w, h, d);
  };
  // Local x runs along the facade. Negative z runs away from the building.
  function stair(
    x: number,
    z: number,
    turn: number,
    count: number,
    rise: number,
  ) {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      run = 3.15;
    b.set(x, z, turn, false, 0);
    function box(
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      col: string,
      tilt = 0,
    ) {
      add(u, y, v, w, h, d, col, cube, 0, tilt);
      solid(
        x + c * u + s * v,
        y,
        z - s * u + c * v,
        w,
        h,
        d,
        yaw(angle + turn).multiply(
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), tilt),
        ),
      );
    }
    for (let i = 0; i <= count; i++) {
      const y = i * rise;
      box(0, y - 0.085, -1.75, 2.6, 0.17, 3.5, cream);
      if (i) box(0, y + 0.52, -3.46, 2.6, 1.04, 0.08, ink);
      if (turn !== 0 || count < 3)
        box(-1.26, y + 0.52, -1.75, 0.08, 1.04, 3.5, ink);
      if (i === count) {
        box(1.26, y + 0.52, -0.875, 0.08, 1.04, 1.75, ink);
        break;
      }
      box(5.5, y + rise / 2 - 0.085, -1.75, 2.1, 0.17, 3.5, cream);
      box(6.5, y + rise / 2 + 0.52, -1.75, 0.1, 1.04, 3.5, ink);
      for (const v of [-0.05, -3.45])
        box(5.5, y + rise / 2 + 0.52, v, 2.1, 1.04, 0.1, ink);
      const len = Math.hypot(run, rise / 2);
      for (const dir of [1, -1]) {
        const v = dir === 1 ? -0.875 : -2.625,
          m = y + rise * (dir === 1 ? 0.25 : 0.75),
          t = dir * Math.atan2(rise / 2, run);
        box(2.875, m - 0.105, v, len, 0.19, 1.73, ink, t);
        for (let j = 0; j < 10; j++) {
          const u = 1.3 + (run * (j + 0.5)) / 10,
            h = m + (dir * rise * (j - 4.5)) / 20;
          add(u, h - 0.024, v, run / 10, 0.112, 1.72, cream);
          add(u, h + 0.04, v - 0.81, 0.32, 0.02, 0.08, brass);
        }
        for (const edge of [v - 0.825, v + 0.825]) {
          box(2.875, m + 0.92, edge, len, 0.085, 0.08, brass, t);
          box(2.875, m + 0.44, edge, len, 0.78, 0.05, ink, t);
        }
      }
    }
    b.set(0, 0, 0, false, 0);
  }
  function balcony(x: number, y: number, z: number, w: number, dir: number) {
    wall(x, y - 0.09, z + dir * 1.12, w, 0.18, 2.48, cream);
    for (const a of [-1, 1])
      wall(x + (a * w) / 2, y + 0.52, z + dir * 1.18, 0.1, 1.04, 2.4, ink);
    const edge = z + dir * 2.3;
    solid(x, y + 0.52, edge, w, 1.04, 0.09);
    for (let k = 0; k <= Math.ceil(w / 0.23); k++)
      add(
        x - w / 2 + (k * w) / Math.ceil(w / 0.23),
        y + 0.5,
        edge,
        0.047,
        1,
        0.047,
        ink,
      );
    add(x, y + 1.03, edge, w + 0.14, 0.095, 0.14, brass);
    wall(x + w * 0.34, y + 0.26, z + dir * 1.4, 0.54, 0.52, 0.54, wood);
    if (w > 7) {
      const seat = x - w * 0.34;
      wall(seat, y + 0.23, z + dir * 1.27, 1.21, 0.46, 0.61, wood);
      add(seat, y + 0.49, z + dir * 1.27, 1.24, 0.12, 0.62, cream);
      add(seat, y + 0.72, z + dir * 0.99, 1.24, 0.49, 0.11, ink);
    }
    add(x + w * 0.34, y + 0.64, z + dir * 1.4, 0.65, 0.36, 0.65, "#468454");
  }
  // Transom, sill, open view, and a clear path onto the deck.
  const panes: {
    x: number;
    y: number;
    z: number;
    span: number;
    open: boolean;
    t: number;
    body?: Body;
  }[] = [];
  let nearest: (typeof panes)[number] | undefined;
  let glass: T.InstancedMesh | undefined;
  const matrix = new T.Matrix4();
  function glazing() {
    if (!panes.length) return;
    glass = new T.InstancedMesh(
      cube,
      new T.MeshPhongMaterial({
        color: tint?.color ?? "#8fd8df",
        transparent: true,
        opacity: tint?.opacity ?? 0.14,
        depthWrite: false,
      }),
      panes.length,
    );
    glass.name = "Sliding windows";
    glass.frustumCulled = false;
    root.add(glass);
    for (const [i, p] of panes.entries()) {
      glass.setMatrixAt(
        i,
        matrix.makeScale(p.span, 1.7, 0.045).setPosition(p.x, p.y, p.z),
      );
    }
    glass.addEventListener("dispose", () => {
      if (glass && !Array.isArray(glass.material)) glass.material.dispose();
    });
  }
  function slidingPair(cx: number, cy: number, z: number, span: number) {
    const width = span / 2;
    for (const dir of [-1, 1]) {
      const px = cx + (dir * width) / 2;
      panes.push({
        x: px,
        y: cy,
        z: z + dir * 0.04,
        span: width,
        t: 0,
        open: false,
        body: solid(px, cy, z + dir * 0.04, width, 1.7, 0.05),
      });
    }
  }
  // Keep only the indices of opened panes across a venue unload.
  function opened() {
    return panes.flatMap((pane, i) => (pane.open ? [i] : []));
  }
  function restore(indices: number[]) {
    for (const i of indices) if (panes[i]) panes[i]!.open = true;
    update(new T.Vector3(Infinity, Infinity, Infinity), 1);
  }
  function windowBay(
    x: number,
    y: number,
    z: number,
    w: number,
    dir: number,
    deck: boolean,
  ) {
    wall(x, y + 2.76, z, w, 0.42, 0.16, cream);
    for (const s of [-1, 1]) {
      const span = (w - (deck ? 2 : 0)) / 2,
        cx = x + (s * (w - span)) / 2;
      wall(cx, y + 0.4, z, span, 0.8, 0.16, cream);
      add(cx, y + 0.81, z, span, 0.07, 0.3, wood);
      if (span < 1.3) {
        solid(cx, y + 1.64, z, span, 1.66, 0.06);
      } else {
        slidingPair(cx, y + 1.67, z, span);
      }
      for (const a of [-1, 0, 1])
        add(cx + a * span * 0.49, y + 1.67, z, 0.075, 1.78, 0.12, ink);
    }
    if (deck) {
      balcony(x, y, z, w - 0.24, dir);
      // Framed glazed slider with a moving physical leaf.
      const node = new T.Group(),
        frame = batch(node);
      node.position.set(x, y, z);
      root.add(node);
      for (const side of [-1, 1]) {
        frame.add(side * 0.95, 1.28, 0, 0.07, 2.56, 0.07, ink);
        frame.add(0, 1.28 + side * 1.23, 0, 1.96, 0.09, 0.07, ink);
      }
      frame.add(-0.82, 1.18, 0, 0.055, 0.47, 0.2, brass);
      frame.finish();
      leaves.push({
        x,
        y,
        z,
        t: 0,
        node,
        body: solid(x, y + 1.17, z, 1.96, 2.34, 0.07),
      });
    }
  }
  const leaves: {
    direction?: number;
    approach?: number;
    x: number;
    y: number;
    z: number;
    t: number;
    node: T.Group;
    body?: Body;
  }[] = [];
  function door(x: number, y: number, z: number, label: string, direction = 1) {
    const node = new T.Group();
    root.add(node);
    node.position.set(x, y, z);
    const leaf = batch(node);
    leaf.add(0, 1.17, 0, 1.86, 2.34, 0.09, wood);
    leaf.add(0, 1.25, 0.052, 1.6, 1.86, 0.025, ink);
    leaf.add(-0.72, 1.1, 0.11, 0.06, 0.58, 0.09, brass);
    leaf.sign(label, 0, 1.65, 0.078, 1.2, 0.34, ink);
    leaf.finish();
    leaves.push({
      x,
      y,
      z,
      t: 0,
      node,
      approach: label === "Rear" ? 1.35 : 2.6,
      direction,
      body: solid(x, y + 1.17, z, 1.86, 2.34, 0.1),
    });
  }
  function update(p: T.Vector3, dt: number, neighbours: T.Vector3[] = []) {
    const indoor = Math.abs(p.x) < 22 && Math.abs(p.z) < 16;
    for (const part of detail)
      part.node.visible = !indoor || Math.abs(p.y - part.y - 1) < 5;
    nearest = undefined;
    let best = Infinity;
    for (let i = 0; i < panes.length; i += 2) {
      const pane = panes[i]!;
      if (
        Math.abs(p.y - pane.y) < 1.35 &&
        Math.abs(p.z - pane.z) < 1.8 &&
        Math.abs(p.x - pane.x - pane.span * 0.5) < pane.span &&
        Math.abs(p.x - pane.x - pane.span * 0.5) < best
      ) {
        nearest = pane;
        best = Math.abs(p.x - pane.x - pane.span * 0.5);
      }
      if (
        !pane.open &&
        Math.abs(p.z - pane.z) < 0.52 &&
        Math.abs(p.y - pane.y) < 1.35 &&
        Math.abs(p.x - pane.x) < pane.span * 0.5 + 0.4
      )
        continue;
      const t = T.MathUtils.clamp(pane.t + dt * (pane.open ? 1.8 : -1.8), 0, 1);
      if (t === pane.t || !glass) continue;
      pane.t = t;
      const x = pane.x + t * pane.span;
      glass.setMatrixAt(
        i,
        matrix.makeScale(pane.span, 1.7, 0.045).setPosition(x, pane.y, pane.z),
      );
      glass.instanceMatrix.needsUpdate = true;
      pane.body?.setTranslation(
        new T.Vector3(x, pane.y, pane.z)
          .applyQuaternion(yaw(angle))
          .add(root.position),
        true,
      );
    }
    for (const d of leaves) {
      const atDoor = (p: T.Vector3) =>
        Math.abs(p.x - d.x) < 1.72 &&
        Math.abs(p.z - d.z) < (d.approach ?? 2.6) &&
        Math.abs(p.y - d.y - 1) < 1.55;
      const near = atDoor(p) || neighbours.some(atDoor);
      const t = T.MathUtils.clamp(d.t + dt * (near ? 2.3 : -1.5), 0, 1);
      if (t === d.t) continue;
      d.t = t;
      d.node.position.x = d.x + (d.direction ?? 1) * 1.95 * t;
      d.body?.setTranslation(
        new T.Vector3(d.node.position.x, d.y + 1.17, d.z)
          .applyQuaternion(yaw(angle))
          .add(root.position),
        true,
      );
    }
  }
  // Keep structural shells and physics resident while dropping off-floor
  // furnishings from render passes when the player is inside.
  const detail: { y: number; node: T.Group }[] = [];
  function suite(
    x: number,
    y: number,
    z: number,
    w: number,
    depth: number,
    accent: string,
    sleep: boolean,
    use: string,
    dir = 1,
    residential = false,
  ) {
    const node = new T.Group();
    node.name = "Interior / " + use;
    root.add(node);
    detail.push({ node, y });
    const props = batch(node),
      { add } = props;
    // Rotate the entire rear suite, including its collision boxes. Keep
    // the entry on the corridor side and the sleeping area by the windows.
    if (dir < 0) props.set(2 * x, 2 * z, Math.PI, false, 0);
    function block(
      u: number,
      h: number,
      v: number,
      width: number,
      height: number,
      length: number,
      color: string,
    ) {
      add(u, h, v, width, height, length, color);
      solid(x + dir * (u - x), h, z + dir * (v - z), width, height, length);
    }
    const left = x - w / 2,
      right = x + w / 2,
      back = z + depth / 2,
      front = z - depth / 2;
    add(x, y + 0.017, z, w * 0.64, 0.028, depth * 0.57, accent);
    for (const a of [-1, 1])
      add(x + a * w * 0.3, y + 0.035, z, 0.05, 0.01, depth * 0.55, brass);
    add(x, y + 2.92, z, 1.8, 0.05, 0.55, "#fff6cc");
    // Framed textile panels and walnut skirting on both long walls.
    for (const side of [-1, 1]) {
      const edge = x + side * (w / 2 - 0.13),
        mid = sleep ? back - 4.08 : z;
      add(edge, y + 0.11, z, 0.09, 0.2, depth, wood);
      add(edge, y + 2.79, z, 0.11, 0.1, depth, wood);
      add(edge, y + 1.68, mid, 0.08, 1.36, 1.96, wood);
      for (let j = -3; j <= 3; j++) {
        add(
          edge - side * 0.06,
          y + 1.68,
          mid + j * 0.25,
          0.05,
          1.16,
          0.24,
          j % 2 ? accent : ink,
        );
        add(
          edge - side * 0.1,
          y + 1.68 + 0.33 * Math.sin(j + x),
          mid + j * 0.25,
          0.04,
          0.32,
          0.24,
          j % 2 ? cream : brass,
        );
      }
    }
    function chair(u: number, v: number, side: number) {
      block(u, y + 0.23, v, 0.55, 0.46, 0.55, wood);
      add(u, y + 0.49, v, 0.6, 0.12, 0.6, accent);
      add(u, y + 0.72, v + side * 0.27, 0.6, 0.55, 0.09, accent);
    }
    if (sleep) {
      if (depth > 10) {
        block(left + 0.9, y + 0.185, front + 3.25, 1.25, 0.37, 2.9, accent);
        add(left + 0.4, y + 0.75, front + 3.25, 0.25, 0.63, 2.93, wood);
        for (const s of [-1, 0, 1])
          add(
            left + 0.99,
            y + 0.45,
            front + 3.25 + s * 0.95,
            1,
            0.16,
            0.93,
            cream,
          );
        block(left + 2.45, y + 0.21, front + 3.25, 0.74, 0.42, 1.9, wood);
        add(right - 0.21, y + 1.35, front + 3.4, 0.09, 1.24, 1.9, ink);
      }
      if (depth < 6.4) {
        // Shallow infill studio. Keep the seating nook clear of the bunks.
        const settle = front + 1.0;
        block(left + 0.74, y + 0.2, settle, 0.96, 0.4, 1.53, accent);
        add(left + 0.34, y + 0.71, settle, 0.13, 0.75, 1.53, wood);
        for (const offset of [-0.37, 0.37])
          add(left + 0.79, y + 0.44, settle + offset, 0.83, 0.11, 0.7, cream);
        add(right - 0.17, y + 1.6, front + 2.69, 0.07, 0.81, 1.21, ink);
      } else if (depth <= 10) {
        add(right - 0.16, y + 1.62, front + 2.69, 0.07, 0.87, 1.26, ink);
        // Compact island flats leave a corridor alongside the bed partition.
        block(left + 0.78, y + 0.18, front + 1.95, 1.02, 0.36, 1.94, wood);
        add(left + 0.36, y + 0.72, front + 1.95, 0.19, 0.74, 1.94, accent);
        for (const t of [-1, 1]) {
          add(
            left + 0.87,
            y + 0.435,
            front + 1.95 + t * 0.45,
            0.87,
            0.15,
            0.85,
            cream,
          );
          add(
            left + 0.59,
            y + 0.82,
            front + 1.95 + t * 0.45,
            0.23,
            0.44,
            0.62,
            accent,
          );
        }
        block(left + 1.99, y + 0.2, front + 1.95, 0.56, 0.4, 1.29, wood);
        add(left + 1.99, y + 0.42, front + 1.95, 0.59, 0.06, 1.32, cream);
        add(left + 1.99, y + 0.47, front + 2.16, 0.35, 0.055, 0.38, ink);
      }
      const bx = left + 1.35;
      block(bx, y + 0.28, back - 1.65, 1.95, 0.56, 2.48, wood);
      add(bx, y + 0.61, back - 1.65, 1.96, 0.21, 2.46, "#fff8ed");
      add(bx, y + 0.75, back - 1.96, 1.98, 0.09, 1.65, accent);
      for (const s of [-1, 1])
        add(bx + s * 0.46, y + 0.79, back - 0.82, 0.79, 0.17, 0.48, cream);
      if (residential) {
        // Two additional berths within the footprint of the existing double.
        for (const dx of [-0.94, 0.94])
          for (const dz of [-1.19, 1.19])
            add(bx + dx, y + 1.24, back - 1.65 + dz, 0.075, 2.48, 0.075, wood);
        block(bx, y + 1.65, back - 1.65, 1.96, 0.12, 2.46, wood);
        for (const s of [-1, 1]) {
          add(bx + s * 0.47, y + 1.78, back - 1.65, 0.92, 0.14, 2.34, cream);
          add(bx + s * 0.47, y + 1.88, back - 0.8, 0.78, 0.09, 0.45, accent);
          add(bx + s * 0.94, y + 2.12, back - 1.36, 0.065, 0.11, 1.82, wood);
        }
        for (let step = 0; step < 5; step++)
          add(
            bx + 0.96,
            y + 0.29 + step * 0.3,
            back - 2.56,
            0.09,
            0.055,
            0.5,
            brass,
          );
      }
      block(left + 1.33, y + 1.48, back - 3.25, 2.66, 2.96, 0.12, accent);
      block(right - 1.18, y + 1.48, front + 2.45, 2.36, 2.96, 0.12, cream);
      block(right - 2.36, y + 1.48, front + 0.51, 0.12, 2.96, 1.02, cream);
      add(right - 0.67, y + 0.42, front + 1.88, 0.83, 0.84, 0.61, "#f5ffff");
      add(right - 0.67, y + 1.62, front + 2.36, 0.81, 0.95, 0.04, "#8dacb4");
      add(right - 0.54, y + 1.95, front + 0.59, 0.12, 0.14, 0.64, brass);
      const small = depth < 6.4;
      block(
        right - 0.42,
        y + 0.44,
        back - (small ? 1.28 : 1.97),
        0.78,
        0.88,
        small ? 1.94 : 2.65,
        wood,
      );
      add(
        right - 0.42,
        y + 0.92,
        back - (small ? 1.28 : 1.97),
        0.83,
        0.1,
        small ? 1.97 : 2.7,
        cream,
      );
      add(right - 0.42, y + 0.99, back - 1.54, 0.54, 0.055, 0.79, "#81989e");

      add(
        right - 0.44,
        y + 0.96,
        back - (small ? 0.67 : 2.84),
        0.48,
        0.04,
        0.54,
        ink,
      );
      add(right - 0.64, y + 1.14, back - 1.54, 0.06, 0.33, 0.06, brass);
      add(right - 0.52, y + 1.3, back - 1.54, 0.29, 0.06, 0.06, brass);
      for (let j = 0; j < 3; j++) {
        if (small && j === 2) break;
        const v = back - (small ? 0.84 : 1.05) - j * 0.89;
        add(right - 0.46, y + 0.46, v, 0.06, 0.73, 0.83, accent);
        add(right - 0.51, y + 0.7, v, 0.05, 0.045, 0.32, brass);
        add(right - 0.28, y + 2.14, v, 0.48, 0.73, 0.86, wood);
        add(right - 0.54, y + 1.94, v, 0.05, 0.05, 0.29, brass);
      }
      block(right - 0.45, y + 0.23, front + 0.56, 0.7, 0.46, 0.58, "#eff8f8");
      add(right - 0.45, y + 0.49, front + 0.56, 0.65, 0.08, 0.55, cream, disc);
      add(right - 0.26, y + 0.69, front + 0.56, 0.26, 0.41, 0.56, "#eff8f8");
      add(right - 1.64, y + 0.04, front + 0.65, 1, 0.07, 1.14, "#a9ced2");
      add(right - 1.64, y + 1.72, front + 0.08, 0.06, 1.26, 0.08, brass);
      add(right - 1.64, y + 2.32, front + 0.34, 0.06, 0.06, 0.58, brass);
      add(right - 1.64, y + 2.25, front + 0.59, 0.32, 0.09, 0.32, ink, disc);
      add(bx, y + 1.45, back - 3.17, 2.33, 1.13, 0.07, wood);
      for (const n of [-1, 0, 1])
        add(
          bx + n * 0.72,
          y + 1.45,
          back - 3.11,
          0.65,
          0.95,
          0.06,
          n ? cream : brass,
        );
      if (depth > 10) {
        add(left + 2.45, y + 0.46, front + 3.25, 0.8, 0.08, 1.95, cream);
        add(left + 2.45, y + 0.54, front + 3.7, 0.39, 0.07, 0.53, ink);
        add(right - 0.18, y + 1.45, front + 4.98, 0.09, 1.27, 1.02, wood);
        for (let n = -2; n <= 2; n++)
          add(
            right - 0.26,
            y + 1.45,
            front + 4.98 + n * 0.18,
            0.1,
            1.08,
            0.13,
            n % 2 ? brass : accent,
          );
      }
      if (use === "Executive" || use === "Presidential") {
        block(right - 1.32, y + 0.39, z, 1.86, 0.78, 0.79, wood);
        add(right - 1.32, y + 0.82, z, 1.96, 0.08, 0.83, brass);
        add(right - 1.3, y + 1.13, z + 0.2, 0.87, 0.54, 0.06, ink);
        chair(right - 1.3, z - 0.8, -1);
        if (use === "Presidential")
          for (let j = -3; j <= 3; j++)
            add(
              x + j * 0.34,
              y + 2.58 + 0.13 * Math.abs(j),
              z,
              0.23,
              0.49,
              0.23,
              j % 2 ? brass : cream,
              disc,
            );
      }
    } else {
      for (const side of [-1, 1]) {
        const u = x + side * w * 0.29;
        if (use === "Consultation" && side > 0) {
          block(u, y + 0.34, z, 1.19, 0.68, 2.37, ink);
          add(u, y + 0.78, z, 1.22, 0.19, 2.41, cream);
          add(u, y + 0.92, z + 0.87, 0.92, 0.18, 0.56, accent);
          block(
            u,
            y + 1.26,
            z - 1.61,
            Math.min(2.55, w * 0.33),
            2.52,
            0.09,
            "#92beba",
          );
        } else if (use === "Kitchen" || use === "Lab" || use === "Studio") {
          const lab = use === "Lab",
            hot = use === "Kitchen";
          block(u, y + 0.46, z, 1.18, 0.92, depth * 0.61, lab ? cream : wood);
          add(
            u,
            y + 0.96,
            z,
            1.26,
            0.08,
            depth * 0.63,
            lab ? "#b3d9d9" : cream,
          );
          for (const t of [-1, 0, 1]) {
            const v = z + t * depth * 0.21;
            if (hot && side < 0) {
              add(u, y + 1.16, v, 0.76, 0.34, 0.76, ink, disc);
              add(u, y + 1.34, v, 0.8, 0.04, 0.8, brass, disc);
              add(u, y + 2.45, v, 1.36, 0.45, depth * 0.21, ink);
            } else if (lab) {
              add(u, y + 1.27, v, 0.54, 0.54, 0.72, ink);
              for (const d of [-1, 1])
                add(u + d * 0.37, y + 1.18, v, 0.13, 0.38, 0.13, accent, disc);
            } else {
              add(u, y + 1.03, v, 0.85, 0.045, 1, hot ? "#719a9f" : accent);
              add(u + side * 0.38, y + 1.25, v, 0.07, 0.48, 0.09, brass);
            }
          }
        } else if (use === "Restaurant" || use === "Food") {
          for (const v of [z - depth * 0.22, z + depth * 0.22]) {
            block(u, y + 0.36, v, 0.36, 0.72, 0.36, wood);
            add(u, y + 0.77, v, 1.55, 0.11, 1.34, cream, disc);
            add(u, y + 0.91, v, 0.16, 0.24, 0.16, brass, disc);
            add(u, y + 2.67, v, 0.04, 0.58, 0.04, ink);
            add(u, y + 2.36, v, 0.67, 0.3, 0.67, brass, disc);
            for (const t of [-1, 1]) {
              chair(u, v + t, t);
              add(u, y + 0.84, v + t * 0.43, 0.36, 0.04, 0.36, "#ffffff", disc);
              add(
                u + 0.31,
                y + 0.92,
                v + t * 0.3,
                0.11,
                0.2,
                0.11,
                accent,
                disc,
              );
            }
          }
        } else if (use === "Care" || use === "Dental") {
          block(
            u,
            y + 1.23,
            z - 1.61,
            Math.min(2.6, w * 0.33),
            2.46,
            0.1,
            accent,
          );
          if (use === "Dental")
            add(u, y + 2.06, z + 0.83, 0.7, 0.14, 0.39, cream);
          block(u, y + 0.34, z, 1.22, 0.68, 2.45, ink);
          add(u, y + 0.78, z, 1.32, 0.22, 2.55, "#c9e6df");
          add(u, y + 0.95, z + 0.92, 0.88, 0.19, 0.48, cream);
          add(u + 0.46, y + 1.32, z + 1.19, 0.06, 1.2, 0.06, wood);
          add(u + 0.46, y + 1.8, z + 1.19, 0.61, 0.44, 0.09, ink);
        } else if (
          use === "Training" ||
          use === "Cinema" ||
          use === "Event centre"
        ) {
          const school = use === "Training";
          block(
            u,
            y + 1.33,
            front + 0.3,
            Math.min(2.5, w * 0.34),
            2.66,
            0.13,
            ink,
          );
          add(
            u,
            y + 1.64,
            front + 0.38,
            Math.min(2.38, w * 0.32),
            1.55,
            0.04,
            school ? "#15534c" : "#c7dce1",
          );
          if (school)
            for (let n = 0; n < 4; n++)
              add(
                u - 0.24,
                y + 2.14 - n * 0.27,
                front + 0.41,
                0.93 + n * 0.12,
                0.032,
                0.02,
                cream,
              );
          for (const row of [-1, 0, 1]) {
            const v = z + row * 1.72;
            if (school) {
              block(u, y + 0.36, v, 1.48, 0.72, 0.48, wood);
              add(u, y + 0.75, v, 1.51, 0.06, 0.54, cream);
              add(u, y + 0.8, v, 0.28, 0.04, 0.35, accent);
            }
            for (const n of [-1, 1]) chair(u + n * 0.39, v + 0.63, 1);
          }
        } else if (use === "Gym") {
          for (const t of [-1, 1]) {
            const v = z + t * 1.75;
            block(u, y + 0.13, v, 1.12, 0.26, 2.15, ink);
            add(u, y + 0.27, v, 0.79, 0.03, 2.1, "#586268");
            for (const n of [-1, 1]) {
              add(u + n * 0.48, y + 0.76, v - 0.81, 0.08, 1.29, 0.09, accent);
              add(u + n * 0.48, y + 1.22, v - 0.55, 0.08, 0.1, 0.7, ink);
            }
            add(u, y + 1.35, v - 0.83, 1.11, 0.36, 0.13, ink);
            add(u, y + 1.37, v - 0.75, 0.55, 0.19, 0.03, "#85c2bd");
          }
        } else if (use === "Gallery") {
          for (const t of [-1, 1]) {
            block(u, y + 0.47, z + t * 1.72, 0.92, 0.94, 0.92, cream);
            for (let j = 0; j < 6; j++)
              add(
                u,
                y + 1.04 + j * 0.19,
                z + t * 1.72,
                0.84,
                0.18,
                0.63,
                j % 2 ? brass : accent,
                cube,
                j * t * 0.34,
              );
          }
        } else if (use === "Workshop") {
          block(u, y + 0.46, z, 1.2, 0.92, 3.2, ink);
          add(u, y + 0.97, z, 1.33, 0.1, 3.28, wood);
          for (let j = -2; j <= 2; j++) {
            add(
              u,
              y + 1.13,
              z + j * 0.56,
              0.62,
              0.22,
              0.32,
              j % 2 ? brass : accent,
            );
            add(u, y + 1.28, z + j * 0.56, 0.33, 0.09, 0.14, ink);
          }
        } else if (
          ["Retail", "Equipment", "Archives", "Library", "Stockroom"].includes(
            use,
          )
        ) {
          block(u, y + 0.75, z, 0.68, 1.5, 2.88, wood);
          for (let j = 0; j < 3; j++) {
            add(u, y + 0.47 + j * 0.5, z, 0.99, 0.08, 2.94, cream);
            for (let n = -3; n <= 3; n++)
              add(
                u,
                y + 0.68 + j * 0.5,
                z + n * 0.39,
                0.88,
                0.32,
                0.33,
                (j + n) % 2 ? accent : brass,
              );
          }
        } else {
          const conference = use === "Conferences";
          block(u, y + 0.36, z, 1.18, 0.72, conference ? 3.8 : 1.7, wood);
          add(u, y + 0.77, z, 1.34, 0.1, conference ? 3.88 : 1.83, cream);
          for (const t of [-1, 1]) {
            chair(u, z + t * (conference ? 2.31 : 1.3), t);
            add(
              u,
              y + 0.84,
              z + t * (conference ? 1.5 : 0.6),
              0.51,
              0.035,
              0.32,
              ink,
            );
            if (conference)
              for (const n of [-1, 1]) {
                const px = u + n * 0.96;
                block(px, y + 0.23, z + t * 0.85, 0.51, 0.46, 0.54, accent);
                add(
                  px + n * 0.23,
                  y + 0.71,
                  z + t * 0.85,
                  0.09,
                  0.61,
                  0.54,
                  accent,
                );
              }
          }
          if (!conference) {
            add(u, y + 1.14, z, 1.01, 0.62, 0.1, ink);
            for (const t of [-1, 1])
              add(u, y + 1.17, z + t * 0.06, 0.9, 0.44, 0.04, "#438d94");
          } else {
            add(u, y + 1.72, front + 0.06, 2.46, 1.42, 0.08, ink);
            add(u, y + 1.72, front + 0.12, 2.26, 1.22, 0.06, cream);
            for (let n = 0; n < 5; n++)
              add(
                u - 0.72 + n * 0.36,
                y + 1.3 + n * 0.08,
                front + 0.17,
                0.26,
                0.22 + n * 0.16,
                0.05,
                accent,
              );
          }
        }
      }
    }
    props.finish();
  }
  return {
    wall,
    stair,
    windowBay,
    slidingPair,
    opened,
    restore,
    suite,
    door,
    update,
    glazing,
    windowControl: {
      get openness() {
        return nearest?.t ?? 0;
      },
      get label() {
        return nearest ? (nearest.open ? "Close window" : "Open window") : "";
      },
      use() {
        if (!nearest) return false;
        nearest.open = !nearest.open;
        return true;
      },
    },
  };
}
