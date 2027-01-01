import {validTicket,type Ticket} from "./errands";
import {validVitals,type Vitals} from "./districtRules";
import {validDispatch,type DispatchSave} from "./bystander";
import {validDistrict,type DistrictSave} from "./neighbour";
import { validWeek, type WeekSave } from "./week";
import {validWeather,type WeatherState} from "./climate";
import { impactZones, vehicleComponents, type Condition } from "../../vehicles/vehicle-condition";
import { markets, policeBond } from "./economy";

export type IslandSave = {
  version: 1;
  delivery?:Ticket;
  vitals?:Vitals;
  personalWrecked?:boolean;
  personalFuel?:number;
  recovery?:number;
  pilotWeek?: WeekSave;
  neighbourhood?:DistrictSave;
  response?:DispatchSave;
  pilotVehicle?: {condition: Condition; wrecked:boolean};
  climate?:WeatherState;
  caution?: Record<string,number>;
  contacts?: Record<string,number>;
  car?: {id: "WI-P0"; x: number; y: number; z: number; yaw: number; condition: Condition};
  actor: "charles" | "reggie";
  x: number; y: number; z: number; yaw: number;
  minute: number; rain: boolean;
  seen: string[]; pin: string;
  wallet: { balance: number; bond: number; basket: string[]; visited: number[] };
};
type StoragePort = Pick<Storage, "getItem" | "setItem">;
export const islandKey = "kala.west.checkpoint.v1";

const slot=(actor:IslandSave["actor"])=>actor==="charles"?islandKey:islandKey+".reggie";

function valid(s: IslandSave) {
  if(s.delivery!==undefined&&!validTicket(s.delivery))return false;
  if(s.vitals!==undefined && !validVitals(s.vitals))return false;
  if(s.personalWrecked!==undefined && typeof s.personalWrecked!=="boolean")return false;
  if(s.recovery!==undefined && (!Number.isFinite(s.recovery)||s.recovery<0||s.recovery>10))return false;
  if(s.response!==undefined&&!validDispatch(s.response))return false;
  if(s.neighbourhood!==undefined && (!s.pilotWeek || !validDistrict(s.neighbourhood) || Math.abs(s.neighbourhood.time-s.pilotWeek.time)>.001))return false;
  if(s.pilotWeek!==undefined && !validWeek(s.pilotWeek))return false;
  if(s.climate!==undefined && !validWeather(s.climate))return false;
  const w = s.wallet;
  const c = s.car;
  const fraction = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
  if(s.personalFuel!==undefined&&!fraction(s.personalFuel))return false;
  const pilot = s.pilotVehicle;
  if (pilot !== undefined && (!s.pilotWeek || typeof pilot.wrecked !== "boolean" ||
      !impactZones.every(k => fraction(pilot.condition.panels[k])) ||
      !vehicleComponents.every(k => fraction(pilot.condition.parts[k])))) return false;
  if (c !== undefined && (c.id !== "WI-P0" ||
      ![c.x,c.y,c.z,c.yaw].every(Number.isFinite) ||
      c.x < 150 || c.x > 1720 || c.y < -1 || c.y > 80 || c.z < 2800 || c.z > 5100 ||
      !impactZones.every(k => fraction(c.condition.panels[k])) ||
      !vehicleComponents.every(k => fraction(c.condition.parts[k])))) return false;
  if(s.caution && !Object.values(s.caution).every(v=>Number.isInteger(v)&&v>=0&&v<=3)) return false;
  if(s.contacts && !Object.values(s.contacts).every(v=>Number.isSafeInteger(v)&&v>=0)) return false;
  return s.version === 1 && (s.actor === "charles" || s.actor === "reggie") &&
    [s.x,s.y,s.z,s.yaw,s.minute].every(Number.isFinite) &&
    s.x > 150 && s.x < 1720 && s.z > 2800 && s.z < 5100 && s.y > -1 && s.y < 80 &&
    s.minute >= 0 && s.minute < 1440 && typeof s.rain === "boolean" &&
    Array.isArray(s.seen) && s.seen.every(id => typeof id === "string") &&
    typeof s.pin === "string" && Number.isSafeInteger(w.balance) && w.balance >= 0 &&
    [0, policeBond].includes(w.bond) && w.balance + w.bond <= 1000 &&
    Array.isArray(w.basket) && w.basket.every(item => typeof item === "string") &&
    Array.isArray(w.visited) && w.visited.every(id => Number.isInteger(id) && !!markets[id]);
}

export function readIsland(store?: StoragePort,actor:IslandSave["actor"]="charles") {
  if (!store) throw Error("Browser storage unavailable");
  const raw = store.getItem(slot(actor));
  if (raw === null) throw Error("No West Island save yet");
  let pair;
  try { pair = JSON.parse(raw); } catch { throw Error("Unreadable island save"); }
  for (const key of ["current","previous"] as const) {
    const data = pair?.[key] as IslandSave;
    try {
      if (valid(data) && data.actor===actor) return { data, recovered: key === "previous" };
    } catch { /* A partial record must not hide the previous checkpoint. */ }
  }
  throw Error("No valid island checkpoint");
}

export function writeIsland(store: StoragePort | undefined, current: IslandSave) {
  if (!store) throw Error("Browser storage unavailable");
  if (!valid(current)) throw Error("Cannot save here");
  const key=slot(current.actor);
  const previous = store.getItem(key) === null ? undefined : readIsland(store,current.actor).data;
  // A single Web Storage write commits both versions or leaves both untouched.
  store.setItem(key, JSON.stringify({current, previous}));
}
