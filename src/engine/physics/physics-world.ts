import RAPIER from "@dimforge/rapier3d-compat";
import type { Rotation, Vector } from "@dimforge/rapier3d-compat";
import { physicsStep } from "../core/fixed-step";

let initialization: Promise<void> | undefined;

export function initializePhysics(): Promise<void> {
  initialization ??= RAPIER.init().catch((error: unknown) => {
    initialization = undefined;
    throw error;
  });
  return initialization;
}

type Motion = { x: number; z: number; jump: boolean };
const offset = 0.02;
const probeRadius = 0.3;
const probeHalfSegment = 0.53;

export class PhysicsWorld {
  readonly world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  readonly probe;
  private readonly collider;
  private readonly controller;
  private verticalSpeed = 0;
  private grounded = false;

  constructor(spawn: Vector) {
    this.world.timestep = physicsStep;
    this.probe = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x, spawn.y, spawn.z),
    );
    this.collider = this.world.createCollider(RAPIER.ColliderDesc.capsule(probeHalfSegment, probeRadius), this.probe);
    this.controller = this.world.createCharacterController(offset);
    this.controller.setApplyImpulsesToDynamicBodies(true);
    this.controller.setCharacterMass(65);
    this.controller.enableAutostep(0.24, 0.25, false);
    this.controller.enableSnapToGround(0.28);
  }

  addBox(position: Vector, size: Vector, rotation: Rotation, dynamic = false) {
    const description = dynamic ? RAPIER.RigidBodyDesc.dynamic() : RAPIER.RigidBodyDesc.fixed();
    description.setTranslation(position.x, position.y, position.z).setRotation(rotation);
    if (dynamic) description.setLinearDamping(0.35).setAngularDamping(0.45).setCcdEnabled(true);
    const body = this.world.createRigidBody(description);
    this.world.createCollider(RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2)
      .setFriction(0.7)
      .setRestitution(dynamic ? 0.2 : 0), body);
    return body;
  }

  step(seconds: number, motion: Motion): void {
    if (motion.jump && this.grounded) this.verticalSpeed = 5.2;
    this.verticalSpeed -= 15 * seconds;
    const position = this.probe.translation();
    this.controller.computeColliderMovement(this.collider, {
      x: motion.x * seconds, y: this.verticalSpeed * seconds, z: motion.z * seconds,
    });
    const actual = this.controller.computedMovement();
    this.grounded = this.controller.computedGrounded();
    if (this.grounded || (this.verticalSpeed > 0 && actual.y < this.verticalSpeed * seconds - offset)) {
      this.verticalSpeed = 0;
    }
    this.probe.setNextKinematicTranslation({ x: position.x + actual.x, y: position.y + actual.y, z: position.z + actual.z });
    this.world.step();
  }

  moveProbe(position: Vector): void {
    this.verticalSpeed = 0;
    this.grounded = false;
    this.probe.setTranslation(position, true);
    this.probe.setNextKinematicTranslation(position);
  }

  firstFixedHit(origin: Vector, direction: Vector, distance: number): number | undefined {
    return this.world.castRay(
      new RAPIER.Ray(origin, direction), distance, true, RAPIER.QueryFilterFlags.ONLY_FIXED,
    )?.timeOfImpact;
  }

  dispose(): void {
    this.world.removeCharacterController(this.controller);
    this.world.free();
  }
}
