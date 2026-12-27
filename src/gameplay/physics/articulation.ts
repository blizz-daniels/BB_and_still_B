// Creator skeleton is always the visual authority. No joint positions or bind matrices are written.
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { boneNames } from "../kalagun/cast/model";
import type { Strike } from "./impact";
const V = T.Vector3,
  Q = T.Quaternion,
  clamp = T.MathUtils.clamp;
const axis = new V(1, 0, 0),
  up = new V(0, 1, 0);
const worldPos = (b: T.Object3D) => b.getWorldPosition(new V());
const rotation = (b: R.RigidBody) => new Q().copy(b.rotation()).normalize();
const angle = (x = 0, y = 0, z = 0) =>
  new Q().setFromEuler(new T.Euler(x, y, z));
type Limits = [number, number, number, number, number, number];
type Region = {
  key: string;
  parent: string;
  end?: string;
  kg: number;
  r: number;
  limits: Limits;
  hinge?: boolean;
};
const base: Region[] = [
  { key: "pelvis", parent: "", kg: 12, r: 0.146, limits: [0, 0, 0, 0, 0, 0] },
  {
    key: "spine",
    end: "neck",
    parent: "pelvis",
    kg: 16,
    r: 0.155,
    limits: [-0.7, 0.48, -0.56, 0.56, -0.51, 0.51],
  },
  {
    key: "head",
    parent: "spine",
    kg: 5,
    r: 0.148,
    limits: [-0.45, 0.6, -0.83, 0.83, -0.42, 0.42],
  },
];
for (const side of ["L", "R"]) {
  const right = side === "R";
  base.push(
    {
      key: "hip" + side,
      end: "knee" + side,
      parent: "pelvis",
      r: 0.088,
      kg: 7,
      limits: [
        -0.52,
        1.84,
        -0.52,
        0.52,
        right ? -0.18 : -0.86,
        right ? 0.86 : 0.18,
      ],
    },
    {
      key: "knee" + side,
      end: "foot" + side,
      parent: "hip" + side,
      r: 0.072,
      kg: 4,
      hinge: true,
      limits: [-2.36, -0.015, 0, 0, 0, 0],
    },
    {
      key: "foot" + side,
      end: "toe" + side,
      parent: "knee" + side,
      r: 0.07,
      kg: 1.55,
      limits: [-0.52, 0.59, -0.27, 0.27, -0.23, 0.23],
    },
    {
      key: "shoulder" + side,
      end: "elbow" + side,
      parent: "spine",
      r: 0.068,
      kg: 2.8,
      limits: [
        -0.82,
        2.4,
        -0.82,
        0.82,
        right ? -0.62 : -1.65,
        right ? 1.65 : 0.62,
      ],
    },
    {
      key: "elbow" + side,
      end: "hand" + side,
      parent: "shoulder" + side,
      r: 0.055,
      kg: 1.9,
      hinge: true,
      limits: [0.01, 2.4, 0, 0, 0, 0],
    },
    {
      key: "hand" + side,
      parent: "elbow" + side,
      r: 0.064,
      kg: 1,
      limits: [-0.55, 0.5, -0.43, 0.43, -0.4, 0.4],
    },
  );
}
type Link = {
  spec: Region;
  body: R.RigidBody;
  parent?: R.RigidBody;
  local: T.Quaternion;
};
function bounded(q: T.Quaternion, l: Limits) {
  const e = new T.Euler().setFromQuaternion(q, "XYZ");
  return angle(
    clamp(e.x, l[0], l[1]),
    clamp(e.y, l[2], l[3]),
    clamp(e.z, l[4], l[5]),
  );
}
export function bonesOf(root: T.Group) {
  const nodes = boneNames.map((k) => root.getObjectByName(k)!);
  const lengths = nodes.map((b) => b.position.length());
  return {
    nodes,
    sway: root.getObjectByName("sway")!,
    get: (key: string) =>
      nodes[boneNames.indexOf(key as (typeof boneNames)[number])]!,
    capture: () => nodes.map((n) => n.quaternion.clone()),
    check: () =>
      nodes.every(
        (b, i) =>
          Math.abs(b.position.length() - lengths[i]!) < 1e-6 &&
          Math.abs(b.quaternion.lengthSq() - 1) < 0.002,
      ),
  };
}
export type Rig = ReturnType<typeof bonesOf>;
export function puppet(
  world: R.World,
  root: T.Group,
  rig: Rig,
  velocity: T.Vector3,
  hit: Strike,
) {
  const byName = new Map<string, Link>();
  const links: Link[] = [];
  const scale = clamp(
    (rig.get("kneeL").position.length() + rig.get("footL").position.length()) /
      0.76,
    0.78,
    1.22,
  );
  const heading = root.getWorldQuaternion(new Q());
  const lateral = new V(hit.x, 0, hit.z).applyQuaternion(
    heading.clone().invert(),
  );
  const brace = -lateral.z > 0.3;
  // Each rigid body's local origin is the proximal joint. Its collider and COM are offset along the actual segment.
  for (const spec of base) {
    const bone = rig.get(spec.key),
      p = worldPos(bone),
      q = bone.getWorldQuaternion(new Q());
    const parent = byName.get(spec.parent)?.body;
    // Hinge axes coincide even if a captured pose has residual twist.
    if (spec.hinge && parent) {
      const pq = rotation(parent);
      q.copy(
        pq.clone().multiply(bounded(pq.invert().multiply(q), spec.limits)),
      );
    }
    const end = spec.end
      ? worldPos(rig.get(spec.end)).sub(p).applyQuaternion(q.clone().invert())
      : new V();
    const len = end.length(),
      r = spec.r * scale;
    const shape =
      spec.key === "pelvis"
        ? R.ColliderDesc.cuboid(0.155 * scale, 0.129 * scale, 0.136 * scale)
        : len > 0.04
          ? R.ColliderDesc.capsule(
              Math.max(0.009, len * 0.5 - r * 0.58),
              r,
            ).setRotation(
              new Q().setFromUnitVectors(up, end.clone().normalize()),
            )
          : R.ColliderDesc.ball(r);
    const center = end.multiplyScalar(0.5);
    if (spec.key === "head") center.y = 0.078 * scale;
    if (spec.key.startsWith("hand")) center.y = -0.045 * scale;
    const desc = R.RigidBodyDesc.dynamic()
      .setTranslation(p.x, p.y, p.z)
      .setRotation(q)
      .setLinearDamping(0.67)
      .setAngularDamping(3.25)
      .setAdditionalSolverIterations(5)
      .setCcdEnabled(
        spec.key === "head" || spec.key === "pelvis" || velocity.length() > 5,
      );
    const body = world.createRigidBody(desc);
    world.createCollider(
      shape
        .setTranslation(center.x, center.y, center.z)
        .setMass(spec.kg * scale)
        .setRestitution(0.015)
        .setFriction(0.76)
        .setSolverGroups(0x0008fff5)
        .setCollisionGroups(0x0008fff5),
      body,
    );
    if (parent) {
      const anchor = p
        .clone()
        .sub(parent.translation())
        .applyQuaternion(rotation(parent).invert());
      const joint = spec.hinge
        ? R.JointData.revolute(anchor, new V(), axis)
        : R.JointData.spherical(anchor, new V());
      const j = world.createImpulseJoint(joint, parent, body, true);
      j.setContactsEnabled(false);
      if (spec.hinge)
        (j as R.RevoluteImpulseJoint).setLimits(spec.limits[0], spec.limits[1]);
    }
    const link = { body, parent, local: new Q(), spec };
    links.push(link);
    byName.set(spec.key, link);
  }
  const pelvis = links[0]!.body;
  function strike(h: Strike, v: T.Vector3) {
    const dir = new V(h.x, 0, h.z).normalize();
    const spin = up
      .clone()
      .cross(dir)
      .multiplyScalar(clamp(h.strength * 0.63, 2.8, 7.5));
    for (const { body } of links) {
      const delta = new V().copy(body.translation()).sub(pelvis.translation());
      const kick = dir.clone().multiplyScalar(Math.min(6, h.strength * 0.64));
      const vel = v
        .clone()
        .add(kick)
        .addScaledVector(spin.clone().cross(delta), 0.52);
      vel.y = clamp(vel.y, -5, 1.3);
      body.setLinvel(vel.clampLength(0, 9.5), true);
      body.setAngvel(spin, true);
    }
    const at = byName.get((h.height ?? 1.2) > 1 ? "spine" : "pelvis")!.body;
    at.applyImpulseAtPoint(
      dir.multiplyScalar(Math.min(24, h.strength * 2.2)),
      new V().copy(at.translation()).addScaledVector(up, 0.12),
      true,
    );
  }
  strike(hit, velocity);
  function desired(k: string) {
    const side = k.endsWith("R") ? 1 : -1;
    if (k.startsWith("shoulder"))
      return angle(
        brace ? 1.24 : 0.49,
        0,
        side * (side * lateral.x > 0.3 ? 1.08 : 0.51),
      );
    if (k.startsWith("elbow")) return angle(brace ? 0.42 : 0.85);
    if (k.startsWith("knee"))
      return angle(side * lateral.x > 0.2 ? -0.96 : -0.56);
    if (k.startsWith("hip")) return angle(brace ? 0.25 : 0.74, 0, side * 0.16);
    if (k === "head") return angle(-0.32);
    return angle(-0.1);
  }
  const targets = links.map((l) => desired(l.spec.key));
  return {
    pelvis,
    links,
    strike,
    step(active: number) {
      let motion = 0;
      for (const [i, l] of links.entries()) {
        const { body, parent, spec } = l;
        const v = new V().copy(body.linvel()),
          w = new V().copy(body.angvel());
        if (v.length() > 10 || v.y > 3) {
          v.y = Math.min(3, v.y);
          body.setLinvel(v.clampLength(0, 10), true);
        }
        motion = Math.max(motion, v.length(), w.length() * 0.12);
        if (parent) {
          const pq = rotation(parent),
            rel = pq.clone().invert().multiply(rotation(body));
          const goal = bounded(rel, spec.limits);
          if (active > 0) goal.slerp(targets[i]!, active * 0.34);
          const error = goal.multiply(rel.invert()).normalize();
          if (error.w < 0) error.set(-error.x, -error.y, -error.z, -error.w);
          const correction = new V(error.x, error.y, error.z)
            .applyQuaternion(pq)
            .multiplyScalar(13);
          correction.addScaledVector(
            w.clone().sub(parent.angvel()),
            -0.095 - active * 0.08,
          );
          w.add(correction.clampLength(0, 2.1));
        }
        if (!body.isSleeping()) body.setAngvel(w.clampLength(0, 10), false);
      }
      return motion;
    },
    sample() {
      const local = new Map<string, T.Quaternion>();
      for (const l of links) {
        const q = rotation(l.body);
        if (!l.parent) {
          local.set("pelvis", heading.clone().invert().multiply(q));
          continue;
        }
        const rel = rotation(l.parent).invert().multiply(q);
        const target = bounded(rel, l.spec.limits);
        l.local.copy(target);
        if (l.spec.key === "spine") {
          for (const k of ["lowerSpine", "spine", "chest"])
            local.set(k, new Q().slerp(target, 1 / 3));
        } else if (l.spec.key === "head") {
          for (const k of ["head", "neck"])
            local.set(k, new Q().slerp(target, 0.5));
        } else local.set(l.spec.key, target);
      }
      return boneNames.map((k) => local.get(k) ?? new Q());
    },
    center: () => new V().copy(pelvis.translation()),
    dispose() {
      for (const l of links) world.removeRigidBody(l.body);
      links.length = 0;
      byName.clear();
    },
  };
}
