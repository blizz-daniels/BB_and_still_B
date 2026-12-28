import { Contacts, sweep } from "../physics/impact";
import { fromExport } from "../vehicles/handling";
import { pavedRoad } from "../vehicles/roads";
import type { Motor } from "../vehicles/vehicle-physics";
import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { road8Driver } from "./people";
import { createCitizen } from "../kalagos/citizen-model";
import type { PhysicsWorld } from "../../engine/physics/physics-world";
import { transact, type Actor, type Day } from "../../simulation/day";
import { distance, elevation, sites, type XZ } from "../../world/kalagun";
import { applyImpact } from "../vehicles/vehicle-condition";
import {
  createVehiclePhysics,
  vehicleYaw,
  chassisHeight,
  chassisRotation,
  parked,
  type DriveInput,
} from "../vehicles/vehicle-physics";
import { vehicleModels } from "../kalagos/vehicle-definitions";
import type { ProtagonistParty } from "../characters/protagonist-party";
import { batch, type Pack, type VehicleData } from "./geometry";
import { busPath } from "./street";

const positions = busPath.map(([x, z]) => ({ x, z }));
const lengths = positions.map((p, i) => (i ? distance(p, positions[i - 1]!) : 0));
const outward = lengths.slice(0, 4).reduce((a, b) => a + b, 0);
const end = lengths.reduce((a, b) => a + b, 0);
export function shuttle(metres: number) {
  let i = 1;
  while (i < lengths.length - 1 && metres > lengths[i]!) metres -= lengths[i++]!;
  const a = positions[i - 1]!,
    b = positions[i]!,
    t = metres / lengths[i]!;
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(a.x - b.x, a.z - b.z) };
}
export function busStep(bus: Day["bus"], dt: number, walkers: XZ[]) {
  if (bus.wait > 0) {
    bus.wait = Math.max(0, bus.wait - dt);
    if (bus.wait === 0 && bus.passenger && bus.requested) bus.wait = 1;
    return;
  }
  const pos = shuttle(bus.distance);
  const blocked = walkers.some((p) => {
    const dx = p.x - pos.x,
      dz = p.z - pos.z,
      c = Math.cos(pos.yaw),
      s = Math.sin(pos.yaw);
    const ahead = -s * dx - c * dz;
    return ahead > 0 && ahead < 3.35 && Math.abs(c * dx - s * dz) < 1.32;
  });
  if (blocked) return;
  const target = bus.returning ? end : outward;
  bus.distance += dt * 7.5;
  if (bus.distance >= target) {
    bus.distance = bus.returning ? 0 : outward;
    bus.wait = 10;
    bus.returning = !bus.returning;
    if (bus.passenger) bus.requested = true;
  }
}
function assemble(scene: T.Scene, model: T.Group, data: VehicleData, passenger: boolean) {
  const frame = new T.Group();
  scene.add(frame);
  frame.add(model);
  model.rotation.y = Math.PI;
  frame.updateMatrixWorld(true);
  const door = data.doors.find((o) => o.nodeName === (passenger ? "door_rear_right" : "door_front_left"))!;
  const panel = model.getObjectByName(door.nodeName)!;
  const wheels = data.wheels.map((w) => {
    const wheel = model.getObjectByName(w.nodeName)!;
    const steer = w.steerable ? wheel.parent! : wheel;
    return { wheel, steer, w };
  });
  // Preserve hierarchy under each steering pivot. Bake the many small panels once.
  for (const node of [panel, ...wheels.map((w) => w.steer)]) model.attach(node);
  const body = new T.Group();
  model.add(body);
  for (const ch of [...model.children])
    if (ch !== panel && ch !== body && !wheels.some((w) => w.steer === ch)) body.attach(ch);
  // Keep the donor's transparent window geometry, including the moving door panes.
  const glass = new T.MeshStandardMaterial({
    color: 0x83b6c7,
    opacity: 0.235,
    transparent: true,
    roughness: 0.105,
    metalness: 0.19,
    depthWrite: false,
    envMapIntensity: 2.6,
    side: T.DoubleSide,
  });
  const paint = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.24,
    roughness: 0.29,
    side: T.DoubleSide,
    envMapIntensity: 1.65,
  });
  for (const part of [body, panel]) {
    const windows: T.Mesh[] = [];
    part.traverse((o) => {
      if (o instanceof T.Mesh && o.material.transparent && o.material.opacity < 0.45) windows.push(o);
    });
    const panes = new T.Group();
    part.add(panes);
    for (const o of windows) panes.attach(o);
    part.remove(panes);
    if (windows.length) {
      for (const o of windows) o.material = new T.MeshLambertMaterial({ color: 0xffffff });
      const windowMesh = batch(panes);
      windowMesh.material.dispose();
      (windowMesh as T.Mesh).material = glass;
      windowMesh.castShadow = false;
    }
    const shell = batch(part);
    shell.material.dispose();
    (shell as T.Mesh).material = paint;
    if (windows.length) part.add(panes);
  }
  const bulbs = new T.MeshBasicMaterial({ color: 0xffe8ae });
  const emissive = new T.Group();
  const len = data.dimensions.length;
  for (const s of [-1, 1]) {
    const lens = new T.Mesh(new T.BoxGeometry(0.23, 0.105, 0.048), bulbs);
    lens.position.set(s * (passenger ? 0.697 : 0.621), passenger ? 0.958 : 0.61, -len / 2 - 0.093);
    emissive.add(lens);
  }
  const beam = new T.SpotLight(0xffdf9e, 0, 17, 0.45, 0.63, 1.62);
  beam.position.set(0, 0.85, -len / 2 - 0.14);
  beam.target.position.set(0, 0.05, -10);
  frame.add(beam, beam.target, emissive);
  function night(power: number) {
    emissive.visible = power > 0.05;
    bulbs.color.setRGB(power * 6, power * 4.1, power * 2);
    beam.intensity = power * (passenger ? 105 : 65);
    beam.visible = power > 0.01;
  }
  const contact = new T.Mesh(
    new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x180e0b, transparent: true, opacity: 0.42, depthWrite: false }),
  );
  contact.scale.set(data.dimensions.width * 0.58, 1, len * 0.51);
  contact.position.y = 0.038;
  frame.add(contact);
  for (const { wheel } of wheels) batch(wheel);

  const rest = wheels.map((item) => item.steer.position.y);
  const z = panel.position.z;
  let amount = 0;
  function animate(dt: number, speed: number, steering: number, open: boolean, motor?: Motor) {
    amount = T.MathUtils.damp(amount, Number(open), 13, dt);
    if (passenger) panel.position.z = z + door.openDistance * amount;
    else panel.rotation.y = (amount * door.openAngleDegrees * Math.PI) / 180;
    for (const [i, { wheel, steer, w }] of wheels.entries()) {
      const state = motor?.telemetry.wheels[i];
      if (w.steerable) steer.rotation.y = state?.steer ?? steering;
      steer.position.y = rest[i]! + (state?.compression ?? 0);
      wheel.rotation.x = state?.spin ?? wheel.rotation.x + (speed * dt) / w.radius;
    }
  }
  return { frame, animate, night, point: (p: [number, number, number]) => model.localToWorld(new T.Vector3(...p)) };
}
export function roadEightBus(scene:T.Scene,physics:PhysicsWorld,pack:Pack,bus:Day["bus"]) {
  const van = assemble(scene, pack.bus, pack.busData, true);
  const driver = createCitizen(road8Driver, 0);
  const [x, y, z] = pack.busData.seats[0]!.occupantPosition;
  driver.root.position.set(-x, y - 0.87, -z);
  van.frame.add(driver.root);
  const pose = shuttle(bus.distance);
  const service = createVehiclePhysics(
    physics.world,
    { ...vehicleModels.danfo, width: pack.busData.dimensions.width, length: pack.busData.dimensions.length },
    { ...pose, y: chassisHeight },
    pose.yaw,
    true,
  );
  return {van,driver,service};
}
export function transport(scene: T.Scene, physics: PhysicsWorld, pack: Pack, party: ProtagonistParty, d: Day) {
  const { car, bus } = d;
  const compact = assemble(scene, pack.car, pack.carData, false);
  const {van,driver,service}=roadEightBus(scene,physics,pack,bus);
  const profile = fromExport(pack.carData);
  const chassis = createVehiclePhysics(
    physics.world,
    profile,
    { x: car.x, z: car.z, y: elevation(car.x, car.z) + chassisHeight + 0.01 },
    car.yaw,
    false,
    pavedRoad,
  );
  // The shared drive profile stops at bumper height. Block the camera at the actual cabin, too.
  for (const [vehicle, data] of [
    [service, pack.busData],
    [chassis, pack.carData],
  ] as const) {
    const { width, length, height } = data.dimensions;
    const half = (height - 2 * chassisHeight) * 0.5;
    physics.world.createCollider(
      RAPIER.ColliderDesc.cuboid(width * 0.49, half, length * 0.47)
        .setTranslation(0, chassisHeight + half, 0)
        .setMass(0),
      vehicle.body,
    );
  }
  const riding = (id: Actor) => id === bus.passenger || id === car.driver;
  let steer = 0,
    openFor = 0,
    busSpeed = 0;
  const pairs = new Contacts();
  for (const id of ["charles", "reggie"] as const) party.motor(id).yieldToCars();
  for (let i = 0; i < chassis.body.numColliders(); i++) chassis.body.collider(i).setSolverGroups(0x0004ffff);
  function before(dt: number, input: DriveInput, walkers: XZ[]) {
    pairs.advance(dt);
    const pos = chassis.body.translation(),
      incoming = chassis.body.linvel();
    for (const id of ["charles", "reggie"] as const) {
      if (riding(id)) continue;
      const body = party.motor(id).body,
        at = body.translation();
      if (!body.isEnabled() || Math.abs(at.y - pos.y) > 1.45) continue;
      const h = sweep(
        {
          ...pos,
          yaw: vehicleYaw(chassis.body),
          radius: profile.width * 0.48,
          halfLength: profile.length * 0.49,
          vx: incoming.x,
          vz: incoming.z,
          spin: chassis.body.angvel().y,
          mass: chassis.body.mass(),
        },
        at,
        body.linvel(),
        0.31,
        dt,
      );
      if (!h || h.strength < 0.15 || !pairs.touch(id)) continue;
      party.strike(id, h.x * h.strength, h.z * h.strength);
      chassis.body.applyImpulseAtPoint(
        { x: -h.x * h.strength * 65, y: 0, z: -h.z * h.strength * 65 },
        { x: at.x, y: pos.y, z: at.z },
        true,
      );
    }
    const p = d.people[d.active];
    compact.frame.visible = distance(p, car) < 46;
    van.frame.visible = distance(p, van.frame.position) < 46;
    const driving = car.driver === d.active;
    steer = driving ? -input.strafe * 0.42 : 0;
    openFor -= dt;
    chassis.prepare(dt, driving ? input : parked, car.condition, car.fuel);
    const last = bus.distance;
    busStep(bus, dt, walkers);
    busSpeed = last === bus.distance ? 0 : 7.5;
    const next = shuttle(bus.distance);
    service.body.setNextKinematicTranslation({ ...next, y: chassisHeight + elevation(next.x, next.z) });
    service.body.setNextKinematicRotation(chassisRotation(next.yaw));
  }
  function seat(id: Actor, passenger: boolean) {
    const data = passenger ? pack.busData : pack.carData;
    const at = (passenger ? van : compact).point(data.seats[passenger ? 2 : 0]!.occupantPosition);
    at.y -= passenger ? 0.06 : 0.12;
    party.seat(id, true, at, passenger ? van.frame.rotation.y : car.yaw);
  }
  function after(dt: number) {
    const p = chassis.body.translation();
    car.x = p.x;
    car.z = p.z;
    car.yaw = vehicleYaw(chassis.body);
    const hit = chassis.impact();
    if (hit) car.condition = applyImpact(car.condition, hit);
    car.fuel = Math.max(0, car.fuel - chassis.speed() * dt * 0.023);
    compact.frame.quaternion.copy(chassis.body.rotation());
    compact.frame.position.copy(p).add(new T.Vector3(0, -chassisHeight, 0).applyQuaternion(compact.frame.quaternion));
    compact.animate(dt, chassis.speed(), steer, openFor > 0, chassis);
    const q = shuttle(bus.distance);
    van.frame.position.set(q.x, elevation(q.x, q.z), q.z);
    van.frame.rotation.y = q.yaw;
    van.animate(dt, busSpeed, 0, bus.wait > 0.2);
    if (van.frame.visible) driver.animate(dt, 0);
    if (car.driver) seat(car.driver, false);
    if (bus.passenger) seat(bus.passenger, true);
  }
  after(0);
  function action() {
    const id = d.active,
      p = d.people[id];
    const aboard = bus.passenger === id;
    if (aboard && !bus.wait) {
      bus.requested = true;
      return "Stop requested. Press F again when the shuttle stops.";
    }
    if (riding(id)) {
      if (!aboard && chassis.speed() > 0.65) return "Brake with Space first.";
      const vehicle = aboard ? van : compact;
      const anchor = aboard
        ? pack.busData.interactionPoints[2]!.position
        : pack.carData.interactionPoints[0]!.position;
      for (const side of [aboard ? 1 : -1, aboard ? -1 : 1])
        for (const offset of [0, -1, 1]) {
          const at = vehicle.point([side * Math.max(1.65, Math.abs(anchor[0]) + 0.45), 0, anchor[2] + offset]);
          at.y = elevation(at.x, at.z) + 0.89;
          if (!physics.canPlaceCharacter(at, party.motor(id))) continue;
          party.seat(id, false, at, vehicle.frame.rotation.y);
          if (aboard) {
            bus.passenger = null;
            bus.trips++;
            bus.requested = false;
            bus.wait = Math.max(bus.wait, 2);
          } else {
            car.driver = null;
            openFor = 0.9;
          }
          return aboard ? "Alighted safely. Fare recorded." : "Parked.";
        }
      return "Both doors blocked. Move to a clear spot.";
    }
    if (p.items.includes("K17")) return "Walk the trolley through your compound gate.";
    if (distance(p, car) < 3.25) {
      if (car.driver || id !== "charles") return "Charles has the keys.";
      car.driver = id;
      openFor = 1;
      seat(id, false);
      return "W/S drive • A/D steer • Space brake • F exit";
    }
    if (Math.min(distance(p, sites.stop), distance(p, sites.park)) > 5) return "Go to the marked Road 8 stop.";
    if (bus.passenger) return "Your friend is on board. Switch with Q to alight.";
    if (!bus.wait || distance(p, van.frame.position) > 6)
      return "Shuttle away. Stay at the sign for the return trip.";
    const result = transact(d, "fare");
    if (bus.passenger) seat(id, true);
    return result;
  }
  function obstacle(collider: RAPIER.Collider) {
    const body = collider.parent();
    return !!body && (body.isFixed() || body.handle === service.body.handle || body.handle === chassis.body.handle);
  }
  return {
    before,
    after,
    action,
    riding,
    obstacle,
    dispose: driver.dispose,
    night(power: number) {
      van.night(power);
      compact.night(car.driver ? power : 0);
    },
    telemetry: chassis.telemetry,
    busPosition: van.frame.position,
    get speed() {
      return chassis.speed();
    },
    get busSpeed() {
      return busSpeed;
    },
  };
}
