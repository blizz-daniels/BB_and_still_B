import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { batch, pole, cube, stone } from "../street";
import {
  sweep,
  Contacts,
  type Planar,
  type Chassis,
} from "../../physics/impact";
import { solve } from "./contact";
const V = T.Vector3,
  Q = T.Quaternion,
  up = new V(0, 1, 0),
  down = new V(0, -1, 0);
const dist = (a: Planar, b: Planar) => Math.hypot(a.x - b.x, a.z - b.z);
// Base release is measured in normal impulse (N s). Zero means free from spawn.
function profile(
  material: string,
  kg: number,
  release = 0,
  friction = 0.66,
  bounce = 0.05,
  damping = 1.25,
  lift = false,
) {
  return { material, kg, release, friction, bounce, damping, lift };
}
export const fixtures = {
  lamp: profile("steel", 102, 5550),
  sign: profile("steel", 22, 1450),
  roof: profile("sheet", 22, 640),
  support: profile("wood", 10, 690),
  table: profile("timber", 18),
  chair: profile("plastic", 3.4),
  crate: profile("wood", 7, 0, 0.7, 0.04, 1.3, true),
  bottle: profile("plastic", 0.55, 0, 0.36, 0.15, 0.65, true),
  cone: profile("rubber", 1.9, 0, 0.73, 0.09, 0.9, true),
  box: profile("cardboard", 2.2, 0, 0.58, 0.08, 1.4, true),
  fruit: profile("produce", 0.42, 0, 0.49, 0.14, 0.95, true),
  bin: profile("plastic", 5),
  umbrella: profile("canvas", 9, 340),
  parked: profile("braked", 1390, 2450, 0.95, 0.02, 3.9),
  fence: profile("wood", 26, 1350),
};
type Kind = keyof typeof fixtures;
type Shape = [number, number, number, number?, number?, number?];
type Piece = {
  kind: Kind;
  node: T.Object3D;
  shapes: Shape[];
  origin: T.Vector3;
  q: T.Quaternion;
  broken: boolean;
  body?: R.RigidBody;
  damage: number;
  roof?: Piece;
  bend: number;
  lens?: T.MeshBasicMaterial;
};
export function physicalStreet(scene: T.Scene, physics: PhysicsWorld) {
  const pieces: Piece[] = [],
    active = new Set<Piece>(),
    world = physics.world,
    pairs = new Contacts();
  const markets = new Map<number, Piece>();
  const tiles = new Map<string, Piece[]>();
  let held: Piece | undefined,
    reach = 0,
    placing = false;
  const initial = new V();
  const tile = (x: number, z: number) =>
    Math.floor(x / 40) + ":" + Math.floor(z / 40);
  function register(kind: Kind, node: T.Object3D, shapes: Shape[]) {
    const p: Piece = {
      kind,
      node,
      shapes,
      origin: node.position.clone(),
      q: node.quaternion.clone(),
      broken: false,
      damage: 0,
      bend: 0,
    };
    pieces.push(p);
    const key = tile(node.position.x, node.position.z);
    if (!tiles.has(key)) tiles.set(key, []);
    tiles.get(key)!.push(p);
    return p;
  }
  function install(marker: T.Object3D) {
    const { height, side, label, tint, market, sign } = marker.userData.fixture;
    const base = marker.getWorldPosition(new V()),
      rotation = marker.getWorldQuaternion(new Q()).normalize();
    rotation.setFromAxisAngle(
      up,
      new T.Euler().setFromQuaternion(rotation, "YXZ").y,
    );
    const at = (x: number, y: number, z: number) =>
      new V(x, y, z).applyQuaternion(rotation).add(base);
    function build(
      k: Kind,
      x: number,
      y: number,
      z: number,
      shapes: Shape[],
      draw: (b: ReturnType<typeof batch>) => void,
    ) {
      const g = new T.Group();
      g.position.copy(at(x, y, z));
      g.quaternion.copy(rotation);
      const b = batch(g);
      draw(b);
      b.finish();
      scene.add(g);
      g.visible = false;
      return register(k, g, shapes);
    }
    if (height || sign) {
      const h = height || 2.94,
        w = height > 7 ? 2.82 : 1.29,
        arm = -side * w;
      const post = build(
        sign ? "sign" : "lamp",
        0,
        0,
        0,
        [
          [0.14, h, 0.14, 0, h / 2, 0],
          sign
            ? [1.11, 0.52, 0.12, 0, h - 0.42, 0]
            : [w + 0.32, 0.16, 0.25, arm / 2, h - 0.15, 0],
        ],
        (b) => {
          b.add(0, h / 2, 0, 0.14, h, 0.14, "#354346", pole);
          b.add(0, 0.17, 0, 0.24, 0.35, 0.24, "#2a393b", pole);
          if (sign) b.sign("WALK", 0, h - 0.42, 0.08, 1.12, 0.51, "#205973");
          else b.add(arm / 2, h - 0.15, 0, w + 0.32, 0.13, 0.17, "#344246");
        },
      );
      if (!sign) {
        const lens = new T.Mesh(
          cube,
          new T.MeshBasicMaterial({ color: 0xfff3d3 }),
        );
        lens.position.set(arm, h - 0.26, 0);
        lens.scale.set(0.79, 0.12, 0.32);
        post.node.add(lens);
        post.lens = lens.material;
      }
      return;
    }
    const roof = build(
      "roof",
      0,
      2.54,
      0.29,
      [
        [3.27, 0.16, 2.54],
        [3.17, 0.44, 0.09, 0, -0.32, 1.32],
      ],
      (b) => {
        for (let i = -5; i <= 5; i++) {
          const c = i % 2 ? tint : "#ffedbb";
          b.add(i * 0.296, 0, 0, 0.302, 0.14, 2.55, c);
          b.add(i * 0.296, -0.14, 1.26, 0.3, 0.22, 0.12, c);
        }
        b.sign(label, 0, -0.34, 1.34, 3.17, 0.44, tint);
      },
    );
    if (market !== undefined) markets.set(market, roof);
    for (const x of [-1.36, 1.36]) {
      const post = build("support", x, 1.22, 0.35, [[0.108, 2.44, 0.11]], (b) =>
        b.add(0, 0, 0, 0.108, 2.44, 0.11, "#85532d"),
      );
      post.roof = roof;
    }
    const legs = (w: number, h: number, d: number): Shape[] =>
      [-1, 1].flatMap((s) =>
        [-1, 1].map(
          (t) => [0.068, h, 0.068, s * w, -h / 2 - 0.047, t * d] as Shape,
        ),
      );
    const furniture = (
      kind: "table" | "chair",
      x: number,
      y: number,
      z: number,
      shapes: Shape[],
    ) =>
      build(kind, x, y, z, shapes, (b) => {
        for (const [w, h, d, x = 0, y = 0, z = 0] of shapes)
          b.add(x, y, z, w, h, d, kind === "table" ? "#ad6437" : "#197d80");
        if (kind === "table") b.add(0, -0.19, 0.423, 2.34, 0.26, 0.06, tint);
      });
    furniture("table", 0, 0.86, 0.86, [
      [2.46, 0.1, 0.88],
      ...legs(1.06, 0.8, 0.34),
    ]);
    // Keep the centre of the sales counter clear for payments and bags.
    for (const x of market===undefined ? [-.78,0,.78] : [-.78,.78]) {
      build("crate", x, 1.02, 0.82, [[0.69, 0.21, 0.59]], (b) => {
        b.add(0, 0, 0, 0.69, 0.21, 0.59, "#906134");
        for (const i of [-1, 1])
          b.add(0, i * 0.071, 0.299, 0.7, 0.038, 0.028, "#dca368");
        for (const i of [-1, 0, 1])
          for (const j of [-1, 1])
            b.add(
              i * 0.2,
              0.142,
              j * 0.135,
              0.214,
              0.2,
              0.21,
              i > 0 ? "#96ac38" : "#f4aa2a",
              stone,
            );
      });
    }
    if (market === undefined) return;
    furniture("chair", 2, 0.48, 0.53, [
      [0.47, 0.085, 0.47],
      [0.47, 0.5, 0.075, 0, 0.27, -0.21],
      ...legs(0.18, 0.43, 0.18),
    ]);
    build("bottle", 1.09, 1.082, 1.208, [[0.102, 0.32, 0.102]], (b) => {
      b.add(0, -0.03, 0, 0.107, 0.25, 0.107, "#55b5bf", pole);
      b.add(0, 0.122, 0, 0.058, 0.081, 0.058, "#205785", pole);
    });
    build("box", -1.95, 0.24, 1.03, [[0.61, 0.47, 0.46]], (b) => {
      b.add(0, 0, 0, 0.61, 0.47, 0.46, "#c4975e");
      b.add(0, 0, 0, 0.098, 0.474, 0.47, "#f1c78d");
    });
    build("bin", -2.78, 0.41, 0.38, [[0.54, 0.8, 0.54]], (b) => {
      b.add(0, 0, 0, 0.54, 0.8, 0.54, "#236854", pole);
      b.add(0, 0.36, 0, 0.58, 0.105, 0.58, "#193f3f", pole);
    });
    build(
      "cone",
      2.92,
      0.24,
      1.64,
      [
        [0.35, 0.07, 0.35, 0, -0.195, 0],
        [0.17, 0.42, 0.17],
      ],
      (b) => {
        b.add(0, -0.195, 0, 0.35, 0.07, 0.35, "#312e32");
        for (let i = 0; i < 6; i++)
          b.add(
            0,
            -0.13 + i * 0.067,
            0,
            0.235 - 0.033 * i,
            0.076,
            0.235 - 0.033 * i,
            i === 3 ? "#fff6d7" : "#ee5c21",
            pole,
          );
      },
    );
    build("fruit", -.78, 1.33, 0.82, [[0.22, 0.22, 0.22]], (b) =>
      b.add(0, 0, 0, 0.22, 0.22, 0.22, "#f29024", stone),
    );
    if (market % 2 === 1) {
      build(
        "umbrella",
        2.86,
        1.13,
        -0.45,
        [
          [0.08, 2.26, 0.08],
          [2.1, 0.21, 2.1, 0, 1.08, 0],
        ],
        (b) => {
          b.add(0, 0, 0, 0.08, 2.26, 0.08, "#bb966e", pole);
          b.add(0, 1.08, 0, 2.1, 0.21, 2.1, tint, stone);
        },
      );
      build("fence", -2.64, 0.54, -0.72, [[2.24, 1.05, 0.12]], (b) => {
        for (const i of [-1, 1])
          b.add(i * 0.97, 0, 0, 0.12, 1.08, 0.12, "#79402a");
        for (let i = -1; i <= 1; i++)
          b.add(0, i * 0.27, 0.03, 2.24, 0.19, 0.1, "#b27742");
      });
    }
  }
  const markers: T.Object3D[] = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (o.userData.fixture || o.userData.parkedPhysics) markers.push(o);
  });
  for (const o of markers) {
    if (o.userData.fixture) {
      install(o);
      continue;
    }
    if (!(o instanceof T.Mesh)) continue;
    scene.attach(o);
    o.geometry.computeBoundingBox();
    const bounds = o.geometry.boundingBox!,
      d = bounds.getSize(new V()).multiply(o.scale),
      c = bounds.getCenter(new V()).multiply(o.scale);
    register("parked", o, [
      [d.x * 0.93, d.y * 0.92, d.z * 0.96, c.x, c.y, c.z],
    ]);
  }
  function activate(p: Piece) {
    const f = fixtures[p.kind],
      node = p.node,
      dynamic = !f.release || p.broken;
    const desc = dynamic ? R.RigidBodyDesc.dynamic() : R.RigidBodyDesc.fixed();
    const { x, y, z } = node.position;
    const body = (p.body = world.createRigidBody(
      desc
        .setTranslation(x, y, z)
        .setRotation(node.quaternion)
        .setAngularDamping(f.damping)
        .setLinearDamping(p.kind === "parked" ? 3.4 : 0.35)
        .setCcdEnabled(true),
    ));
    const total = p.shapes.reduce((v, [w, h, d]) => v + w * h * d, 0);
    for (const [w, h, d, x = 0, y = 0, z = 0] of p.shapes) {
      const collider =
        p.kind === "fruit"
          ? R.ColliderDesc.ball(0.11)
          : p.kind === "bottle" || p.kind === "bin"
            ? R.ColliderDesc.cylinder(h / 2, w / 2)
            : R.ColliderDesc.cuboid(w / 2, h / 2, d / 2);
      world.createCollider(
        collider
          .setTranslation(x, y, z)
          .setMass((f.kg * w * h * d) / total)
          .setFriction(f.friction)
          .setRestitution(f.bounce),
        body,
      );
    }
    active.add(p);
  }
  function detach(p: Piece, n: Planar, speed: number) {
    if (p.broken) return;
    if (!p.body) activate(p);
    const b = p.body!;
    p.broken = true;
    p.bend = 0;
    b.setBodyType(R.RigidBodyType.Dynamic, true);
    if (p.lens) p.lens.color.set(0x35383c);
    const pole = p.kind === "lamp" || p.kind === "sign";
    const k = Math.min(
      5,
      speed * (p.kind === "parked" ? 0.115 : pole ? 0.17 : 0.31),
    );
    b.setLinvel({ x: n.x * k, y: 0, z: n.z * k }, true);
    if (p.kind !== "parked") {
      const spin = pole ? Math.min(1.55, speed * 0.125) : 0.58;
      b.setAngvel({ x: n.z * spin, y: 0, z: -n.x * spin }, true);
    }
    if (p.roof) detach(p.roof, n, speed * 0.5);
  }
  let center = new V(Infinity, 0, 0);
  function refresh(focus: Planar) {
    if (dist(focus, center) < 6) return;
    center.set(focus.x, 0, focus.z);
    for (const p of pieces)
      p.node.visible =
        dist(focus, p.node.position) < (p.kind === "lamp" ? 190 : 115);
    for (const p of active)
      if (p !== held && dist(focus, p.node.position) > 52) {
        world.removeRigidBody(p.body!);
        p.body = undefined;
        active.delete(p);
        if (p.node.position.y < p.origin.y - 6) p.node.position.copy(p.origin);
        if (dist(p.node.position, p.origin) > 5) {
          const key = tile(p.node.position.x, p.node.position.z);
          if (!tiles.has(key)) tiles.set(key, []);
          if (!tiles.get(key)!.includes(p)) tiles.get(key)!.push(p);
        }
      }
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const p of tiles.get(tile(focus.x + i * 40, focus.z + j * 40)) ??
          [])
          if (!p.body && dist(focus, p.node.position) < 39) activate(p);
  }
  function step(
    dt: number,
    focus: Planar,
    cars: Chassis[],
    walker?: {
      p: Planar;
      v: Planar;
      hit: (s: Planar & { strength: number }) => void;
    },
  ) {
    refresh(focus);
    pairs.advance(dt);
    const obstacles: Planar[] = [];
    for (const p of active) {
      if (held === p) continue;
      const body = p.body!,
        f = fixtures[p.kind];
      if (body.isDynamic() && !body.isSleeping()) {
        p.node.position.copy(body.translation());
        p.node.quaternion.copy(body.rotation());
        const v = new V().copy(body.linvel()),
          w = new V().copy(body.angvel());
        if (v.length() > 14 || v.y > 3) {
          v.y = Math.min(v.y, 3);
          body.setLinvel(v.clampLength(0, 14), true);
        }
        if (w.length() > 9) body.setAngvel(w.clampLength(0, 9), true);
      }
      const pos = p.node.position;
      if (dist(pos, focus) > 30) continue;
      if (
        p.kind === "table" ||
        p.kind === "chair" ||
        p.kind === "bin" ||
        p.broken
      )
        obstacles.push(pos);
      if (p.broken || p.kind === "roof") continue;
      if (p.bend) {
        p.bend *= 0.88;
        p.node.quaternion.copy(p.q);
        p.node.rotateZ(0.008 * p.bend * Math.sin(p.bend * 24));
      }
      const radius =
        p.kind === "parked"
          ? 0.94
          : p.kind === "table"
            ? 0.57
            : p.kind === "chair"
              ? 0.27
              : 0.105;
      if (walker && dist(walker.p, pos) < radius + 0.37) {
        const dx = pos.x - walker.p.x,
          dz = pos.z - walker.p.z,
          l = Math.hypot(dx, dz) || 1;
        const n = { x: dx / l, z: dz / l },
          speed = walker.v.x * n.x + walker.v.z * n.z;
        if (speed > 0.32 && pairs.touch("w" + p.node.id)) {
          if (f.release) {
            p.bend = Math.min(1, speed * 0.18);
            walker.hit({ x: -n.x, z: -n.z, strength: speed * 0.59 });
          } else
            body.applyImpulseAtPoint(
              {
                x: n.x * f.kg * speed * 0.56,
                y: 0,
                z: n.z * f.kg * speed * 0.56,
              },
              { x: pos.x, y: pos.y + 0.13, z: pos.z },
              true,
            );
        }
      }
      if (!f.release) continue;
      for (const [i, c] of cars.entries()) {
        if (dist(pos, c) > 8) continue;
        const s = sweep(c, pos, { x: 0, z: 0 }, radius, dt + 0.018);
        if (
          !s ||
          s.closing < 0.25 ||
          !pairs.touch(p.node.id + ":" + (c.id ?? i))
        )
          continue;
        const impulse = s.closing * (c.mass ?? 1350) * 0.54;
        p.damage += impulse;
        p.bend = Math.min(1, impulse / f.release);
        if (p.damage >= f.release) {
          detach(p, s, s.closing);
          c.onIncident?.("damage", p.node.id, s.closing, pos);
          break;
        }
      }
    }
    return obstacles;
  }
  function candidate(root: T.Group) {
    let best = 1.28,
      result: Piece | undefined;
    for (const p of active) {
      const s = p.shapes[0]!;
      if (
        !fixtures[p.kind].lift ||
        Math.max(s[0], s[1], s[2]) > 0.8 ||
        p.node.position.y < root.position.y - 0.1 ||
        p.node.position.y > root.position.y + 1.58
      )
        continue;
      const local = root.worldToLocal(p.node.position.clone());
      const d = Math.hypot(local.x, local.z);
      if (local.z > 0.02 || d >= best) continue;
      const start = root.position.clone().add(up);
      const dir = p.node.position.clone().sub(start);
      if (
        physics.firstFixedHit(start, dir.clone().normalize(), dir.length()) !==
        undefined
      )
        continue;
      result = p;
      best = d;
    }
    return result;
  }
  function drop(root: T.Group, throwing = false, force = false) {
    if (!held) return false;
    const b = held.body!,
      node = held.node,
      s = held.shapes[0]!;
    const forward = new V(0, 0, -1).applyQuaternion(root.quaternion);
    const point = node.position.clone();
    if (!force) {
      const shape = new R.Cuboid(s[0] * 0.48, s[1] * 0.48, s[2] * 0.48);
      if (
        world.intersectionWithShape(
          point,
          node.quaternion,
          shape,
          R.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          undefined,
          b,
        )
      )
        return false;
    }
    b.setEnabled(true);
    b.setTranslation(point, true);
    b.setRotation(node.quaternion, true);
    const speed = throwing
      ? Math.min(7.2, 12 / Math.sqrt(fixtures[held.kind].kg))
      : 0;
    b.setLinvel(
      forward.multiplyScalar(speed).addScaledVector(up, speed * 0.36),
      true,
    );
    b.setAngvel({ x: speed * 0.49, y: speed * 0.25, z: 0 }, true);
    held = undefined;
    placing = false;
    return true;
  }
  function command(root: T.Group, action: "pick" | "drop" | "throw") {
    if (held) {
      if (reach < 0.85 || placing) return false;
      if (action === "pick") {
        placing = true;
        initial.copy(held.node.position);
        reach = 0;
        return true;
      }
      return drop(root, action === "throw");
    }
    if (action !== "pick") return false;
    held = candidate(root);
    if (!held) return false;
    initial.copy(held.node.position);
    held.body!.setEnabled(false);
    reach = 0;
    placing = false;
    return true;
  }
  let restore: (() => void) | undefined;
  function clearPose() {
    restore?.();
    restore = undefined;
  }
  function pose(root: T.Group, dt: number) {
    if (!held) return;
    const node = held.node,
      shape = held.shapes[0]!,
      both = shape[0] > 0.32;
    const get = (name: string) => root.getObjectByName(name)!;
    const bones = [
      "sway",
      "pelvis",
      "hipR",
      "hipL",
      "kneeR",
      "kneeL",
      "footL",
      "footR",
      "shoulderR",
      "shoulderL",
      "elbowR",
      "elbowL",
    ].map(get);
    const saved = bones.map((b) => b.quaternion.clone()),
      sway = bones[0]!,
      offset = sway.position.clone();
    restore = () => {
      bones.forEach((b, i) => b.quaternion.copy(saved[i]!));
      sway.position.copy(offset);
    };
    const ease = T.MathUtils.smoothstep;
    reach = Math.min(1, reach + dt * 1.32);
    const low = Math.max(0, Math.min(1, root.position.y + 1.14 - initial.y));
    const bend = placing
      ? ease(reach, 0, 0.48)
      : ease(reach, 0, 0.39) * (1 - ease(reach, 0.39, 1)) * low;
    const ankleY = () =>
      Math.min(
        get("footR").getWorldPosition(new V()).y,
        get("footL").getWorldPosition(new V()).y,
      );
    const standing = ankleY();
    get("pelvis").rotateX(-0.75 * bend);
    for (const side of ["R", "L"]) {
      get("hip" + side).rotateX(1.77 * bend);
      get("knee" + side).rotateX(-1.73 * bend);
      get("foot" + side).rotateX(0.71 * bend);
    }
    sway.position.y += standing - ankleY();
    const weight = placing ? 1 : ease(reach, 0, 0.36);
    const target = root.localToWorld(
      new V(both ? 0 : 0.235, 1.065, -(both ? 0.6 : 0.48)),
    );
    if (placing) {
      const floor = physics.firstFixedHit(target, down, 1.6);
      if (floor !== undefined) target.y -= floor - shape[1] / 2 - 0.035;
    }
    if (placing) node.position.lerp(target, 1 - Math.exp(-dt * 5));
    else node.position.lerpVectors(initial, target, ease(reach, 0.32, 0.95));
    node.quaternion.slerp(root.quaternion, weight);
    for (const s of both ? [1, -1] : [1]) {
      const k = s === 1 ? "R" : "L";
      const grip = node.position
        .clone()
        .add(
          new V(s * shape[0] * 0.49, 0, 0.03).applyQuaternion(node.quaternion),
        );
      solve(
        get("shoulder" + k),
        get("elbow" + k),
        get("hand" + k),
        grip,
        new V(0.43 * s, -1, 0.42).applyQuaternion(root.quaternion),
        weight,
      );
    }
    if (placing && node.position.distanceTo(target) < 0.07 && !drop(root))
      placing = false;
  }
  return {
    pieces,
    active,
    step,
    pose,
    command,
    drop,
    candidate,
    clearPose,
    closed: (id: number) => !!markets.get(id)?.broken,
    get held() {
      return held;
    },
    reset() {
      clearPose();
      center.setScalar(Infinity);
      held = undefined;
      placing = false;
      pairs.clear();
      for (const p of pieces) {
        if (p.body) world.removeRigidBody(p.body);
        p.body = undefined;
        p.broken = false;
        p.damage = p.bend = 0;
        p.node.position.copy(p.origin);
        p.node.quaternion.copy(p.q);
        p.lens?.color.set(0xfff3d3);
      }
      active.clear();
    },
  };
}
