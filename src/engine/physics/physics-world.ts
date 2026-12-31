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

export type CharacterMotion = {
  limit?: number;
  x: number;
  z: number;
  jump: boolean;
};
const offset = 0.02;
const probeRadius = 0.3;
const probeHalfSegment = 0.53;
const down = { x: 0, y: -1, z: 0 };
const identity = { x: 0, y: 0, z: 0, w: 1 };
// Minimum usable tread excludes narrow rails while allowing oblique approaches.
const steps = { rise: 0.26, run: 0.21, descent: 0.28 };
const footSamples = [
  { x: 0, z: 0 },
  ...Array.from({ length: 8 }, (_, i) => ({
    x: 0.18 * Math.sin((i * Math.PI) / 4),
    z: 0.18 * Math.cos((i * Math.PI) / 4),
  })),
];
const idle: CharacterMotion = { x: 0, z: 0, jump: false };
export const characterFootOffset = probeRadius + probeHalfSegment + offset;

export class CharacterMotor {
  readonly body;
  private readonly collider;
  private readonly controller;
  private verticalSpeed = 0;
  private grounded = false;
  private seated = false;
  private suspended = false;
  landingSpeed = 0;
  private low = false;
  // Keep the motor origin and foot contacts stable. Only the top of the
  // capsule moves. Sweep the added head space before allowing a stand.
  crouch(wanted: boolean) {
    if (this.low === wanted) return this.low;
    const half = 0.206;
    if (!wanted && !this.suspended && !this.seated) {
      const p = this.body.translation();
      if (
        this.world.intersectionWithShape(
          { x: p.x, y: p.y + probeHalfSegment - half, z: p.z },
          identity,
          new RAPIER.Capsule(half, probeRadius),
          RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          this.collider,
          this.body,
        )
      )
        return true;
    }
    this.collider.setShape(
      new RAPIER.Capsule(probeHalfSegment - (wanted ? half : 0), probeRadius),
    );
    this.collider.setTranslationWrtParent({
      x: 0,
      y: wanted ? -half : 0,
      z: 0,
    });
    // The controller queries the collider before the next world update.
    const at = this.body.translation();
    this.collider.setTranslation({
      x: at.x,
      y: at.y - (wanted ? half : 0),
      z: at.z,
    });
    this.low = wanted;
    return wanted;
  }
  // Transfer movement to a timed traversal or knockdown without changing seats.
  suspend(value: boolean) {
    this.suspended = value;
    if (value) this.crouch(false);
    this.body.setEnabled(!this.seated && !value);
    this.verticalSpeed = this.landingSpeed = 0;
    this.grounded = false;
  }
  yieldToCars() {
    this.collider.setCollisionGroups(0x0002fff7);
    this.collider.setSolverGroups(0x0002fff3);
  }

  constructor(
    private readonly world: RAPIER.World,
    spawn: Vector,
  ) {
    this.body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        spawn.x,
        spawn.y,
        spawn.z,
      ),
    );
    this.collider = world.createCollider(
      RAPIER.ColliderDesc.capsule(
        probeHalfSegment,
        probeRadius,
      ).setCollisionGroups(0x0002fff7),
      this.body,
    );
    this.controller = world.createCharacterController(offset);
    this.controller.setApplyImpulsesToDynamicBodies(true);
    this.controller.setCharacterMass(65);
    this.controller.enableAutostep(steps.rise, steps.run, false);
    this.controller.enableSnapToGround(steps.descent);
  }

  /** Allow resting on the 33–36 degree landings in New Haven without sliding downhill. */
  private trackSlope = false;
  useStairRamps() {
    this.trackSlope = true;
    this.controller.setMaxSlopeClimbAngle(0.73);
    this.controller.setMinSlopeSlideAngle(0.75);
  }

  get isGrounded(): boolean {
    return this.grounded;
  }
  get isSeated(): boolean {
    return this.seated;
  }

  // At the join between two triangle sheets Rapier can block downward motion
  // while reporting no floor. Test the lower hemisphere, including its rim
  // on oblique stairs. Ignore walls, sensors and floors beyond one step.
  private support(p: Vector, distance: number) {
    const y = p.y - characterFootOffset;
    // A rounded foot can rest on a sharp edge with a more oblique contact
    // normal than the walkable face. Require contact under the foot itself.
    for (let i = 0; i < this.controller.numComputedCollisions(); i++) {
      const contact = this.controller.computedCollision(i);
      if (
        contact &&
        contact.normal1.y >= 0.55 &&
        contact.collider?.parent()?.isFixed() !== false &&
        Math.abs(contact.witness1.y - y) < steps.rise &&
        Math.hypot(contact.witness1.x - p.x, contact.witness1.z - p.z) <
          probeRadius + offset
      )
        return 0;
    }
    let gap = Infinity;
    for (const sample of footSamples) {
      const hit = this.world.castRayAndGetNormal(
        new RAPIER.Ray(
          { x: p.x + sample.x, y: y + 0.32, z: p.z + sample.z },
          down,
        ),
        distance + 0.32,
        false,
        RAPIER.QueryFilterFlags.ONLY_FIXED |
          RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      );
      if (!hit || hit.normal.y < 0.745) continue;
      const rim = sample.x || sample.z ? 0.06 : 0;
      const clearance = hit.timeOfImpact - 0.32 + rim;
      if (clearance < -0.09) continue;
      gap = Math.min(gap, clearance);
      if (gap <= 0.035) return 0;
    }
    if (gap > distance) return;
    // Never lower through the lip of a stair, overhang, or another actor.
    const lower = {
      x: p.x,
      y: p.y - gap + (this.low ? this.collider.translationWrtParent()!.y : 0),
      z: p.z,
    };
    if (
      !this.world.intersectionWithShape(
        lower,
        identity,
        this.collider.shape,
        RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        this.collider,
        this.body,
      )
    )
      return gap;
    return;
  }

  prepareStep(seconds: number, motion: CharacterMotion): void {
    this.landingSpeed = 0;
    if (this.seated || this.suspended) return;
    if (motion.jump && this.grounded) this.verticalSpeed = 5.2;
    this.verticalSpeed -= 15 * seconds;
    const position = this.body.translation();
    let vy = this.verticalSpeed;
    // Move along the actual walkable incline. Preserve gravity on falls and vertical faces.
    if (this.trackSlope && this.grounded && !motion.jump && vy <= 0) {
      const ray = new RAPIER.Ray(position, { x: 0, y: -1, z: 0 });
      const n = this.world.castRayAndGetNormal(
        ray,
        1.04,
        false,
        RAPIER.QueryFilterFlags.ONLY_FIXED,
      )?.normal;
      if (n && n.y > 0.745 && n.y < 0.94) {
        const along = -(n.x * motion.x + n.z * motion.z) / n.y;
        vy = along - 0.035;
      }
    }
    this.controller.computeColliderMovement(
      this.collider,
      {
        x: motion.x * seconds,
        y: vy * seconds,
        z: motion.z * seconds,
      },
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
    );
    const actual = this.controller.computedMovement();
    // At large world coordinates the capsule can lose a stride against a
    // flat deck. Recover only floor-only stalls with a clear capsule sweep.
    const dx = motion.x * seconds, dz = motion.z * seconds;
    if (this.grounded && !motion.jump && Math.abs(actual.y) < .006 &&
        Math.hypot(dx, dz) > .035 && Math.hypot(actual.x, actual.z) < .5 * Math.hypot(dx, dz)) {
      const count = this.controller.numComputedCollisions();
      let floorOnly = count > 0;
      for (let i = 0; i < count && floorOnly; i++) {
        const hit = this.controller.computedCollision(i);
        floorOnly = !!hit && hit.normal1.y > .999 && !!hit.collider?.parent()?.isFixed();
      }
      if (floorOnly && !this.world.castShape(
        this.collider.translation(), identity, { x: dx, y: actual.y, z: dz },
        this.collider.shape, 0, 1, true, RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
        this.collider.collisionGroups(), this.collider, this.body,
      )) {
        actual.x = dx;
        actual.z = dz;
      }
    }
    const previous = this.grounded;
    this.grounded = this.controller.computedGrounded();
    if (!this.grounded && this.verticalSpeed <= 0) {
      const snap = this.support(
        {
          x: position.x + actual.x,
          y: position.y + actual.y,
          z: position.z + actual.z,
        },
        previous ? steps.descent : 0.035,
      );
      if (snap !== undefined) {
        actual.y -= snap;
        this.grounded = true;
      }
    }
    if (!previous && this.grounded) this.landingSpeed = Math.max(0, -vy);
    if (
      this.grounded ||
      (this.verticalSpeed > 0 &&
        actual.y < this.verticalSpeed * seconds - offset)
    ) {
      this.verticalSpeed = 0;
    }
    this.body.setNextKinematicTranslation({
      x: position.x + actual.x,
      y: position.y + actual.y,
      z: position.z + actual.z,
    });
  }

  move(position: Vector): void {
    this.verticalSpeed = 0;
    this.grounded = false;
    this.body.setTranslation(position, true);
    this.body.setNextKinematicTranslation(position);
  }

  setSeated(seated: boolean, position: Vector): void {
    if (seated && this.seated) {
      this.body.setTranslation(position, false);
      return;
    }
    this.seated = seated;
    if (seated) this.crouch(false);
    this.move(position);
    this.body.setEnabled(!seated && !this.suspended);
  }

  dispose(): void {
    this.world.removeCharacterController(this.controller);
  }
}

export class PhysicsWorld {
  readonly world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  private readonly characters: CharacterMotor[] = [];
  readonly primary: CharacterMotor;

  constructor(spawn: Vector) {
    this.world.timestep = physicsStep;
    this.primary = this.addCharacter(spawn);
  }

  get probe() {
    return this.primary.body;
  }

  addCharacter(spawn: Vector): CharacterMotor {
    const motor = new CharacterMotor(this.world, spawn);
    this.characters.push(motor);
    return motor;
  }

  addBox(position: Vector, size: Vector, rotation: Rotation, dynamic = false) {
    const description = dynamic
      ? RAPIER.RigidBodyDesc.dynamic()
      : RAPIER.RigidBodyDesc.fixed();
    description
      .setTranslation(position.x, position.y, position.z)
      .setRotation(rotation);
    if (dynamic)
      description
        .setLinearDamping(0.35)
        .setAngularDamping(0.45)
        .setCcdEnabled(true);
    const body = this.world.createRigidBody(description);
    this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2)
        .setFriction(0.7)
        .setRestitution(dynamic ? 0.2 : 0),
      body,
    );
    return body;
  }

  addTerrain(vertices: Float32Array, indices: Uint32Array) {
    const terrain = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    this.world.createCollider(
      RAPIER.ColliderDesc.trimesh(
        vertices,
        indices,
        RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES,
      ).setFriction(0.8),
      terrain,
    );
    return terrain;
  }

  step(
    seconds: number,
    motion: CharacterMotion,
    active = this.primary,
    companion = idle,
  ): void {
    for (const character of this.characters)
      character.prepareStep(seconds, character === active ? motion : companion);
    this.world.step();
  }

  moveProbe(position: Vector): void {
    this.primary.move(position);
  }

  firstFixedHit(
    origin: Vector,
    direction: Vector,
    distance: number,
  ): number | undefined {
    return this.world.castRay(
      new RAPIER.Ray(origin, direction),
      distance,
      true,
      RAPIER.QueryFilterFlags.ONLY_FIXED,
    )?.timeOfImpact;
  }

  canPlaceCharacter(position: Vector, ignored: CharacterMotor): boolean {
    const shape = new RAPIER.Capsule(probeHalfSegment, probeRadius);
    return !this.world.intersectionWithShape(
      position,
      { x: 0, y: 0, z: 0, w: 1 },
      shape,
      RAPIER.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      ignored.body,
    );
  }

  dispose(): void {
    for (const character of this.characters) character.dispose();
    this.world.free();
  }
}
