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
    const residence=p.code.startsWith("WI-H-");
    b.set(p.x, p.z, r, false, floor);
    windows.set(p.x, p.z, r, false, floor);
    add(0, -0.88, 0, w, 1.76, l, "#9c8d78");
    add(0, 1.55, -f + 0.08, w, 3.1, 0.16, ivory);
    add(0, 3.19, 0, w + 0.48, 0.24, l + 0.47, ivory);
    for (const s of [-1, 1]) {
      add(s * (w / 2 - 0.08), 1.55, 0, 0.16, 3.1, l, ivory);
      const span = w / 2 - 1.34,
        c = s * (1.34 + span / 2);
      add(c, 1.55, f - 0.08, span, 3.1, 0.16, p.paint);
      if(residence){
        add(c,1.76,f+.07,2.35,1.55,.14,ivory);
        add(c,1.76,f+.16,2.06,1.28,.09,"#365669");
        add(c,1.76,f+.23,.075,1.35,.07,ivory);
        add(c,1.76,f+.23,2.1,.07,.07,ivory);
        add(c,1.04,f+.2,2.5,.13,.45,accent);
      }else{
        add(c, 1.55, f + 0.015, span - 0.65, 1.99, 0.08, "#385b67");
        for (let j = 0; j < 5; j++)
          add(c + ((j - 2) * span) / 5, 1.55, f + 0.09, 0.09, 2.08, 0.17, steel);
      }
      if (p.kind !== "fire" && !residence) {
        // Backlit clerestory panels remain readable from the road.
        windows.add(c, 2.29, f + 0.07, span - 0.82, 0.34, 0.038, "#425966");
        for (const offset of [-1, 1])
          windows.add(
            c + offset * span * 0.282,
            1.25,
            f + 0.07,
            span * 0.135,
            1.22,
            0.04,
            "#374c56",
          );
      }
      add(c, 0.51, f + 0.12, span, 0.095, 0.41, accent);
      add(s * 1.38, 1.54, f + 0.04, 0.14, 3.08, 0.31, steel);
      add(c, 2.84, f + 0.37, span, 0.14, 1.04, accent);
    }
    add(0, 2.93, f, 2.69, 0.32, 0.2, steel);
    add(0, 3.22, f + 0.57, 7.18, 0.86, 1.41, accent);
    windows.add(0, 2.785, f + 0.82, 6.73, 0.074, 0.62, "#f7dbb2");
    add(0, 3.69, f + 0.58, 7.29, 0.09, 1.49, gold);
    if (h > 3.31) {
      add(0, (h + 3.31) / 2, 0, w, h - 3.31, l, p.paint);
      const cols = Math.floor(w / 3);
      for (let y = 4.98; y < h; y += 3.3) {
        if(residence){
          for(let i=0;i<cols;i++){
            const dx=w*((i+.5)/cols-.5);
            add(dx,y,f+.08,1.85,1.58,.12,ivory);
            windows.add(dx,y,f+.17,1.64,1.34,.09,"#415f6a");
            add(dx,y,f+.24,.08,1.38,.08,ivory);
            add(dx,y-.85,f+.26,2.12,.14,.55,accent);
          }
          for(const side of [-1,1]){
            const x=w*.25*side;
            add(x,y-.86,f+.64,2.9,.19,1.43,ivory);
            add(x,y-.43,f+1.26,2.9,.09,.11,accent);
            for(let k=-3;k<=3;k++)add(x+k*.42,y-.64,f+1.26,.045,.47,.052,steel);
            add(x,y+.84,f+.44,2.95,.13,1.04,accent);
          }
        }else add(0, y, 0, w + 0.12, 1.56, l + 0.12, "#345564");
        add(0, y - 0.86, 0, w + 0.48, 0.16, l + 0.48, ivory);
        for (let i = 0; i < cols; i++) {
          const dx = w * ((i + 0.5) / cols - 0.5);
          add(dx, y, f + 0.085, 0.23, 1.63, 0.22, p.paint);
          if ((i + p.seed + Math.floor(y * 3)) % 3 === 0)
            windows.add(
              dx + (w / cols) * 0.42,
              y,
              f + 0.09,
              (w / cols) * 0.65,
              1.41,
              0.06,
              "#45616c",
            );
        }
      }
      for (let y = 4.98; y < h; y += 3.3) {
        for (const s of [-1, 1]) {
          const dz = (((p.seed + Math.floor(y)) % 5) - 2) * l * 0.139;
          windows.add(s * (w / 2 + 0.081), y, dz, 0.06, 1.32, 1.75, "#415664");
        }
      }
      for (const s of [-1, 1])
        add(
          s * (w / 2 - 0.28),
          (h + 3.32) / 2,
          f + 0.15,
          0.49,
          h - 3.32,
          0.55,
          accent,
        );
    }
    add(0, h + 0.21, 0, w + 0.52, 0.41, l + 0.52, accent);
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
    solid(0, 3.19, 0, p.w, 0.24, p.l);
    solid(0, 1.55, -f + 0.08, p.w, 3.1, 0.16);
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
      solid(s * (1.34 + span / 2), 1.55, f - 0.08, span, 3.1, 0.18);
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
    furnish(room, p, solid);
    let angle = 0;
    return {
      update(q: Point, dt: number) {
        const a = local(p, q);
        const active = Math.abs(a.x) < 2.55 && Math.abs(a.z - f) < 3.45;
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
        for (const body of bodies) physics.world.removeRigidBody(body);
        scene.remove(room);
        room.traverse((o) => {
          if (o instanceof T.InstancedMesh) o.dispose();
          else if (o instanceof T.Mesh && o.material.map) {
            o.material.map.dispose();
            o.material.dispose();
            o.geometry.dispose();
          }
        });
      },
    };
  }
  const loaded = new Map<Venue, ReturnType<typeof open>>();
  const lights = [-1, 1].map(() => new T.PointLight(0xffdeb0, 0, 14, 1.45));
  scene.add(...lights);
  let anchor: Point = { x: Infinity, z: Infinity };
  return {
    update(q: Point, dt: number, night: number) {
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
        v.update(q, dt);
        if (inRoom(p, q)) inside = p;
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
        l.position.set(pos.x, active.floor + 2.78, pos.z);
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
