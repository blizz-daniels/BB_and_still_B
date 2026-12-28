import * as T from "three";
import { newDay } from "../../../simulation/day";
import { sites, distance, elevation, type XZ } from "../../../world/kalagun";
import type { PhysicsWorld } from "../../../engine/physics/physics-world";
import { buildings } from "../../kalagun/buildings";
import { streetLife } from "../../kalagun/crowd";
import { box, sign, solid, type Pack } from "../../kalagun/geometry";
import { busStep, roadEightBus, shuttle } from "../../kalagun/transport";
import { chassisHeight, chassisRotation } from "../../vehicles/vehicle-physics";
import { residents } from "../../kalagun/people";
import { quarter, restrained } from "../../kalagun/quarter";
import { palms, street } from "../../kalagun/street";
import { dressDistrict, pitches } from "../../kalagun/streetscape";
import type { StreetSound } from "../../../engine/tyron/sound";

export const westStop = { x: 925, z: 4131 };
export const havenStop = { x: 228, z: 400 };
export function expressStop(
  parent: T.Scene,
  position: XZ,
  y: number,
  market: boolean,
) {
  const { x, z } = position;
  const label = market ? "WEST ISLAND" : "KALAGUN";
  for (const side of [-1, 1]) {
    box(parent, 0x234438, x + side * 1.41, y + 1.3, z, 0.065, 2.6, 0.065);
    sign(
      parent,
      label,
      market ? "EXPRESS    /    KALOS GRAND" : "EXPRESS    /    ROAD 8 MARKET",
      x,
      y + 2.26,
      z + side * 0.04,
      3.1,
      side > 0 ? 0 : Math.PI,
    );
  }
  box(parent, 0x14513f, x, y + 2.26, z, 3.12, 0.74, 0.06);
}
export const roadEight = { x: 236, z: 398 };
export const havenStops = [
  { ...roadEight, name: "Road 8 market" },
  { ...sites.gate, name: "New Haven" },
  { ...sites.park, name: "Motor park" },
  { ...sites.repair, name: "Workshop" },
  { ...sites.store, name: "Mommy Twins" },
];
const goods = [
  ["Plantain", 60],
  ["Pineapple", 80],
  ["Mango", 90],
  ["Coconut", 90],
  ["Oranges", 50],
] as const;
export const havenDirectory = [
  ...[...havenStops, { ...havenStop, name: "West Island express" }].map(
    (door, i) => ({
      door,
      category: "Landmarks",
      code: "haven-" + i,
      name: door.name,
    }),
  ),
  ...pitches.map(([x, z], i) => ({
    door: { x, z },
    category: "Stalls",
    code: "pitch-" + i,
    name: goods[i % goods.length]![0] + " · " + (i + 1),
  })),
];
export function stallAt(p: XZ & { y: number }) {
  if (Math.abs(p.y - elevation(p.x, p.z)) > 2) return;
  if (distance(sites.mommy, p) < 2.8) return ["Rice", 120] as const;
  const index = pitches.findIndex(
    ([x, z]) => Math.hypot(x - p.x, z - p.z) < 2.55,
  );
  if (index >= 0) return goods[index % goods.length];
}

// Only instantiate the physical neighbourhood. Doors, shops and neighbours
// read transient district state, never a chapter checkpoint or quest runner.
export function newHaven(
  world: T.Scene,
  physics: PhysicsWorld,
  pack: Pack,
  high: boolean,
  audio: () => StreetSound | undefined,
) {
  const scene = new T.Scene();
  world.add(scene);
  const day = newDay();
  day.recap = false;
  const preset = high ? "Medium" : "Low";
  const radius = high ? 3 : 2,
    range = high ? 74 : 53;
  const stream = street(scene, physics, high ? 2 : 1);
  const district = dressDistrict(scene, preset, [], palms, false, physics);
  expressStop(scene, havenStop, elevation(havenStop.x, havenStop.z), true);
  const town = quarter(scene, physics, day);
  const shops = buildings(scene, physics, pack, day);
  const crowd = streetLife(scene, day, preset, physics, (...args) =>
    audio()?.passerby(...args),
  );
  const people = residents(scene, physics, day);
  for (const hinge of [...shops.hinges, ...town.houses.flatMap((h) => h.doors)])
    hinge.listen((...args) => audio()?.door(...args));
  for (const [x, z] of pitches)
    solid(physics, { x, z }, elevation(x, z) + 0.46, 2.28, 0.92, 1.1);
  const { van, driver, service } = roadEightBus(scene, physics, pack, day.bus);
  let busSpeed = 0;
  let cell = "";
  const load = (p: XZ, parked: XZ[] = []) => {
    const id = [p, ...parked]
      .map(
        (q) =>
          Math.floor(q.x / stream.size) + ":" + Math.floor(q.z / stream.size),
      )
      .join("/");
    if (id === cell) return false;
    cell = id;
    stream.update([
      { x: p.x, z: p.z, radius },
      ...parked.map((q) => ({ x: q.x, z: q.z, radius: 1 })),
    ]);
    return true;
  };
  load(roadEight);
  return {
    scene,
    crowd,
    load,
    step(dt: number, obstacles: XZ[]) {
      const previous = day.bus.distance;
      busStep(day.bus, dt, [...people.walkers(), ...obstacles]);
      busSpeed = day.bus.distance === previous ? 0 : 7.5;
      const next = shuttle(day.bus.distance);
      const y = elevation(next.x, next.z);
      service.body.setNextKinematicTranslation({
        ...next,
        y: y + chassisHeight,
      });
      service.body.setNextKinematicRotation(chassisRotation(next.yaw));
      van.frame.position.set(next.x, y, next.z);
      van.frame.rotation.y = next.yaw;
      van.animate(dt, busSpeed, 0, day.bus.wait > 0.2);
      driver.animate(dt, 0);
    },
    night: van.night,
    bus: van.frame.position,
    get busSpeed() {
      return busSpeed;
    },
    update(dt: number, p: T.Vector3, v: XZ, minute: number, driving: boolean) {
      day.minute = minute;
      Object.assign(day.people.charles, { x: p.x, y: p.y, z: p.z });
      day.car.driver = driving ? "charles" : null;
      shops.update(dt);
      town.step(dt);
      town.display(p, dt, range);
      district.update(p, range);
      shops.cull(p, range + 14);
      people.update(dt, p);
      crowd.update(dt, p);
      if (!driving) {
        people.contact(p, v, dt);
        crowd.contact(p, v, dt);
      }
      return restrained(p);
    },
    dispose() {
      service.dispose();
      driver.dispose();
      crowd.dispose();
      people.dispose();
      town.dispose();
      stream.dispose();
    },
  };
}
