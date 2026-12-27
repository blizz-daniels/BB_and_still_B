import * as T from "three";
import {
  CharacterMotor,
  characterFootOffset as feet,
  type PhysicsWorld,
} from "../../../engine/physics/physics-world";
import { neighbours } from "../../kalagun/neighbours";
import { createSkin, neighbourRecipe } from "../../kalagun/cast/model";
import { perform } from "../../kalagun/cast/performance";
import { type creatorRig } from "../models/creator";
import {
  type createVehiclePhysics,
  vehicleYaw,
  parked,
} from "../../vehicles/vehicle-physics";
import { contacts, solve } from "./contact";
import { boardingPose, boardSeconds, footwell, seatFade } from "./boarding";
import { carTake, doorTravel, travelSeconds } from "./carTake";
import { address, places, type Point } from "./places";
import { distance, facing, PatrolRoads, pursuitInput } from "./patrol";
import type { Wanted } from "./wanted";

const V = T.Vector3,
  s = T.MathUtils.smoothstep;
const station = places.find((p) => p.kind === "police")!;
const bay = address(station, 0, station.l / 2 + 15.5);
type Cruiser = {
  frame: T.Group;
  motor: ReturnType<typeof createVehiclePhysics>;
  rig: ReturnType<typeof creatorRig>;
  taken: boolean;
};
type Actor = { root: T.Group; anim: ReturnType<typeof perform> };
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const position = (p: Point, y: number) => new V(p.x, y, p.z);
const bone = (g: T.Group, name: string) => g.getObjectByName(name)!;
export function reach(g: T.Group, side: string, target: T.Vector3, w: number) {
  solve(
    bone(g, "shoulder" + side),
    bone(g, "elbow" + side),
    bone(g, "hand" + side),
    target,
    new V(side === "R" ? 0.55 : -0.55, -1, 0.35).applyQuaternion(
      g.getWorldQuaternion(new T.Quaternion()),
    ),
    w,
  );
}
// Save local rotations only. Remove the contact layer before the next mixer sample.
export class PoseLayer {
  saved = new Map<T.Object3D, T.Quaternion>();
  save(g: T.Group, names: string[]) {
    for (const n of names) {
      const b = bone(g, n);
      if (!this.saved.has(b)) this.saved.set(b, b.quaternion.clone());
    }
  }
  arms(g: T.Group) {
    this.save(g, ["shoulderL", "elbowL", "shoulderR", "elbowR", "chest"]);
  }
  restore() {
    for (const [b, q] of this.saved) b.quaternion.copy(q);
    this.saved.clear();
  }
}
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
    take = carTake(root),
    ik = contacts(root),
    legs = footwell(root);
  const hip = rear ? c.back! : driver ? c.hip : c.hip.clone().setX(-c.hip.x);
  const out = new V(
    driver ? 1.93 : -1.93,
    0,
    -(door.position.z + door.userData.grip.z) + 0.19,
  );
  function clear() {
    take?.restore();
    ik.reset();
    legs.reset();
  }
  return {
    out,
    door,
    clear,
    sample(dt: number, progress: number, exit: boolean, angleOut = 0) {
      clear();
      const time = travelSeconds * progress,
        t = (exit ? 1 - progress : progress) * boardSeconds;
      const seated = t > 1;
      if (root.parent !== v.frame) v.frame.add(root);
      anim.update(dt, 0, true, seated ? "Sit" : "Reach");
      anim.layer(
        dt,
        seated ? (driver ? "Steer" : "Rider") : exit ? "Exit" : "Enter",
        seated ? undefined : progress,
        true,
      );
      if (take) {
        door.rotation.y =
          doorTravel(time, exit).door * T.MathUtils.degToRad(angle);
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
      } else {
        const sign = driver ? 1 : -1,
          offset = rear ? v.rig.rear!.offset : 0;
        const base = hip.clone().add(new V(0, -0.977, 0));
        const pose = boardingPose(
          t,
          new V(Math.abs(out.x), out.y, out.z - offset),
          new V(Math.abs(base.x), base.y, base.z - offset),
          1.8,
        );
        door.rotation.y = pose.door * T.MathUtils.degToRad(angle);
        root.position.set(pose.pos.x * sign, pose.pos.y, pose.pos.z + offset);
        const start = s(t, 0, 0.55);
        root.position.lerp(out, 1 - start);
        root.rotation.set(
          pose.lean,
          angleOut + wrap(sign * pose.yaw - angleOut) * start,
          0,
          "YXZ",
        );
        legs.fit(t);
        ik.vehicle(v.frame, base, door, t, 0, false, dt, driver);
      }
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
      this.stamina + (this.speed > 3.2 ? -0.068 : 0.055) * dt,
      0,
      1,
    );
    this.yaw += wrap((look ?? heading) - this.yaw) * (1 - Math.exp(-dt * 12));
    this.motor.prepareStep(dt, {
      x: -Math.sin(heading) * this.speed,
      z: -Math.cos(heading) * this.speed,
      jump: false,
    });
  }
  draw(
    dt: number,
    terrain: Parameters<ReturnType<typeof contacts>["ground"]>[0],
  ) {
    const { root, anim } = this.actor;
    this.ik.reset();
    root.visible = this.mode !== "ride" || !this.v.taken;
    if (this.mode !== "foot") {
      this.seat.sample(
        dt,
        this.mode === "ride" ? 1 : Math.min(1, this.time / 3.55),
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
export type CustodyStage =
  | "Free"
  | "Surrender"
  | "Apprehend"
  | "Restrain"
  | "Escort"
  | "Board"
  | "Transport"
  | "Arrival"
  | "Reception"
  | "Booking"
  | "Detention"
  | "Release";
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
  officer?: Officer;
  rear?: ReturnType<typeof seatPose>;
  time = 0;
  stalled = 0;
  wait = 0;
  leg = 0;
  angle = 0;
  target?: Point;
  heading = 0;
  layer = new PoseLayer();
  path?: PatrolRoads;
  steer = parked;
  aim?: Point;
  routeTime = 0;
  order = { x: 0, z: 0 };
  sight = Infinity;
  onFoot = false;
  near = false;
  yielding = false;
  private exit?: T.Vector3;
  bonded = false;
  postBond(pay: () => boolean) {
    if (this.stage !== "Detention" || this.bonded) return;
    if (!pay()) {
      this.say("Bond unavailable · Wait for release");
      return;
    }
    this.bonded = true;
    this.set("Release");
  }
  private facingOut = 0;
  private cuffs: T.Mesh[];
  constructor(
    readonly physics: PhysicsWorld,
    readonly scene: T.Scene,
    readonly player: Actor,
    readonly law: Wanted,
    readonly say: (m: string) => void,
  ) {
    this.cuffs = ["R", "L"].map((side) => {
      const cuff = new T.Mesh(
        new T.TorusGeometry(0.055, 0.012, 6, 16),
        new T.MeshStandardMaterial({ color: 0xbdc9d3, metalness: 0.42 }),
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.visible = false;
      bone(player.root, "hand" + side).add(cuff);
      return cuff;
    });
  }
  get locked() {
    return this.stage !== "Free";
  }
  get riding() {
    return (
      this.stage === "Transport" ||
      this.stage === "Board" ||
      this.stage === "Arrival"
    );
  }
  get car() {
    return this.officer?.v;
  }
  private set(stage: CustodyStage) {
    this.stage = stage;
    this.time = this.stalled = this.wait = 0;
    this.leg = 0;
    this.target = undefined;
    this.order = { x: 0, z: 0 };
    this.steer = parked;
    if (stage !== "Free")
      this.say(
        {
          Surrender: "Hands up · Stay still",
          Apprehend: "Caught · Hold still",
          Restrain: "Securing restraints",
          Escort: "Escort to patrol car",
          Board: "Rear seat · Mind your head",
          Transport: "Lagoon Marine Police",
          Arrival: "Arriving at Marine Police",
          Reception: "Escort to reception",
          Booking: "Booking · Statement taken",
          Detention: "Temporary hold · Release in 12 seconds",
          Release: "Released pending review",
        }[stage],
      );
  }
  restore() {
    this.layer.restore();
    this.rear?.clear();
  }
  reset() {
    this.restore();
    this.cuffs.forEach((o) => (o.visible = false));
    if (this.rear) this.rear.door.rotation.y = 0;
    this.bonded = false;
    this.officer = this.rear = this.aim = this.path = this.exit = undefined;
    this.yielding = this.onFoot = this.near = false;
    this.set("Free");
  }
  finish(booked: boolean) {
    this.law.reset(
      booked ? (this.bonded ? "Bail posted" : "Booked") : "Under review",
    );
    this.reset();
    this.say(
      booked ? "Released · Case recorded" : "Field release · Case under review",
    );
  }
  tick(
    dt: number,
    units: Unit[],
    vehicles: Cruiser[],
    foot: boolean,
    yieldNow: boolean,
    clear: (a: Point, b: Point) => boolean,
  ) {
    const p = this.physics.probe.translation(),
      law = this.law;
    this.sight = Infinity;
    this.onFoot = this.near = false;
    const officers = units.flatMap((u) => u.crew.officers);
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
          if (!u.crew.officers[side]!.exit()) u.crew.officers[1 - side]!.exit();
        }
      }
      for (const a of u.crew.officers) {
        if (a === this.officer) continue;
        if (a.mode !== "foot") {
          if (a.mode === "out") this.onFoot = true;
          a.step(dt);
          continue;
        }
        const q = a.pos,
          d = distance(p, q);
        const seen =
          foot && u.active && d < 43 && clear(q, p) && law.matches("", d);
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
        if (seen && d < 8 && yieldNow) this.yielding = true;
        if (
          seen &&
          d < 1.17 &&
          this.physics.primary.isGrounded &&
          v.motor.speed() < 0.65
        ) {
          this.officer = a;
          this.rear = seatPose(this.player, v, "rear");
          this.angle = facing(q, p);
          this.heading = this.angle;
          this.set(this.yielding ? "Surrender" : "Apprehend");
          break;
        }
        const goal = seen
          ? front(
              p,
              this.player.root.rotation.y,
              Math.min(d * 0.1, 0.8),
              a.driver ? 0.16 : -0.16,
            )
          : (law.last ?? q);
        const aim = navigate(q, goal);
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
          a.driver ? 5.35 : 5.6,
        );
      }
    }
    if (!this.near && !this.locked) this.yielding = false;
    if (!this.officer || !this.rear) return;
    const a = this.officer,
      v = a.v,
      car = v.motor.body.translation(),
      yaw = vehicleYaw(v.motor.body);
    if (this.stage === "Transport" && this.time > 135 && !this.exit) {
      const possible = [-3, 3, -4, 4, -6, 6, -8, 8]
        .map((x) => ground(this.physics, local(v, x, 0)))
        .find(
          (p) => p && this.physics.canPlaceCharacter(p, this.physics.primary),
        );
      if (possible) {
        this.exit = possible;
        this.set("Arrival");
      }
    }
    this.time += dt;
    this.order = { x: 0, z: 0 };
    this.steer = parked;
    const q = a.pos;
    const follow = (dest: Point, speed = 1.65) => {
      const target = navigate(p, dest),
        angle = facing(p, target),
        d = distance(p, target);
      const k = Math.min(speed, d * 4) * (distance(p, q) > 2.6 ? 0.24 : 1);
      this.heading = angle;
      this.target = target;
      this.order = { x: -Math.sin(angle) * k, z: -Math.cos(angle) * k };
      const nearDoor = distance(p, station.door) < 4;
      const by = front(p, angle, nearDoor ? -0.62 : 0.14, nearDoor ? 0 : 0.68);
      a.step(dt, navigate(q, by), 2.6, angle);
    };
    switch (this.stage) {
      case "Apprehend":
      case "Surrender":
      case "Restrain": {
        this.heading = this.angle;
        a.step(dt, front(p, this.angle, -0.72, 0.12), 1.6, this.angle);
        if (this.stage === "Restrain") {
          if (this.time > 2.15) this.set("Escort");
        } else if (this.time > (this.yielding ? 1.65 : 1.12))
          this.set("Restrain");
        break;
      }
      case "Escort": {
        const goal = local(v, this.rear.out.x, this.rear.out.z);
        if (distance(p, goal) > 0.21) follow(goal);
        else {
          this.heading = yaw - 1.5;
          const support = local(v, -2.04, this.rear.out.z + 1.08);
          a.step(dt, navigate(q, support), 2.25, facing(q, p));
          this.wait += dt;
          if (distance(q, support) < 0.36 || this.wait > 2.1) {
            this.rear.out.copy(v.frame.worldToLocal(position(p, p.y - feet)));
            this.facingOut = wrap(this.player.root.rotation.y - yaw);
            this.physics.primary.setSeated(true, car);
            this.set("Board");
          }
        }
        if (this.time > 28) this.finish(false);
        break;
      }
      case "Board": {
        this.physics.primary.setSeated(true, car);
        const home = local(v, a.seat.out.x, a.seat.out.z);
        if (this.time < 3.4) a.step(dt, undefined, 0, facing(q, p));
        else if (a.mode === "foot") {
          a.step(dt, navigate(q, home), 2.8);
          if (distance(q, home) < 0.3) a.board();
        } else a.step(dt);
        if (a.mode === "ride") {
          this.set("Transport");
          this.path = new PatrolRoads();
          this.path.route(bay);
          this.routeTime = 0;
        } else if (this.time > 22 && a.mode === "foot") {
          this.set("Arrival");
          this.wait = 1;
        }
        break;
      }
      case "Transport": {
        this.physics.primary.setSeated(true, car);
        const d = distance(car, bay),
          speed = v.motor.speed();
        this.routeTime -= dt;
        if (this.routeTime <= 0) {
          this.routeTime = 0.22;
          this.aim = this.path!.aim(car, bay, speed, d < 23 && clear(car, bay));
        }
        const error = wrap(facing(car, this.aim!) - yaw);
        this.stalled = speed < 0.48 && d > 9 ? this.stalled + dt : 0;
        if (this.stalled > 2) {
          this.wait = 1.75;
          this.stalled = 0;
        }
        this.wait = Math.max(0, this.wait - dt);
        if (d > 7 && this.time < 125) {
          this.steer = pursuitInput(
            car,
            yaw,
            speed,
            this.aim!,
            d + 3,
            speed,
            this.wait > 0,
          );
          if (Math.abs(error) > 2.2 && speed < 1 && this.wait <= 0)
            this.wait = 1.9;
        } else if (speed < 0.42) {
          const exit = landing(
            this.physics,
            v,
            this.rear,
            this.physics.primary,
          );
          if (exit) {
            this.exit = exit;
            a.exit();
            this.set("Arrival");
          } else if (this.time > 125) {
            this.exit = ground(this.physics, local(v, 2, 1.2));
            if (this.exit) this.set("Arrival");
          }
        }
        break;
      }
      case "Arrival": {
        a.step(dt);
        this.exit ??= ground(this.physics, local(v, -1.93, 1.3));
        if (!this.exit) {
          if (this.time > 6) this.exit = position(car, car.y + 1.5);
          break;
        }
        this.rear.out.copy(
          v.frame.worldToLocal(position(this.exit, this.exit.y - feet)),
        );
        if (a.mode === "ride") a.exit();
        if (this.time > 3.8) {
          this.rear.clear();
          this.rear.door.rotation.y = 0;
          this.physics.primary.setSeated(false, this.exit);
          if (distance(this.exit, station.door) > 45 || a.mode === "ride")
            this.finish(false);
          else this.set("Reception");
        }
        break;
      }
      case "Reception": {
        const goals = [
          address(station, 0, station.l / 2 + 6),
          address(station, 0, station.l / 2 + 0.5),
          address(station, 0, -1.68),
        ];
        const goal = goals[this.leg]!;
        follow(goal, 1.95);
        if (distance(p, goal) < 0.43 && ++this.leg === goals.length)
          this.set("Booking");
        if (this.time > 38) this.finish(false);
        break;
      }
      case "Detention": {
        // Short, supervised wait in reception. No fee is necessary to regain control.
        this.heading = station.r;
        a.step(dt, front(p, this.heading, -0.25, 0.83), 1.6, this.heading);
        if (this.time >= 12) this.set("Release");
        break;
      }
      case "Booking":
      case "Release": {
        this.heading = station.r;
        a.step(dt, front(p, this.heading, -0.25, 0.83), 1.6, this.heading);
        if (this.stage === "Booking" && this.time > 3)
          this.set(this.law.level >= 4 ? "Detention" : "Release");
        else if (this.stage === "Release" && this.time > 1.65)
          this.finish(true);
        break;
      }
    }
  }
  draw(
    dt: number,
    units: Unit[],
    terrain: Parameters<ReturnType<typeof contacts>["ground"]>[0],
  ) {
    for (const u of units)
      for (const a of u.crew.officers)
        if (a.mode !== "ride" || u.v.frame.visible) a.draw(dt, terrain);
    if (!this.officer || !this.rear) return;
    const g = this.player.root,
      o = this.officer.actor.root;
    if (this.riding) {
      const exit = this.stage === "Arrival";
      this.rear.sample(
        dt,
        this.stage === "Transport" ? 1 : Math.min(1, this.time / 3.6),
        exit,
        exit ? 0 : this.facingOut,
      );
      this.scene.attach(g);
    } else
      g.rotation.y +=
        wrap(this.heading - g.rotation.y) * (1 - Math.exp(-8 * dt));
    this.layer.arms(g);
    const first = this.stage === "Surrender" || this.stage === "Apprehend";
    const raise = first
      ? s(this.time, 0, 0.62)
      : this.stage === "Restrain"
        ? 1 - s(this.time, 0, 1)
        : 0;
    const cuff =
      this.stage === "Restrain"
        ? s(this.time, 0.28, 1.22)
        : first
          ? 0
          : this.stage === "Release"
            ? 1 - s(this.time, 0.16, 1.46)
            : 1;
    if (this.stage === "Apprehend")
      bone(g, "chest").rotateX(
        -0.32 * Math.sin(Math.PI * Math.min(1, this.time / 1.12)),
      );
    for (const [i, side] of ["R", "L"].entries()) {
      const k = i ? -1 : 1;
      const goal = g.localToWorld(
        new V(
          k * (0.43 - 0.34 * cuff),
          1.64 - 0.67 * cuff,
          -0.13 + 0.39 * cuff,
        ),
      );
      reach(g, side, goal, Math.min(1, cuff + raise));
      this.cuffs[i]!.visible = cuff > 0.82;
    }
    if (this.officer.mode !== "foot") return;
    this.layer.arms(o);
    const escort = this.stage === "Escort" || this.stage === "Reception";
    if (escort || first || this.stage === "Restrain") {
      for (const side of ["L", "R"]) {
        const which = escort ? "R" : side;
        const target = bone(
          g,
          (escort ? "elbow" : "hand") + which,
        ).getWorldPosition(new V());
        if (escort && side === "R") continue;
        reach(o, side, target, s(this.time, 0, 0.3));
      }
    } else if (this.stage === "Board" && this.time < 3.4) {
      reach(
        o,
        "R",
        this.rear.door.localToWorld(this.rear.door.userData.grip.clone()),
        s(this.time, 0, 0.85) * (1 - s(this.time, 2.9, 3.4)),
      );
    }
  }
}
