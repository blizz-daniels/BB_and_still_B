import RAPIER from "@dimforge/rapier3d-compat";
import type { RigidBody, Vector } from "@dimforge/rapier3d-compat";
import { MathUtils } from "three";
import { canDrive, impactZone } from "./vehicle-condition";
import type { Condition, Impact } from "./vehicle-condition";

export interface DriveProfile {
  width: number;
  length: number;
  mass: number;
  acceleration: number;
  speed: number;
  steering: number;
  grip: number;
}
export interface DriveInput { forward: number; strafe: number; brake: boolean }
export const parked: DriveInput = { forward: 0, strafe: 0, brake: true };
export const chassisHeight = 0.51;

export function vehicleYaw(body: RigidBody): number {
  const q = body.rotation();
  return Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.z * q.z));
}

export function chassisRotation(yaw: number) {
  return { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) };
}

export function createVehiclePhysics(world: RAPIER.World, profile: DriveProfile, at: Vector, yaw: number, kinematic = false) {
  const description = kinematic ? RAPIER.RigidBodyDesc.kinematicPositionBased() : RAPIER.RigidBodyDesc.dynamic()
    .enabledRotations(false, true, false).setCcdEnabled(true);
  const body = world.createRigidBody(description.setTranslation(at.x, at.y, at.z).setRotation(chassisRotation(yaw)));
  const collider = world.createCollider(RAPIER.ColliderDesc.cuboid(profile.width * 0.49, chassisHeight, profile.length * 0.49)
    .setFriction(0.11).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
    .setRestitution(0.10).setMass(profile.mass), body);
  let beforeX = 0;
  let beforeZ = 0;
  let cooldown = 0;

  return {
    body,
    speed() { const v = body.linvel(); return Math.hypot(v.x, v.z); },
    prepare(seconds: number, input: DriveInput, condition: Condition, fuel: number) {
      cooldown = Math.max(0, cooldown - seconds);
      const yaw = vehicleYaw(body);
      const sin = Math.sin(yaw), cos = Math.cos(yaw);
      const velocity = body.linvel();
      const forward = -sin * velocity.x - cos * velocity.z;
      const sideways = cos * velocity.x - sin * velocity.z;
      if (input.forward === 0 && Math.hypot(forward, sideways) < 0.07) {
        beforeX = velocity.x;
        beforeZ = velocity.z;
        return;
      }
      const { parts } = condition;
      const powered = canDrive(condition, fuel);
      const performance = 1 - 0.58 * Math.max(parts.engine, parts.transmission, parts.radiator * 0.68);
      const target = input.brake || !powered ? 0 : input.forward >= 0
        ? input.forward * profile.speed * performance : input.forward * 4.2;
      const opposing = target * forward < 0 && Math.abs(forward) > 0.32;
      const deceleration = input.brake ? 15 : opposing ? 11 : target === 0 ? 2.5 : profile.acceleration * performance;
      const next = forward + MathUtils.clamp(target - forward, -seconds * deceleration, seconds * deceleration);
      const grip = profile.grip * (1 - 0.72 * Math.max(parts.tyres, parts.suspension));
      const slide = sideways * Math.exp(-grip * seconds);
      beforeX = -sin * next + cos * slide;
      beforeZ = -cos * next - sin * slide;
      body.setLinvel({ x: beforeX, y: velocity.y, z: beforeZ }, true);
      const steer = -input.strafe * profile.steering * MathUtils.clamp(next / 3.2, -0.75, 1)
        * (1 - Math.abs(next) / (profile.speed * 2.2)) * (1 - parts.suspension * 0.5);
      body.setAngvel({ x: 0, y: steer, z: 0 }, true);
    },
    impact(): Impact | undefined {
      if (cooldown || body.isSleeping()) return;
      const yaw = vehicleYaw(body);
      const velocity = body.linvel();
      const changeX = beforeX - velocity.x;
      const changeZ = beforeZ - velocity.z;
      const change = Math.hypot(changeX, changeZ);
      if (change < 1.7) return;
      let strongest: Impact | undefined;
      world.contactPairsWith(collider, (other) => {
        world.contactPair(collider, other, (manifold, flipped) => {
          const normal = manifold.normal();
          if (Math.abs(normal.y) > 0.65) return;
          let impulse = 0;
          for (let i = 0; i < manifold.numContacts(); i++) impulse += manifold.contactImpulse(i);
          const sign = flipped ? -1 : 1;
          const x = normal.x * sign, z = normal.z * sign;
          const projected = x * changeX + z * changeZ;
          const speed = Math.min(change, Math.max(projected, impulse / profile.mass));
          if (speed > 1.7 && speed > (strongest?.speed ?? 0)) {
            strongest = { zone: impactZone(projected >= 0 ? x : -x, projected >= 0 ? z : -z, yaw), speed };
          }
        });
      });
      // A CCD impact can stop the chassis before a resting manifold is available.
      strongest ??= { zone: impactZone(changeX, changeZ, yaw), speed: change };
      if (strongest) cooldown = 0.38;
      return strongest;
    },
    parkAt(at: Vector, yaw: number): boolean {
      const rotation = chassisRotation(yaw);
      if (world.intersectionWithShape(at, rotation, collider.shape, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined, collider, body)) return false;
      body.setTranslation(at, true);
      body.setRotation(rotation, true);
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setAngvel({ x: 0, y: 0, z: 0 }, true);
      return true;
    },
    dispose() { world.removeRigidBody(body); },
  };
}
