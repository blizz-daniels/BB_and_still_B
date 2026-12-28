import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { Condition } from "../../vehicles/vehicle-condition";

type Car = {
  frame: T.Group;
  motor: { body: R.RigidBody };
  rig: { root: T.Group };
  cannon?: T.Group;
  condition: Condition;
  wrecked: boolean;
};
const V = T.Vector3;
const glow = (color: number, opacity = 1) =>
  new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    toneMapped: false,
    depthWrite: false,
  });
const light = (g: T.BufferGeometry, color: number, opacity = 1) =>
  new T.Mesh(g, glow(color, opacity));
export const lockSeconds = 1.85;

export function destroyDrive(condition: Condition) {
  condition.parts.engine =
    condition.parts.transmission =
    condition.parts.radiator =
      1;
  condition.parts.lights = condition.parts.body = condition.parts.glass = 1;
  condition.panels.front = 1;
}

// A single battery can hold the line. One straight, swept pulse at a time.
// The turret leads only during acquisition. Once released the shot cannot steer.
export class TankPulse {
  private fx = new T.Group();
  private ball = new T.IcosahedronGeometry(1, 1);
  private core = light(this.ball, 0xeaffff);
  private halo = light(this.ball, 0x20cbff, 0.35);
  private ring = new T.TorusGeometry(1, 0.034, 7, 48);
  private arcs = [
    light(this.ring, 0x5cf7ff),
    light(this.ring, 0x93baff),
    light(this.ring, 0xf8fcff),
  ];
  private smoke = Array.from({ length: 7 }, () =>
    light(this.ball, 0x242935, 0.76),
  );
  private scorched = new T.MeshStandardMaterial({
    color: 0x343739,
    roughness: 0.98,
    vertexColors: true,
    side: T.DoubleSide,
  });
  private originals = new Map<T.Mesh, T.Material>();
  private burn?: Car;
  private flash = new V();
  private age = 20;
  private cooldown = 0;
  private target?: Car;
  private shot?: { from: Car; to: Car; direction: T.Vector3; left: number };
  charge = 0;
  shots = 0;
  get flying() {
    return !!this.shot;
  }
  get warning() {
    return this.shot
      ? "EMP incoming · Evade"
      : this.charge > 0
        ? "EMP lock · " + Math.ceil((lockSeconds - this.charge) * 10) / 10 + "s"
        : "";
  }
  constructor(
    scene: T.Scene,
    private world: R.World,
    private beep: (hz: number) => void,
  ) {
    this.fx.name = "Pulse effects";
    this.fx.add(this.core, this.halo, ...this.arcs, ...this.smoke);
    scene.add(this.fx);
    this.reset();
  }
  reset() {
    this.shot = this.target = this.burn = undefined;
    this.shots = this.charge = this.cooldown = 0;
    this.age = 20;
    for (const o of this.fx.children) o.visible = false;
    for (const [mesh, mat] of this.originals) mesh.material = mat;
    this.originals.clear();
  }
  dispose() {
    this.reset();
    this.fx.removeFromParent();
    for (const o of [this.core, this.halo, ...this.arcs, ...this.smoke])
      o.material.dispose();
    this.scorched.dispose();
    this.ring.dispose();
    this.ball.dispose();
  }
  private detonate(car?: Car) {
    this.age = 0;
    this.flash.copy(this.core.position);
    this.shot = undefined;
    this.burn = car;
    this.beep(car ? 76 : 152);
    if (car) {
      car.wrecked = true;
      destroyDrive(car.condition);
      car.rig.root.traverse((o) => {
        if (
          o instanceof T.Mesh &&
          o.material instanceof T.MeshStandardMaterial
        ) {
          this.originals.set(o, o.material);
          o.material = this.scorched;
        }
      });
    }
  }
  private effects(dt: number) {
    this.age += dt;
    const t = this.age;
    this.arcs.forEach((o, i) => {
      o.visible = t < 0.82;
      if (!o.visible) return;
      o.position.copy(this.flash);
      o.rotation.set(1.57 - i * 0.63, i * 1.2, t * 3);
      o.scale.setScalar((1 - Math.exp(-4 * t)) * (5.6 - i * 0.8));
      o.material.opacity = Math.max(0, 1 - t / 0.82);
    });
    const car = this.burn;
    this.smoke.forEach((o, i) => {
      o.visible = !!car && t < 9 && t > i * 0.09;
      if (!car || !o.visible) return;
      const u = ((t - i * 0.09) % 1.65) / 1.65;
      o.position
        .set(
          0.35 * Math.sin(i * 8 + t) + u * 0.8,
          1 + u * 3.4,
          -1.37 + 0.26 * Math.cos(i),
        )
        .applyQuaternion(car.frame.quaternion)
        .add(car.frame.position);
      o.scale.setScalar(0.26 + 0.65 * u);
      o.material.opacity = 0.72 * (1 - u) * Math.min(1, (9 - t) / 2);
    });
    if (t >= 9) this.burn = undefined;
  }
  tick(
    dt: number,
    tank: Car | undefined,
    car: Car | undefined,
    visible: boolean,
  ) {
    this.effects(dt);
    this.cooldown = Math.max(0, this.cooldown - dt);
    const shot = this.shot;
    if (shot) {
      const step = Math.min(shot.left, dt * 38);
      const hit = this.world.castRay(
        new R.Ray(this.core.position, shot.direction),
        step,
        true,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        shot.from.motor.body,
      );
      this.core.position.addScaledVector(
        shot.direction,
        hit?.timeOfImpact ?? step,
      );
      shot.left -= step;
      if (hit || shot.left <= 0) {
        const direct =
          hit?.collider.parent()?.handle === shot.to.motor.body.handle;
        this.detonate(direct ? shot.to : undefined);
      }
    } else {
      const pivot = tank?.cannon;
      if (this.target !== car) this.charge = 0;
      this.target = car;
      if (
        !pivot ||
        !tank ||
        !car ||
        car.wrecked ||
        !visible ||
        this.cooldown > 0
      ) {
        this.charge = 0;
      } else {
        const aim = new V().copy(car.motor.body.translation());
        aim.y += 0.26;
        const local = pivot
          .parent!.worldToLocal(aim.clone())
          .sub(pivot.position);
        const yaw = Math.atan2(-local.x, -local.z);
        const error = yaw - pivot.rotation.y;
        const delta = Math.atan2(Math.sin(error), Math.cos(error));
        pivot.rotation.order = "YXZ";
        pivot.rotation.y += T.MathUtils.clamp(delta, -dt * 2.6, dt * 2.6);
        pivot.rotation.x = Math.atan2(local.y, Math.hypot(local.x, local.z));
        if (Math.abs(delta) > 0.09) this.charge = 0;
        else {
          if (!this.charge) this.beep(780);
          this.charge += dt;
          this.core.position.set(0, 0, -3.15);
          pivot.localToWorld(this.core.position);
          if (this.charge >= lockSeconds) {
            this.shot = {
              from: tank,
              to: car,
              direction: aim.sub(this.core.position).normalize(),
              left: 102,
            };
            this.charge = 0;
            this.cooldown = 6;
            this.shots++;
            this.beep(242);
          }
        }
      }
    }
    this.core.visible = this.halo.visible =
      !!this.shot || this.charge > 0 || this.age < 0.4;
    if (this.core.visible) {
      const size = this.shot
        ? 0.46
        : this.charge > 0
          ? 0.1 + (0.28 * this.charge) / lockSeconds
          : 1.8 * (1 - this.age / 0.4);
      this.core.scale.setScalar(size);
      this.halo.position.copy(this.core.position);
      this.halo.scale.setScalar(size * 1.88);
    }
  }
}
