import { drivePath, driveTime } from "./driveway";
import { coreZ, hallZ, lobbyPath } from "./floorPlan";
import { pavement } from "./pavement";
import {doorPath} from "./doorPath";
import {travelSeconds} from "./carTake";
import { places, address, counterZ, type Venue, type Point } from "./places";
import { plan, rearOffset } from "./storeys";
import { fixture, type Position } from "./weekPlan";
import { allBays, publicSpaces, onWest, worldPoint } from "./parcelPlan";
import { grandX, grandZ, grandY } from "./grand";
import { navigatorFor } from "./navigation";
import { elevation } from "../roads";

export const sites = {
  food: "WI-854-4227",
  market: "WI-843-3891",
  office: fixture.office,
  hotel: "grand",
  gallery: "WI-900-4173",
  court: fixture.court,
  clinic: "WI-908-4011",
};
const roster = [
  ["Ada Eze", "Cook", "food", 420, 890],
  ["Tobi Balogun", "Cook", "food", 840, 1130],
  ["Rita Nwosu", "Server", "food", 610, 1060],
  ["Kola Ajayi", "Supplier", "food", 480, 655],
  ["Uche Obi", "Job seeker", "food", 725, 835],
  ["Chioma Eze", "Student", "food", 730, 845],
  ["Bisi Adeyemi", "Retiree", "food", 735, 860],
  ["Ali Musa", "Mechanic on break", "food", 740, 820],
  ["Amaka Obi", "Caregiver", "market", 660, 810],
  ["Ayo Lawal", "Shopkeeper", "market", 530, 1060],
  ["Dayo Oni", "Courier", "market", 560, 685],
  ["Sola Adeola", "Supervisor", "office", 565, 1035],
  ["Ola Bakare", "Clerk", "office", 510, 1000],
  ["Mariam Bello", "Housekeeper", "hotel", 540, 1010],
  ["Kene Okoro", "Receptionist", "hotel", 410, 1100],
  ["Amina Garba", "Guest", "hotel", 590, 975],
  ["Ike Ogbonna", "Builder", "gallery", 530, 970],
  ["Chika Eze", "Apprentice", "gallery", 560, 985],
  ["Femi Ojo", "Guard", "gallery", 1170, 1740],
  ["Ife Aina", "Nurse", "clinic", 550, 1000],
  ["Daniel Oke", "Basketball coach", "court", 670, 895],
  ["Sam Ade", "Trainee", "court", 700, 870],
  ["Zainab Bello", "Student athlete", "court", 715, 885],
] as const;
type Place = keyof typeof sites;
function entrance(p: Venue, side: number, outage: boolean) {
  const floor = plan(p)[1]!,
    u = floor.units[side]!,
    dx = rearOffset(p);
  if (u.use !== "Flat" || u.owner || u.locked || !u.points.bed)
    throw Error("Unsuitable home " + u.id);
  const at = (x: number, z: number, y = 0) => ({
    ...address(p, x, z),
    y: p.floor + y,
  });
  const lane = (x: number, z: number, y: number) => at(dx + x, z + coreZ(p), y);
  const x = (u.side * p.w) / 4;
  return {
    id: u.id,
    bed: u.points.bed,
    lift: !!floor.lift && side === 1 && !outage,
    points: [
      u.points.bed,
      u.door,
      at(x, hallZ(p), 3.3),
      floor.hallway,
      floor.rear,
      ...(floor.lift && side === 1 && !outage
        ? [
            lane(0, -1.75, 3.3),
            lane(-1.65, -1.75, 3.3),
            floor.lift,
            lane(-3.3, -1.75, 2.2),
            lane(-3.3, -1.75, 1.1),
            lane(-3.3, -1.75, 0),
            lane(-1.65, -1.75, 0),
            lane(0, -1.75, 0),
          ]
        : [
            lane(0, -2.625, 3.3),
            lane(1.3, -2.625, 3.3),
            lane(4.45, -2.625, 1.65),
            lane(5.4, -2.625, 1.65),
            lane(5.4, -0.875, 1.65),
            lane(4.45, -0.875, 1.65),
            lane(1.3, -0.875, 0),
            lane(0, -0.875, 0),
          ]),
      lane(0, 0, 0),
      ...lobbyPath(p, at),
      { ...p.door, y: p.floor },
    ],
  };
}
const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const ground = ({ x, z }: Point) => ({ x, z, y: elevation(x, z) });
export function neighbourhoodPlan(outage = false) {
  const court = publicSpaces.find(
    (s) => s.code === fixture.court && s.kind === "court",
  )!;
  const homes = places
    .filter(
      (p) =>
        onWest(p) &&
        plan(p)[1]?.units[0]?.use === "Flat" &&
        gap(p, { x: grandX, z: grandZ }) < 410,
    )
    .flatMap((p) => [0, 1].map((i) => ({ p, ...entrance(p, i, outage) })))
    .filter((u) => u.id !== fixture.home + "/F1/U1");
  const nav = new Map<Place, ReturnType<typeof navigatorFor>>();
  const counts = new Map<Place, number>();
  const parking = (id: string) => {
    const bay = allBays.find((b) => b.id === id && !b.occupied);
    if (!bay || !onWest(bay)) throw Error("Recheck bay " + id);
    return { ...ground(bay), id, yaw: bay.yaw };
  };
  function motorPlan(role: string, home: string, points: Position[]) {
    if (!["Courier", "Caregiver", "Shopkeeper"].includes(role)) return;
    const van = role === "Courier",
      car = van ? "WI-DELIVERY-01" : "WI-SHARE-01";
    const start = parking(home.split("/")[0] + (van ? "-B0" : "-B1"));
    const end = parking(van ? "curb-Garden Boulevard-75--1" : "WI-843-3891-B1");
    const road = navigatorFor(false, end)(start);
    if (!road || !road.points.every(onWest))
      throw Error("Disconnected vehicle " + car);
    const walk = navigatorFor(false, points.at(-2)!)(end);
    if (!walk) throw Error("Missing last stretch");
    const approach=doorPath(start,points[15]!);
    const lastMile = pavement(walk.points);
    const leave=doorPath(end,ground(lastMile[1]!)).reverse();
    const drive = drivePath(road.points, start, end);
    const line = [
      ...points.slice(0, 16),
      ...approach,
      ...drive,
      ...leave,
      ...lastMile.slice(1).map(ground),
      points.at(-1)!,
    ];
    const durations = [0];
    const first = 16 + approach.length,
      last = first + drive.length - 1;
    for (let j = 1; j < line.length; j++) {
      const a = line[j - 1]!,
        b = line[j]!;
      durations.push(
        durations[j - 1]! +
          (j === first || j === last + 1
            ? 1.35 * travelSeconds
            : j > first && j <= last
              ? 1.35 * driveTime(a, b, 7)
              : (1.35 * Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)) / 1.55),
      );
    }
    return {
      car,
      start,
      end,
      line,
      durations,
      first,
      last,
      minutes: durations.at(-1)!,
    };
  }
  const residents = roster.map(([name, role, site, start, end], i) => {
    const index = counts.get(site) ?? 0;
    counts.set(site, index + 1);
    const code = sites[site],
      v = places.find((p) => p.code === code);
    let door: Point, station: Position;
    let dining: (Position & {yaw:number})|undefined;
    if (site === "court") {
      door = court.door;
      station = ground(worldPoint(court.rect, [-2, 2, 4.2][index]!, 1));
    } else if (site === "hotel") {
      door = { x: grandX, z: grandZ + 13 };
      station = { x: grandX + [-3, 5, 3][index]!, z: grandZ + 4, y: grandY };
    } else {
      if (!v) throw Error(code);
      door = v.door;
      const x =
        site === "food"
          ? [-1.7, 1.7, 0, -3, -2, 2, -2, 2][index]!
          : (index - 1) * 1.7;
      const z =
        site === "food" && index >= 4
          ? index < 6
            ? 1.4
            : 3
          : counterZ(v) + (index < 2 ? -1.2 : 1.5);
      station = { ...address(v, x, z), y: v.floor };
      if(site==="food"&&index>=4){
        // Approach from the aisle, never through the tabletop or chair back.
        const side=index%2?-1:1,face=index<6?-1:1;
        const seatX=side*(v.w>=20?3.53:v.w*.28),seatZ=-.43+face*.92;
        dining={...address(v,seatX,seatZ),y:v.floor,yaw:v.r+(face>0?0:Math.PI)};
        station={...address(v,seatX-side*.77,seatZ),y:v.floor};
      }
    }
    if (!nav.has(site)) nav.set(site, navigatorFor(false, door));
    const route = nav.get(site)!;
    homes.sort(
      (a, b) => gap(a.p, door) - gap(b.p, door) || a.id.localeCompare(b.id),
    );
    for (const h of homes) {
      const trip = route(h.p.door);
      if (!trip || !trip.points.every(onWest)) continue;
      // Keep household assignment independent of pavement geometry. Use the
      // original trip budget to pick a flat, then time the actual footpath.
      function measure(route: Point[]) {
        const points = [...h.points, ...route.slice(1).map(ground), station];
        const distances = [0];
        for (const [j,b] of points.slice(1).entries()) {
          const a = points[j]!;
          distances.push(distances[j]! + Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z));
        }
        const length = distances.at(-1)!;
        return {points, distances, length, minutes: Math.ceil(length * 1.35 / 1.55)};
      }
      const budget = Math.floor(Math.min(start-30, (1435+start-end)/2, end>1440 ? 460 : 1435-end));
      if (measure(trip.points).minutes > budget) continue;
      const path = measure(pavement(trip.points));
      const {points,distances,length} = path;
      const minutes = Math.min(budget,path.minutes);
      homes.splice(homes.indexOf(h), 1);
      const motor = motorPlan(role, h.id, points);
      return {
        motor,
        id: i === 20 ? fixture.friend : "WI-N" + (301 + i),
        name,
        role,
        site,
        code,
        start,
        end,
        home: h.id,
        bed: h.bed,
        lift: h.lift,
        seed: 301 + i,
        points,
        distances,
        length,
        minutes,
        station,dining,
        resource: code + "/slot/" + index,
      };
    }
    throw Error("No feasible commute for " + name);
  });
  return { residents, sites, court: court.rect };
}
export type Neighbourhood = ReturnType<typeof neighbourhoodPlan>;
