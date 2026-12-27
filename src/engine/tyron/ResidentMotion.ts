// Adapted from blizz-daniels/tyron_myths_and_mythologies at 14a5022, apps/game/src/gameplay/ResidentMotion.ts.
import * as THREE from "three";
import type RAPIER from "@dimforge/rapier3d-compat";
interface Resident {
  root: THREE.Group;
  animate(seconds: number, speed: number, speaking?: boolean): void;
  dispose(): void;
}

type Waypoint = readonly [x: number, z: number];

export class ResidentMotion {
  private readonly body: RAPIER.RigidBody;
  private readonly probe: RAPIER.Capsule;
  private readonly center = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();
  private readonly identity = new THREE.Quaternion();
  private readonly route: readonly Waypoint[];
  private readonly offset: number;
  private readonly homeYaw: number;
  private readonly pace: number;
  private waypoint = 1;
  private delay = 0;
  private speed = 0;
  private blockedFor = 0;
  private talkingFor = 0;

  public constructor(
    public readonly character: Resident,
    pace: number,
    private readonly physics: RAPIER.World,
    private readonly rapier: typeof RAPIER,
    waypoints: readonly Waypoint[] = [],
    private readonly interactionPosition?: THREE.Vector3,
  ) {
    const { position, rotation, scale } = character.root;
    this.homeYaw = rotation.y;
    this.offset = scale.x * 0.93;
    this.probe = new rapier.Capsule(0.51 * scale.x, 0.31 * scale.x);
    this.pace = pace;
    this.route = waypoints.length ? [[position.x, position.z], ...waypoints] : [];
    const description = this.route.length
      ? rapier.RigidBodyDesc.kinematicPositionBased()
      : rapier.RigidBodyDesc.fixed();
    this.body = physics.createRigidBody(description.setTranslation(position.x, position.y + this.offset, position.z));
    physics.createCollider(rapier.ColliderDesc.capsule(0.62 * scale.x, 0.31 * scale.x), this.body);
  }

  // Opt in only where the district supplies its own two-way contact solver.
  public yieldToPedestrians(): void {
    this.body.setBodyType(this.rapier.RigidBodyType.KinematicPositionBased, true);
    this.body.collider(0).setSensor(true);
  }

  public displace(x: number, z: number): void {
    const at = this.character.root.position;
    this.center.set(at.x, at.y + this.offset, at.z);
    this.direction.set(x, 0, z);
    const hit = this.physics.castShape(
      this.center,
      this.identity,
      this.direction,
      this.probe,
      0.01,
      1,
      false,
      this.rapier.QueryFilterFlags.ONLY_FIXED,
    );
    if (!hit) at.add(this.direction);
    this.body.setNextKinematicTranslation({ x: at.x, y: at.y + this.offset, z: at.z });
  }

  public talk(player: THREE.Vector3): void {
    const { position } = this.character.root;
    this.turn(Math.atan2(position.x - player.x, position.z - player.z), 1);
    this.speed = 0;
    this.talkingFor = 2.95;
  }

  public update(delta: number, player: THREE.Vector3): void {
    const { position } = this.character.root;
    this.talkingFor = position.distanceToSquared(player) < 25 ? Math.max(0, this.talkingFor - delta) : 0;
    if (this.talkingFor) {
      this.turn(Math.atan2(position.x - player.x, position.z - player.z), delta * 9);
    } else if (this.route.length) {
      this.walk(delta);
    } else {
      this.turn(this.homeYaw, delta * 5);
      this.speed = 0;
    }
    this.character.animate(delta, this.speed, this.talkingFor > 0);
  }

  public dispose(): void {
    this.physics.removeRigidBody(this.body);
    this.character.dispose();
  }

  private walk(delta: number): void {
    if (this.delay > 0) {
      this.delay -= delta;
      this.speed = 0;
      return;
    }
    const { position } = this.character.root;
    const [x, z] = this.route[this.waypoint]!;
    const dx = x - position.x;
    const dz = z - position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.09) {
      this.advance(0.42);
      this.speed = 0;
      return;
    }

    const angle = this.turn(Math.atan2(-dx, -dz), delta * 8);
    this.speed = THREE.MathUtils.damp(this.speed, this.pace * Math.max(0, Math.cos(angle)), 7, delta);
    const step = Math.min(distance, this.speed * delta);
    if (step < 0.002) {
      this.speed = 0;
      return;
    }
    this.direction.set((dx * step) / distance, 0, (dz * step) / distance);
    this.center.set(position.x, position.y + this.offset, position.z);
    const hit = this.physics.castShape(
      this.center,
      this.identity,
      this.direction,
      this.probe,
      0.045,
      1,
      false,
      this.rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      undefined,
      this.body,
    );
    const fraction = hit?.time_of_impact ?? 1;
    if (fraction < 0.35) {
      this.speed = 0;
      this.blockedFor += delta;
      if (this.blockedFor > 1.3) this.advance(0.45);
      return;
    }

    this.blockedFor = 0;
    position.addScaledVector(this.direction, fraction);
    this.body.setNextKinematicTranslation({ x: position.x, y: position.y + this.offset, z: position.z });
    if (this.interactionPosition) {
      this.interactionPosition.x = position.x;
      this.interactionPosition.z = position.z;
    }
  }

  private advance(delay: number): void {
    this.waypoint = (this.waypoint + 1) % this.route.length;
    this.delay = delay;
    this.speed = 0;
    this.blockedFor = 0;
  }

  private turn(yaw: number, amount: number): number {
    const rotation = this.character.root.rotation;
    const difference = Math.atan2(Math.sin(yaw - rotation.y), Math.cos(yaw - rotation.y));
    rotation.y += difference * Math.min(1, amount);
    return difference;
  }
}
