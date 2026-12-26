import {finishLot} from './geometry';
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { plots, elevation, placed, distance, inYard, inside as inBounds, home, type XZ } from "../../world/kalagun";
import { planFor, fitStation } from "./emergency";
import { havenSites } from "../../world/emergency";
import { inGarage, inStore } from "./journey";
import { streetIdentity } from "./people";
import { createCitizen } from "../kalagos/citizen-model";
import type { Day } from "../../simulation/day";
import { group, box, sign, batch } from "./geometry";
import { passage } from "./passage";
import { disposeMeshScene } from "../../engine/rendering/dispose-scene";

type Plot = (typeof plots)[number];
type Piece = { x: number; y: number; z: number; w: number; h: number; depth: number; pitch: number };
export const nearProperty = (p: XZ, extra = 0.1) =>
  plots.find((b) => Math.abs(p.x - b.x) < b.w / 2 + extra && Math.abs(p.z - b.z) < b.d / 2 + extra);
export const sheltered = (p: XZ) => inStore(p) || inGarage(p) || !!nearProperty(p);
export function buildingOrigin(b: Plot) {
  return { x: b.x - (b.side * b.w) / 2, z: b.z - (b.side * b.d) / 2, yaw: b.side === 1 ? 0 : Math.PI };
}
export function planHouse(b: Plot) {
  const p = planFor(b),
    { w, d, n } = b;
  const outer = new T.Group(),
    inside = new T.Group(),
    colliders: Piece[] = [];
  const paint = parseInt(p.paint.slice(1), 16),
    trim = parseInt(p.trim.slice(1), 16);
  const rise = 3.15,
    split = (w * p.split) / p.w,
    run = p.run,
    bottom = (d - run) / 2,
    top = d - bottom;
  const doors: { x: number; z: number; y: number; yaw: number; w: number; h: number }[] = [];
  const hull = (x: number, y: number, z: number, w: number, h: number, depth: number, pitch = 0) =>
    colliders.push({ x, y, z, w, h, depth, pitch });
  const panel = (parent: T.Group, c: number, x: number, y: number, z: number, w: number, h: number, l: number) => {
    box(parent, c, x, y, z, w, h, l);
    hull(x, y, z, w, h, l);
  };
  const side = (w - 1.5) / 2;
  const homes = p.use === "Residential";
  for (let j = 0; j < n; j++) {
    const y = j * rise;
    const slab = (x: number, z: number, width: number, len: number) =>
      panel(inside, homes ? 0xd7ae7c : 0xc9c5b6, x, y - 0.075, z, width, 0.17, len);
    if (!j) slab(w / 2, d / 2, w, d);
    else {
      slab(0.38, d / 2, 0.76, d);
      slab((w + 2.34) / 2, d / 2, w - 2.34, d);
      slab(1.55, bottom / 2, 1.58, bottom);
      slab(1.55, (top + d) / 2, 1.58, d - top);
    }
    panel(outer, paint, w / 2, y + 1.5, 0, w, 3, 0.18);
    for (const x of [0, w]) panel(outer, paint, x, y + 1.5, d / 2, 0.18, 3, d);
    if (j) panel(outer, paint, w / 2, y + 1.5, d, w, 3, 0.18);
    else {
      for (const x of [side / 2, w - side / 2]) panel(outer, paint, x, 1.5, d, side, 3, 0.18);
      panel(outer, trim, w / 2, 2.61, d, 1.51, 0.78, 0.2);
      doors.push({ x: w / 2, z: d, y, yaw: 0, w: 1.46, h: 2.2 });
    }
    // Interior finishes follow the wall plane. Keep the central route and stair landing clear.
    box(inside, trim, w / 2, y + 0.19, 0.107, w, 0.36, 0.04);
    box(inside, trim, w / 2, y + 2.63, 0.115, w, 0.12, 0.055);
    box(inside, paint, split - 0.09, y + 0.45, d * 0.3, 0.035, 0.89, d * 0.6);
    box(inside, trim, split - 0.096, y + 0.93, d * 0.3, 0.043, 0.065, d * 0.6);
    for (const q of [0.225, 0.775]) {
      box(inside, trim, w * q, y + 1.62, 0.127, w * 0.228, 1.45, 0.06);
      box(inside, 0x93bec1, w * q, y + 1.62, 0.164, w * 0.207, 1.29, 0.025);
      for (const z of [0, 0.29, -0.29]) box(inside, 0xfcf2d7, w * q, y + 1.74 + z, 0.19, w * 0.217, 0.037, 0.075);
      box(inside, trim, w * q, y + 1.6, 0.188, 0.054, 1.37, 0.032);
    }
    const chart = d * 0.41;
    box(inside, trim, split - 0.115, y + 1.82, chart, 0.06, 1.11, 1.9);
    box(inside, 0xe3c389, split - 0.159, y + 1.82, chart, 0.032, 1, 1.78);
    for (let t = 0; t < 4; t++) {
      const v = chart - 0.61 + 0.4 * t;
      const offset = (t % 3) * 0.06;
      box(inside, t === 1 ? 0xf9d870 : 0xfff0d7, split - 0.183, y + 1.89 - offset, v, 0.008, 0.56, 0.34);
      for (let m = 0; m < 4; m++)
        box(
          inside,
          m ? 0x928576 : trim,
          split - 0.193,
          y + 2.07 - offset - m * 0.097,
          v,
          0.012,
          m ? 0.014 : 0.067,
          0.25,
        );
    }
    const carpet = w * 0.46;
    box(inside, trim, carpet, y + 0.019, d * 0.587, 2.01, 0.015, 0.8);
    for (const k of [-1, 1]) box(inside, paint, carpet, y + 0.03, d * 0.587 + k * 0.29, 1.94, 0.008, 0.045);
    if (!j) {
      const x = split - 0.58,
        z = 1.23;
      panel(inside, 0x984b35, x, 0.31, z, 0.49, 0.62, 0.52);
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI * 0.25;
        box(
          inside,
          i % 2 ? 0x689348 : 0x2b663c,
          x + 0.14 * Math.cos(a),
          0.84 + 0.115 * (i % 3),
          z + 0.14 * Math.sin(a),
          0.145,
          0.83,
          0.13,
          -a,
        ).rotateZ(-0.49);
      }
    }
    // Tall fascia, inset windows, horizontal louvres and sun shades share the wall's collision.
    for (const s of [-1, 1]) {
      const x = w * (s === 1 ? 0.775 : 0.225);
      for (const z of [-0.11, d + 0.11]) {
        const dir = z < 0 ? -1 : 1;
        const span = w * (b.template % 3 === 2 ? 0.3 : 0.235);
        box(outer, trim, x, y + 1.66, z, span + 0.23, 1.63, 0.13);
        box(outer, 0x355963, x, y + 1.68, z + dir * 0.083, span, 1.36, 0.07);
        for (const a of [-1, 0, 1])
          box(outer, 0xe6d0a5, x + span * 0.28 * a, y + 1.66, z + dir * 0.13, 0.045, 1.4, 0.05);
        box(outer, 0xf0e2c8, x, y + 0.93, z + dir * 0.085, span + 0.37, 0.115, 0.33);
        if (b.template % 3 === 0)
          for (let v = 0; v < 4; v++)
            box(outer, trim, x, y + 2.4 - v * 0.14, z + dir * 0.19, span + 0.26, 0.051, 0.24).rotateX(0.35 * dir);
      }
      box(outer, trim, s > 0 ? w - 0.19 : 0.19, y + rise / 2, d + 0.1, 0.31, rise, 0.26);
      for (const v of [0.27, 0.75]) {
        box(outer, trim, s > 0 ? w + 0.104 : -0.104, y + 1.64, d * v, 0.12, 1.48, 1.82);
        box(outer, 0x375769, s > 0 ? w + 0.177 : -0.177, y + 1.64, d * v, 0.06, 1.29, 1.56);
      }
    }
    for (const z of [0, d]) box(outer, trim, w / 2, y + 2.96, z, w + 0.48, 0.25, 0.39);
    const doorZ = d * 0.72,
      gap = 0.59;
    for (const [lo, hi] of [
      [0, doorZ - gap],
      [doorZ + gap, d],
    ] as const)
      panel(inside, 0xe5d9bd, split, y + 1.5, (lo + hi) / 2, 0.15, 3, hi - lo);
    panel(inside, 0xcca77d, split, y + 2.59, doorZ, 0.16, 0.82, gap * 2);
    doors.push({ x: split, z: doorZ, y, yaw: -Math.PI / 2, w: 1.14, h: 2.14 });
    for (const x of [w * 0.4, w * 0.81]) box(inside, 0xffe2ac, x, y + 2.931, d * 0.56, 1.17, 0.09, 0.26);
    if (j < n - 1) {
      const incline = -Math.atan2(rise, run),
        length = Math.hypot(rise, run);
      hull(1.55, y + rise / 2 - 0.073 / Math.cos(incline), d / 2, 1.44, 0.146, length, incline);
      for (let m = 0; m < 18; m++) {
        const z = bottom + (run * (m + 0.5)) / 18;
        box(
          inside,
          m % 2 ? 0xb18b65 : 0xc8a683,
          1.55,
          y + (rise * (m + 1)) / 18 - 0.095,
          z,
          1.45,
          0.19,
          run / 18 + 0.01,
        );
      }
      for (const x of [0.82, 2.28]) {
        hull(x, y + rise / 2 + 0.46, d / 2, 0.09, 1.03, length, incline);
        box(inside, trim, x, y + rise / 2 + 0.87, d / 2, 0.08, 0.09, length).rotateX(incline);
        for (let a = 0; a < 7; a++)
          box(inside, trim, x, y + 0.48 + (rise * a) / 6, bottom + (run * a) / 6, 0.054, 0.9, 0.054);
      }
    }
    if (j > 0) {
      for (const x of [0.78, 2.32]) {
        hull(x, y + 0.48, d / 2, 0.08, 1, run);
        box(inside, trim, x, y + 0.94, d / 2, 0.08, 0.1, run);
        for (let t = 0; t <= 5; t++) box(inside, trim, x, y + 0.47, bottom + (t * run) / 5, 0.05, 0.9, 0.05);
      }
    }
    for (const a of p.rooms[j]!) {
      const [x0 = 0, y0 = 0, z0 = 0] = a.at;
      if (a.name === "Concrete column") {
        panel(outer, trim, (x0 * w) / p.w, y + 1.575, d + 0.17, 0.26, rise, 0.28);
        continue;
      }
      const z = a.type === "canopy" ? d + 0.7 : (z0 * d) / p.d,
        x = (x0 * w) / p.w;
      const [ww = 1, h = 1, l = 1] = a.size,
        c = parseInt(a.paint.slice(1), 16);
      if (a.type === "canopy") {
        panel(outer, trim, x, y + 2.5, z, ww, h, l);
        continue;
      }
      const base = y + y0;
      // Physical pieces share the building body. Stock and worktops keep their own shapes.
      const part = (color: number, dx: number, dy: number, dz: number, w: number, hh: number, d: number) =>
        panel(inside, color, x + dx, base + dy, z + dz, w, hh, d);
      if (havenSites.get(b.id)?.kind === "hospital" && a.name === "Executive desk") {
        part(0x42616b,0,.35,0,1.91,.59,.91);
        part(0xcceadf,0,.71,0,1.92,.18,.91);
        part(0xffffef,.61,.87,0,.53,.15,.75);
        part(0x2e938a,-.23,.83,0,1.08,.09,.94);
      } else if (/shelf|display/.test(a.type)) {
        part(0x62472d, 0, h / 2, -l * 0.45, ww, h, 0.06);
        for (let v = 0; v < 4; v++) {
          part(c, 0, 0.08 + v * h * 0.24, 0, ww, 0.07, l);
          for (let aa = 0; aa < 4; aa++)
            part(
              [trim, 0xe19636, 0xb04c33, 0xf3c682][(aa + v) % 4]!,
              ww * (aa - 1.5) * 0.23,
              0.19 + v * h * 0.24,
              0,
              ww * 0.19,
              h * 0.14,
              l * 0.74,
            );
        }
      } else if (/sofa|bed|bench/.test(a.type)) {
        part(c, 0, h * 0.26, 0, ww, h * 0.52, l);
        part(c, 0, h * 0.71, -l * 0.38, ww, h * 0.57, l * 0.24);
        part(a.type === "bed" ? 0xe7d5b4 : trim, 0, h * 0.59, l * 0.1, ww * 0.93, h * 0.16, l * 0.7);
      } else {
        part(c, 0, h * 0.48, 0, ww, h * 0.96, l);
        part(0x674634, 0, h - 0.03, 0, ww + 0.045, 0.06, l + 0.05);
        if (a.name === "Reception counter" || a.type === "desk") {
          part(trim, 0, h * 0.49, l * 0.5 + 0.017, ww - 0.065, h * 0.68, 0.05);
          for (const v of [-1, 1]) part(paint, 0, h * (0.5 + v * 0.23), l * 0.5 + 0.046, ww - 0.12, 0.025, 0.018);
          part(0x253334, 0.28, h + 0.041, 0.175, 0.48, 0.04, 0.14);
          part(0x445054, -0.685, h + 0.072, -0.056, 0.173, 0.144, 0.161);
          for (const i of [-1, 0, 1])
            part(i ? trim : 0xeaa456, -0.68 + i * 0.044, h + 0.17, -0.059, 0.028, 0.226, 0.026);

          part(0x30363a, 0.29, h + 0.2, 0, 0.43, 0.38, 0.085);
          part(0x0f484a, 0.29, h + 0.2, 0.048, 0.38, 0.32, 0.02);
          part(0xe5d4a6, -0.27, h + 0.032, 0, 0.28, 0.048, 0.22);
        }
      }
    }
  }
  panel(outer, trim, w / 2, rise * n - 0.06, d / 2, w + 0.38, 0.17, d + 0.48);
  if (b.template % 3 === 0) {
    for (const s of [-1, 1]) {
      hull(w / 2, rise * n + 0.42, d / 2 + s * d * 0.25, w + 0.65, 0.16, d * 0.52, s * 0.16);
      box(outer, 0x8a4732, w / 2, rise * n + 0.42, d / 2 + s * d * 0.25, w + 0.65, 0.16, d * 0.52).rotateX(s * 0.16);
    }
  } else if (b.template % 3 === 1) {
    panel(outer, trim, w * 0.8, rise * n + 0.35, d * 0.28, 2, 0.76, 2);
    for (let i = 0; i < 5; i++) panel(outer, 0x263b41, w * 0.8, rise * n + 0.9 + i * 0.25, d * 0.28, 1.56, 0.24, 1.56);
  }
  finishLot(outer,w,d,rise*n,b.template);
  const vehicle = fitStation(b.id, outer, inside, w, d, rise * n);
  if (vehicle) colliders.push(vehicle);
  const exterior = batch(outer),
    interior = batch(inside);
  exterior.material.name = interior.material.name = "Masonry";
  // Attach text after batching, preserving the lettering on the shared canvas.
  if (p.role) {
    sign(
      inside,
      p.name.toUpperCase(),
      p.role.toUpperCase(),
      w * 0.482,
      1.92,
      0.168,
      Math.min(w * 0.25, 3.76),
      0,
      p.trim,
    );
    sign(
      inside,
      p.role === "Receptionist" ? "RECEPTION" : p.role.toUpperCase(),
      p.name.toUpperCase(),
      w * 0.46,
      0.54,
      d * 0.48 + 0.404,
      1.23,
      0,
      p.trim,
    );
  }
  return { outer, inside, colliders, doors };
}
export function quarter(scene: T.Scene, physics: PhysicsWorld, d: Day, lots: readonly Plot[] = plots) {
  const templates = new Map<string, ReturnType<typeof planHouse>>();
  const houses = lots.map((b) => {
    const origin = buildingOrigin(b),
      y = elevation(b.x, b.z);
    const p = planFor(b),
      service = havenSites.has(b.id),
      tag = service ? b.id : p.id + String(b.retro);
    if (!templates.has(tag)) templates.set(tag, planHouse(b));
    const model = templates.get(tag)!;
    const base = group(scene, origin, origin.yaw, y);
    const inside = model.inside.clone();
    base.add(model.outer.clone(), inside);
    const label = sign(
      base,
      b.name.toUpperCase(),
      p.role ? p.suite.toUpperCase() : "NEW HAVEN   •   " + b.id,
      b.w / 2,
      service ? 3.46 : 2.97,
      b.d + (service ? 0.62 : 0.33),
      service ? 6.35 : Math.min(b.w * 0.58, 4),
      0,
      p.trim,
    );
    const body = physics.world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(origin.x, y, origin.z).setRotation(base.quaternion),
    );
    for (const c of model.colliders) {
      const desc = RAPIER.ColliderDesc.cuboid(c.w / 2, c.h / 2, c.depth / 2).setTranslation(c.x, c.y, c.z);
      if (c.pitch) desc.setRotation(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), c.pitch));
      physics.world.createCollider(desc, body);
    }
    const doors = model.doors.map((v) =>
      passage(
        scene,
        physics,
        d,
        { ...placed(origin, v.x, v.z), yaw: origin.yaw + v.yaw },
        v.y + y,
        v.w,
        v.h,
        parseInt(p.trim.slice(1), 16),
      ),
    );
    const desk = placed(origin, b.w * 0.46, b.d * 0.48 - 1.03);
    return {
      base,
      b,
      p,
      doors,
      inside,
      label,
      desk,
      y,
      staff: undefined as ReturnType<typeof createCitizen> | undefined,
    };
  });
  function dismiss(a: (typeof houses)[number]) {
    if (a.staff) {
      a.staff.dispose();
      scene.remove(a.staff.root);
      disposeMeshScene(a.staff.root);
      a.staff = undefined;
    }
  }
  // Separate solid capsule at each occupied desk. Staff meshes run only in neighbouring parcels.
  for (const h of houses)
    if (h.p.role)
      physics.world.createCollider(
        RAPIER.ColliderDesc.capsule(0.55, 0.28).setTranslation(h.desk.x, h.y + 0.84, h.desk.z),
      );
  function display(p: XZ, dt: number, view: number) {
    for (const h of houses) {
      const r = distance(h.b, p);
      h.base.visible = r < view + 33;
      h.inside.visible = r < 21;
      h.label.visible = r < 36;
      for (const a of h.doors) a.frame.visible = r < view + 20;
      if (h.p.role && r < 14 && !h.staff) {
        const appearance = streetIdentity(
          h.p.role + " " + h.b.id,
          parseInt(h.p.trim.slice(1), 16),
          (["headwrap", "crop", "twists", "cap"] as const)[h.b.template % 4]!,
        );
        h.staff = createCitizen(appearance, 0);
        h.staff.root.position.set(h.desk.x, h.y + 0.012, h.desk.z);
        scene.add(h.staff.root);
      }
      if (h.staff) {
        if (r > 18) dismiss(h);
        else {
          h.staff.root.rotation.y =
            distance(h.desk, p) < 4 ? Math.atan2(h.desk.x - p.x, h.desk.z - p.z) : h.b.side === 1 ? Math.PI : 0;
          h.staff.animate(dt, 0, distance(h.desk, p) < 2.5);
        }
      }
    }
  }
  return {
    houses,
    display,
    step(dt: number) {
      for (const h of houses)
        if (
          distance(h.b, d.people.charles) < 18 ||
          distance(h.b, d.people.reggie) < 18 ||
          h.doors.some((a) => a.open > 0)
        )
          for (const a of h.doors) a.update(dt);
    },
    dispose() {
      for (const h of houses) dismiss(h);
    },
  };
}
export const restrained = (p: XZ) => inBounds(home, p, 12, 8.5) || sheltered(p);
export function mindful(
  p: XZ & { y?: number },
  physics: PhysicsWorld,
  m: { x: number; z: number; jump: boolean; limit?: number },
  jogRequested = false,
) {
  const indoors = restrained(p);
  if (!indoors && !inYard(p) && !nearProperty(p, 1.3)) return;
  m.jump = false;
  const cap = indoors ? (jogRequested ? 2.65 : 1.5) : jogRequested ? 2.7 : 1.72;
  m.limit = cap;
  // Slow down in a corridor. A waist-high sweep anticipates walls and desk corners.
  const speed = Math.hypot(m.x, m.z);
  if (!speed) return;
  const dir = { x: m.x / speed, z: m.z / speed, y: 0 };
  const hit = physics.world.castShape(
    { ...p, y: (p.y ?? elevation(p.x, p.z) + 0.86) + 0.1 },
    new T.Quaternion(),
    dir,
    new RAPIER.Ball(0.265),
    0.03,
    1.06,
    false,
    RAPIER.QueryFilterFlags.ONLY_FIXED,
  );
  const limit = hit ? Math.min(cap, 0.46 + 2.05 * hit.time_of_impact) : cap;
  m.limit = limit;
  const gain = Math.min(1, limit / speed);
  m.x *= gain;
  m.z *= gain;
  m.jump = false;
}
