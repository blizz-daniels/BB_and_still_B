import { drivePath } from "./driveway";
import { coreZ, hallZ, lobbyPath } from "./floorPlan";
import {doorPath} from "./doorPath";
import { places, address, type Venue, type Point } from "./places";
import { plan, rearOffset } from "./storeys";
import { publicSpaces, onWest, type Bay } from "./parcelPlan";
import { navigatorFor } from "./navigation";
import { pavement } from "./pavement";
import { elevation } from "../roads";

export type Position = Point & { y: number };
export const fixture = {
  id: "NPC-0110",
  name: "Emeka Okafor",
  age: 26,
  friend: "NPC-0241",
  seed: 110,
  home: "WI-H-987-4025",
  office: "WI-1200-4081",
  court: "WI-G-1059-3974",
  car: "WI-PILOT-01",
  household: "Mango-101",
  traits: ["sociable", "impatient", "ambitious"],
  memory: "Witnessed robbery",
};
const ground = ({ x, z }: Point) => ({ x, z, y: elevation(x, z) });
function building(code: string) {
  const p = places.find((v) => v.code === code);
  if (!p || !onWest(p)) throw Error("Outside West Island " + code);
  return p;
}
function vacant(p: Venue) {
  const bay = p.parcel?.bays.find(
    (b) =>
      b.id === p.code + "-B0" && !b.occupied && b.width >= 2.6 && b.length >= 5,
  );
  if (!bay) throw Error("Recheck parking " + p.code);
  return bay;
}
// Match the two ramps and the intermediate landing in construction.stair.
function interior(p: Venue, b: Bay, home: boolean) {
  const level = plan(p)[1]!,
    unit = level.units[0]!;
  if (
    unit.locked ||
    unit.owner ||
    (home ? unit.use !== "Flat" : unit.layout !== "Workplaces")
  )
    throw Error(unit.id);
  const f = p.l / 2,
    dx = rearOffset(p);
  const at = (x: number, z: number, y = 0) => ({
    ...address(p, x, z),
    y: p.floor + y,
  });
  const lane = (x: number, z: number, y: number) => at(dx + x, z + coreZ(p), y);
  return {
    unit: unit.id,
    points: [
      at(-p.w / 4, home ? f - 3.3 : 0, 3.3),
      unit.door,
      at(-p.w / 4, hallZ(p), 3.3),
      level.hallway,
      level.rear,
      lane(0, -2.625, 3.3),
      lane(1.3, -2.625, 3.3),
      lane(4.45, -2.625, 1.65),
      lane(5.4, -2.625, 1.65),
      lane(5.4, -0.875, 1.65),
      lane(4.45, -0.875, 1.65),
      lane(1.3, -0.875, 0),
      lane(0, -0.875, 0),
      lane(0, 0, 0),
      ...lobbyPath(p, at),
      { ...p.door, y: p.floor },
      ...doorPath({...ground(b),yaw:b.yaw},{...p.door,y:p.floor}),
    ],
  };
}
function route(a: Point, b: Point, walking = false) {
  const path = navigatorFor(false, b)(a);
  if (!path || !path.points.every(onWest))
    throw Error("No West Island connection");
  return (walking ? pavement(path.points) : path.points).map(ground);
}
export function buildWeek() {
  const h = building(fixture.home),
    w = building(fixture.office);
  const a = vacant(h),
    b = vacant(w),
    home = interior(h, a, true),
    office = interior(w, b, false);
  const court = publicSpaces.find(
    (p) => p.code === fixture.court && p.kind === "court",
  )!;
  const walk = route(h.door, court.door, true);
  const out = drivePath(route(a, b), a, b),
    back = drivePath(route(b, a), b, a);
  return {
    home,
    office,
    a,
    b,
    out,
    back,
    footCommute: [home.points.at(-1)!, ...route(h.door,w.door,true), office.points.at(-1)!],
    leisure: [
      ...home.points.slice(0, -1),
      ...walk.slice(1),
      ground(court.rect),
    ],
  };
}
