import {wallPlant} from "./districtRules";
import {
  foodHall,
  glazing,
  hallDepth,
  unitDepth,
  unitCentre,
  inset,
  coreZ,
} from "./floorPlan";
import { serviceRooms, slab, landing, kitchen } from "./architecture";
import { serviceLift } from "./serviceLift";
import { construction, plan, rearOffset } from "./storeys";
import * as T from "three";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { batch, cube } from "../street";
import { elevation } from "../roads";
import {
  address,
  local,
  places,
  range,
  inRoom,
  type Venue,
  type Point,
} from "./places";
import { furnish } from "./furnishing";

const up = new T.Vector3(0, 1, 0),
  rot = (r: number) => new T.Quaternion().setFromAxisAngle(up, r);
const ivory = "#f7e8d2",
  steel = "#253b45",
  gold = "#da9d52";
export function interiors(scene: T.Scene, physics: PhysicsWorld) {
  const blocks = new Map<
    number,
    {
      x: number;
      z: number;
      group: T.Group;
      b: ReturnType<typeof batch>;
      windows: ReturnType<typeof batch>;
    }
  >();
  const glow = new T.MeshLambertMaterial({
    emissive: "#f7a152",
    emissiveIntensity: 0,
  });
  const glass = new T.MeshPhongMaterial({
    color: "#72b6c4",
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  });
  const pane = new T.Mesh(cube, glass);
  const apron = new T.MeshLambertMaterial({ color: "#c0a98e" });
  const proxies = new Map<Venue, T.Group>();
  for (const p of places) {
    const x = Math.floor(p.x / 108) * 108 + 54,
      z = Math.floor(p.z / 108) * 108 + 54,
      id = x * 10000 + z;
    let block = blocks.get(id);
    if (!block) {
      const group = new T.Group();
      block = { x, z, group, b: batch(group), windows: batch(group) };
      blocks.set(id, block);
      scene.add(group);
    }
    const { b, windows } = block,
      { add } = b,
      { w, l, r, floor, accent, h } = p,
      f = l / 2;
    const dx = rearOffset(p);
    const residence = p.code.startsWith("WI-H-");
    b.set(p.x, p.z, r, false, floor);
    windows.set(p.x, p.z, r, false, floor);
    b.set(p.x,p.z,r+Math.PI,false,floor);
    wallPlant(b,"west",p.seed,w/2,f,p.category);
    b.set(p.x,p.z,r,false,floor);
    add(0, -0.88, 0, w, 1.76, l, "#9c8d78");
    for (const side of [-1, 1])
      add(
        side * (w / 4 + 0.55) + dx / 2,
        1.55,
        -f + 0.08,
        w / 2 - 1.1 - side * dx,
        3.1,
        0.16,
        ivory,
      );
    add(dx, 2.81, -f + 0.08, 2.2, 0.58, 0.16, accent);
    if (inset(p)) slab(p, 3.19, (...a) => add(...a, ivory));
    else add(0, 3.19, 0, w + 0.48, 0.24, l + 0.47, ivory);
    for (const s of [-1, 1]) {
      add(s * (w / 2 - 0.08), 1.55, 0, 0.16, 3.1, l, ivory);
      const span = w / 2 - 1.34,
        c = s * (1.34 + span / 2);
      add(c, 0.45, f - 0.08, span, 0.9, 0.16, p.paint);
      add(c, 2.84, f - 0.08, span, 0.52, 0.16, p.paint);
      for (const t of [-1, 0, 1])
        add(c + t * (span / 2 - 0.1), 1.72, f - 0.08, 0.17, 1.7, 0.17, steel);
      add(c, 0.51, f + 0.12, span, 0.095, 0.41, accent);
      add(s * 1.38, 1.54, f + 0.04, 0.14, 3.08, 0.31, steel);
      add(c, 2.84, f + 0.37, span, 0.14, 1.04, accent);
    }
    add(0, 2.93, f, 2.69, 0.32, 0.2, steel);
    add(0, 3.22, f + 0.57, 7.18, 0.86, 1.41, accent);
    windows.add(0, 2.785, f + 0.82, 6.73, 0.074, 0.62, "#f7dbb2");
    add(0, 3.69, f + 0.58, 7.29, 0.09, 1.49, gold);
    if (h > 3.31) {
      const proxy = new T.Group();
      block.group.add(proxy);
      proxies.set(p, proxy);
      const shell = batch(proxy);
      shell.set(p.x, p.z, r, false, floor);
      shell.add(0, (h + 3.31) / 2, 0, w, h - 3.31, l, p.paint);
      for (let y = 4.98; y < h; y += 3.3) {
        shell.add(0, y, 0, w + 0.06, 1.6, l + 0.06, glazing(p).color);
        shell.add(0, y - 1.6, 0, w + 0.3, 0.17, l + 0.3, accent);
        for (const side of [-1, 1]) {
          for (let i = -2; i <= 2; i++)
            shell.add(w * 0.19 * i, y, f * side, 0.24, 2, 0.19, ivory);
          if (residence)
            shell.add(
              side * w * 0.25,
              y - 1.6,
              f + 1.1,
              w * 0.48,
              0.18,
              2.4,
              ivory,
            );
        }
      }
      shell.finish();
    }
    if (h < 3.31) add(0, h + 0.21, 0, w + 0.52, 0.41, l + 0.52, accent);
    if (p.category === "Emergency") {
      add(-w * 0.27, h + 1.03, 0, 4.15, 1.63, 5.42, ivory);
      add(-w * 0.27, h + 1.89, 0, 4.41, 0.17, 5.76, accent);
      if (p.kind === "hospital") {
        add(0, h + 1, f, 0.46, 2.3, 0.32, accent);
        add(0, h + 1, f, 2.3, 0.46, 0.32, accent);
      }
      if (p.kind === "fire")
        for (const s of [-1, 1]) {
          add(s * w * 0.26, 1.45, f + 0.24, 5.14, 2.9, 0.18, steel);
          for (let i = 0; i < 10; i++)
            add(
              s * w * 0.26,
              0.13 + 0.27 * i,
              f + 0.37,
              4.98,
              0.247,
              0.08,
              i === 6 ? steel : "#afbbb6",
            );
        }
    }
  }
  for (const { b, windows, group } of blocks.values()) {
    b.finish();
    const start = group.children.length;
    windows.finish();
    for (const m of group.children.slice(start))
      if (m instanceof T.InstancedMesh) m.material = glow;
  }
  const openPanes = new Map<Venue, number[]>();
  function open(p: Venue) {
    const room = new T.Group(),
      b = batch(room),
      f = p.l / 2;
    room.position.set(p.x, p.floor, p.z);
    room.rotation.y = p.r;
    room.name = p.code;
    scene.add(room);
    const bodies: ReturnType<PhysicsWorld["addBox"]>[] = [];
    const solid = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      q = rot(p.r),
    ) => {
      const body = physics.addBox(
        { ...address(p, x, z), y: p.floor + y },
        { x: w, y: h, z: d },
        q,
      );
      bodies.push(body);
      return body;
    };
    solid(0, -0.89, 0, p.w, 1.78, p.l);
    const shift = inset(p),
      core = coreZ(p);
    if (shift) slab(p, 3.19, solid);
    else solid(0, 3.19, 0, p.w, 0.24, p.l);
    const dx = rearOffset(p);
    const build = construction(room, b, solid, p.r, glazing(p)),
      floors = plan(p),
      w = p.w;
    const { wall } = build;
    const service =
      floors.length >= 3
        ? serviceLift(p, scene, physics, floors.length, bodies)
        : undefined;
    if (service) services.add(service);
    const proxy = proxies.get(p);
    if (proxy) proxy.visible = false;
    for (const side of [-1, 1])
      solid(
        side * (w / 4 + 0.55) + dx / 2,
        1.55,
        -f + 0.08,
        w / 2 - 1.1 - side * dx,
        3.1,
        0.16,
      );
    build.door(dx, 0, -f, "Rear");
    if (foodHall(p)) kitchen(p, b, build);
    else serviceRooms(p, b, build);
    if (shift) {
      for (const level of floors) landing(p, b, build, level.y);
      // Cover the roof arrival and separate the roof door from the rear exit.
      wall(0.6, p.h + 3.06, core - 1.85, 12.32, 0.18, 3.8, ivory);
      wall(0.6, p.h + 1.5, -f + 0.08, 12.32, 3, 0.16, p.paint);
      if (!service) wall(-1.31, p.h + 1.5, core - 1.84, 0.14, 3, 3.68, p.paint);
      wall(6.7, p.h + 1.5, core - 1.84, 0.16, 3, 3.68, p.paint);
      for (const side of [-1, 1])
        wall(0.6 + side * 3.57, p.h + 1.5, core + 0.04, 5.14, 3, 0.12, p.paint);
      wall(0.6, p.h + 2.69, core, 2, 0.62, 0.12, ivory);
      build.door(0.6, p.h, core, "ROOF");
    }
    if (floors.length > 1) {
      build.stair(dx, core, 0, floors.length, 3.3);
      for (const [i, level] of floors.entries()) {
        if (!i) continue;
        const y = level.y;
        slab(p, y + 3.18, (...a) => wall(...a, ivory));
        for (const side of [-1, 1]) {
          b.add(
            0,
            y + 0.034,
            core + hallDepth(p) / 2 + side * 0.77,
            w - 0.4,
            0.01,
            0.04,
            gold,
          );
          b.add(
            side * w * 0.25,
            y + 2.99,
            core + hallDepth(p) / 2,
            1.79,
            0.09,
            0.52,
            steel,
          );
          b.add(
            side * w * 0.25,
            y + 2.94,
            core + hallDepth(p) / 2,
            1.7,
            0.03,
            0.44,
            "#fff2cb",
          );
        }
        b.add(
          0,
          y + 0.016,
          core + hallDepth(p) / 2,
          w - 0.4,
          0.025,
          1.72,
          p.accent,
        );
        wall(0, y + 1.53, -f + 0.08, 2.2, 3.06, 0.16, p.paint);
        wall(
          0,
          y + 1.53,
          unitCentre(p),
          0.16,
          3.06,
          p.l - hallDepth(p) - shift,
          ivory,
        );
        for (const unit of level.units) {
          const x = (unit.side * w) / 4;
          wall(
            unit.side * (w / 2 - 0.08),
            y + 1.53,
            0,
            0.16,
            3.06,
            p.l,
            p.paint,
          );
          wall(
            unit.side * (w / 4 + 0.55) + dx / 2,
            y + 1.53,
            -f + 0.08,
            w / 2 - 1.1 - unit.side * dx,
            3.06,
            0.16,
            p.paint,
          );
          for (const t of [-1, 1])
            wall(
              x + t * (w / 8 + 0.48),
              y + 1.53,
              core + hallDepth(p),
              w / 4 - 0.96,
              3.06,
              0.16,
              ivory,
            );
          wall(x, y + 2.7, core + hallDepth(p), 1.92, 0.72, 0.16, p.accent);
          build.door(x, y, core + hallDepth(p), String(unit.number));
          b.set(x, core + hallDepth(p) - 0.12, Math.PI, false, y);
          b.sign(
            (level.sleep ? unit.use : unit.layout) + " " + unit.number,
            0,
            2.68,
            0,
            2.8,
            0.46,
            p.accent,
          );
          b.set(0, 0, 0, false, 0);
          build.windowBay(x, y, f, w / 2, 1, level.sleep);
          build.suite(
            x,
            y,
            unitCentre(p),
            w / 2,
            unitDepth(p),
            (p.seed + i + unit.side) % 3 ? p.accent : "#b35534",
            level.sleep,
            unit.layout,
            1,
            unit.use === "Flat",
          );
        }
      }
      const top = floors.length * 3.3;

      for (const side of [-1, 1]) {
        wall(side * (w / 2 - 0.09), top + 0.53, 0, 0.18, 1.06, p.l, p.accent);
        wall(
          side * (w / 4 + 0.55) + dx / 2,
          top + 0.53,
          -f,
          w / 2 - 1.1 - side * dx,
          1.06,
          0.15,
          p.accent,
        );
      }
      wall(0, top + 0.53, f, w, 1.06, 0.15, p.accent);
    }
    const end = address(p, 0, f + 5.2),
      drop = p.floor - elevation(end.x, end.z) + 0.15;
    const tilt = Math.atan2(drop, 5.2),
      len = Math.hypot(5.2, drop);
    const ramp = new T.Mesh(cube, apron);
    ramp.receiveShadow = true;
    ramp.scale.set(3.34, 0.24, len + 0.08);
    ramp.rotation.x = tilt;
    ramp.position.set(0, -drop / 2 - 0.12, f + 2.6);
    room.add(ramp);
    solid(
      0,
      ramp.position.y,
      ramp.position.z,
      3.34,
      0.24,
      len + 0.08,
      rot(p.r).multiply(ramp.quaternion),
    );
    b.set(0, 0, 0, false, 0);
    b.sign(p.name, 0, 3.22, f + 1.29, 6.93, 0.86, p.accent);
    const leaves = [-1, 1].map((s) => {
      solid(s * (p.w / 2 - 0.08), 1.55, 0, 0.16, 3.1, p.l);
      const span = p.w / 2 - 1.34;
      const center = s * (1.34 + span / 2);
      if (p.kind === "fire") {
        solid(center, 1.55, f - 0.08, span, 3.1, 0.18);
      } else {
        solid(center, 0.45, f - 0.08, span, 0.9, 0.16);
        solid(center, 2.84, f - 0.08, span, 0.52, 0.16);
        solid(center, 1.73, f - 0.08, 0.17, 1.7, 0.17);
        for (const t of [-1, 1])
          build.slidingPair(
            center + (t * span) / 4,
            1.74,
            f - 0.08,
            span / 2 - 0.17,
          );
      }
      const hinge = new T.Group(),
        door = batch(hinge);
      hinge.position.set(s * 1.31, 0, f);
      room.add(hinge);
      door.set(0, 0, 0, false, 0);
      for (const a of [0, 1])
        door.add(-a * s * 1.26, 1.37, 0, 0.065, 2.74, 0.09, steel);
      for (const y of [0.08, 2.69])
        door.add(-s * 0.65, y, 0, 1.3, 0.12, 0.09, steel);
      door.add(-s * 1.1, 1.21, 0, 0.047, 0.67, 0.24, gold);
      const window = pane.clone();
      window.scale.set(1.26, 2.58, 0.03);
      window.position.set(-s * 0.65, 1.36, 0);
      hinge.add(window);
      door.finish();
      return { s, hinge, body: solid(s * 0.66, 1.37, f, 1.3, 2.74, 0.09) };
    });
    build.glazing();
    const saved = openPanes.get(p);
    if (saved) build.restore(saved);
    b.finish();
    furnish(room, p, solid);
    let angle = 0;
    return {
      windowControl: build.windowControl,
      update(
        q: Point & { y?: number },
        dt: number,
        people: (Point & { y: number })[],
      ) {
        const a = local(p, q);
        const nearby = people
          .filter((b) => range(b, p) < p.w + p.l)
          .map((b) => {
            const v = local(p, b);
            return new T.Vector3(v.x, b.y - p.floor + 1, v.z);
          });
        build.update(
          new T.Vector3(a.x, (q.y ?? p.floor) - p.floor, a.z),
          dt,
          nearby,
        );
        const active =
          nearby.some(
            (b) => b.y < 3 && Math.abs(b.x) < 2.55 && Math.abs(b.z - f) < 3.45,
          ) ||
          ((q.y ?? p.floor) < p.floor + 3 &&
            Math.abs(a.x) < 2.55 &&
            Math.abs(a.z - f) < 3.45);
        if (!active && !angle) return;
        angle = T.MathUtils.clamp(
          angle + (active ? 4.4 : -2.5) * dt,
          0,
          Math.PI / 2,
        );
        for (const { s, hinge, body } of leaves) {
          hinge.rotation.y = -s * angle;
          const pos = address(
            p,
            s * (1.31 - 0.65 * Math.cos(angle)),
            f - 0.65 * Math.sin(angle),
          );
          body.setTranslation({ ...pos, y: p.floor + 1.37 }, true);
          body.setRotation(rot(p.r - s * angle), true);
        }
      },
      close() {
        const opened = build.opened();
        if (opened.length) openPanes.set(p, opened);
        else openPanes.delete(p);
        for (const body of bodies) physics.world.removeRigidBody(body);
        if (service) {
          services.delete(service);
          scene.remove(service.root);
          service.root.traverse(disposePart);
        }
        if (proxy) proxy.visible = true;
        scene.remove(room);
        room.traverse(disposePart);
        function disposePart(o: T.Object3D) {
          if (o instanceof T.InstancedMesh) o.dispose();
          else if (o instanceof T.Mesh && o.material.map) {
            o.material.map.dispose();
            o.material.dispose();
            o.geometry.dispose();
          }
        }
      },
    };
  }
  const services = new Set<ReturnType<typeof serviceLift>>();
  const loaded = new Map<Venue, ReturnType<typeof open>>();
  const lights = [-1, 1].map(() => new T.PointLight(0xffdeb0, 0, 14, 1.45));
  scene.add(...lights);
  let anchor: Point = { x: Infinity, z: Infinity };
  return {
    services,
    covered(q: Point & { y?: number }) {
      for (const p of loaded.keys())
        if (inRoom(p, q) && (q.y ?? p.floor) < p.floor + p.h - 0.05)
          return true;
      return false;
    },
    get windowControl() {
      for (const room of loaded.values())
        if (room.windowControl.label) return room.windowControl;
      return undefined;
    },
    update(
      q: Point & { y?: number },
      dt: number,
      night: number,
      people: (Point & { y: number })[] = [],
    ) {
      glow.emissiveIntensity = night * 0.76;
      if (range(anchor, q) > 5) {
        anchor = { x: q.x, z: q.z };
        for (const t of blocks.values()) t.group.visible = range(t, q) < 342;
        for (const [p, v] of loaded)
          if (range(p, q) > 62) {
            v.close();
            loaded.delete(p);
          }
        for (const p of places)
          if (range(p, q) < 49 && !loaded.has(p)) loaded.set(p, open(p));
      }
      let inside: Venue | undefined, near: Venue | undefined;
      for (const [p, v] of loaded) {
        v.update(q, dt, people);
        if (inRoom(p, q) && (q.y ?? p.floor) < p.floor + p.h - 0.05) inside = p;
        if (range(p.door, q) < 9) near = p;
      }
      const active = inside ?? near;
      for (const [i, l] of lights.entries()) {
        l.intensity = active ? 14 : 0;
        if (!active) continue;
        const pos = address(active, (i ? 1 : -1) * active.w * 0.18, 0);
        l.color.set(
          active.category === "Care" || active.category === "Emergency"
            ? "#e6faff"
            : "#ffdfae",
        );
        l.position.set(
          pos.x,
          active.floor +
            Math.max(
              0,
              Math.floor(((q.y ?? active.floor) - active.floor) / 3.3),
            ) *
              3.3 +
            2.78,
          pos.z,
        );
      }
      return { inside, near };
    },
    dispose() {
      for (const v of loaded.values()) v.close();
      loaded.clear();
      glass.dispose();
      apron.dispose();
      glow.dispose();
    },
  };
}
