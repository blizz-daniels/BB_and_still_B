import R from "@dimforge/rapier3d-compat";
import type { Traffic } from "./routeSafety";
type P = { x: number; y: number; z: number };
export type Footprint = P & {
  id: string;
  yaw: number;
  vehicle?: boolean;
  driver?: string | null;
};
const rotation = (yaw: number) => ({
  x: 0,
  y: Math.sin(yaw / 2),
  z: 0,
  w: Math.cos(yaw / 2),
});
const centre = (p: P, vehicle: boolean) => ({
  x: p.x,
  y: p.y + (vehicle ? 0.94 : 1.01),
  z: p.z,
});
// Raised lower bound clears stair treads while retaining waist and shoulder contacts.
export function bodySpace(
  world: R.World,
  owner: (id: string) => R.RigidBody | undefined = () => undefined,
) {
  const bodies = new Map<string, { body: R.RigidBody; vehicle: boolean }>();
  const walk = new R.Capsule(0.41, 0.3),
    car = new R.Cuboid(1, 0.55, 2.35);
  const assigned = new Map<string, number>();
  let contacts = 0;
  const sweep: NonNullable<Traffic["sweep"]> = (id, a, b, vehicle) => {
    const v = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
    if (Math.hypot(v.x, v.y, v.z) < 0.000001) return true;
    const owned = owner(id),
      self = bodies.get(id)?.body;
    const hit = world.castShape(
      centre(a, vehicle),
      rotation(a.yaw),
      v,
      vehicle ? car : walk,
      0,
      1,
      false,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      self,
      (c) =>
        (!owned || c.parent()?.handle !== owned.handle) &&
        (!assigned.has(id) || c.parent()?.handle !== assigned.get(id)),
    );
    if (hit) contacts++;
    return !hit;
  };
  function update(list: Footprint[]) {
    assigned.clear();
    const wanted = new Set(list.map((p) => p.id));
    for (const [id, entry] of bodies)
      if (!wanted.has(id)) {
        world.removeRigidBody(entry.body);
        bodies.delete(id);
      }
    for (const p of list) {
      const vehicle = !!p.vehicle;
      let entry = bodies.get(p.id);
      if (entry && entry.vehicle !== vehicle) {
        world.removeRigidBody(entry.body);
        entry = undefined;
      }
      const at = centre(p, vehicle),
        r = rotation(p.yaw);
      if (!entry) {
        const body = world.createRigidBody(
          R.RigidBodyDesc.kinematicPositionBased()
            .setTranslation(at.x, at.y, at.z)
            .setRotation(r),
        );
        world.createCollider(
          (vehicle
            ? R.ColliderDesc.cuboid(0.98, 0.54, 2.25)
            : R.ColliderDesc.capsule(0.41, 0.29)
          ).setFriction(0.15),
          body,
        );
        bodies.set(p.id, { body, vehicle });
        if (p.driver) assigned.set(p.driver, body.handle);
        continue;
      }
      if (p.driver) assigned.set(p.driver, entry.body.handle);
      entry.body.setNextKinematicTranslation(at);
      entry.body.setNextKinematicRotation(r);
    }
  }
  return {
    sweep,
    update,
    get count() {
      return bodies.size;
    },
    get contacts() {
      return contacts;
    },
    dispose() {
      update([]);
    },
  };
}
