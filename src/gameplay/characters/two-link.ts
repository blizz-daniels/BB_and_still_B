import * as T from "three";
const V = T.Vector3,
  Q = T.Quaternion;
const pos = (o: T.Object3D) => o.getWorldPosition(new V());
// Two-link IK. Project onto the reachable annulus before bending towards the pole.
export function solve(
  a: T.Object3D,
  b: T.Object3D,
  c: T.Object3D,
  target: T.Vector3,
  pole: T.Vector3,
  weight: number,
) {
  if (weight <= 0) return;
  const start = pos(a),
    mid = pos(b),
    end = pos(c);
  const u = start.distanceTo(mid),
    v = mid.distanceTo(end);
  const axis = target.clone().sub(start);
  if (axis.lengthSq() < 1e-8 || Math.min(u, v) < 1e-4) return;
  const d = T.MathUtils.clamp(
    axis.length(),
    Math.abs(u - v) + 0.0001,
    u + v - 0.0001,
  );
  axis.normalize();
  const along = (u * u - v * v + d * d) / (2 * d),
    height = Math.sqrt(Math.max(0, u * u - along * along));
  const normal = pole.clone().addScaledVector(axis, -pole.dot(axis));
  if (normal.lengthSq() < 1e-8) return;
  const bend = start
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(normal.normalize(), height);
  const aim = (joint: T.Object3D, tip: T.Object3D, goal: T.Vector3) => {
    const origin = pos(joint),
      frame = joint.parent?.getWorldQuaternion(new Q()) ?? new Q();
    const delta = new Q().setFromUnitVectors(
      pos(tip).sub(origin).normalize(),
      goal.sub(origin).normalize(),
    );
    joint.quaternion.premultiply(
      frame.clone().invert().multiply(delta).multiply(frame),
    );
  };
  const qa = a.quaternion.clone(),
    qb = b.quaternion.clone();
  aim(a, b, bend);
  aim(b, c, start.addScaledVector(axis, d));
  a.quaternion.slerp(qa, 1 - weight);
  b.quaternion.slerp(qb, 1 - weight);
}
