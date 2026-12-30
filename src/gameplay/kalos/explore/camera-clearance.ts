import R from "@dimforge/rapier3d-compat";
import { MathUtils, type PerspectiveCamera, type Vector3 } from "three";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";

const identity = {x:0,y:0,z:0,w:1};
export function nearRadius(camera: PerspectiveCamera) {
  const h = camera.near * Math.tan(MathUtils.degToRad(camera.fov/2)) / camera.zoom;
  return Math.hypot(camera.near,h,h*camera.aspect) + 0.025;
}

// A sphere enclosing all four near-plane corners also protects the view
// during a rapid orbit. Retraction is immediate, extension is damped.
export function cameraBoom(physics: PhysicsWorld, camera: PerspectiveCamera) {
  let length = Infinity, lift = 0;
  const sphere = new R.Ball(nearRadius(camera));
  return {
    reset() { length = Infinity; lift = 0; },
    reach(origin: Vector3, dir: Vector3, desired: number, dt: number, fixedOnly: boolean, car?: R.RigidBody,
      pursuing?: (handle: number) => boolean) {
      sphere.radius = nearRadius(camera);
      const flags = R.QueryFilterFlags.EXCLUDE_SENSORS |
        (fixedOnly ? R.QueryFilterFlags.ONLY_FIXED : 0);
      const sweep = () => physics.world.castShape(origin, identity, dir, sphere, 0, desired,
        true, flags, undefined, undefined, car ?? physics.primary.body,
        car ? c => c.parent()?.handle !== physics.primary.body.handle :
          pursuing ? c => !pursuing(c.parent()?.handle ?? -1) : undefined);
      let hit = sweep();
      // Look over close following traffic. Test the raised path too, since
      // there may be a canopy or tunnel directly above the chase camera.
      const extra = car && hit && hit.collider.parent()?.isKinematic()
        ? MathUtils.clamp((desired-hit.time_of_impact)*0.23,0,1.25) : 0;
      lift = car ? MathUtils.damp(lift,extra,extra > lift ? 14 : 4,dt) : 0;
      if (lift > 0.005) {
        dir.y += lift;
        dir.normalize();
        hit = sweep();
      }
      const limit = hit ? Math.max(0.01,hit.time_of_impact-0.025) : desired;
      length = length >= limit ? limit : MathUtils.damp(length,limit,5,dt);
      return length;
    },
  };
}

// A destination capsule alone can be clear on the other side of a wall.
export function doorClear(physics: PhysicsWorld, from: Vector3, to: Vector3) {
  const path = to.clone().sub(from);
  const length = path.length();
  return length < 0.001 || !physics.world.castShape(from, identity, path.normalize(),
    new R.Capsule(0.34,0.22),0,length,true,
    R.QueryFilterFlags.ONLY_FIXED | R.QueryFilterFlags.EXCLUDE_SENSORS);
}
