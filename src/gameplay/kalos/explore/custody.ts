import { handsUp } from "./restraint";
import { PoseLayer } from "./pose";
import { PursuitHold, type Effort } from "./struggle";
import { Traversal } from "./traversal";
import * as T from "three";
import {
  CharacterMotor,
  characterFootOffset as feet,
  type PhysicsWorld,
} from "../../../engine/physics/physics-world";
import { neighbours } from "../../kalagun/neighbours";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { performResident as perform } from "../../kalagun/cast/performance";
import { type creatorRig } from "../models/creator";
import {
  type createVehiclePhysics,
  vehicleYaw,
} from "../../vehicles/vehicle-physics";
export { PoseLayer, reach } from "./pose";
import { contacts } from "./contact";
import { seatFade } from "./boarding";
import { carTake, doorTravel, travelSeconds } from "./carTake";
import { address, places, type Point } from "./places";
import { distance, facing } from "./patrol";
import type { Wanted } from "./wanted";

const V = T.Vector3;
const station = places.find((p) => p.kind === "police")!;
type Cruiser = {
  frame: T.Group;
  motor: ReturnType<typeof createVehiclePhysics>;
  rig: ReturnType<typeof creatorRig>;
  taken: boolean;
};
type Actor = { root: T.Group; anim: ReturnType<typeof perform> };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const position = (p: Point, y: number) => new V(p.x, y, p.z);
export function seatPose(
  actor: Actor,
  v: Cruiser,
  seat: "driver" | "front" | "rear",
) {
  const { root, anim } = actor,
    driver = seat === "driver",
    rear = seat === "rear";
  const hinge = v.rig.doors.find(
    (o) =>
      o.door.name ===
      (rear
        ? "door_rear_right"
        : driver
          ? "door_front_left"
          : "door_front_right"),
  )!;
  const { door, angle } = hinge,
    c = v.rig.cabin!,
    take = carTake(root);
  const hip = rear ? c.back! : driver ? c.hip : c.hip.clone().setX(-c.hip.x);
  const out = new V(
    driver ? 1.93 : -1.93,
    0,
    -(door.position.z + door.userData.grip.z) + 0.19,
  );
  function clear() {
    take.restore();
  }
  return {
    out,
    door,
    clear,
    sample(dt: number, progress: number, exit: boolean, angleOut = 0) {
      clear();
      const time = travelSeconds * progress;
      const path = doorTravel(time, exit, driver);
      if (root.parent !== v.frame) v.frame.add(root);
      anim.update(dt, 0, true, path.inside > 0.4 ? "Sit" : undefined);
      anim.layer(
        dt,
        driver && path.grip > 0.05 ? "Steer" : undefined,
        undefined,
        true,
      );
      door.rotation.y = path.door * T.MathUtils.degToRad(angle);
      take.apply(
        v.frame,
        c,
        hip,
        door,
        time,
        exit,
        out,
        angleOut,
        dt,
        driver,
        v.motor.telemetry.wheels[0]?.steer ?? 0,
      );
    },
  };
}
const ground = (p: PhysicsWorld, v: T.Vector3) => {
  const h = p.firstFixedHit(
    { x: v.x, y: v.y + 1.25, z: v.z },
    { x: 0, y: -1, z: 0 },
    2.5,
  );
  if (h === undefined || h < 0.7) return;
  return new V(v.x, v.y + 1.25 - h + feet + 0.025, v.z);
};
function landing(
  physics: PhysicsWorld,
  v: Cruiser,
  seat: ReturnType<typeof seatPose>,
  ignore: CharacterMotor,
) {
  const point = v.frame.localToWorld(seat.out.clone().setY(0)),
    d = ground(physics, point);
  if (!d || !physics.canPlaceCharacter(d, ignore)) return;
  const a = v.frame.localToWorld(new V(seat.out.x * 0.48, 1, seat.out.z)),
    ray = d.clone().sub(a);
  if (
    physics.firstFixedHit(a, ray.clone().normalize(), ray.length()) !==
    undefined
  )
    return;
  seat.out.y = v.frame.worldToLocal(d.clone().sub(new V(0, feet, 0))).y;
  return d;
}
export function uniformed(i: number) {
  const recipe = neighbourRecipe(neighbours[(i * 3 + 2) % neighbours.length]!);
  Object.assign(recipe, {
    bag: 0,
    headwear: "cap",
    headwearDye: "#102036",
    hair: 3,
    audio: 0,
    chain: 0,
    fabric: "#1b4063",
    collarDye: "#102036",
    trouserDye: "#14243b",
    shoeDye: "#141824",
    badge: 1,
    beltStyle: 1,
    trim: "#f3bc62",
    shirt: 5,
    sleeve: 3,
  });
  const { root } = createSkin(recipe, "Marine patrol " + i);
  const anim = perform(root, i * 0.33, seatFade);
  anim.reset();
  return { root, anim };
}
export class Officer {
  vault: Traversal;
  actor: Actor;
  motor: CharacterMotor;
  seat: ReturnType<typeof seatPose>;
  ik: ReturnType<typeof contacts>;
  mode: "ride" | "out" | "foot" | "in" = "ride";
  time = 0;
  speed = 0;
  yaw = 0;
  stamina = 1;
  turn = 0;
  blocked = 0;
  goal?: Point;
  doorPoint = new V();
  prev = new V();
  constructor(
    readonly physics: PhysicsWorld,
    readonly scene: T.Scene,
    readonly v: Cruiser,
    readonly driver: boolean,
    i: number,
  ) {
    this.actor = uniformed(i);
    this.ik = contacts(this.actor.root);
    this.seat = seatPose(this.actor, v, driver ? "driver" : "front");
    this.motor = new CharacterMotor(physics.world, v.frame.position);
    this.motor.yieldToCars();
    this.vault = new Traversal(physics, this.motor);
    this.motor.setSeated(true, v.frame.position);
    this.seat.sample(0.03, 1, false);
  }
  get pos() {
    return this.motor.body.translation();
  }
  exit() {
    const p = landing(this.physics, this.v, this.seat, this.motor);
    if (!p || this.mode !== "ride" || this.v.motor.speed() > 0.48) return false;
    this.doorPoint.copy(p);
    this.time = 0;
    this.mode = "out";
    return true;
  }
  board() {
    this.doorPoint.copy(this.v.frame.localToWorld(this.seat.out.clone()));
    if (this.mode !== "foot" || distance(this.pos, this.doorPoint) > 0.32)
      return;
    this.seat.out.copy(
      this.v.frame.worldToLocal(position(this.pos, this.pos.y - feet)),
    );
    this.motor.setSeated(true, this.pos);
    this.time = 0;
    this.mode = "in";
  }
  step(dt: number, goal?: Point, max = 4.85, look?: number) {
    this.goal = goal;
    if (this.mode === "ride") return;
    if (this.mode !== "foot") {
      this.time += dt;
      if (this.time < 3.55) return;
      this.seat.clear();
      this.seat.door.rotation.y = 0;
      if (this.mode === "out") {
        this.mode = "foot";
        this.scene.attach(this.actor.root);
        this.yaw = vehicleYaw(this.v.motor.body);
        this.motor.setSeated(false, this.doorPoint);
        this.prev.copy(this.doorPoint);
      } else this.mode = "ride";
      return;
    }
    const p = this.pos;
    const d = goal ? distance(p, goal) : 0;
    const actual = distance(p, this.prev) / dt;
    this.prev.copy(p);
    this.blocked = this.speed > 1 && actual < 0.25 ? this.blocked + dt : 0;
    if (this.blocked > 0.28) {
      this.turn = 0.62;
      this.blocked = 0;
    }
    this.turn = Math.max(0, this.turn - dt);
    let heading = goal && d > 0.13 ? facing(p, goal) : this.yaw;
    if (this.turn > 0) heading += 1.28;
    const desired = Math.min(
      max,
      this.stamina < 0.08 ? 2.6 : 5.65,
      Math.max(0, d - 0.055) * 5,
    );
    this.speed = T.MathUtils.damp(this.speed, desired, 13, dt);
    this.stamina = T.MathUtils.clamp(
      this.stamina + (this.speed > 3.2 ? -0.037 : 0.055) * dt,
      0,
      1,
    );
    this.yaw += wrap((look ?? heading) - this.yaw) * (1 - Math.exp(-dt * 12));
    if (
      (this.vault.active || (max > 4 && d > 0.42 && this.stamina > 0.2)) &&
      this.vault.tick(dt, heading, this.speed, false, true)
    )
      return;
    this.motor.prepareStep(dt, {
      x: -Math.sin(heading) * this.speed,
      z: -Math.cos(heading) * this.speed,
      jump: max > 4 && d > 3 && this.vault.gap(heading, this.speed),
    });
  }
  draw(
    dt: number,
    terrain: Parameters<ReturnType<typeof contacts>["ground"]>[0],
  ) {
    const { root, anim } = this.actor;
    this.vault.layer.restore();
    this.ik.reset();
    root.visible = this.mode !== "ride" || !this.v.taken;
    if (this.mode !== "foot") {
      this.seat.sample(
        dt,
        this.mode === "ride" ? 1 : Math.min(1, Math.max(0, this.time - (3.55 - travelSeconds) / 2) / travelSeconds),
        this.mode === "out",
        this.mode === "in" ? wrap(this.yaw - vehicleYaw(this.v.motor.body)) : 0,
      );
      return;
    }
    root.position.copy(this.pos);
    root.position.y -= feet;
    root.rotation.set(0, this.yaw, 0);
    anim.update(dt, this.speed, this.motor.isGrounded);
    anim.layer(dt);
    if (this.motor.isGrounded) this.ik.ground(terrain);
    this.vault.draw(root);
  }
  dispose() {
    this.motor.dispose();
    this.physics.world.removeRigidBody(this.motor.body);
    this.actor.anim.dispose();
    this.actor.root.removeFromParent();
    this.actor.root.traverse((o) => {
      if (o instanceof T.SkinnedMesh) {
        o.skeleton.dispose();
        o.geometry.dispose();
      }
    });
  }
}
export class Crew {
  officers: Officer[];
  constructor(physics: PhysicsWorld, scene: T.Scene, v: Cruiser, i: number) {
    this.officers = [
      new Officer(physics, scene, v, true, i * 2),
      new Officer(physics, scene, v, false, i * 2 + 1),
    ];
  }
  get parked() {
    return this.officers.some((a) => a.mode !== "ride");
  }
  dispose() {
    this.officers.forEach((a) => a.dispose());
  }
}
type Unit = { crew: Crew; active: boolean; v: Cruiser; seen: boolean };
export type CustodyStage = "Free" | "Busted" | "Blackout" | "Release";

export function stationExit(physics: PhysicsWorld) {
  // The streamed entrance apron extends 5.2 m from the door. Stay beyond
  // it even when the station interior has not yet streamed in.
  for (const depth of [6.25, 7.35, 8.45])
    for (const offset of [0, -1.2, 1.2, -2.5, 2.5, -4, 4]) {
      const p = address(station, offset, station.l / 2 + depth);
      const spot = ground(physics, position(p, station.floor));
      if (spot && physics.canPlaceCharacter(spot, physics.primary)) return spot;
    }
}
const local = (v: Cruiser, x: number, z: number) =>
  v.frame.localToWorld(new V(x, 0, z));
const front = (p: Point, a: number, d: number, side = 0) => ({
  x: p.x - Math.sin(a) * d + Math.cos(a) * side,
  z: p.z - Math.cos(a) * d - Math.sin(a) * side,
});
// Walk around the end of the closest intervening chassis instead of aiming through it.
export function around(
  p: Point,
  to: Point,
  cars: Cruiser[],
  clear: (p: Point, b: Point) => boolean,
) {
  for (const car of cars) {
    if (distance(p, car.frame.position) > 7) continue;
    const a = car.frame.worldToLocal(position(p, car.frame.position.y)),
      b = car.frame.worldToLocal(position(to, car.frame.position.y));
    const d = distance(a, b);
    if (d < 0.25) continue;
    let blocked = false;
    for (let t = 0.15; t < Math.min(6, d); t += 0.19) {
      if (
        Math.abs(a.x + ((b.x - a.x) * t) / d) < 1.3 &&
        Math.abs(a.z + ((b.z - a.z) * t) / d) < 2.65
      ) {
        blocked = true;
        break;
      }
    }
    if (!blocked) continue;
    const x = Math.sign(a.x || 1),
      z = Math.sign(a.z || 1);
    if (Math.abs(a.z) >= 2.68)
      return local(car, Math.sign(b.x || 1) * 1.65, z * 3.05);
    return local(
      car,
      x * 1.65,
      (Math.abs(b.z) > 2.7 ? Math.sign(b.z) : z) * 3.05,
    );
  }
  if (!clear(p, to) && distance(p, to) > 1.4) {
    const yaw = facing(p, to);
    for (const k of [0.65, -0.65, 1.2, -1.2, 1.65, -1.65]) {
      const q = front(p, yaw + k, 1.8);
      if (clear(p, q)) return q;
    }
  }
  return to;
}
export class Custody {
  stage: CustodyStage = "Free";
  time = 0;
  sight = Infinity;
  onFoot = false;
  near = false;
  yielding = false;
  private yieldAge = 0;
  private yieldPose = new PoseLayer();
  heading = 0;
  private moved = false;
  hold?: PursuitHold;
  private restrained?: PursuitHold;
  private recovering?: PursuitHold;
  get launch() {
    return !!this.recovering?.launch;
  }
  private finishRecovery() {
    this.recovering?.dispose();
    this.recovering = undefined;
  }
  get paired() {
    return this.contest || !!this.restrained;
  }
  get groundedPair() {
    return this.paired && !(this.hold ?? this.restrained)?.standing;
  }
  restorePair() {
    this.yieldPose.restore();
    this.recovering?.restore();
    this.hold?.restore();
    this.restrained?.restore();
  }
  private releasePair() {
    this.restrained?.dispose();
    this.restrained = undefined;
  }
  grace = 0;
  escapes = 0;
  get contest() {
    return !!this.hold?.held;
  }
  get booking() {
    return this.stage !== "Free";
  }
  private endHold() {
    this.hold?.dispose();
    this.hold = undefined;
  }
  constructor(
    readonly physics: PhysicsWorld,
    readonly player: Actor,
    readonly law: Wanted,
    private release: (place: T.Vector3, yaw: number) => void,
  ) {}
  get locked() {
    return this.booking || this.contest;
  }
  reset() {
    this.yieldPose.restore();
    this.yieldAge = 0;
    this.releasePair();
    this.finishRecovery();
    this.endHold();
    this.grace = this.escapes = 0;
    this.stage = "Free";
    this.time = 0;
    this.moved = this.near = this.yielding = this.onFoot = false;
    this.sight = Infinity;
  }
  bust() {
    if (this.locked || !this.law.level) return;
    this.finishRecovery();
    this.endHold();
    this.heading = this.player.root.rotation.y;
    this.stage = "Busted";
    this.near = this.yielding = false;
    this.time = 0;
  }
  private transition(dt: number) {
    this.time += dt;
    if (this.time >= 1.15) this.stage = "Blackout";
    // Only transfer after the screen has gone fully black. If a vehicle
    // occupies the forecourt, wait for a clear point before charging once.
    if (this.time >= 1.55 && !this.moved) {
      const place = stationExit(this.physics);
      if (!place) {
        this.time = 1.55;
        return;
      }
      this.releasePair();
      this.moved = true;
      this.heading = station.r + Math.PI;
      this.law.reset("Booked");
      this.release(place, this.heading);
    }
    if (this.time >= 1.96) this.stage = "Release";
    if (this.time >= 2.55) this.reset();
  }
  tick(
    dt: number,
    units: Unit[],
    vehicles: Cruiser[],
    foot: boolean,
    yieldNow: boolean,
    clear: (a: Point, b: Point) => boolean,
    effort?: Effort,
    dodging = false,
  ) {
    this.grace = Math.max(0, this.grace - dt);
    this.yieldAge = this.yielding ? this.yieldAge + dt : 0;
    if (!foot || !this.law.level) this.yielding = false;
    if (!this.law.level) {
      this.endHold();
      this.grace = this.escapes = 0;
    }
    if (this.law.custody && !this.contest) this.bust();
    if (this.booking) {
      this.transition(dt);
      return;
    }
    const p = this.physics.probe.translation(),
      law = this.law;
    this.sight = Infinity;
    this.onFoot = this.near = false;
    const officers = units.flatMap((u) => u.crew.officers);
    const recovery = this.recovering;
    if (recovery && (!foot || !law.level || !officers.includes(recovery.officer) ||
        recovery.officer.mode !== "foot" || !recovery.follow(dt))) this.finishRecovery();
    if (this.hold && !officers.includes(this.hold.officer)) {
      // An unloaded patrol must never be sampled through a disposed motor.
      this.endHold();
      this.grace = 0.58;
    }
    if (this.hold) {
      const h = this.hold,
        a = h.officer;
      const valid =
        foot &&
        a.mode === "foot" &&
        units.some(
          (u) => u.active && !u.v.taken && u.crew.officers.includes(a),
        ) &&
        (h.held || !dodging) &&
        clear(a.pos, p);
      const result = h.step(dt, valid, effort);
      if (result) {
        if (result === "Busted" || result === "Escape") this.hold = undefined;
        else this.endHold();
        this.grace = result === "Escape" ? 1.5 : 0.58;
        if (result === "Escape") {
          this.escapes++;
          this.recovering = h;
        }
        if (result === "Busted") {
          this.bust();
          // Carry the final restraint pose through the booking fade.
          this.restrained = h;
          this.heading = h.yaw;
          return;
        }
      }
      if (this.contest) {
        this.heading = h.yaw;
        this.onFoot = true;
        this.sight = distance(a.pos, p);
        for (const other of officers)
          if (other !== a) {
            const q = other.pos;
            if (other.mode === "foot" && distance(q, p) < 1.95)
              other.step(dt, front(p, facing(p, q), 2.1), 1.6, facing(q, p));
            else other.step(dt);
          }
        return;
      }
    }
    const navigate = (a: Point, b: Point) => around(a, b, vehicles, clear);
    for (const u of units) {
      const v = u.v,
        range = distance(p, v.frame.position);
      if (
        !this.locked &&
        foot &&
        u.active &&
        law.ready &&
        !law.custody &&
        v.motor.speed() < 0.45 &&
        ((u.seen && range < 24) ||
          (law.last && distance(v.frame.position, law.last) < 11))
      ) {
        if (!u.crew.parked) {
          const side =
            v.frame.worldToLocal(position(p, v.frame.position.y)).x > 0 ? 0 : 1;
          const opened = u.crew.officers[side]!.exit();
          if (!opened || law.level >= 3) u.crew.officers[1 - side]!.exit();
        }
      }
      for (const a of u.crew.officers) {
        if (this.hold?.officer === a || this.recovering?.officer === a) {
          this.onFoot = true;
          this.sight = Math.min(this.sight, distance(a.pos, p));
          continue;
        }
        if (a.mode !== "foot") {
          if (a.mode === "out") this.onFoot = true;
          a.step(dt);
          continue;
        }
        const q = a.pos,
          d = distance(p, q);
        const seen =
          foot && u.active && d < 55 && clear(q, p) && law.matches("", d);
        if (seen) this.sight = Math.min(this.sight, d);
        if (!u.active || !foot || this.locked || v.taken) {
          const to = local(v, a.seat.out.x, a.seat.out.z);
          if (v.taken) {
            a.step(dt);
            continue;
          }
          a.step(dt, navigate(q, to), 2.7);
          if (distance(q, to) < 0.29) a.board();
          continue;
        }
        this.onFoot = true;
        if (seen && d < 8) this.near = true;
        if (seen && d < 8 && !this.recovering && yieldNow) this.yielding = true;
        if (
          seen &&
          d < (this.yielding ? 1.17 : 1.82) &&
          !this.hold &&
          (this.yielding ||
            (!dodging &&
              this.grace <= 0 &&
              law.ready &&
              a.motor.isGrounded &&
              Math.abs(wrap(facing(q, p) - a.yaw)) < 1.18)) &&
          !a.vault.active &&
          Math.abs(q.y - p.y) < 0.86 &&
          this.physics.firstFixedHit(
            new V(q.x, q.y - 0.26, q.z),
            new V(p.x - q.x, 0, p.z - q.z).normalize(),
            d,
          ) === undefined &&
          this.physics.primary.isGrounded &&
          v.motor.speed() < 0.65
        ) {
          if (this.yielding) {
            if (!a.motor.isGrounded || Math.abs(q.y - p.y) > .43) {
              a.step(dt);
              continue;
            }
            this.hold = new PursuitHold(a, this.player.root, this.escapes, this.yieldAge);
            this.heading = this.hold.yaw;
            this.yielding = false;
            a.speed = 0;
            a.step(dt);
            return;
          }
          const aim = facing(q, p);
          const space = front(p, aim, 0.68);
          if (
            clear(p, space) &&
            Math.abs(q.y - p.y) < 0.4 &&
            this.physics.firstFixedHit(
              new V(p.x, p.y - 0.5, p.z),
              new V(-Math.sin(aim), 0, -Math.cos(aim)),
              0.8,
            ) === undefined
          ) {
            this.hold = new PursuitHold(a, this.player.root, this.escapes);
            this.yielding = false;
            continue;
          }
        }
        const goal = seen
          ? front(
              p,
              this.player.root.rotation.y,
              Math.min(d * 0.1, 0.8),
              a.driver ? 0.16 : -0.16,
            )
          : (law.last ?? q);
        const aim = seen && d < 3.2 ? p : navigate(q, goal);
        let off = 0;
        for (const other of officers)
          if (
            other !== a &&
            other.mode === "foot" &&
            distance(q, other.pos) < 1.25
          )
            off += a.driver ? 0.48 : -0.48;
        a.step(
          dt,
          off ? front(aim, facing(q, aim), 0, off) : aim,
          (a.driver ? 5.1 : 5.32) + 0.1 * law.level,
        );
      }
    }
    if (!this.near && !this.locked) this.yielding = false;
  }
  draw(
    dt: number,
    units: Unit[],
    terrain: Parameters<ReturnType<typeof contacts>["ground"]>[0],
  ) {
    for (const u of units)
      for (const a of u.crew.officers)
        if (a.mode !== "ride" || u.v.frame.visible) a.draw(dt, terrain);
    if (this.yielding && !this.hold) handsUp(this.player.root, this.yieldPose, this.yieldAge);
    (this.hold ?? this.restrained ?? this.recovering)?.draw();
  }
}
