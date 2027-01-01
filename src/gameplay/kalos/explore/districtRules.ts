import {
  conditionScore,
  freshCondition,
  type Condition,
} from "../../vehicles/vehicle-condition";
import type { Batch } from "../street";

export const districts = {
  west: { casing: "#e2e0d2", metal: "#395458", interval: 3, serviceRate: 1 },
  old: { casing: "#b99a79", metal: "#594a3f", interval: 2, serviceRate: 0.85 },
  kalagun: {
    casing: "#bcab92",
    metal: "#495356",
    interval: 4,
    serviceRate: 0.8,
  },
};
type District = keyof typeof districts;

// Mounted on a solid wall, above head height. Never occupy pavement or a roof route.
export function wallPlant(
  b: Batch,
  district: District,
  seed: number,
  halfWidth: number,
  facade: number,
  family: string,
) {
  const { casing, metal, interval } = districts[district];
  if (halfWidth < 3.4 || Math.abs(seed) % interval !== 0) return;
  const side = seed % 2 === 0 ? 1 : -1,
    x = side * (halfWidth - 0.86),
    z = facade;
  const { add } = b;
  add(x, 2.82, z + 0.17, 1.06, 0.5, 0.34, casing);
  add(x - 0.13, 2.82, z + 0.35, 0.66, 0.39, 0.03, metal);
  for (let j = -1; j <= 1; j++)
    add(x - 0.13, 2.82 + j * 0.1, z + 0.37, 0.67, 0.027, 0.03, casing);
  add(x + side * 0.59, 2.74, z + 0.045, 0.055, 0.94, 0.07, metal);
  add(x + side * 0.54, 2.28, z + 0.05, 0.14, 0.06, 0.07, metal);
  if (family === "Industry" || family === "Food") {
    add(-x, 2.77, z + 0.085, 0.77, 0.52, 0.17, metal);
    for (let j = -1; j <= 1; j++)
      add(-x, 2.77 + j * 0.12, z + 0.18, 0.66, 0.047, 0.09, casing);
  }
}

export const newVitals = () => ({ health: 100, energy: 100, stamina: 100 });
export type Vitals = ReturnType<typeof newVitals>;
export function validVitals(v: Vitals) {
  return (
    !!v &&
    [v.health, v.energy, v.stamina].every(
      (n) => Number.isFinite(n) && n >= 0 && n <= 100,
    )
  );
}
export function exert(v: Vitals, dt: number, speed: number) {
  const running = speed > 3.2;
  v.energy = Math.max(0, v.energy - dt * (running ? 0.055 : 0.012));
  v.stamina = Math.max(
    0,
    Math.min(100, v.stamina + dt * (running ? -1.8 : speed < 0.35 ? 6 : 2)),
  );
}
export function paceLimit(v: Vitals) {
  return Math.min(
    v.health < 25 ? 2.4 : Infinity,
    v.energy < 10 ? 3 : Infinity,
    v.stamina < 10 ? 2.8 + v.stamina * 0.16 : Infinity,
  );
}
export function nourish(v: Vitals) {
  v.energy = Math.min(100, v.energy + 40);
  v.stamina = 100;
  v.health = Math.min(100, v.health + 12);
}
export function wound(v: Vitals, strength: number) {
  v.health = Math.max(0, v.health - Math.min(45, Math.round(strength * 3)));
}
export function desk(kind: string, category: string) {
  if (["hospital", "Medical centre", "Clinic", "Pharmacy"].includes(kind))
    return "Treatment";
  if (["Repair shop", "Workshop", "Depot"].includes(kind))
    return "Mobile repair";
  if (category === "Hospitality") return "Rest 6 hours";
  return undefined;
}
// Fuel is a tank fraction. Only distance travelled under player control
// counts, so area transfers and parked time never burn a tank.
export function afterDrive(
  fuel: number,
  speed: number,
  dt: number,
  leak: number,
) {
  return Math.max(
    0,
    fuel - (Math.abs(speed) * dt * (1 + Math.min(1, leak) * 2)) / 42000,
  );
}
type Personal = { condition: Condition; wrecked: boolean; fuel?: number };
export function quote(
  service: ReturnType<typeof desk>,
  v: Vitals,
  car: Personal,
  district: District,
) {
  if (!service) return;
  const damage = car.wrecked ? 100 : 100 - conditionScore(car.condition);
  const topUp = Math.round(100 * (1 - (car.fuel ?? 1)));
  const price =
    service === "Treatment"
      ? v.health < 100
        ? 80
        : 0
      : service === "Mobile repair"
        ? damage
          ? 50 + damage * 2 + topUp
          : topUp
        : 120;
  return {
    service,
    label:
      service === "Mobile repair" && topUp
        ? damage
          ? "Repair + fuel"
          : "Refuel personal car"
        : service,
    price: Math.round(price * districts[district].serviceRate),
  };
}
export function purchase(
  q: NonNullable<ReturnType<typeof quote>>,
  v: Vitals,
  car: Personal,
  charge: (amount: number) => boolean,
) {
  if (!q.price)
    return {
      message:
        q.service === "Treatment"
          ? "No treatment needed"
          : "Personal car in good condition",
      minutes: 0,
    };
  if (!charge(q.price)) return { message: "Not enough cash", minutes: 0 };
  if (q.service === "Mobile repair") {
    car.condition = freshCondition();
    car.wrecked = false;
    if (car.fuel !== undefined) car.fuel = 1;
  }
  if (q.service === "Treatment") v.health = 100;
  if (q.service === "Rest 6 hours") {
    v.energy = v.stamina = 100;
    v.health = Math.min(100, v.health + 30);
  }
  return {
    message: q.label + " · ₦" + q.price,
    minutes: q.service === "Rest 6 hours" ? 360 : 0,
  };
}
