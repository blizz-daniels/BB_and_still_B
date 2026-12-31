import {deskZ} from "./floorPlan";
import { stationAt } from "../../../world/emergency";
import { lots, type Lot } from "../blocks";
import { capitalTypes } from "../capital-types";
import { elevation } from "../roads";
import { parcelAt, stableCode, infillLots, infillNames } from "./parcelPlan";

export type Point = { x: number; z: number };
export function address(p: Lot, x = 0, z = 0) {
  const c = Math.cos(p.r),
    s = Math.sin(p.r);
  return { x: p.x + c * x + s * z, z: p.z - s * x + c * z };
}
export function local(p: Lot, q: Point) {
  const x = q.x - p.x,
    z = q.z - p.z,
    c = Math.cos(p.r),
    s = Math.sin(p.r);
  return { x: x * c - z * s, z: x * s + z * c };
}
const brands = [
  "Tide",
  "Ajara",
  "Copper",
  "Palm",
  "Oriki",
  "Coral",
  "Naya",
  "Blue Bay",
  "Mango",
  "Reef",
  "Alara",
  "Saffron",
  "Omi",
  "Indigo",
];
const meals: Record<string, [string, number]> = {
  Bakery: ["Coconut bread", 100],
  Restaurant: ["Jollof & chicken", 350],
  Cafe: ["Iced zobo", 90],
  Buka: ["Amala & ewedu", 200],
  "Grill house": ["Suya", 180],
};
function venue(original: Lot) {
  const parcel=parcelAt(original);
  const p=parcel?.building ?? original;
  const { family, use } = capitalTypes[p.id]!,
    emergency = stationAt(p.x, p.z);
  const kind = emergency?.kind ?? use;
  const category = emergency ? "Emergency" : family;
  const seed = Math.round(original.x * 27 + original.z * 43);
  const name = emergency?.name ?? infillNames.get(original) ?? brands[seed % brands.length] + " " + use;
  const accent = emergency
    ? {
        police: "#18446c",
        fire: "#b73824",
        hospital: "#08736d",
        watch: "#855537",
      }[kind]!
    : p.trim;
  const door = address(p, 0, p.l / 2);
  let floor = elevation(p.x, p.z);
  for (const x of [-0.5, 0, 0.5])
    for (const z of [-0.5, 0, 0.5]) {
      const a = address(p, x * p.w, z * p.l);
      floor = Math.max(floor, elevation(a.x, a.z));
    }
  const sale =
    meals[kind] ??
    (kind === "Provisions" ? (["Bottled water", 50] as const) : undefined);
  return {
    ...p,
    seed,
    code: parcel?.key ?? stableCode(original),
    parcel,
    door,
    kind,
    category,
    name,
    accent,
    floor: floor + 0.075,
    sale,
  };
}
export type Venue = ReturnType<typeof venue>;
export const places = [...lots.filter((l) => l.x < 1710), ...infillLots].map(venue);
export const stations = places.filter((p) => p.category === "Emergency");
export const directory = [
  ...stations,
  ...places.filter((p) => p.category !== "Emergency"),
];
export const range = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function inRoom(v: Venue, p: Point) {
  const q = local(v, p);
  return Math.abs(q.x) < v.w / 2 && Math.abs(q.z) < v.l / 2;
}
export const counterZ = deskZ;
export function atCounter(p: Venue, q: Point) {
  const a = local(p, q);
  return Math.abs(a.x) < 2.95 && Math.abs(a.z - counterZ(p)) < 1.95;
}
export function visit(p: Venue) {
  switch (p.kind) {
    case "fire":
      return "Watch desk · Bay 01 for water rescue";
    case "police":
      return "Marine patrol · Enquiries and incident reports";
    case "hospital":
      return "Reception · Please wait beside triage";
    case "Cinema":
      return "Now showing · The Last Ferry";
    case "Gym":
      return "Day passes · Ask at reception";
    case "Gallery":
      return "Island Lines · The harbour print series";
    default:
      return p.name + " · " + p.code;
  }
}
